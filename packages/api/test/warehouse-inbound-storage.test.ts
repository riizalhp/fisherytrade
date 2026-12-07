import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertInboundStorageCompatibility,
  prepareWarehouseStorageData,
} from '../src/services/storage-types.ts';

test('assertInboundStorageCompatibility rejects mismatched storage unless allowMismatch is true', () => {
  assert.throws(
    () =>
      assertInboundStorageCompatibility({
        warehouseName: 'Cold Storage Bitung',
        warehouseStorageTypes: ['Cold Storage'],
        productName: 'Dried Salted Jellyfish',
        productStorageType: 'Dry Storage',
        allowMismatch: false,
      }),
    /tidak sesuai dengan jenis penyimpanan gudang/i
  );

  assert.doesNotThrow(() =>
    assertInboundStorageCompatibility({
      warehouseName: 'Cold Storage Bitung',
      warehouseStorageTypes: ['Cold Storage'],
      productName: 'Dried Salted Jellyfish',
      productStorageType: 'Dry Storage',
      allowMismatch: true,
    })
  );

  assert.doesNotThrow(() =>
    assertInboundStorageCompatibility({
      warehouseName: 'Hub Terpadu Muara Baru',
      warehouseStorageTypes: ['Cold Storage', 'Dry Storage'],
      productName: 'Dried Salted Jellyfish',
      productStorageType: 'Dry Storage',
      allowMismatch: false,
    })
  );
});

test('prepareWarehouseStorageData normalizes storageTypes, trims condition, and sanitizes capacityKg', () => {
  assert.deepEqual(
    prepareWarehouseStorageData({
      storageTypes: ['  Dry Storage ', 'dry storage', 'Custom Chilled'],
      storageCondition: '  Ambient / Dry  ',
      capacityKg: 250000,
    }),
    {
      storageTypes: ['Dry Storage', 'Custom Chilled'],
      storageCondition: 'Ambient / Dry',
      capacityKg: 250000,
    }
  );

  assert.deepEqual(
    prepareWarehouseStorageData({
      storageTypes: [],
      storageCondition: '   ',
      capacityKg: 0,
    }),
    {
      storageTypes: ['Cold Storage'],
      storageCondition: null,
      capacityKg: null,
    }
  );
});
