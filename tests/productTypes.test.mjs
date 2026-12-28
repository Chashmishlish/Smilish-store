import test from 'node:test'
import assert from 'node:assert/strict'
import { productTypeCreateSchema, productTypeSlugSchema } from '../lib/productTypeSchemas.js'
import { buildCategoryOptions } from '../lib/categoryTree.js'

test('product type keys allow dynamic categories and reject unsafe formats', () => {
  assert.equal(productTypeSlugSchema.safeParse('electronics').success, true)
  assert.equal(productTypeSlugSchema.safeParse('stitched-clothing').success, true)
  assert.equal(productTypeSlugSchema.safeParse('bad/key').success, false)
  assert.equal(productTypeCreateSchema.safeParse({ name: 'Accessories', slug: 'accessories' }).success, true)
})

test('category choices keep parent-child order and visually indent descendants', () => {
  const categories = [
    { _id: 'child', name: 'Subcategory', parentCategory: 'parent' },
    { _id: 'root', name: 'Root', parentCategory: null },
    { _id: 'parent', name: 'Parent', parentCategory: 'root' },
  ]

  assert.deepEqual(buildCategoryOptions(categories), [
    { label: 'Root', value: 'root' },
    { label: '— › Parent', value: 'parent' },
    { label: '— — › Subcategory', value: 'child' },
  ])
})
