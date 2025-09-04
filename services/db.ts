import { openDB } from 'idb';
import type { DhruviDB } from '../types';

const DB_NAME = 'DhruviHealthcareDB';
const DB_VERSION = 1;

export async function initDB() {
  if (!('indexedDB' in window)) {
    console.error("This browser doesn't support IndexedDB");
    return null;
  }
  
  // FIX: Use the imported `openDB` function which is correctly typed, instead of the untyped global `idb.openDB`.
  const db = await openDB<DhruviDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('users')) {
        const store = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
        store.createIndex('username', 'username', { unique: true });
      }
      if (!db.objectStoreNames.contains('inventory')) {
        db.createObjectStore('inventory', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('bills')) {
        const store = db.createObjectStore('bills', { keyPath: 'id', autoIncrement: true });
        store.createIndex('userId', 'userId');
      }
      if (!db.objectStoreNames.contains('reminders')) {
        db.createObjectStore('reminders', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
      }
    },
  });
  return db;
}
