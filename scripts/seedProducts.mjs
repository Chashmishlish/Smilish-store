// Fills the store with categories, products, variants and media.
// Safe to run again: existing records (matched by slug, sku or public_id) are left untouched.
// Usage: node scripts/seedProducts.mjs
import fs from 'node:fs'
import { MongoClient } from 'mongodb'

process.loadEnvFile(new URL('../.env.local', import.meta.url))
const rows = JSON.parse(fs.readFileSync(new URL('./seedProducts.data.json', import.meta.url), 'utf8'))

const CATEGORIES = { 't-shirts': 'T-Shirts', polo: 'Polo', hoodies: 'Hoodies', 'full-sleeves': 'Full Sleeves', oversized: 'Oversized' }
const SIZES = ['S', 'M', 'L', 'XL']
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 })

try {
  await client.connect()
  const db = client.db('NEXTJS-ECOMMERCE-WEBSITE') // same name as lib/databaseConnection.js

  const ensure = async (collection, key, doc) => {
    const now = new Date()
    await db.collection(collection).updateOne(
      key,
      { $setOnInsert: { ...doc, deletedAt: null, createdAt: now, updatedAt: now, __v: 0 } },
      { upsert: true }
    )
    const saved = await db.collection(collection).findOne(key, { projection: { _id: 1 } })
    return saved._id
  }

  const categoryIds = {}
  for (const [slug, name] of Object.entries(CATEGORIES)) {
    categoryIds[slug] = await ensure('categories', { slug }, { name })
  }

  for (const row of rows) {
    const { asset_id, public_id, secure_url } = row.image
    const mediaId = await ensure('medias', { public_id }, {
      asset_id,
      secure_url,
      path: secure_url.split('/upload/')[1],
      thumbnail_url: secure_url.replace('/upload/', '/upload/c_limit,h_60,w_90/'),
      alt: row.name,
      title: row.name,
    })

    const slug = slugify(row.name)
    const price = {
      mrp: row.mrp,
      sellingPrice: row.sellingPrice,
      discountPercentage: Math.round(((row.mrp - row.sellingPrice) / row.mrp) * 100),
    }
    const productId = await ensure('products', { slug }, {
      name: row.name,
      category: categoryIds[row.category],
      ...price,
      media: [mediaId],
      description: `${row.name} in ${row.color}. Available in sizes ${SIZES.join(', ')}.`,
    })

    await Promise.all(SIZES.map((size) =>
      ensure('productvariants', { sku: `${slug}-${slugify(row.color)}-${size.toLowerCase()}` }, {
        product: productId, color: row.color, size, ...price, media: [mediaId],
      })
    ))
  }

  for (const name of ['categories', 'medias', 'products', 'productvariants']) {
    console.log(name, await db.collection(name).countDocuments())
  }
} finally {
  await client.close()
}
