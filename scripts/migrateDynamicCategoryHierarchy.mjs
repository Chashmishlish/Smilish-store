import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { MongoClient, ObjectId } from 'mongodb'

const envPath = new URL('../.env.local', import.meta.url)
if (existsSync(envPath)) process.loadEnvFile(envPath)

if (!process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required to migrate categories.')
}

const dryRun = !process.argv.includes('--apply')
const backupArgument = process.argv.find((argument) => argument.startsWith('--backup='))
const backupPath = backupArgument?.slice('--backup='.length)
if (!backupPath) {
  throw new Error('Provide the verified pre-change backup with --backup=<path>.')
}

function decodeEjson(value) {
  if (Array.isArray(value)) return value.map(decodeEjson)
  if (!value || typeof value !== 'object') return value
  if (Object.keys(value).length === 1 && value.$oid) return new ObjectId(value.$oid)
  if (Object.keys(value).length === 1 && value.$date) return new Date(value.$date)
  return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, decodeEjson(nested)]))
}

const idString = (value) => value == null ? null : String(value)
const normalizeDate = (value) => value == null ? null : new Date(value).toISOString()
const criticalFields = ['name', 'slug', 'department', 'parentCategory', 'image', 'isVisible', 'sortOrder', 'deletedAt']

function comparableField(record, field) {
  if (field === 'parentCategory' || field === 'image') return idString(record[field])
  if (field === 'deletedAt') return normalizeDate(record[field])
  return record[field] ?? null
}

const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 })

