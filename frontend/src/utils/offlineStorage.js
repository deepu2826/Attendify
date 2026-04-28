// Offline storage using IndexedDB for attendance records
// IMPORTANT: IndexedDB indexes do NOT support boolean values.
// synced is stored as 0 (pending) or 1 (done) — never true/false.
const DB_NAME = 'AttendifyOfflineDB';
const DB_VERSION = 2; // bumped to force onupgradeneeded rebuild
const STORE_NAME = 'pendingAttendance';

let db = null;

const openDB = () => new Promise((resolve, reject) => {
  if (db) return resolve(db);
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onerror = () => reject(request.error);
  request.onsuccess = () => { db = request.result; resolve(db); };
  request.onupgradeneeded = (e) => {
    const database = e.target.result;
    // Drop old store on version upgrade so the index is recreated cleanly
    if (database.objectStoreNames.contains(STORE_NAME)) {
      database.deleteObjectStore(STORE_NAME);
    }
    const store = database.createObjectStore(STORE_NAME, {
      keyPath: 'localId',
      autoIncrement: true,
    });
    // Index on numeric 0/1 — IDBKeyRange.only() works fine with numbers
    store.createIndex('synced', 'synced', { unique: false });
  };
});

export const saveOfflineAttendance = async (record) => {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const entry = { ...record, synced: 0, savedAt: new Date().toISOString() };
    const req = store.add(entry);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

export const getPendingAttendance = async () => {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('synced');
    const req = index.getAll(IDBKeyRange.only(0)); // 0 = not synced
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
};

export const markAsSynced = async (localId) => {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(localId);
    getReq.onsuccess = () => {
      const record = getReq.result;
      if (record) { record.synced = 1; store.put(record); } // 1 = synced
      resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
};

export const clearSyncedRecords = async () => {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('synced');
    const req = index.openCursor(IDBKeyRange.only(1)); // 1 = synced
    req.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) { cursor.delete(); cursor.continue(); }
      else resolve();
    };
    req.onerror = () => reject(req.error);
  });
};

export const getPendingCount = async () => {
  try {
    const records = await getPendingAttendance();
    return records.length;
  } catch {
    return 0; // Never crash the UI over this
  }
};