'use client';

import { auth } from '@/lib/firebase';

export interface Contact {
  id: string;
  name: string;
  bank: string;
  accountNumber: string;
  lastUsed?: string;
}

export interface CreateContactRequest {
  name: string;
  bank: string;
  accountNumber: string;
}

// Configuration for backend API
const API_BASE_URL = '/api';

// Helper function to get auth token
async function getAuthToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return null;
  return await user.getIdToken();
}

// Helper function for API requests
async function apiRequest<T>(
  endpoint: string, 
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error('User not authenticated');
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(errorData.error || `API request failed: ${response.statusText}`);
  }

  return response.json();
}

//   return response.json();
// }

/**
 * Initialize mock contacts in Firestore for a user
 */
export async function initializeMockContacts(userId: string): Promise<void> {
  try {
    const { getFirestore, collection, doc, setDoc, getDoc, serverTimestamp } = await import('firebase/firestore');
    const db = getFirestore();
    
    const mockContacts = [
      {
        name: 'Bola Ade',
        bank: 'GTBank',
        accountNumber: '0123456789',
        usageCount: 5,
      },
      {
        name: 'Tobi Jamal',
        bank: 'UBA',
        accountNumber: '9031104045',
        usageCount: 3,
      },
      {
        name: 'David Alaba',
        bank: 'Access Bank',
        accountNumber: '2223334445',
        usageCount: 1,
      },
    ];

    // Check if already initialized
    const userContactsRef = collection(db, 'users', userId, 'contacts');
    
    for (const contact of mockContacts) {
      const contactRef = doc(userContactsRef, contact.accountNumber);
      const contactSnap = await getDoc(contactRef);
      
      if (!contactSnap.exists()) {
        await setDoc(contactRef, {
          ...contact,
          createdAt: serverTimestamp(),
          lastUsed: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    console.error('Failed to initialize mock contacts:', error);
  }
}

/**
 * Get all contacts for the current user
 */
export async function getContacts(): Promise<Contact[]> {
  try {
    // For now, return mock data since backend contacts endpoint might not exist yet
    // This will be replaced with actual API call when backend is ready
    const mockContacts: Contact[] = [
      {
        id: 'c_1',
        name: 'Bola Ade',
        bank: 'GTBank',
        accountNumber: '0123456789',
        lastUsed: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'c_2',
        name: 'Tobi Jamal',
        bank: 'UBA',
        accountNumber: '9031104045',
        lastUsed: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'c_3',
        name: 'David Alaba',
        bank: 'Access Bank',
        accountNumber: '2223334445',
        lastUsed: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ];
    
    return mockContacts;
    
    // Uncomment when backend endpoint is available:
    // return await apiRequest<Contact[]>('/contacts');
  } catch (error) {
    console.error('Failed to fetch contacts:', error);
    throw new Error('Failed to load contacts');
  }
}

/**
 * Get a specific contact by ID
 */
export async function getContact(id: string): Promise<Contact | null> {
  try {
    const contacts = await getContacts();
    return contacts.find(contact => contact.id === id) || null;
    
    // Uncomment when backend endpoint is available:
    // return await apiRequest<Contact>(`/contacts/${id}`);
  } catch (error) {
    console.error('Failed to fetch contact:', error);
    return null;
  }
}

/**
 * Create a new contact
 */
export async function createContact(contactData: CreateContactRequest): Promise<Contact> {
  try {
    const result = await apiRequest<{ success: boolean; contactId: string; message: string }>('/saveContact', {
      method: 'POST',
      body: JSON.stringify(contactData),
    });
    
    // Return the created contact
    return {
      id: result.contactId,
      name: contactData.name,
      bank: contactData.bank,
      accountNumber: contactData.accountNumber,
    };
  } catch (error) {
    console.error('Failed to create contact:', error);
    throw error;
  }
}

/**
 * Update an existing contact
 */
export async function updateContact(id: string, contactData: Partial<CreateContactRequest>): Promise<Contact> {
  try {
    // Mock implementation - replace with actual API call
    const existingContact = await getContact(id);
    if (!existingContact) {
      throw new Error('Contact not found');
    }
    
    const updatedContact: Contact = {
      ...existingContact,
      ...contactData,
    };
    
    return updatedContact;
    
    // Uncomment when backend endpoint is available:
    // return await apiRequest<Contact>(`/contacts/${id}`, {
    //   method: 'PUT',
    //   body: JSON.stringify(contactData),
    // });
  } catch (error) {
    console.error('Failed to update contact:', error);
    throw new Error('Failed to update contact');
  }
}

/**
 * Delete a contact
 */
export async function deleteContact(id: string): Promise<void> {
  try {
    // Mock implementation - replace with actual API call
    console.log('Deleting contact:', id);
    
    // Uncomment when backend endpoint is available:
    // await apiRequest(`/contacts/${id}`, {
    //   method: 'DELETE',
    // });
  } catch (error) {
    console.error('Failed to delete contact:', error);
    throw new Error('Failed to delete contact');
  }
}

/**
 * Format time ago string
 */
export function formatTimeAgo(dateString?: string): string {
  if (!dateString) return 'Never used';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  
  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  } else if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  } else if (diffMinutes > 0) {
    return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  } else {
    return 'Just now';
  }
}

/**
 * Nigerian Banks list
 */
export const NIGERIAN_BANKS = [
  'Access Bank',
  'Citibank',
  'Ecobank',
  'Fidelity Bank',
  'First Bank',
  'FCMB',
  'GTBank',
  'Heritage Bank',
  'Keystone Bank',
  'Polaris Bank',
  'Providus Bank',
  'Stanbic IBTC',
  'Standard Chartered',
  'Sterling Bank',
  'UBA',
  'Union Bank',
  'Unity Bank',
  'Wema Bank',
  'Zenith Bank',
  'Kuda Bank',
  'Opay',
  'PalmPay',
  'VBank',
  'Moniepoint',
].sort();