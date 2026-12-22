import assert from 'node:assert/strict';
import test from 'node:test';
import { createDeviceSessionStorage, memoryStorage } from './deviceSessionStorage.js';

const url = 'https://project.supabase.co';
const legacy = 'sb-project-auth-token';

test('temporary login survives a reload in its tab, but is absent in a new tab or mobile app run', async () => {
  const persistent = memoryStorage();
  const tab = memoryStorage();
  persistent.setItem(legacy, 'old automatically saved session');
  const session = createDeviceSessionStorage(url, persistent, tab);
  const { storage, storageKey } = session.options;
  assert.equal(await storage.getItem(storageKey), null);
  assert.equal(persistent.getItem(legacy), null);
  await session.establishSession(false, () => storage.setItem(storageKey, 'temporary'));

  const reload = createDeviceSessionStorage(url, persistent, tab).options.storage;
  assert.equal(await reload.getItem(storageKey), 'temporary');
  await reload.setItem(storageKey, 'rotated temporary');
  assert.equal(tab.getItem(storageKey), 'rotated temporary');
  assert.equal(await createDeviceSessionStorage(url, persistent).options.storage.getItem(storageKey), null);
});

test('remembered login survives reopening and token rotation, and logout removes it', async () => {
  const persistent = memoryStorage();
  const session = createDeviceSessionStorage(url, persistent);
  const { storage, storageKey } = session.options;
  await session.establishSession(true, () => storage.setItem(storageKey, 'remembered'));

  const reopened = createDeviceSessionStorage(url, persistent).options.storage;
  assert.equal(await reopened.getItem(storageKey), 'remembered');
  await reopened.setItem(storageKey, 'rotated remembered');
  assert.equal(persistent.getItem(storageKey), 'rotated remembered');
  await reopened.removeItem(storageKey);
  assert.equal(await storage.getItem(storageKey), null);
});

test('switching back to a temporary login removes the remembered session', async () => {
  const persistent = memoryStorage();
  const session = createDeviceSessionStorage(url, persistent);
  const { storage, storageKey } = session.options;
  await session.establishSession(true, () => storage.setItem(storageKey, 'remembered'));
  await session.establishSession(false, () => storage.setItem(storageKey, 'temporary'));
  assert.equal(persistent.getItem(storageKey), null);
  await storage.removeItem(storageKey);
  assert.equal(await storage.getItem(storageKey), null);
});
