import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateDeliveryCharges } from '../lib/shipping.js'

test('delivery is charged when the free-delivery promotion is disabled', () => {
    assert.equal(calculateDeliveryCharges(1999), 200)
})

test('free delivery promotion applies at and above its configured threshold', () => {
    assert.equal(calculateDeliveryCharges(1999, true, 2000), 200)
    assert.equal(calculateDeliveryCharges(2000, true, 2000), 0)
    assert.equal(calculateDeliveryCharges(2500, true, 2000), 0)
})

test('free delivery stays disabled regardless of the order subtotal', () => {
    assert.equal(calculateDeliveryCharges(1, false, 500), 200)
    assert.equal(calculateDeliveryCharges(1000, false, 500), 200)
})

test('admin can change the free-delivery threshold', () => {
    assert.equal(calculateDeliveryCharges(2999, true, 3000), 200)
    assert.equal(calculateDeliveryCharges(3000, true, 3000), 0)
})
