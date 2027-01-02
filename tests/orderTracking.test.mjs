import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPrivateOrderId, isPrivateOrderId } from '../lib/orderTracking.js'

test('new order tracking IDs are random UUID-based private links', () => {
  const first = createPrivateOrderId()
  const second = createPrivateOrderId()

  assert.match(first, /^COD-[0-9a-f-]{36}$/i)
  assert.notEqual(first, second)
  assert.equal(isPrivateOrderId(first), true)
  assert.equal(isPrivateOrderId('COD-1700000000000'), false)
})
