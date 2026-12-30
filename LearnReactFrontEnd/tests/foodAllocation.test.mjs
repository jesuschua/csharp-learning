import assert from 'node:assert/strict'
import test from 'node:test'
import { allocateFood } from '../src/foodAllocation.ts'

test('maintenance is funded before other colonies receive extra food', () => {
  const shares = allocateFood(12, [
    { growthCapacity: 10, maintenanceNeed: 8 },
    { growthCapacity: 10, maintenanceNeed: 0 },
  ])
  assert.ok(shares[0] >= 8)
  assert.equal(shares[0] + shares[1], 12)
})

test('limited food is shared proportionally between maintenance needs', () => {
  const shares = allocateFood(6, [
    { growthCapacity: 10, maintenanceNeed: 8 },
    { growthCapacity: 10, maintenanceNeed: 4 },
  ])
  assert.deepEqual(shares, [4, 2])
})

test('maintenance can exceed a small contact’s normal intake', () => {
  assert.deepEqual(allocateFood(100, [
    { growthCapacity: 5, maintenanceNeed: 20 },
    { growthCapacity: 10, maintenanceNeed: 0 },
  ]), [20, 10])
  assert.deepEqual(allocateFood(8, [{ growthCapacity: 5, maintenanceNeed: 20 }]), [8])
})

test('extra food respects contact capacity and available stock', () => {
  assert.deepEqual(allocateFood(100, [
    { growthCapacity: 5, maintenanceNeed: 0 },
    { growthCapacity: 10, maintenanceNeed: 0 },
  ]), [5, 10])
  assert.deepEqual(allocateFood(0, [{ growthCapacity: 10, maintenanceNeed: 5 }]), [0])
  assert.deepEqual(allocateFood(10, []), [])
})

test('remaining food is shared by contact capacity when maintenance is covered', () => {
  assert.deepEqual(allocateFood(9, [
    { growthCapacity: 10, maintenanceNeed: 0 },
    { growthCapacity: 20, maintenanceNeed: 0 },
  ]), [3, 6])
})
