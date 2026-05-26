/**
 * SathiSplit Shared type declarations.
 */

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  phone?: string;
  paymentQrUrl?: string; // Optional user payment QR image
}

export type GroupCategory = 'roommates' | 'trip' | 'lunch' | 'sports' | 'couple' | 'other';

export interface Group {
  id: string;
  name: string;
  description?: string;
  coverUrl: string;
  category: GroupCategory;
  defaultCurrency: string; // "NPR" | "USD" | "EUR" | "INR" etc.
  code: string; // Invite link invitation code
  members: string[]; // User IDs list
  createdBy: string; // User ID
  createdAt: string;
}

export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

export interface ExpenseSplit {
  userId: string;
  value: number; // For 'equal': ignores; 'exact': actual money owed; 'percentage': %, 'shares': relative weights
}

export interface Expense {
  id: string;
  groupId: string;
  title: string;
  amount: number;
  currency: string;
  date: string;
  category: string; // food, rent, travel, shopping, utilities, entertainment, other
  paidBy: string; // User ID who paid
  notes?: string;
  receiptUrl?: string; // base64 or scanned image url
  splitType: SplitType;
  splits: ExpenseSplit[]; // list of splits
  createdBy: string;
  createdAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed';
  paymentMethod?: string; // 'esewa' | 'khalti' | 'cash' | 'bank'
  referenceNo?: string;
  date: string;
  verifiedByRecipent?: boolean;
}

export interface GroupTimelineItem {
  id: string;
  groupId: string;
  userId: string;
  type: 'photo' | 'video' | 'note' | 'activity';
  mediaUrl?: string;
  caption?: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: 'expense_added' | 'settlement' | 'group_invite' | 'reminder';
  title: string;
  message: string;
  read: boolean;
  timestamp: string;
  link?: string;
}

// Optimization details
export interface Debt {
  from: string; // user ID
  to: string; // user ID
  amount: number;
  currency: string;
}

export interface UserBalance {
  userId: string;
  netBalance: number; // negative if owes, positive if owed
}
