import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthUser } from '../../types';
import { UsersList } from './UsersList';
import { authHelpers, supabase } from '../../lib/supabase';
import { FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';



interface AdminDashboardProps {
  authUser: AuthUser;
  onUserDataUpdate: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ authUser, onUserDataUpdate }) => {
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [shopQrData, setShopQrData] = useState<string>('');
  const qrRef = useRef<any>(null);
  const navigation = useNavigation<any>();



  useEffect(() => {
    loadStats();
    loadShopQrData()
  }, []);

  const loadStats = async () => {
    try {
      const { count, error } = await supabase
        .from('users_ms')
        .select('*', { count: 'exact', head: true })
        .eq('role', 'customer');

      if (error) throw error;
      setTotalCustomers(count || 0);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadShopQrData = async () => {
    try {
      const { data, error } = await supabase
        .from('config_shop')
        .select('shopqrdata')
        .limit(1)
        .single();

      if (error) throw error;
      setShopQrData(data?.shopqrdata || 'https://mobilesolutions.app/pay');
    } catch (err) {
      console.error('Error loading shop QR data:', err);
      setShopQrData('https://mobilesolutions.app/pay');
    }
  };

  const handlePrintQr = async () => {
    try {
      if (!qrRef.current) {
        Alert.alert('QR not ready', 'Please wait a moment and try again.');
        return;
      }
      // Get base64 PNG of the QR
      qrRef.current.toDataURL(async (data: string) => {
        const html = `
        <html>
          <body style="display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <div style="text-align:center;">
              <img src="data:image/png;base64,${data}" style="width:320px;height:320px;" />
              <div style="margin-top:12px;font-family:Arial,sans-serif;font-size:14px;color:#333;">
                Mobile Solutions Shop QR Code
              </div>
            </div>
          </body>
        </html>`;
        await Print.printAsync({ html });
      });
    } catch (e) {
      Alert.alert('Print failed', e instanceof Error ? e.message : 'Please try again');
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
    await loadStats();
    setRefreshing(false);
  };

return (
  <SafeAreaView style={styles.container}>
    {/* Header */}
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <Text style={styles.headerIcon}>🛡️</Text>
        <View>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.headerSubtitle}>
            Welcome, {authUser.user.firstName}
          </Text>
        </View>
      </View>
      <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>

    <ScrollView
      style={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Stats Card */}
      <View style={styles.statsCard}>
        <Text style={styles.statsIcon}>👥</Text>
        <Text style={styles.statsTitle}>Total Customers</Text>
        <Text style={styles.statsNumber}>{totalCustomers}</Text>
        <Text style={styles.statsSubtext}>Registered users</Text>
      </View>
      <TouchableOpacity
  onPress={() => navigation.navigate('SalesMetrics')}
  style={{
    backgroundColor: '#111827',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 20,
  }}
>
  <Text style={{ color: 'white', fontWeight: '600' }}>View Sales Metrics</Text>
</TouchableOpacity>


      {/* Shop QR Code */}
      <View style={styles.qrCard}>
        <Text style={styles.qrTitle}>Shop QR Code</Text>

        <View style={{ alignItems: "center", marginVertical: 16 }}>
          {shopQrData ? (
            <QRCode
              value={shopQrData}
              size={220}
              getRef={(c) => (qrRef.current = c)}
            />
          ) : (
            <Text style={{ color: "#6b7280" }}>Loading QR...</Text>
          )}
        </View>

        <TouchableOpacity style={styles.printBtn} onPress={handlePrintQr}>
          <Text style={styles.printBtnText}>Print QR Code</Text>
        </TouchableOpacity>

        <Text style={styles.qrHint}>
          Display this QR code at your counter for customer payments
        </Text>
      </View>

      {/* Users Management */}
      <View style={{ maxHeight: 600 }}>
        <UsersList />
      </View>
    </ScrollView>
  </SafeAreaView>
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
  qrCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  printBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  printBtnText: {
    color: 'white',
    fontWeight: '600',
  },
  qrHint: {
    marginTop: 10,
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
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
  statsCard: {
    backgroundColor: 'white',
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
  statsIcon: {
    fontSize: 32,
    marginBottom: 12,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  statsNumber: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 4,
  },
  statsSubtext: {
    fontSize: 14,
    color: '#6b7280',
  },
});