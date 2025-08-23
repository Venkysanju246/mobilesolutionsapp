import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { Transaction } from '../../types';

interface TransactionHistoryProps {
  userId: string;
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({ userId }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadTransactions();
  }, [userId]);

  const loadTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('userid', userId)
        .order('createdat', { ascending: false })
        .limit(50);

      if (error) throw error;
      
      // Convert numeric fields from strings to numbers
      const processedTransactions = (data || []).map(transaction => ({
        ...transaction,
        amount: parseFloat(transaction.amount) || 0,
        cashbackAmount: parseFloat(transaction.cashbackamount) || 0,
        balanceAfter: parseFloat(transaction.balanceafter) || 0,
        createdAt: transaction.createdat
      }));
      
      setTransactions(processedTransactions);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadTransactions();
  };

  const getTransactionIcon = (transaction: Transaction) => {
    switch (transaction.type) {
      case 'payment':
        return { icon: '💸', color: '#dc2626' };
      case 'cashback':
        return { icon: '💰', color: '#059669' };
      case 'fund_load':
        return { icon: '💳', color: '#2563eb' };
      default:
        return { icon: '📊', color: '#6b7280' };
    }
  };

  const getAmountColor = (transaction: Transaction) => {
    switch (transaction.type) {
      case 'payment':
        return '#dc2626';
      case 'cashback':
      case 'fund_load':
        return '#059669';
      default:
        return '#6b7280';
    }
  };

  const formatAmount = (transaction: Transaction) => {
    const sign = transaction.amount >= 0 ? '+' : '';
    return `${sign}₹${Math.abs(transaction.amount).toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch {
      return 'Invalid Date';
    }
  };

  const getTransactionTitle = (type: string) => {
    switch (type) {
      case 'payment':
        return 'Payment';
      case 'cashback':
        return 'Cashback';
      case 'fund_load':
        return 'Funds Added';
      default:
        return 'Transaction';
    }
  };

  console.log('TransactionHistory - userId:', userId, 'transactions count:', transactions.length);
  if (loading && transactions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📊 Transaction History</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📊 Transaction History</Text>
      </View>

      {transactions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No transactions yet</Text>
          <Text style={styles.emptySubtext}>Your payment history will appear here</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {transactions.map((transaction) => (
            <View key={transaction.id} style={styles.transactionCard}>
              <View style={styles.transactionHeader}>
                <View style={styles.transactionLeft}>
                  <View style={styles.transactionIconContainer}>
                    <Text style={styles.transactionIcon}>
                      {getTransactionIcon(transaction).icon}
                    </Text>
                  </View>
                  <View style={styles.transactionInfo}>
                    <Text style={styles.transactionTitle}>
                      {getTransactionTitle(transaction.type)}
                    </Text>
                    <Text style={styles.transactionDate}>
                      {formatDate(transaction.createdAt)}
                    </Text>
                    {transaction.note && (
                      <Text style={styles.transactionNote}>{transaction.note}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.transactionRight}>
                  <Text style={[styles.transactionAmount, { color: getAmountColor(transaction) }]}>
                    {formatAmount(transaction)}
                  </Text>
                  {transaction.cashbackAmount && transaction.cashbackAmount > 0 && (
                    <Text style={styles.cashbackText}>
                      <Text>+₹{transaction.cashbackAmount.toFixed(2)} cashback</Text>
                    </Text>
                  )}
                  <Text style={styles.balanceText}>
                    <Text>Balance: ₹{transaction.balanceAfter.toFixed(2)}</Text>
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    minHeight: 300,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: '#6b7280',
    fontSize: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  emptySubtext: {
    color: '#9ca3af',
    fontSize: 14,
  },
  scrollView: {
    maxHeight: 250,
  },
  transactionCard: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  transactionLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  transactionIconContainer: {
    marginRight: 12,
    marginTop: 2,
  },
  transactionIcon: {
    fontSize: 20,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  transactionNote: {
    fontSize: 14,
    color: '#4b5563',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  cashbackText: {
    fontSize: 12,
    color: '#059669',
    marginBottom: 2,
  },
  balanceText: {
    fontSize: 12,
    color: '#6b7280',
  },
});