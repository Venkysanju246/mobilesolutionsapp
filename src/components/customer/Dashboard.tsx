import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { AuthUser } from '../../types';
import { QRScanner } from './QRScanner';
import { ScanPaymentForm } from './ScanPaymentForm';
import { TransactionHistory } from './TransactionHistory';
import { authHelpers, supabase } from '../../lib/supabase';
import Footer from '../Footer';
import { CautionModal } from '../common/CautionModal';


interface DashboardProps {
  authUser: AuthUser;
  onUserDataUpdate: () => void;
}

export const CustomerDashboard: React.FC<DashboardProps> = ({ authUser, onUserDataUpdate }) => {
  const [shopQrData, setShopQrData] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showScanPayment, setShowScanPayment] = useState(false);
  const [scannedQrData, setScannedQrData] = useState('');

  useEffect(() => {
    loadShopQrData();
  }, []);

  const loadShopQrData = async () => {
    try {
      const { data, error } = await supabase
        .from('config_shop')
        .select('shopqrdata')
        .limit(1)
        .single();

      if (error) throw error;
      setShopQrData(data.shopqrdata || 'https://mobilesolutions.app/pay');
    } catch (error) {
      console.error('Error loading shop QR data:', error);
      setShopQrData('https://mobilesolutions.app/pay');
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await authHelpers.signOut();
              onUserDataUpdate(); // Trigger auth state refresh
            } catch (error) {
              console.error('Error signing out:', error);
            }
          },
        },
      ]
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    onUserDataUpdate(); // Refresh user data
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleScanSuccess = (qrData: string) => {
    setScannedQrData(qrData);
    setShowScanner(false);
    setShowScanPayment(true);
  };

  const handlePaymentComplete = () => {
    setShowScanPayment(false);
    setScannedQrData('');
    onUserDataUpdate(); // Refresh user data after payment
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Welcome, {authUser.user.firstName} {authUser.user.lastName}</Text>
        </View>
        <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
<CautionModal userId={authUser.user.id} />

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Scan to Pay Button */}
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => setShowScanner(true)}
        >
          <View style={styles.scanButtonIconContainer}>
            <Text style={styles.scanButtonIcon}>📷</Text>
          </View>
          <Text style={styles.scanButtonText}>Scan QR Code to Pay</Text>
          <Text style={styles.scanButtonSubtext}>Point your camera at the shop's QR code</Text>
        </TouchableOpacity>

        {/* Wallet Balance */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceLabelContainer}>
            <Text style={styles.balanceIcon}>💰</Text>
            <Text style={styles.balanceLabel}>Wallet Balance</Text>
          </View>
          <Text style={styles.balanceAmount}>₹{authUser.wallet.balance.toFixed(2)}</Text>
          <Text style={styles.balanceSubtext}>Available for payments</Text>
        </View>

        {/* Transaction History */}
        <TransactionHistory userId={authUser.user.id} />
      </ScrollView>

      {/* Modals */}
      {showScanner && (
        <QRScanner
          onScanSuccess={handleScanSuccess}
          onClose={() => setShowScanner(false)}
          expectedQrData={shopQrData}
        />
      )}

      {showScanPayment && (
        <ScanPaymentForm
          authUser={authUser}
          onPaymentComplete={handlePaymentComplete}
          onClose={() => {
            setShowScanPayment(false);
            setScannedQrData('');
          }}
          qrData={scannedQrData}
        />
      )}
        <Footer />
    </View>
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
    backgroundColor: '#2563eb',
    paddingTop: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
  },
  signOutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  signOutText: {
    color: 'white',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  scanButton: {
    backgroundColor: '#059669',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  scanButtonIconContainer: {
    marginBottom: 8,
  },
  scanButtonIcon: {
    fontSize: 32,
  },
  scanButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  scanButtonSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
  },
  balanceCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  balanceLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  balanceIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  balanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 4,
  },
  balanceSubtext: {
    fontSize: 14,
    color: '#6b7280',
  },
});