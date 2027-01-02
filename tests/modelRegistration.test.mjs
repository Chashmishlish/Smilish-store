import assert from 'node:assert/strict'
import { test } from 'node:test'
import mongoose from 'mongoose'
import '../models/Category.model.js'
import '../models/HomepageSettings.model.js'
import '../models/ProductVariant.model.js'

test('models register referenced schemas required by populate', () => {
  for (const modelName of ['Media', 'Category', 'SizeChart', 'Product', 'ProductVariant', 'HomepageSettings']) {
    assert.ok(mongoose.models[modelName], `${modelName} should be registered`)
  }
})
