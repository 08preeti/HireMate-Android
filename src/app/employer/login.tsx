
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

export default function EmployerLogin() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      const response = await employerAuth.login({
        email: cleanEmail,
        password,
      });

      await login({
        role: 'employer',
        token: response.token,
        user: response.employer,
      });

      router.replace('/employer/dashboard');
    } catch (error) {
      Alert.alert(
        'Login failed',
        error instanceof Error
          ? error.message
          : 'Unable to log in. Please try again.',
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
              Find the right people. Build a stronger team.
            </Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.headingSection}>
              <Text style={styles.heading}>Employer Login</Text>
              <Text style={styles.subtitle}>
                Login to manage your jobs and applications.
              </Text>
            </View>

            <View style={styles.fieldContainer}>
              <Text style={styles.label}>Email address</Text>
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

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.light.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="current-password"
                  editable={!loading}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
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
              style={[
                styles.loginButton,
                loading && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={Colors.light.white} />
              ) : (
                <Text style={styles.loginButtonText}>Login →</Text>
              )}
            </Pressable>

            <View style={styles.registerSection}>
              <Text style={styles.registerText}>
                New business owner?
              </Text>
              <Pressable
                onPress={() => router.push('/employer/register')}
                disabled={loading}
              >
                <Text style={styles.registerLink}>Create Account →</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.benefitsSection}>
            <Text style={styles.benefitsTitle}>Manage your hiring with HireMate</Text>

            <View style={styles.benefitRow}>
              <Text style={styles.benefitIcon}>▣</Text>
              <View style={styles.benefitContent}>
                <Text style={styles.benefitHeading}>Create and manage jobs</Text>
                <Text style={styles.benefitDescription}>
                  Manage your job postings in one place.
                </Text>
              </View>
            </View>

            <View style={styles.benefitRow}>
              <Text style={styles.benefitIcon}>◎</Text>
              <View style={styles.benefitContent}>
                <Text style={styles.benefitHeading}>Review candidates</Text>
                <Text style={styles.benefitDescription}>
                  View applications and find suitable workers.
                </Text>
              </View>
            </View>

            <View style={styles.benefitRow}>
              <Text style={styles.benefitIcon}>✓</Text>
              <View style={styles.benefitContent}>
                <Text style={styles.benefitHeading}>Build your team</Text>
                <Text style={styles.benefitDescription}>
                  Manage your hiring activities from your account.
                </Text>
              </View>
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
    marginTop: 24,
    marginBottom: 27,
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
    textAlign: 'center',
    marginTop: 5,
  },
  formCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 22,
  },
  headingSection: {
    marginBottom: 25,
  },
  heading: {
    color: Colors.light.text,
    fontSize: 25,
    fontWeight: '800',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 7,
    lineHeight: 19,
  },
  fieldContainer: {
    marginBottom: 19,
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
    fontWeight: '700',
    fontSize: 12,
  },
  loginButton: {
    height: 52,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 7,
  },
  loginButtonDisabled: {
    opacity: 0.65,
  },
  loginButtonText: {
    color: Colors.light.white,
    fontSize: 15,
    fontWeight: '800',
  },
  registerSection: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    marginTop: 23,
    paddingTop: 19,
  },
  registerText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  registerLink: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 7,
  },
  benefitsSection: {
    marginTop: 26,
    paddingHorizontal: 4,
  },
  benefitsTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 17,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  benefitIcon: {
    width: 39,
    height: 39,
    borderRadius: 20,
    backgroundColor: Colors.light.primaryLight,
    color: Colors.light.primary,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 19,
    fontWeight: '800',
    overflow: 'hidden',
    paddingTop: 7,
  },
  benefitContent: {
    flex: 1,
    marginLeft: 12,
  },
  benefitHeading: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
  },
  benefitDescription: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  footer: {
    color: Colors.light.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 22,
  },
});


