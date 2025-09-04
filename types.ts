
import { IDBPDatabase } from 'idb';

// Must declare external libraries available on the window object from CDN
declare global {
  const idb: any;
  const XLSX: any;
  const pdfMake: any;
  const Fuse: any;
  const gsap: any;
  const sha256: any;
}

export interface User {
  id?: number;
  username: string;
  passwordHash: string;
  salt: string;
}

export interface InventoryItem {
  id?: number;
  ITEM: string;
  PACK: string;
  MRP: number;
  BATCH?: string;
  EXPM?: string;
  EXPY?: string;
}

export interface BillItem extends InventoryItem {
  quantity: number;
}

export interface Bill {
  id?: number;
  userId: number;
  partyName: string;
  date: string;
  items: BillItem[];
  totalAmount: number;
}

export interface Reminder {
  id?: number;
  billNumber: string;
  amount: number;
  date: string;
  retailerName: string;
}

export interface Note {
  id?: number;
  text: string;
  reminderDate?: string;
}

export interface DhruviDB extends IDBPDatabase {
  users: {
    key: number;
    value: User;
    indexes: { username: string };
  };
  inventory: {
    key: number;
    value: InventoryItem;
  };
  bills: {
    key: number;
    value: Bill;
    indexes: { userId: number };
  };
  reminders: {
    key: number;
    value: Reminder;
  };
  notes: {
    key: number;
    value: Note;
  };
}

export enum Section {
  Inventory = 'Inventory',
  Billing = 'Billing',
  Search = 'Search',
  Reminders = 'Reminders',
  Notes = 'Notes',
  Settings = 'Settings',
  HashImport = 'Hash Import',
}
