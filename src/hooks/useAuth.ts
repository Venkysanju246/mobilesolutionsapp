import { useState, useEffect } from 'react';
import { supabase, authHelpers } from '../lib/supabase';
import { AuthUser } from '../types';

export const useAuth = () => {
  const [user, setUser] = useState<any>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    checkCurrentUser();
  }, [refreshTrigger]);

  // Listen for auth changes
  useEffect(() => {
    const interval = setInterval(() => {
      // Only check if not currently loading to avoid race conditions
      if (!loading) {
        checkCurrentUser();
      }
    }, 1000); // Check every second for auth changes

    return () => clearInterval(interval);
  }, [loading]);

  const checkCurrentUser = async () => {
    try {
      const currentUser = await authHelpers.getCurrentUser();
      if (currentUser && currentUser.id !== user?.id) {
        setUser(currentUser);
        await loadUserData(currentUser.id);
      } else if (!currentUser && user) {
        // User logged out
        setUser(null);
        setAuthUser(null);
      }
    } catch (error) {
      console.error('Error checking current user:', error);
      setUser(null);
      setAuthUser(null);
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async (userId: string) => {
    try {
      const { data: userData, error: userError } = await supabase
        .from('users_ms')
        .select('*')
        .eq('id', userId)
        .single();

      if (userError) throw userError;

      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('*')
        .eq('userid', userId)
        .single();

      if (walletError) throw walletError;

      setAuthUser({
        user: {
          id: userData.id,
          firstName: userData.firstname,
          lastName: userData.lastname,
          mobileNumber: userData.mobilenumber,
          email: userData.email,
          role: userData.role,
          createdAt: userData.createdat
        },
        wallet: {
          userId: walletData.userid,
          balance: parseFloat(walletData.balance)
        }
      });
    } catch (error) {
      console.error('Error loading user data:', error);
      // If user data can't be loaded, sign out
      await authHelpers.signOut();
      setUser(null);
      setAuthUser(null);
    }
  };

  const refreshUserData = () => {
    if (user) {
      loadUserData(user.id);
    }
    setRefreshTrigger(prev => prev + 1);
  };

  return {
    user,
    authUser,
    loading,
    refreshUserData,
    isAdmin: authUser?.user?.role === 'admin'
  };
};