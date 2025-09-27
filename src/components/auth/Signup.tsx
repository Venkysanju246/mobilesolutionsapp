import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { supabase } from "../../lib/supabase";
import { LinearGradient } from 'expo-linear-gradient';
import { authHelpers } from '../../lib/supabase';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';


interface SignupProps {
  onSwitchToLogin: () => void;
}

export const Signup: React.FC<SignupProps> = ({ onSwitchToLogin }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    mobileNumber: '',
    password: '',
    email: '',
  });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | undefined>(undefined);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState<number>(0);
  const resendIntervalRef = useRef<any>(null);

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const FUNCTIONS_BASE = 'https://quhefonqkhaiiaryxquh.supabase.co/functions/v1';

  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    mobileNumber?: string;
    password?: string;
    general?: string;
  }>({});


  const sendOtp = async () => {
    setOtpMessage(undefined);

    const phone = (formData.mobileNumber || '').trim();

    // ✅ validate 10 digits
    if (!/^\d{10}$/.test(phone)) {
      setErrors((e) => ({
        ...e,
        mobileNumber: 'Enter a valid 10-digit mobile number',
      }));
      return;
    }

    setOtpLoading(true);
    try {
      // ✅ Step 1: Check if number already exists in user_ms
      const { data: existingUser, error } = await supabase
        .from('users_ms')
        .select('id')
        .eq('mobilenumber', phone)
        .limit(1);

      if (error) {
        console.error('❌ Supabase query error:', error);
        setOtpMessage('Something went wrong. Please try again.');
        setOtpLoading(false);
        return;
      }

      if (existingUser && existingUser.length > 0) {
        setOtpMessage('This mobile number is already registered.');
        setOtpLoading(false);
        return;
      }

      // ✅ Step 2: Send OTP via edge function
      const res = await fetch(`${FUNCTIONS_BASE}/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1aGVmb25xa2hhaWlhcnl4cXVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNDU5NDMsImV4cCI6MjA3MDgyMTk0M30.RY7KvnH1XzaxH8V3VjTKGsjVFRUn2jtjUo9EUaGgKvg' },
        body: JSON.stringify({ phone, type: 'signup' }),
      });

      const data = await res.json();

      if (res.ok && data?.success) {
        setOtpSent(true);
        setOtpMessage('OTP sent to your mobile number.');
        startResendTimer(60);
      } else {
        setOtpMessage(data?.error || 'Failed to send OTP');
      }
    } catch (e: any) {
      setOtpMessage(e?.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const startResendTimer = (seconds = 60) => {
    setResendTimer(seconds);

    // clear any existing interval
    if (resendIntervalRef.current) {
      clearInterval(resendIntervalRef.current);
      resendIntervalRef.current = null;
    }

    resendIntervalRef.current = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          // stop and clear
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
      // cleanup on unmount
      if (resendIntervalRef.current) {
        clearInterval(resendIntervalRef.current);
        resendIntervalRef.current = null;
      }
    };
  }, []);

  const verifyOtp = async () => {
    setOtpMessage(undefined);
    if (!otp || otp.length < 4) {
      setOtpMessage('Enter the 4-digit OTP');
      return;
    }

    setOtpLoading(true);
    try {
      // NOTE: This call assumes your "verify-otp" edge function supports verify-only for signup
      // with body { phone, otp } and returns { success: true } on match.
      const res = await fetch(`${FUNCTIONS_BASE}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1aGVmb25xa2hhaWlhcnl4cXVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUyNDU5NDMsImV4cCI6MjA3MDgyMTk0M30.RY7KvnH1XzaxH8V3VjTKGsjVFRUn2jtjUo9EUaGgKvg' },
        body: JSON.stringify({ phone: formData.mobileNumber.trim(), otp }),
      });
      const data = await res.json();

      if (res.ok && data?.success) {
        setOtpVerified(true);
        // setOtpMessage('Verified ✅');
      } else {
        setOtpVerified(false);
        setOtpMessage(data?.error || 'Invalid or expired OTP');
      }
    } catch (e: any) {
      setOtpVerified(false);
      setOtpMessage(e?.message || 'Verification failed');
    } finally {
      setOtpLoading(false);
    }
  };

  const validate = () => {
    const next: typeof errors = {};

    if (!formData.firstName?.trim()) {
      next.firstName = 'First name is required';
    }

    if (!formData.lastName?.trim()) {
      next.lastName = 'Last name is required';
    }

    if (!formData.mobileNumber?.trim()) {
      next.mobileNumber = 'Mobile number is required';
    } else if (!/^\d{10}$/.test(formData.mobileNumber.trim())) {
      next.mobileNumber = 'Enter a valid 10-digit mobile number';
    }

    if (!formData.password?.trim()) {
      next.password = 'Password is required';
    } else if (formData.password.length < 6) {
      next.password = 'Password must be at least 6 characters';
    }
    if (formData.email?.trim()) {
      // basic email regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        next.general = 'Please enter a valid email address';
      }
    }


    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    setErrors((e) => ({ ...e, general: undefined }));

    if (!validate()) return;

    setLoading(true);
    try {
      await authHelpers.signUp({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        mobileNumber: formData.mobileNumber.trim(),
        password: formData.password,
        email: formData.email?.trim() || undefined, // keep undefined if empty
      });


      // Reset form (keep the shape consistent)
      setFormData({
        firstName: '',
        lastName: '',
        mobileNumber: '',
        password: '',
        email: '',
      });

      // ✅ Show success message
      setErrors((e) => ({ ...e, general: 'Account created successfully! Please log in.' }));

      // ✅ Redirect to login screen after short delay
      setTimeout(() => {
        onSwitchToLogin();
      }, 1500);
    } catch (err) {
      setErrors((e) => ({
        ...e,
        general:
          err instanceof Error
            ? err.message
            : 'Unable to sign up. Please try again later.',
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#dbeafe', '#e0e7ff']} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>📱</Text>
              </View>
              <Text style={styles.title}>Mobile Solutions</Text>
              <Text style={styles.subtitle}>Create your account</Text>
            </View>

            <View style={styles.form}>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                  <Text style={styles.label}>First Name</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.firstName && { borderColor: '#dc2626' },
                    ]}
                    placeholder="First name"
                    value={formData.firstName}
                    onChangeText={(text) => setFormData({ ...formData, firstName: text })}
                  />
                  {errors.firstName ? <Text style={styles.errorText}>{errors.firstName}</Text> : null}
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                  <Text style={styles.label}>Last Name</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.lastName && { borderColor: '#dc2626' },
                    ]}
                    placeholder="Last name"
                    value={formData.lastName}
                    onChangeText={(text) => setFormData({ ...formData, lastName: text })}
                  />
                  {errors.lastName ? <Text style={styles.errorText}>{errors.lastName}</Text> : null}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mobile Number</Text>
                <TextInput
                  style={[
                    styles.input,
                    errors.mobileNumber && { borderColor: '#dc2626' },
                  ]}
                  placeholder="Enter your mobile number"
                  value={formData.mobileNumber}
                  onChangeText={(text) => {
                    // allow only digits & max 10
                    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 10);
                    setFormData({ ...formData, mobileNumber: cleaned });
                  }}

                  keyboardType="number-pad"
                  maxLength={10}
                />
                {errors.mobileNumber ? <Text style={styles.errorText}>{errors.mobileNumber}</Text> : null}
              </View>
              {/* OTP actions */}
              <View style={{ marginBottom: 15 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <TouchableOpacity
                    style={[
                      styles.secondaryButton,
                      (formData.mobileNumber.length !== 10 || otpLoading || otpVerified || resendTimer > 0) &&
                      styles.buttonDisabled,
                    ]}
                    disabled={formData.mobileNumber.length !== 10 || otpLoading || otpVerified || resendTimer > 0}
                    onPress={sendOtp}
                  >
                    <Text style={styles.secondaryButtonText}>
                      {otpSent ? (resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP') : 'Send OTP'}
                    </Text>
                  </TouchableOpacity>



                  {otpVerified ? (
                    <Text style={styles.verifiedText}>Verified ✅</Text>
                  ) : null}
                </View>

                {/* ✅ Always show otpMessage here */}
                {otpMessage ? (
                  <Text
                    style={[
                      /verified|sent/i.test(otpMessage) ? styles.successText : styles.errorText,
                      { marginTop: 6 },
                    ]}
                  >
                    {otpMessage}
                  </Text>
                ) : null}

                {/* Show OTP input only when OTP was sent */}
                {otpSent && !otpVerified && (
                  <View style={[styles.inputGroup, { marginTop: 10 }]}>
                    <Text style={styles.label}>OTP</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter 4-digit OTP"
                      value={otp}
                      onChangeText={(t) => setOtp(t.replace(/[^0-9]/g, '').slice(0, 4))}
                      keyboardType="number-pad"
                      maxLength={4}
                    />
                    <TouchableOpacity
                      style={[styles.button, otpLoading && styles.buttonDisabled]}
                      onPress={verifyOtp}
                      disabled={otpLoading}
                    >
                      <Text style={styles.buttonText}>
                        {otpLoading ? 'Verifying...' : 'Verify'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>



              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  value={formData.email}
                  onChangeText={(text) => setFormData({ ...formData, email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TextInput
                    style={[
                      styles.input,
                      { flex: 1 },
                      errors.password && { borderColor: '#dc2626' },
                    ]}
                    placeholder="Enter your password"
                    value={formData.password}
                    onChangeText={(text) => setFormData({ ...formData, password: text })}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                  />
                  <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                    <MaterialCommunityIcons
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={24}
                      color="#6b7280"
                      style={{ marginLeft: -35 }}
                    />
                  </TouchableOpacity>
                </View>
                {errors.password ? (
                  <Text style={styles.errorText}>{errors.password}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={[styles.button, (loading || !otpVerified) && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={loading || !otpVerified}
              >
                <Text style={styles.buttonText}>
                  {loading ? 'Creating account...' : 'Sign up'}
                </Text>
              </TouchableOpacity>


              {errors.general ? (
                <Text
                  style={[
                    /successfully/i.test(errors.general) ? styles.successText : styles.errorText,
                    { fontSize: 15, textAlign: 'center', marginBottom: 5 },
                  ]}
                >
                  {errors.general}
                </Text>
              ) : null}
              <View style={styles.links}>
                <TouchableOpacity onPress={onSwitchToLogin}>
                  <Text style={styles.linkText}>Already have an account? Sign in</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};
const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
    marginTop: 6,
  },
  secondaryButton: {
    backgroundColor: '#111827',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  verifiedText: {
    color: '#16a34a',
    fontSize: 14,
    fontWeight: '700',
  },

  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    // paddingHorizontal: 10,
    backgroundColor: '#fff',
  },
  successText: {
    color: '#16a34a', // Tailwind green-600
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },

  buttonDisabled: { opacity: 0.6 },

  content: {
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 60,
    height: 60,
    backgroundColor: '#2563eb',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoText: {
    fontSize: 24,
    color: 'white',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  form: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 0,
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
  helperText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  links: {
    alignItems: 'center',
  },
  linkText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '500',
  },
});
