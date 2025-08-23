import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://quhefonqkhaiiaryxquh.supabase.co'; // Replace with your Supabase URL
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1aGVmb25xa2hhaWlhcnl4cXVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNDU5NDMsImV4cCI6MjA3MDgyMTk0M30.RY7KvnH1XzaxH8V3VjTKGsjVFRUn2jtjUo9EUaGgKvg'; // Replace with your Supabase anon key

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Simple auth helpers without Supabase Auth
export const authHelpers = {
  async signUp(userData: {
    firstName: string;
    lastName: string;
    mobileNumber: string;
    password: string;
    email?: string;
  }) {
    // Check if mobile number already exists
    const { data: existingUser, error: checkError } = await supabase
      .from('users_ms')
      .select('id')
      .eq('mobilenumber', userData.mobileNumber)
      .limit(1);

    if (checkError) throw checkError;
    
    if (existingUser && existingUser.length > 0) {
      throw new Error('Mobile number already registered');
    }

    // Create new user
    const { data: newUser, error: userError } = await supabase
      .from('users_ms')
      .insert({
        firstname: userData.firstName,
        lastname: userData.lastName,
        mobilenumber: userData.mobileNumber,
        email: userData.email || null,
        password: userData.password, // In production, hash this!
        role: 'customer'
      })
      .select()
      .single();

    if (userError) throw userError;

    // Create wallet for new user
    const { error: walletError } = await supabase
      .from('wallets')
      .insert({
        userid: newUser.id,
        balance: 0
      });

    if (walletError) throw walletError;

    return { user: newUser };
  },

  async signIn(mobileNumber: string, password: string) {
    const { data: user, error } = await supabase
      .from('users_ms')
      .select('*')
      .eq('mobilenumber', mobileNumber)
      .eq('password', password) // In production, hash and compare!
      .limit(1);

    if (error) throw error;
    
    if (!user || user.length === 0) {
      throw new Error('Invalid mobile number or password');
    }

    // Store user in AsyncStorage for session management
    await AsyncStorage.setItem('currentUser', JSON.stringify(user[0]));
    
    return { user: user[0] };
  },

  async getCurrentUser() {
    try {
      const userStr = await AsyncStorage.getItem('currentUser');
      if (!userStr) return null;
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  async signOut() {
    await AsyncStorage.removeItem('currentUser');
  }
};