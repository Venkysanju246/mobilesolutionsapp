import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { User } from '../../types';

interface LoadFundsProps {
  user: User;
  onClose: () => void;
  onFundsLoaded: () => void;
}

export const LoadFunds: React.FC<LoadFundsProps> = ({ user, onClose, onFundsLoaded }) => {
  const [amount, setAmount] = useState('');
  const [transactionType, setTransactionType] = useState<'credit' | 'debit'>('credit');
  const [loading, setLoading] = useState(false);
  const [currentBalance, setCurrentBalance] = useState(0);

  useEffect(() => {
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

  const handleSubmit = async () => {
    const transactionAmount = parseFloat(amount);
    
    if (!amount || transactionAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount greater than ₹0');
      return;
    }

    // Check for sufficient balance if debiting
    if (transactionType === 'debit' && transactionAmount > currentBalance) {
      Alert.alert('Error', `Insufficient balance. Customer has ₹${currentBalance.toFixed(2)} available`);
      return;
    }

    setLoading(true);

    try {
      const newBalance = transactionType === 'credit' 
        ? currentBalance + transactionAmount 
        : currentBalance - transactionAmount;

      // Update wallet balance
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('userid', user.id);

      if (walletError) {
        throw new Error('Failed to update wallet balance. Please try again.');
      }

      // Record transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          userid: user.id,
          type: transactionType === 'credit' ? 'fund_load' : 'payment',
          amount: transactionType === 'credit' ? transactionAmount : -transactionAmount,
          cashbackamount: 0,
          note: transactionType === 'credit' ? 'Funds loaded by admin' : 'Funds debited by admin',
          balanceafter: newBalance
        });

      if (transactionError) {
        throw new Error('Transaction processed but failed to record. Please contact support.');
      }

      // Show success message
      const successMessage = `${transactionType === 'credit' ? 'Funds added' : 'Funds removed'} successfully! Customer's new balance: ₹${newBalance.toFixed(2)}`;
      
      Alert.alert('Transaction Successful', successMessage, [
        { text: 'OK', onPress: onFundsLoaded }
      ]);
      
    } catch (err) {
      Alert.alert('Transaction Failed', err instanceof Error ? err.message : 'Transaction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={true} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>💰 Manage Funds</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Customer Info */}
          <View style={styles.customerInfo}>
            <Text style={styles.customerLabel}>Customer</Text>
            <Text style={styles.customerName}>
              {user.firstName} {user.lastName}
            </Text>
            <Text style={styles.customerMobile}>{user.mobileNumber}</Text>
            <Text style={styles.currentBalance}>
              Current Balance: ₹{currentBalance.toFixed(2)}
            </Text>
          </View>

          {/* Transaction Type */}
          <View style={styles.typeContainer}>
            <Text style={styles.typeLabel}>Transaction Type</Text>
            <View style={styles.typeButtons}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  transactionType === 'credit' && styles.typeButtonActive
                ]}
                onPress={() => setTransactionType('credit')}
              >
                <Text style={[
                  styles.typeButtonText,
                  transactionType === 'credit' && styles.typeButtonTextActive
                ]}>
                  ➕ Credit (Add Funds)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  transactionType === 'debit' && styles.typeButtonActive
                ]}
                onPress={() => setTransactionType('debit')}
              >
                <Text style={[
                  styles.typeButtonText,
                  transactionType === 'debit' && styles.typeButtonTextActive
                ]}>
                  ➖ Debit (Remove Funds)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Amount Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder={`Enter amount to ${transactionType}`}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: transactionType === 'credit' ? '#059669' : '#dc2626' },
                loading && styles.buttonDisabled
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.submitButtonText}>
                {loading 
                  ? `${transactionType === 'credit' ? 'Adding' : 'Removing'} Funds...` 
                  : `${transactionType === 'credit' ? 'Add' : 'Remove'} Funds`
                }
              </Text>
            </TouchableOpacity>
          </View>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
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
  content: {
    flex: 1,
    padding: 20,
  },
  customerInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  customerLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  customerMobile: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  currentBalance: {
    fontSize: 16,
    fontWeight: '500',
    color: '#059669',
  },
  typeContainer: {
    marginBottom: 20,
  },
  typeLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 12,
  },
  typeButtons: {
    gap: 12,
  },
  typeButton: {
    backgroundColor: '#f3f4f6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#2563eb',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  typeButtonTextActive: {
    color: 'white',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '500',
  },
  submitButton: {
    flex: 1,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});