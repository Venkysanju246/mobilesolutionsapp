import React, { useState } from 'react';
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
import { authHelpers } from '../../lib/supabase';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';


interface LoginProps {
  onSwitchToSignup: () => void;
  onForgotPassword: () => void;
}

export const Login: React.FC<LoginProps> = ({ onSwitchToSignup, onForgotPassword }) => {
  const [formData, setFormData] = useState({
    mobileNumber: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<{
    mobileNumber?: string;
    password?: string;
    general?: string;
  }>({});

  const validate = () => {
    const next: typeof errors = {};

    // Basic mobile check: required + 10 digits (tweak if you use a different format)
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

    setErrors(next);
    return Object.keys(next).length === 0;
  };



  const handleSubmit = async () => {
    // Clear any previous general error
    setErrors((e) => ({ ...e, general: undefined }));

    // 1) Validate before attempting sign-in
    if (!validate()) return;

    setLoading(true);
    try {
      await authHelpers.signIn(formData.mobileNumber.trim(), formData.password);
      // On success, you already clear the form and App.tsx will navigate based on auth state
      setFormData({ mobileNumber: '', password: '' });
    } catch (err) {
      // 2) Show a friendly, inline error (no alerts)
      setErrors((e) => ({
        ...e,
        general:
          err instanceof Error
            ? err.message
            : 'Unable to sign in. Please check your details and try again.',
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
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"

        >
          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>📱</Text>
              </View>
              <Text style={styles.title}>Mobile Solutions</Text>
              <Text style={styles.subtitle}>Sign in to your account</Text>
            </View>

            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mobile Number</Text>
                <TextInput
                  style={[
                    styles.input,
                    errors.mobileNumber && { borderColor: '#dc2626' }
                  ]}

                  placeholder="Enter your mobile number"
                  value={formData.mobileNumber}
                  onChangeText={(text) => setFormData({ ...formData, mobileNumber: text })}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                />
                {errors.mobileNumber ? (
                  <Text style={styles.errorText}>{errors.mobileNumber}</Text>
                ) : null}

              </View>

              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    errors.password && { borderColor: '#dc2626' },
                  ]}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChangeText={(text) => setFormData({ ...formData, password: text })}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(prev => !prev)}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={24}
                    color="#6b7280"
                  />
                </TouchableOpacity>
              </View>



              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={loading}
              >
                <Text style={styles.buttonText}>
                  {loading ? 'Signing in...' : 'Sign in'}
                </Text>


              </TouchableOpacity>
              {errors.general ? (
                <Text style={[styles.errorText, { fontSize: 15, textAlign: 'center', marginBottom: 5 }]}>
                  {errors.general}
                </Text>
              ) : null}

              <View style={styles.links}>
                <TouchableOpacity onPress={onForgotPassword}>
                  <Text style={styles.linkText}>Forgot Password?</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onSwitchToSignup}>
                  <Text style={styles.linkText}>Don't have an account? Sign up</Text>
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
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  passwordWrapper: {
  position: 'relative',
},
passwordInput: {
  paddingRight: 44, // leave space for the eye button
},
eyeButton: {
  position: 'absolute',
  right: 12,
  top: '50%',
  marginTop: -12,
  height: 24,
  width: 32,
  alignItems: 'center',
  justifyContent: 'center',
},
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
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  links: {
    alignItems: 'center',
    gap: 12,
  },
  linkText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '500',
  },
});