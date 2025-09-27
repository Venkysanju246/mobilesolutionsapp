import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { TouchableWithoutFeedback, Keyboard } from 'react-native';

interface ForgotPasswordProps {
  onBackToLogin: () => void;
}

export const ForgotPassword: React.FC<ForgotPasswordProps> = ({ onBackToLogin }) => {
  const [formData, setFormData] = useState({
    mobileNumber: '',
    newPassword: '',
    confirmPassword: ''
  });
  const FUNCTIONS_BASE = 'https://quhefonqkhaiiaryxquh.supabase.co/functions/v1';

  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [resendTimer, setResendTimer] = useState<number>(0);
  const resendIntervalRef = useRef<any>(null);


  // 🔹 Step 1: Send OTP
  // 🔹 Step 1: Check number in DB then Send OTP
  const handleSendOtp = async () => {
    Keyboard.dismiss();
    if (!/^\d{10}$/.test(formData.mobileNumber)) {
      Alert.alert('Error', 'Enter a valid 10-digit mobile number');
      return;
    }

    setSendingOtp(true);
    try {
      const { data: user, error } = await supabase
        .from('users_ms')
        .select('id')
        .eq('mobilenumber', formData.mobileNumber)
        .limit(1);

      if (error) throw error;
      if (!user || user.length === 0) {
        Alert.alert('Error', 'This mobile number is not registered.');
        return;
      }

      const res = await fetch(`${FUNCTIONS_BASE}/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1aGVmb25xa2hhaWlhcnl4cXVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNDU5NDMsImV4cCI6MjA3MDgyMTk0M30.RY7KvnH1XzaxH8V3VjTKGsjVFRUn2jtjUo9EUaGgKvg'
        },
        body: JSON.stringify({ phone: formData.mobileNumber, type: 'password_reset' }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setOtpSent(true);
        Alert.alert('Success', 'OTP sent to your mobile number');
        startResendTimer(60);

      } else {
        Alert.alert('Error', data.error || 'Failed to send OTP');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  };

  const startResendTimer = (seconds = 60) => {
    setResendTimer(seconds);

    if (resendIntervalRef.current) {
      clearInterval(resendIntervalRef.current);
      resendIntervalRef.current = null;
    }

    resendIntervalRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          if (resendIntervalRef.current) {
            clearInterval(resendIntervalRef.current);
            resendIntervalRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (resendIntervalRef.current) {
        clearInterval(resendIntervalRef.current);
        resendIntervalRef.current = null;
      }
    };
  }, []);

  // 🔹 Step 2: Verify OTP
  const handleVerifyOtp = async () => {
    if (!otp) {
      Alert.alert('Error', 'Please enter OTP');
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch(`${FUNCTIONS_BASE}/verify-password-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1aGVmb25xa2hhaWlhcnl4cXVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNDU5NDMsImV4cCI6MjA3MDgyMTk0M30.RY7KvnH1XzaxH8V3VjTKGsjVFRUn2jtjUo9EUaGgKvg'
        },
        body: JSON.stringify({ phone: formData.mobileNumber, otp }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setOtpVerified(true);
        Alert.alert('Success', 'OTP verified successfully');
      } else {
        Alert.alert('Error', data.error || 'Invalid OTP');
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to verify OTP');
    } finally {
      setVerifyingOtp(false);
    }
  };


  // 🔹 Step 3: Update Password
  const handleSubmit = async () => {
    if (!formData.newPassword || !formData.confirmPassword) {
      Alert.alert('Error', 'Please enter password fields');
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (formData.newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      const { data: user, error: checkError } = await supabase
        .from('users_ms')
        .select('id')
        .eq('mobilenumber', formData.mobileNumber)
        .limit(1);

      if (checkError) throw checkError;
      if (!user || user.length === 0) {
        throw new Error('Mobile number not found. Please check and try again.');
      }

      const { error: updateError } = await supabase
        .from('users_ms')
        .update({ password: formData.newPassword })
        .eq('mobilenumber', formData.mobileNumber);

      if (updateError) throw updateError;

      setSuccess(true);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Success screen
  if (success) {
    return (
      <LinearGradient colors={['#dbeafe', '#e0e7ff']} style={styles.container}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Password Updated Successfully</Text>
          <Text style={styles.successSubtitle}>
            Your password has been updated. You can now login with your new password.
          </Text>
          <TouchableOpacity style={styles.button} onPress={onBackToLogin}>
            <Text style={styles.buttonText}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#dbeafe', '#e0e7ff']} style={styles.container}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
          <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
            <View style={styles.content}>
              <View style={styles.logoContainer}>
                <View style={styles.logo}>
                  <Text style={styles.logoText}>📱</Text>
                </View>
                <Text style={styles.title}>Reset Password</Text>
                <Text style={styles.subtitle}>Verify mobile number & reset your password</Text>
              </View>

              <View style={styles.form}>
                {/* Mobile number */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your registered mobile number"
                    value={formData.mobileNumber}
                    onChangeText={(text) => {
                      // allow only digits and max 10
                      const cleaned = text.replace(/[^0-9]/g, '');
                      if (cleaned.length <= 10) {
                        setFormData({ ...formData, mobileNumber: cleaned });
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>

                {!otpSent && (
                  <TouchableOpacity
                    style={[styles.button, sendingOtp && styles.buttonDisabled]}
                    onPress={handleSendOtp}
                    disabled={sendingOtp}
                  >
                    <Text style={styles.buttonText}>
                      {sendingOtp ? 'Sending OTP...' : 'Send OTP'}
                    </Text>
                  </TouchableOpacity>
                )}

                {otpSent && !otpVerified && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Enter OTP</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="Enter OTP"
                        value={otp}
                        keyboardType="number-pad"
                        maxLength={4}                     // native hint; still sanitize below
                        onChangeText={(text) => {
                          // allow only digits and cap at 4 chars (handles paste too)
                          const digitsOnly = text.replace(/[^0-9]/g, '').slice(0, 4);
                          setOtp(digitsOnly);
                        }}
                      />
                    </View>

                    <TouchableOpacity
                      style={[styles.button, otp.length !== 4 && styles.buttonDisabled]}
                      onPress={handleVerifyOtp}
                      disabled={otp.length !== 4}
                    >
                      <Text style={styles.buttonText}>
                        {verifyingOtp ? 'Verifying...' : 'Verify OTP'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.button, (sendingOtp || resendTimer > 0) && styles.buttonDisabled]}
                      onPress={handleSendOtp}   // keep your existing send handler
                      disabled={sendingOtp || resendTimer > 0}
                    >
                      <Text style={styles.buttonText}>
                        {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                {otpVerified && (
                  <>
                    {/* New Password */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>New Password</Text>
                      <View style={styles.passwordWrapper}>
                        <TextInput
                          style={styles.inputPassword}
                          placeholder="Enter new password"
                          value={formData.newPassword}
                          onChangeText={(text) => setFormData({ ...formData, newPassword: text })}
                          secureTextEntry={!showNewPassword}
                          autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                          <Ionicons
                            name={showNewPassword ? 'eye-off' : 'eye'}
                            size={20}
                            color="#6b7280"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Confirm Password */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Confirm New Password</Text>
                      <View style={styles.passwordWrapper}>
                        <TextInput
                          style={styles.inputPassword}
                          placeholder="Confirm password"
                          value={formData.confirmPassword}
                          onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
                          secureTextEntry={!showConfirmPassword}
                          autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                          <Ionicons
                            name={showConfirmPassword ? 'eye-off' : 'eye'}
                            size={20}
                            color="#6b7280"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.button, loading && styles.buttonDisabled]}
                      onPress={handleSubmit}
                      disabled={loading}
                    >
                      <Text style={styles.buttonText}>
                        {loading ? 'Updating Password...' : 'Update Password'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                <View style={styles.links}>
                  <TouchableOpacity onPress={onBackToLogin}>
                    <Text style={styles.linkText}>← Back to Login</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  content: { maxWidth: 400, alignSelf: 'center', width: '100%' },
  logoContainer: { alignItems: 'center', marginBottom: 40 },
  logo: { width: 60, height: 60, backgroundColor: '#2563eb', borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  logoText: { fontSize: 24, color: 'white' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#111827', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#6b7280', textAlign: 'center' },
  form: { backgroundColor: 'white', borderRadius: 12, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 16, fontWeight: '500', color: '#374151', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: 'white' },
  passwordWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12 },
  inputPassword: { flex: 1, paddingVertical: 12, fontSize: 16 },
  button: { backgroundColor: '#2563eb', borderRadius: 8, padding: 16, alignItems: 'center', marginBottom: 20 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  links: { alignItems: 'center' },
  linkText: { color: '#2563eb', fontSize: 14, fontWeight: '500' },
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  successIcon: { width: 80, height: 80, backgroundColor: '#10b981', borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  successIconText: { fontSize: 32, color: 'white', fontWeight: 'bold' },
  successTitle: { fontSize: 24, fontWeight: 'bold', color: '#111827', marginBottom: 12, textAlign: 'center' },
  successSubtitle: { fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 32, lineHeight: 24 },
});
