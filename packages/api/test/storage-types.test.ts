import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STORAGE_TYPES,
  classifyStorageTone,
  hasCaseInsensitiveDuplicate,
  isStorageCompatible,
  matchesStorageFilter,
  normalizeStorageTypes,
} from '../src/services/storage-types.ts';

test('normalizeStorageTypes deduplicates case-insensitively and falls back for empty arrays', () => {
  assert.deepEqual(normalizeStorageTypes(['  cold storage ', 'Cold Storage', 'Dry Storage', '']), [
    'cold storage',
    'Dry Storage',
  ]);
  assert.deepEqual(normalizeStorageTypes([], 'Cold Storage'), ['Cold Storage']);
  assert.deepEqual(normalizeStorageTypes(null), [DEFAULT_STORAGE_TYPES[0]]);
});

test('classifyStorageTone identifies cold, dry, and custom labels', () => {
  assert.equal(classifyStorageTone('Cold Storage'), 'cold');
  assert.equal(classifyStorageTone('Gudang Beku (-40°C)'), 'cold');
  assert.equal(classifyStorageTone('Dry Storage'), 'dry');
  assert.equal(classifyStorageTone('Gudang Kering / Ambient'), 'dry');
  assert.equal(classifyStorageTone('Controlled Atmosphere'), 'custom');
});

test('isStorageCompatible matches case-insensitively and defaults legacy null/empty to Cold Storage', () => {
  assert.equal(isStorageCompatible(['Cold Storage', 'Dry Storage'], 'dry storage'), true);
  assert.equal(isStorageCompatible(['Cold Storage'], 'Dry Storage'), false);
  assert.equal(isStorageCompatible(null, 'Cold Storage'), true);
  assert.equal(isStorageCompatible(['Cold Storage'], null), true);
  assert.equal(isStorageCompatible(null, 'Dry Storage'), false);
  assert.equal(isStorageCompatible([], 'Dry Storage'), false);
  assert.equal(isStorageCompatible(['Dry Storage'], null), false);
});

test('hasCaseInsensitiveDuplicate detects whitespace and case variants', () => {
  assert.equal(hasCaseInsensitiveDuplicate(['Cold Storage', 'Dry Storage'], '  dry storage '), true);
  assert.equal(hasCaseInsensitiveDuplicate(['Cold Storage', 'Dry Storage'], 'Chilled Storage'), false);
  assert.equal(hasCaseInsensitiveDuplicate([], 'Cold Storage'), false);
});

test('matchesStorageFilter handles ALL, single string, and multi-type arrays', () => {
  assert.equal(matchesStorageFilter(['Cold Storage', 'Dry Storage'], 'ALL'), true);
  assert.equal(matchesStorageFilter(['Cold Storage', 'Dry Storage'], 'Dry Storage'), true);
  assert.equal(matchesStorageFilter('Dry Storage', 'Cold Storage'), false);
  assert.equal(matchesStorageFilter([], 'Cold Storage'), true);
});
