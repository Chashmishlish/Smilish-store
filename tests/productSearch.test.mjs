import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getProductPagination, normalizeProductSearch } from '../lib/productSearch.js'

test('product search treats regex syntax as literal and bounds query length', () => {
  const search = normalizeProductSearch('  red.*[dress]  ')
  const matcher = new RegExp(search, 'i')

  assert.equal(matcher.test('A RED.*[DRESS]'), true)
  assert.equal(matcher.test('A red summer dress'), false)
  assert.equal(normalizeProductSearch('x'.repeat(150)).length, 100)
})

test('product pagination falls back safely and caps page size', () => {
  assert.deepEqual(getProductPagination('-1', '9999'), { page: 0, limit: 50 })
  assert.deepEqual(getProductPagination('not-a-page', '0'), { page: 0, limit: 9 })
  assert.deepEqual(getProductPagination('2', '12'), { page: 2, limit: 12 })
})
