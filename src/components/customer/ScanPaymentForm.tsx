import React, { useState } from 'react';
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
import { AuthUser } from '../../types';

interface ScanPaymentFormProps {
  authUser: AuthUser;
  onPaymentComplete: () => void;
  onClose: () => void;
  qrData: string;
}

export const ScanPaymentForm: React.FC<ScanPaymentFormProps> = ({ 
  authUser, 
  onPaymentComplete, 
  onClose,
  qrData 
}) => {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const calculateCashback = async (paymentAmount: number): Promise<number> => {
    const { data: rules, error } = await supabase
      .from('config_cashback_rules')
      .select('*')
      .eq('active', true)
      .order('minamount', { ascending: true });

    if (error || !rules) return 0;

    for (const rule of rules) {
      if (paymentAmount >= rule.minamount && 
          (rule.maxamount === null || paymentAmount < rule.maxamount)) {
        return rule.cashbackamount;
      }
    }

    return 0;
  };

  const handleSubmit = async () => {
    const paymentAmount = parseFloat(amount);
    
    if (!amount || paymentAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount greater than ₹0');
      return;
    }

    if (paymentAmount > authUser.wallet.balance) {
      Alert.alert('Error', `Insufficient balance. You have ₹${authUser.wallet.balance.toFixed(2)} available`);
      return;
    }

    setLoading(true);

    try {
      // Calculate cashback
      const cashbackAmount = await calculateCashback(paymentAmount);
      
      // Calculate new balance
      const newBalance = authUser.wallet.balance - paymentAmount + cashbackAmount;

      // Update wallet balance
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('userid', authUser.user.id);

      if (walletError) {
        throw new Error('Failed to update wallet balance. Please try again.');
      }

      // Record payment transaction
      const { error: paymentTxError } = await supabase
        .from('transactions')
        .insert({
          userid: authUser.user.id,
          type: 'payment',
          amount: -paymentAmount,
          cashbackamount: cashbackAmount,
          note: note || 'QR Code Payment',
          balanceafter: newBalance
        });

      if (paymentTxError) {
        throw new Error('Payment processed but failed to record transaction. Please contact support.');
      }

      // Record cashback transaction if applicable
      if (cashbackAmount > 0) {
        await supabase
          .from('transactions')
          .insert({
            userid: authUser.user.id,
            type: 'cashback',
            amount: cashbackAmount,
            cashbackamount: 0,
            note: `Cashback for QR payment of ₹${paymentAmount}`,
            balanceafter: newBalance
          });
      }

      // Show success message
      const successMessage = cashbackAmount > 0 
        ? `QR Payment successful! ₹${paymentAmount.toFixed(2)} paid with ₹${cashbackAmount.toFixed(2)} cashback earned. New balance: ₹${newBalance.toFixed(2)}`
        : `QR Payment successful! ₹${paymentAmount.toFixed(2)} paid. New balance: ₹${newBalance.toFixed(2)}`;

      Alert.alert('Payment Successful', successMessage, [
        { text: 'OK', onPress: onPaymentComplete }
      ]);
      
    } catch (err) {
      Alert.alert('Payment Failed', err instanceof Error ? err.message : 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={true} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📱 QR Payment</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* QR Verified Banner */}
        <View style={styles.verifiedBanner}>
          <Text style={styles.verifiedIcon}>✓</Text>
          <View style={styles.verifiedText}>
            <Text style={styles.verifiedTitle}>QR Code Verified</Text>
            <Text style={styles.verifiedSubtitle}>Mobile Solutions shop detected</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.balanceInfo}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <Text style={styles.balanceAmount}>₹{authUser.wallet.balance.toFixed(2)}</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Payment Amount (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter amount to pay"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Note (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Add a note for this payment"
                value={note}
                onChangeText={setNote}
              />
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onClose}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.payButton, loading && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={loading}
              >
                <Text style={styles.payButtonText}>
                  {loading ? 'Processing...' : 'Pay Now'}
                </Text>
              </TouchableOpacity>
            </View>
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
  verifiedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
  },
  verifiedIcon: {
    fontSize: 24,
    color: '#16a34a',
    marginRight: 12,
  },
  verifiedText: {
    flex: 1,
  },
  verifiedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#15803d',
  },
  verifiedSubtitle: {
    fontSize: 14,
    color: '#16a34a',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  balanceInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  balanceLabel: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#059669',
  },
  form: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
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
  payButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  payButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});