import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import mongodb from 'mongodb'

const { MongoClient } = mongodb
const envPath = new URL('../.env.local', import.meta.url)
process.loadEnvFile(envPath)

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required to back up categories.')
}

const outputArgument = process.argv.find((argument) => argument.startsWith('--output='))
const outputPathArgument = outputArgument?.slice('--output='.length)
if (!outputPathArgument) {
  throw new Error('Provide a destination with --output=<path>. Existing files will not be overwritten.')
}

const outputPath = path.resolve(outputPathArgument)
const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 })

function encodeBson(value) {
  if (value instanceof Date) return { $date: value.toISOString() }
  if (value && typeof value === 'object' && value._bsontype === 'ObjectId') {
    return { $oid: value.toHexString() }
  }
  if (Array.isArray(value)) return value.map(encodeBson)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, encodeBson(nested)]))
  }
  return value
}

try {
  await client.connect()
  const db = client.db('NEXTJS-ECOMMERCE-WEBSITE')
  const [categories, productCategoryAssignments, categoryIndexes] = await Promise.all([
    db.collection('categories').find({}).toArray(),
    db.collection('products').find({}, { projection: { _id: 1, category: 1 } }).toArray(),
    db.collection('categories').listIndexes().toArray(),
  ])
  const categoryIds = new Set(categories.map((category) => String(category._id)))
  const missingCategoryReferences = productCategoryAssignments
    .filter((product) => product.category && !categoryIds.has(String(product.category)))
    .map((product) => ({ _id: product._id, category: product.category }))

  const snapshot = {
    generatedAt: new Date(),
    database: 'NEXTJS-ECOMMERCE-WEBSITE',
    categories,
    productCategoryAssignments,
    categoryIndexes,
    verification: {
      categoryCount: categories.length,
      productCount: productCategoryAssignments.length,
      assignedProductCount: productCategoryAssignments.filter((product) => product.category != null).length,
      missingCategoryReferences,
    },
  }

  await mkdir(path.dirname(outputPath), { recursive: true })
  await writeFile(outputPath, JSON.stringify(encodeBson(snapshot), null, 2), { flag: 'wx' })
  console.log(JSON.stringify({
    backupPath: outputPath,
    categoryCount: categories.length,
    productCount: productCategoryAssignments.length,
    assignedProductCount: snapshot.verification.assignedProductCount,
    missingCategoryReferences: missingCategoryReferences.length,
  }, null, 2))
} finally {
  await client.close()
}
