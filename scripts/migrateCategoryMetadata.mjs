import { existsSync } from 'node:fs'
import { MongoClient } from 'mongodb'

const envPath = new URL('../.env.local', import.meta.url)
if (existsSync(envPath)) {
  process.loadEnvFile(envPath)
}

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required to migrate category metadata.')
}

const dryRun = process.argv.includes('--dry-run')
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 })

try {
  await client.connect()
  const categories = client
    .db('NEXTJS-ECOMMERCE-WEBSITE')
    .collection('categories')

  const records = await categories.find({})
    .sort({ parentCategory: 1, name: 1, _id: 1 })
    .toArray()
  const siblingGroups = new Map()

  for (const category of records) {
    const parentKey = category.parentCategory ? String(category.parentCategory) : 'root'
    const siblings = siblingGroups.get(parentKey) || []
    siblings.push(category)
    siblingGroups.set(parentKey, siblings)
  }

  const updates = []
  for (const siblings of siblingGroups.values()) {
    const existingOrders = siblings
      .map((category) => category.sortOrder)
      .filter((sortOrder) => Number.isInteger(sortOrder) && sortOrder >= 0)
    let nextSortOrder = existingOrders.length ? Math.max(...existingOrders) + 10 : 0

    for (const category of siblings) {
      const set = {}
      if (typeof category.isVisible !== 'boolean') set.isVisible = true
      if (!Object.prototype.hasOwnProperty.call(category, 'image')) set.image = null
      if (!Number.isInteger(category.sortOrder) || category.sortOrder < 0) {
        set.sortOrder = nextSortOrder
        nextSortOrder += 10
      }

      if (Object.keys(set).length) {
        updates.push({
          updateOne: {
            filter: { _id: category._id },
            update: { $set: set },
          },
        })
      }
    }
  }

  if (dryRun) {
    console.log(`Dry run: ${records.length} categories found; ${updates.length} require metadata updates.`)
  } else {
    if (updates.length) {
      await categories.bulkWrite(updates, { ordered: true })
    }
    await categories.createIndex({
      parentCategory: 1,
      deletedAt: 1,
      isVisible: 1,
      sortOrder: 1,
    })
    console.log(`Migration complete: ${records.length} categories checked; ${updates.length} updated.`)
  }
} finally {
  await client.close()
}
