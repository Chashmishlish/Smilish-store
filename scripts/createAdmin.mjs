// Creates the admin account from ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.
// An existing account with that email is never changed.
// Usage: node scripts/createAdmin.mjs
import bcrypt from 'bcryptjs'
import { MongoClient } from 'mongodb'

process.loadEnvFile(new URL('../.env.local', import.meta.url))
const { ADMIN_EMAIL, ADMIN_PASSWORD, MONGODB_URI } = process.env
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local first')

const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 15000 })
try {
  await client.connect()
  const users = client.db('NEXTJS-ECOMMERCE-WEBSITE').collection('users')
  const now = new Date()
  const result = await users.updateOne(
    { email: ADMIN_EMAIL },
    {
      $setOnInsert: {
        role: 'admin', name: 'Admin', password: await bcrypt.hash(ADMIN_PASSWORD, 10),
        isEmailVerified: true, deletedAt: null, createdAt: now, updatedAt: now, __v: 0,
      },
    },
    { upsert: true }
  )
  console.log(result.upsertedCount ? 'Admin created' : 'Account already exists, nothing changed')
} finally {
  await client.close()
}
