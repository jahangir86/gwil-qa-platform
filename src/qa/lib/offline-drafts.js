const DB_NAME = 'gwil-qa-offline';
const DB_VERSION = 1;
const DRAFT_STORE = 'bugDrafts';
const QUEUE_STORE = 'queuedBugReports';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(DRAFT_STORE)) {
        db.createObjectStore(DRAFT_STORE, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runTransaction(storeName, mode, handler) {
  return openDb().then((db) => {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = handler(store);

      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = () => reject(transaction.error);
    }).finally(() => db.close());
  });
}

export function saveBugDraft(payload) {
  return runTransaction(DRAFT_STORE, 'readwrite', (store) => store.put(payload));
}

export function loadBugDraft(id) {
  return runTransaction(DRAFT_STORE, 'readonly', (store) => store.get(id));
}

export function clearBugDraft(id) {
  return runTransaction(DRAFT_STORE, 'readwrite', (store) => store.delete(id));
}

export function queueBugReport(payload) {
  return runTransaction(QUEUE_STORE, 'readwrite', (store) => store.put(payload));
}

export function listQueuedBugReports() {
  return runTransaction(QUEUE_STORE, 'readonly', (store) => store.getAll());
}

export function removeQueuedBugReport(id) {
  return runTransaction(QUEUE_STORE, 'readwrite', (store) => store.delete(id));
}
