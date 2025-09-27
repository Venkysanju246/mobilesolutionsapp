import { useState, useEffect } from 'react';
import { supabase, authHelpers } from '../lib/supabase';
import { AuthUser } from '../types';

export const useAuth = () => {
  const [user, setUser] = useState<any>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    console.log("[useAuth] refreshTrigger changed → checking current user...");
    checkCurrentUser();
  }, [refreshTrigger]);

  // Listen for auth changes
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading) {
        console.log("[useAuth] Interval tick → checking current user...");
        checkCurrentUser();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [loading]);

  const checkCurrentUser = async () => {
    console.log("[useAuth] checkCurrentUser() called...");
    try {
      const currentUser = await authHelpers.getCurrentUser();
      console.log("[useAuth] currentUser from authHelpers:", currentUser);

      if (currentUser && currentUser.id !== user?.id) {
        console.log("[useAuth] New user detected, updating state...");
        setUser(currentUser);
        await loadUserData(currentUser.id);
      } else if (!currentUser && user) {
        console.log("[useAuth] No current user → logging out...");
        setUser(null);
        setAuthUser(null);
      }
    } catch (error) {
      console.error("[useAuth] Error checking current user:", error);
      setUser(null);
      setAuthUser(null);
    } finally {
      console.log("[useAuth] checkCurrentUser finished → loading false");
      setLoading(false);
    }
  };

  const loadUserData = async (userId: string) => {
    console.log(`[useAuth] loadUserData() for userId: ${userId}`);
    try {
      const { data: userData, error: userError } = await supabase
        .from('users_ms')
        .select('*')
        .eq('id', userId)
        .single();

      console.log("[useAuth] users_ms query result:", { userData, userError });

      if (userError) throw userError;

      const { data: walletData, error: walletError } = await supabase
        .from('wallets')
        .select('*')
        .eq('userid', userId)
        .single();

      console.log("[useAuth] wallets query result:", { walletData, walletError });

      if (walletError) throw walletError;

      const mappedUser: AuthUser = {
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
      };

      console.log("[useAuth] Final mapped AuthUser:", mappedUser);
      setAuthUser(mappedUser);

    } catch (error) {
      console.error("[useAuth] Error loading user data:", error);
      await authHelpers.signOut();
      setUser(null);
      setAuthUser(null);
    }
  };

  const refreshUserData = () => {
    console.log("[useAuth] refreshUserData() called");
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
