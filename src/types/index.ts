export interface User {
  id: string;
  firstName: string;
  lastName: string;
  mobileNumber: string;
  email?: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface Wallet {
  userId: string;
  balance: number;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'payment' | 'cashback' | 'fund_load';
  amount: number;
  cashbackAmount?: number;
  note?: string;
  balanceAfter: number;
  createdAt: string;
}

export interface CashbackRule {
  id: string;
  minAmount: number;
  maxAmount?: number;
  cashbackAmount: number;
  active: boolean;
}

export interface ShopConfig {
  id: string;
  shopQrData: string;
}

export interface AuthUser {
  user: User;
  wallet: Wallet;
}