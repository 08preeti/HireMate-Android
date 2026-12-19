
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius } from '../../constants/theme';
import { employerAuth } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';

export default function EmployerRegister() {
  const router = useRouter();
  const { login } = useAuth();

  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const cleanCompany = companyName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanCompany || !cleanEmail || !password || !confirmPassword) {
      Alert.alert('Missing details', 'Please complete all fields.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Weak password', 'Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Password mismatch', 'Both passwords must match.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await employerAuth.register({
        companyName: cleanCompany,
        email: cleanEmail,
        password,
      });

      if (!response.token || !response.employer) {
        throw new Error('Registration response did not contain an account session.');
      }

      await login({
        role: 'employer',
        token: response.token,
        user: response.employer,
      });

      router.replace('/employer/dashboard');
    } catch (error) {
      Alert.alert(
        'Registration failed',
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.backText}>← Back to home</Text>
          </Pressable>

          <View style={styles.brandSection}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>HM</Text>
            </View>
            <Text style={styles.brandName}>HireMate</Text>
            <Text style={styles.brandSubtitle}>
              Create your employer account.
            </Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.heading}>Create Employer Account</Text>
            <Text style={styles.subtitle}>
              Register your business to start managing job opportunities.
            </Text>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Company name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter company name"
                placeholderTextColor={Colors.light.textMuted}
                value={companyName}
                onChangeText={setCompanyName}
                autoCapitalize="words"
                editable={!loading}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Business email</Text>
              <TextInput
                style={styles.input}
                placeholder="you@company.com"
                placeholderTextColor={Colors.light.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                editable={!loading}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Create a password"
                placeholderTextColor={Colors.light.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!loading}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Confirm password</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter password again"
                  placeholderTextColor={Colors.light.textMuted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!loading}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />

                <Pressable
                  style={styles.showButton}
                  onPress={() => setShowPassword((current) => !current)}
                  disabled={loading}
                >
                  <Text style={styles.showButtonText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Pressable
              style={[styles.registerButton, loading && styles.disabledButton]}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.light.white} />
              ) : (
                <Text style={styles.registerButtonText}>Create Account →</Text>
              )}
            </Pressable>

            <View style={styles.loginSection}>
              <Text style={styles.loginText}>Already have an account?</Text>
              <Pressable
                onPress={() => router.replace('/employer/login')}
                disabled={loading}
              >
                <Text style={styles.loginLink}>Login here</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.footer}>
            HireMate · Find work. Build your future.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  backText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  brandSection: {
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 25,
  },
  logo: {
    width: 55,
    height: 55,
    borderRadius: 15,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: Colors.light.white,
    fontSize: 20,
    fontWeight: '900',
  },
  brandName: {
    color: Colors.light.text,
    fontSize: 23,
    fontWeight: '800',
    marginTop: 10,
  },
  brandSubtitle: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },
  formCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 22,
  },
  heading: {
    color: Colors.light.text,
    fontSize: 23,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 24,
  },
  fieldContainer: {
    marginBottom: 18,
  },
  label: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    height: 51,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.backgroundElement,
    fontSize: 14,
  },
  passwordContainer: {
    height: 51,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.backgroundElement,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 14,
    color: Colors.light.text,
    fontSize: 14,
  },
  showButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  showButtonText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  registerButton: {
    height: 52,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 7,
  },
  disabledButton: {
    opacity: 0.65,
  },
  registerButtonText: {
    color: Colors.light.white,
    fontSize: 15,
    fontWeight: '800',
  },
  loginSection: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 23,
    paddingTop: 19,
  },
  loginText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  loginLink: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 7,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 25,
  },
});


