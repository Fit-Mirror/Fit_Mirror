export function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); },
  };
}

export function createDeviceSessionStorage(url, persistent, temporary = memoryStorage()) {
  const legacyKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
  const storageKey = `fit-mirror:${legacyKey}`;
  let requestedPersistence;
  let legacyCleanup;

  const storage = {
    async getItem(key) {
      if (key !== storageKey) return temporary.getItem(key);
      // Previous releases remembered every login. Require a fresh choice once.
      legacyCleanup ??= Promise.resolve().then(() => persistent.removeItem(legacyKey));
      await legacyCleanup;
      return (await temporary.getItem(key)) ?? persistent.getItem(key);
    },
    async setItem(key, value) {
      if (key !== storageKey) return temporary.setItem(key, value);
      const remember = requestedPersistence ?? (await temporary.getItem(key) === null && await persistent.getItem(key) !== null);
      if (remember) {
        await persistent.setItem(key, value);
        await temporary.removeItem(key);
      } else {
        await persistent.removeItem(key);
        await temporary.setItem(key, value);
      }
    },
    async removeItem(key) {
      await temporary.removeItem(key);
      if (key === storageKey) await persistent.removeItem(key);
    },
  };

  return {
    options: { storage, storageKey, persistSession: true },
    async establishSession(rememberDevice, setSession) {
      requestedPersistence = rememberDevice;
      try {
        return await setSession();
      } finally {
        requestedPersistence = undefined;
      }
    },
  };
}
