import { User } from '@/types';
import { Transaction, Contact } from '@/types/transaction';

/**
 * DatabaseService Interface
 * 
 * Components depend on THIS interface, never on Firestore directly.
 * To migrate to PostgreSQL: rewrite only the implementation below.
 */
export interface IDatabaseService {
  // User Profile
  getUserProfile(uid: string): Promise<User | null>;
  updateUserProfile(uid: string, data: Partial<User>): Promise<void>;
  
  // Transactions
  getTransactions(uid: string): Promise<Transaction[]>;
  addTransaction(uid: string, tx: Omit<Transaction, 'id'>): Promise<string>;
  
  // Contacts
  getContacts(uid: string): Promise<Contact[]>;
  addContact(uid: string, contact: Omit<Contact, 'id'>): Promise<string>;
  updateContact(uid: string, contactId: string, data: Partial<Contact>): Promise<void>;
  deleteContact(uid: string, contactId: string): Promise<void>;
}

// ─── Firestore Implementation ───────────────────────────────────────────────

import {
  doc, getDoc, setDoc, updateDoc,
  collection, getDocs, addDoc, deleteDoc,
  query, orderBy, limit,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { apiCall } from './client';

export const databaseService: IDatabaseService = {
  // ── User Profile ──────────────────────────────────────────────────────────
  
  async getUserProfile(uid) {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return { uid, ...snap.data() } as User;
  },

  async updateUserProfile(uid, data) {
    await updateDoc(doc(db, 'users', uid), data);
  },

  // ── Transactions ──────────────────────────────────────────────────────────

  async getTransactions(uid) {
    const q = query(
      collection(db, 'users', uid, 'transactions'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }) as Transaction);
  },

  async addTransaction(uid, tx) {
    const ref = await addDoc(collection(db, 'users', uid, 'transactions'), tx);
    return ref.id;
  },

  // ── Contacts ──────────────────────────────────────────────────────────────

  async getContacts(uid) {
    const q = query(
      collection(db, 'users', uid, 'contacts'),
      orderBy('name', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }) as Contact);
  },

  async addContact(uid, contact) {
    // Use backend API endpoint instead of direct Firestore write
    const result = await apiCall<{ success: boolean; contactId: string; message: string }>('/saveContact', {
      method: 'POST',
      body: {
        name: contact.name,
        bank: contact.bank,
        accountNumber: contact.accountNumber,
      }
    });
    return result.contactId;
  },

  async updateContact(uid, contactId, data) {
    await updateDoc(doc(db, 'users', uid, 'contacts', contactId), data);
  },

  async deleteContact(uid, contactId) {
    await deleteDoc(doc(db, 'users', uid, 'contacts', contactId));
  },
};
