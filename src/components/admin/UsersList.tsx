import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { supabase } from '../../lib/supabase';
import { User, Wallet } from '../../types';
import { LoadFunds } from './LoadFunds';
import { UserTransactionHistory } from './UserTransactionHistory';
import { FlatList } from 'react-native';

interface UserWithWallet extends User {
  wallet?: Wallet;
}

export const UsersList: React.FC = () => {
  const [users, setUsers] = useState<UserWithWallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserWithWallet | null>(null);
  const [selectedUserForHistory, setSelectedUserForHistory] = useState<UserWithWallet | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);


  useEffect(() => {
    loadUsers();
  }, [searchTerm]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      // Get users
      let userQuery = supabase
        .from('users_ms')
        .select('*')
        .eq('role', 'customer')
        .order('createdat', { ascending: false });

      if (searchTerm) {
        userQuery = userQuery.or(
          `firstname.ilike.%${searchTerm}%,lastname.ilike.%${searchTerm}%,mobilenumber.ilike.%${searchTerm}%`
        );
      }

      const { data: userData, error: userError } = await userQuery;

      if (userError) throw userError;

      // Get wallet data for all users
      const userIds = (userData || []).map(user => user.id);
      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('*')
        .in('userid', userIds);

      if (walletError) throw walletError;

      // Combine user and wallet data
      const usersWithWallets = (userData || []).map(user => ({
        ...user,
        firstName: user.firstname,
        lastName: user.lastname,
        mobileNumber: user.mobilenumber,
        email: user.email,
        role: user.role,
        createdAt: user.createdat,
        wallet: walletData?.find(wallet => wallet.userid === user.id)
      }));

      setUsers(usersWithWallets);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const confirmDeleteUser = (user: User) => {
  // safety guard: don’t allow deleting admin accounts from here
  if (user.role === 'admin') {
    Alert.alert('Not allowed', 'Admin accounts cannot be deleted from this screen.');
    return;
  }

  Alert.alert(
    'Delete customer?',
    `${user.firstName} ${user.lastName}\n${user.mobileNumber}\n\nThis action cannot be undone.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => handleDeleteUser(user.id),
      },
    ],
    { cancelable: true }
  );
};

const handleDeleteUser = async (userId: string) => {
  try {
    setDeletingId(userId);

    // Delete child records first to avoid FK/constraint issues (order matters)
    await supabase.from('transactions').delete().eq('userid', userId);
    await supabase.from('wallets').delete().eq('userid', userId);

    // Finally delete the user
    const { error } = await supabase.from('users_ms').delete().eq('id', userId);
    if (error) throw error;

    // Update UI immediately
    setUsers(prev => prev.filter(u => u.id !== userId));
  } catch (err: any) {
    Alert.alert('Delete failed', err?.message ?? 'Unknown error');
  } finally {
    setDeletingId(null);
  }
};


  const onRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>👥 Customer List</Text>
        <Text style={styles.headerSubtitle}>({users.length} customers)</Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search by name or mobile number..."
          value={searchTerm}
          onChangeText={setSearchTerm}
        />
      </View>

      {loading && users.length === 0 ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading customers...</Text>
        </View>
      ) : (
        <View style={{ height: 400 }}>
          <FlatList
            data={users}
            keyExtractor={(item) => item.id.toString()}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            nestedScrollEnabled={true}   // ✅ allows scrolling inside a ScrollView
            scrollEnabled={true}
            showsVerticalScrollIndicator={true}
            contentContainerStyle={{ paddingBottom: 20 }}
            renderItem={({ item: user }) => (
              <View style={styles.userCard}>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>
                    {user.firstName} {user.lastName}
                  </Text>
                  <Text style={styles.userMobile}>{user.mobileNumber}</Text>
                  <Text style={styles.userEmail}>
                    {user.email || 'No email provided'}
                  </Text>
                  <Text style={styles.userBalance}>
                    Balance: ₹
                    {user.wallet
                      ? parseFloat(user.wallet.balance + '').toFixed(2)
                      : '0.00'}
                  </Text>
                  <Text style={styles.userJoined}>
                    Joined: {new Date(user.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.userActions}>
                  <TouchableOpacity
                    style={styles.manageButton}
                    onPress={() => setSelectedUser(user)}
                  >
                    <Text style={styles.manageButtonText}>💰 Manage</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.historyButton}
                    onPress={() => setSelectedUserForHistory(user)}
                  >
                    <Text style={styles.historyButtonText}>📊 History</Text>
                  </TouchableOpacity>
                    <TouchableOpacity
                  style={[
                   styles.deleteButton,
                    deletingId === user.id && { opacity: 0.6 },
                  ]}
                  onPress={() => confirmDeleteUser(user)}
                  disabled={!!deletingId}
                >
                  <Text style={styles.deleteButtonText}>🗑 Delete</Text>
                 </TouchableOpacity>
                </View>
              </View>
            )}
          />
        </View>



      )}

      {/* Manage Funds Modal */}
      {selectedUser && (
        <LoadFunds
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onFundsLoaded={() => {
            setSelectedUser(null);
            loadUsers();
          }}
        />
      )}

      {/* User Transaction History Modal */}
      {selectedUserForHistory && (
        <UserTransactionHistory
          user={selectedUserForHistory}
          onClose={() => setSelectedUserForHistory(null)}
        />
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
  deleteButton: {
  backgroundColor: '#fee2e2',
  paddingHorizontal: 12,
  paddingVertical: 8,
  borderRadius: 6,
  minWidth: 80,
  alignItems: 'center',
},
deleteButtonText: {
  color: '#b91c1c',
  fontSize: 12,
  fontWeight: '700',
},

  headerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  searchContainer: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: '#6b7280',
    fontSize: 16,
  },
  usersList: {
    maxHeight: 400,
  },
  userCard: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  userInfo: {
    flex: 1,
    marginRight: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  userMobile: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  userBalance: {
    fontSize: 14,
    fontWeight: '500',
    color: '#059669',
    marginBottom: 2,
  },
  userJoined: {
    fontSize: 12,
    color: '#9ca3af',
  },
  userActions: {
    justifyContent: 'center',
    gap: 8,
  },
  manageButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  manageButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  historyButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  historyButtonText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
  },
});