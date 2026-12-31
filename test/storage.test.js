import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DATA_KEY, SESSION_KEY, clearLocalData, loadData, saveData, setSession } from '../src/storage.js';

function createStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.has(key) ? entries.get(key) : null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key)
  };
}

test('first visit seeds demo data and browser storage preserves marketplace changes', () => {
  const storage = createStorage();
  const data = loadData(storage);
  assert.equal(data.users.length, 4);
  assert.equal(data.products.length, 16);
  assert.equal(JSON.parse(storage.getItem(DATA_KEY)).products.length, 16);

  const updated = { ...data, products: [...data.products, { id: 'local-listing', name: 'Local test listing' }] };
  saveData(updated, storage);
  assert.equal(loadData(storage).products.at(-1).id, 'local-listing');

  setSession('demo-student-1', storage);
  assert.equal(storage.getItem(SESSION_KEY), 'demo-student-1');
  clearLocalData(storage);
  assert.equal(storage.getItem(DATA_KEY), null);
  assert.equal(storage.getItem(SESSION_KEY), null);
  assert.equal(loadData(storage).products.length, 16);
});

test('invalid saved browser data is reported instead of silently overwritten', () => {
  const storage = createStorage();
  storage.setItem(DATA_KEY, '{broken json');
  assert.throws(() => loadData(storage), /Could not read CampusKart data/);
});
