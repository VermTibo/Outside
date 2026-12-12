import { pageSize, type JournalEntry } from './journal-types';

async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('outside-sky', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('photos', mode);
      const request = action(tx.objectStore('photos'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function savePhoto(owner: string, entry: JournalEntry) {
  await transaction('readwrite', store => store.put(entry, [owner, -entry.time]));
}

export function readPhotos(owner: string, before: number): Promise<JournalEntry[]> {
  const range = IDBKeyRange.bound([owner, -before], [owner, 0], true);
  return transaction('readonly', store => store.getAll(range, pageSize));
}

export async function deletePhoto(owner: string, time: number) {
  await transaction('readwrite', store => store.delete([owner, -time]));
}
