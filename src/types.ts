/**
 * Type declarations for the Financial Tracking Application
 */

export interface User {
  id: string;
  username: string;
  fullName: string;
  passcode: string; // The custom digits/string passcode for login & unhiding income values
}

export type TransactionType = 'income' | 'expense';

export interface Category {
  id: string;
  type: TransactionType;
  name: string;
  limit?: number; // expense limit
  goal?: number;  // income goal
  userId: string;  // user-specific
}

export interface SubCategory {
  id: string;
  categoryId: string; // reference to parent
  name: string;
  userId: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  subCategoryId?: string;
  note: string;
  date: string; // ISO date string YYYY-MM-DD
  userId: string;
}
