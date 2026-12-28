import assert from 'node:assert/strict'
import { test } from 'node:test'
import mongoose from 'mongoose'
import { getApiErrorMessage } from '../lib/apiRequest.js'

test('database connection requests share a bounded attempt and return a safe error', async () => {
  process.env.MONGODB_URI = 'mongodb://mock.invalid:27017/test'
  global.mongoose = { conn: null, promise: null }

  const originalConnect = mongoose.connect
  const originalConsoleError = console.error
  let attempts = 0
  const logged = []
  mongoose.connect = async (uri, options) => {
    attempts += 1
    assert.equal(uri, process.env.MONGODB_URI)
    assert.equal(options.serverSelectionTimeoutMS, 8000)
    assert.equal(options.connectTimeoutMS, 8000)
    throw new Error('mock connection failure')
  }
  console.error = (...args) => logged.push(args)

  try {
    const { connectDB } = await import('../lib/databaseConnection.js')
    const results = await Promise.allSettled([connectDB(), connectDB()])

    assert.equal(attempts, 1)
    assert.deepEqual(results.map((result) => result.status), ['rejected', 'rejected'])
    assert.ok(results.every((result) => result.reason.name === 'DatabaseConnectionError'))
    assert.ok(results.every((result) => result.reason.message.includes('temporarily unavailable')))
    assert.equal(JSON.stringify(logged).includes(process.env.MONGODB_URI), false)
  } finally {
    mongoose.connect = originalConnect
    console.error = originalConsoleError
    delete global.mongoose
  }
})

test('request errors expose a concise timeout message', () => {
  assert.equal(
    getApiErrorMessage({ code: 'ECONNABORTED' }),
    'Request timed out. Please try again.'
  )
})