try {
  const backup = decodeEjson(JSON.parse(await readFile(backupPath, 'utf8')))
  if (!Array.isArray(backup.categories) || !Array.isArray(backup.productCategoryAssignments)) {
    throw new Error('Backup must contain categories and productCategoryAssignments arrays.')
  }

  await client.connect()
  const db = client.db('NEXTJS-ECOMMERCE-WEBSITE')
  const categories = db.collection('categories')
  const products = db.collection('products')
  const [records, assignments, indexes, serverInfo] = await Promise.all([
    categories.find({}).toArray(),
    products.find({}, { projection: { _id: 1, category: 1 } }).toArray(),
    categories.listIndexes().toArray(),
    db.admin().command({ hello: 1 }),
  ])

  const currentById = new Map(records.map((record) => [idString(record._id), record]))
  const backupById = new Map(backup.categories.map((record) => [idString(record._id), record]))
  const mismatches = []

  if (records.length !== backup.categories.length) {
    mismatches.push(`Category count changed: backup ${backup.categories.length}, current ${records.length}.`)
  }
  for (const [id, before] of backupById) {
    const current = currentById.get(id)
    if (!current) {
      mismatches.push(`Category ${id} from the backup is missing.`)
      continue
    }
    for (const field of criticalFields) {
      if (JSON.stringify(comparableField(before, field)) !== JSON.stringify(comparableField(current, field))) {
        mismatches.push(`Category ${id} changed in ${field} after backup.`)
      }
    }
  }

  const backupAssignments = new Map(
    backup.productCategoryAssignments.map((product) => [idString(product._id), idString(product.category)])
  )
  if (assignments.length !== backup.productCategoryAssignments.length) {
    mismatches.push(`Product count changed: backup ${backup.productCategoryAssignments.length}, current ${assignments.length}.`)
  }
  for (const product of assignments) {
    if (backupAssignments.get(idString(product._id)) !== idString(product.category)) {
      mismatches.push(`Product ${product._id} has a different category assignment than the backup.`)
    }
  }

  const bySlug = new Map(records.map((record) => [record.slug, record]))
  const requiredSlugs = [
    't-shirts',
    'polo',
    'hoodies',
    'full-sleeves',
    'oversized',
    'women-eastern-wear',
    'women-aperal-3pc',
  ]
  for (const slug of requiredSlugs) {
    const category = bySlug.get(slug)
    if (!category || category.deletedAt != null) {
      mismatches.push(`Expected active source category "${slug}" was not found.`)
    }
  }

  const productCounts = new Map()
  for (const product of assignments) {
    const categoryId = idString(product.category)
    if (categoryId) productCounts.set(categoryId, (productCounts.get(categoryId) || 0) + 1)
  }
  const expectedProductCounts = {
    't-shirts': 4,
    polo: 4,
    hoodies: 10,
    'full-sleeves': 4,
    oversized: 9,
    'women-eastern-wear': 2,
    'women-aperal-3pc': 0,
  }
  for (const [slug, expectedCount] of Object.entries(expectedProductCounts)) {
    const category = bySlug.get(slug)
    if (category && (productCounts.get(idString(category._id)) || 0) !== expectedCount) {
      mismatches.push(`Category "${slug}" product count differs from the verified mapping.`)
    }
  }

  const existingMen = records.find((record) => record.slug === 'men' && record.parentCategory == null)
  const existingWomen = records.find((record) => record.slug === 'women' && record.parentCategory == null)
  if (existingMen || existingWomen) {
    mismatches.push('A Men or Women root already exists; review the data before applying this one-time migration.')
  }

  const currentIndexNames = new Set(indexes.map((index) => index.name))
  const supportsTransactions = Boolean(serverInfo.setName || serverInfo.msg === 'isdbgrid')
  const expectedArchiveSlugs = ['t-shirts', 'polo', 'full-sleeves', 'oversized', 'women-aperal-3pc']
  const archivePreview = expectedArchiveSlugs.map((slug) => {
    const category = bySlug.get(slug)
    return {
      name: category?.name,
      slug,
      productAssignments: category ? productCounts.get(idString(category._id)) || 0 : null,
    }
  })

  const result = {
    mode: dryRun ? 'dry-run' : 'apply',
    database: 'NEXTJS-ECOMMERCE-WEBSITE',
    backupPath,
    currentCategoryCount: records.length,
    currentProductCount: assignments.length,
    preservedExistingCategoryIds: records.length,
    productAssignmentsVerified: assignments.length,
    transactionSupport: supportsTransactions,
    currentNameIndexPresent: currentIndexNames.has('name_1'),
    targetIndexAlreadyPresent: currentIndexNames.has('unique_active_category_name_per_parent'),
    proposedRoots: ['Men', 'Women'],
    proposedReparenting: [
      { category: 'Hoodies', parent: 'Men' },
      { category: 'Women - Eastern Wear', renameTo: 'Casual Wear', parent: 'Women' },
    ],
    archivePreview,
    mismatches,
  }

  if (mismatches.length) {
    console.error(JSON.stringify(result, null, 2))
    throw new Error('Migration safety checks failed; no category data was changed.')
  }

  if (dryRun) {
    console.log(JSON.stringify(result, null, 2))
    console.log('Dry run complete. No database records or indexes were changed.')
  } else {
    if (!supportsTransactions) {
      console.error(JSON.stringify(result, null, 2))
      throw new Error('MongoDB transactions are unavailable; no database changes were applied.')
    }

    await categories.createIndex(
      { parentCategory: 1, name: 1 },
      {
        unique: true,
        name: 'unique_active_category_name_per_parent',
        partialFilterExpression: { deletedAt: null },
      }
    )
    if (currentIndexNames.has('name_1')) await categories.dropIndex('name_1')

    const now = new Date()
    const menId = new ObjectId()
    const womenId = new ObjectId()
    const hoodieId = bySlug.get('hoodies')._id
    const womenApparelId = bySlug.get('women-eastern-wear')._id
    const archiveIds = expectedArchiveSlugs.map((slug) => bySlug.get(slug)._id)
    const session = client.startSession()

    try {
      await session.withTransaction(async () => {
        await categories.insertMany([
          {
            _id: menId,
            name: 'Men',
            slug: 'men',
            parentCategory: null,
            image: null,
            isVisible: true,
            showInNavigation: true,
            status: 'published',
            sortOrder: 0,
            deletedAt: null,
            createdAt: now,
            updatedAt: now,
          },
          {
            _id: womenId,
            name: 'Women',
            slug: 'women',
            parentCategory: null,
            image: null,
            isVisible: true,
            showInNavigation: true,
            status: 'published',
            sortOrder: 10,
            deletedAt: null,
            createdAt: now,
            updatedAt: now,
          },
        ], { session })

        await categories.updateMany(
          {},
          { $set: { status: 'published', showInNavigation: true } },
          { session }
        )
        await categories.updateOne(
          { _id: hoodieId },
          { $set: { parentCategory: menId, updatedAt: now } },
          { session }
        )
        await categories.updateOne(
          { _id: womenApparelId },
          {
            $set: {
              name: 'Casual Wear',
              slug: 'casual-wear',
              parentCategory: womenId,
              updatedAt: now,
            },
          },
          { session }
        )
        await categories.updateMany(
          { _id: { $in: archiveIds }, deletedAt: null },
          { $set: { deletedAt: now, updatedAt: now } },
          { session }
        )
      })
    } finally {
      await session.endSession()
    }

    const [afterCategories, afterAssignments] = await Promise.all([
      categories.find({}).toArray(),
      products.find({}, { projection: { _id: 1, category: 1 } }).toArray(),
    ])
    const afterById = new Map(afterCategories.map((record) => [idString(record._id), record]))
    const assignmentChanges = afterAssignments.filter(
      (product) => backupAssignments.get(idString(product._id)) !== idString(product.category)
    )
    const missingIds = [...backupById.keys()].filter((id) => !afterById.has(id))
    const archivedIdSet = new Set(archiveIds.map(idString))
    const preservedFieldDifferences = []
    for (const [id, before] of backupById) {
      const after = afterById.get(id)
      if (!after) continue
      for (const field of ['department', 'image', 'isVisible', 'sortOrder']) {
        if (JSON.stringify(comparableField(before, field)) !== JSON.stringify(comparableField(after, field))) {
          preservedFieldDifferences.push({ id, field })
        }
      }
      const expectedParent = id === idString(hoodieId)
        ? menId
        : id === idString(womenApparelId)
          ? womenId
          : before.parentCategory
      if (idString(after.parentCategory) !== idString(expectedParent)) {
        preservedFieldDifferences.push({ id, field: 'parentCategory' })
      }
      const expectedName = id === idString(womenApparelId) ? 'Casual Wear' : before.name
      const expectedSlug = id === idString(womenApparelId) ? 'casual-wear' : before.slug
      if (after.name !== expectedName) preservedFieldDifferences.push({ id, field: 'name' })
      if (after.slug !== expectedSlug) preservedFieldDifferences.push({ id, field: 'slug' })
      const expectedDeletedAt = archivedIdSet.has(id) ? now : before.deletedAt
      if (normalizeDate(after.deletedAt) !== normalizeDate(expectedDeletedAt)) {
        preservedFieldDifferences.push({ id, field: 'deletedAt' })
      }
    }
    const afterIndexNames = new Set((await categories.listIndexes().toArray()).map((index) => index.name))
    const verify = {
      categoryCountAfter: afterCategories.length,
      expectedCategoryCountAfter: backup.categories.length + 2,
      missingExistingCategoryIds: missingIds,
      changedProductAssignments: assignmentChanges.length,
      preservedFieldDifferences,
      oldNameIndexRemoved: !afterIndexNames.has('name_1'),
      siblingNameIndexPresent: afterIndexNames.has('unique_active_category_name_per_parent'),
      statusAndNavigationFieldsBackfilled: backup.categories.every((before) => {
        const after = afterById.get(idString(before._id))
        return after?.status === 'published' && after?.showInNavigation === true
      }),
      menRoot: afterCategories.some((record) => record._id.equals(menId) && record.parentCategory == null),
      womenRoot: afterCategories.some((record) => record._id.equals(womenId) && record.parentCategory == null),
      hoodieUnderMen: idString(afterById.get(idString(hoodieId))?.parentCategory) === idString(menId),
      casualWearUnderWomen: afterById.get(idString(womenApparelId))?.name === 'Casual Wear'
        && idString(afterById.get(idString(womenApparelId))?.parentCategory) === idString(womenId),
      archivedCategoryCount: archiveIds.filter((id) => afterById.get(idString(id))?.deletedAt != null).length,
    }

    if (
      verify.categoryCountAfter !== verify.expectedCategoryCountAfter ||
      verify.missingExistingCategoryIds.length ||
      verify.changedProductAssignments ||
      verify.preservedFieldDifferences.length ||
      !verify.oldNameIndexRemoved ||
      !verify.siblingNameIndexPresent ||
      !verify.statusAndNavigationFieldsBackfilled ||
      !verify.menRoot ||
      !verify.womenRoot ||
      !verify.hoodieUnderMen ||
      !verify.casualWearUnderWomen ||
      verify.archivedCategoryCount !== archiveIds.length
    ) {
      console.error(JSON.stringify({ ...result, verification: verify }, null, 2))
      throw new Error('Post-migration verification failed. Do not retry until the database is reviewed.')
    }

    console.log(JSON.stringify({ ...result, verification: verify }, null, 2))
    console.log('Migration complete. No category documents or products were permanently deleted.')
  }
} finally {
  await client.close()
}
