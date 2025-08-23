import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  RefreshControl,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { Transaction, User } from '../../types';

interface UserTransactionHistoryProps {
  user: User;
  onClose: () => void;
}

export const UserTransactionHistory: React.FC<UserTransactionHistoryProps> = ({ user, onClose }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentBalance, setCurrentBalance] = useState(0);

  useEffect(() => {
    loadTransactions();
    loadCurrentBalance();
  }, [user.id]);

  const loadCurrentBalance = async () => {
    try {
      const { data, error } = await supabase
        .from('wallets')
        .select('balance')
        .eq('userid', user.id)
        .single();

      if (error) throw error;
      setCurrentBalance(parseFloat(data.balance) || 0);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const loadTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('userid', user.id)
        .order('createdat', { ascending: false })
        .limit(100);

      if (error) throw error;
      
      // Convert numeric fields from strings to numbers and handle dates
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
    loadCurrentBalance();
  };

  const getTransactionIcon = (transaction: Transaction) => {
    switch (transaction.type) {
      case 'payment':
        return '💸';
      case 'cashback':
        return '💰';
      case 'fund_load':
        return '💳';
      default:
        return '📊';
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

  return (
    <Modal visible={true} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerIcon}>👤</Text>
            <View>
              <Text style={styles.headerTitle}>Transaction History</Text>
              <Text style={styles.headerSubtitle}>
                {user.firstName} {user.lastName} - {user.mobileNumber}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Current Balance */}
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Current Wallet Balance</Text>
          <Text style={styles.balanceAmount}>₹{currentBalance.toFixed(2)}</Text>
        </View>

        {/* Transactions */}
        {loading && transactions.length === 0 ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading transactions...</Text>
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No transactions found</Text>
            <Text style={styles.emptySubtext}>This customer hasn't made any transactions yet</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.transactionsList}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {transactions.map((transaction) => (
              <View key={transaction.id} style={styles.transactionCard}>
                <View style={styles.transactionHeader}>
                  <View style={styles.transactionLeft}>
                    <Text style={styles.transactionIcon}>
                      {getTransactionIcon(transaction)}
                    </Text>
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
                        +₹{transaction.cashbackAmount.toFixed(2)} cashback
                      </Text>
                    )}
                    <Text style={styles.balanceText}>
                      Balance: ₹{transaction.balanceAfter.toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Total Transactions: {transactions.length}</Text>
          <TouchableOpacity style={styles.closeFooterButton} onPress={onClose}>
            <Text style={styles.closeFooterButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingTop: 50,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#6b7280',
  },
  balanceContainer: {
    backgroundColor: '#f0f9ff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  balanceLabel: {
    fontSize: 14,
    color: '#0369a1',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0284c7',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#6b7280',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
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
    textAlign: 'center',
  },
  transactionsList: {
    flex: 1,
  },
  transactionCard: {
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginVertical: 4,
    borderRadius: 8,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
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
  transactionIcon: {
    fontSize: 20,
    marginRight: 12,
    marginTop: 2,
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f9fafb',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  footerText: {
    fontSize: 14,
    color: '#6b7280',
  },
  closeFooterButton: {
    backgroundColor: '#6b7280',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  closeFooterButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
});