import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';

import {
  adminAuth,
  type AdminSessionPayload,
} from '../../services/adminAuth';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Colors } from '../../constants/theme';

type Step = 'credentials' | 'mfa' | 'setup' | 'recovery';

export default function AdminLoginScreen() {
  const { setSession } = useAdminAuth();

  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [secret, setSecret] = useState('');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [loading, setLoading] = useState(false);

  const finishAuthentication = (session: AdminSessionPayload) => {
    setSession(session.admin);

    if (session.recoveryCodes?.length) {
      setRecoveryCodes(session.recoveryCodes);
      setStep('recovery');
      return;
    }

    router.replace('/admin/dashboard');
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    setLoading(true);

    try {
      const result = await adminAuth.login(email.trim(), password);

      if (result.stage === 'authenticated') {
        finishAuthentication(result);
      } else {
        setChallengeToken(result.challengeToken);
        setStep(
          result.stage === 'mfa_setup_required' ? 'setup' : 'mfa',
        );
      }
    } catch (error) {
      Alert.alert(
        'Login failed',
        error instanceof Error
          ? error.message
          : 'Unable to sign in. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const beginSetup = async () => {
    setLoading(true);

    try {
      const result = await adminAuth.beginMfaSetup(challengeToken);

      setSecret(result.secret);
      setOtpauthUri(result.otpauthUri);
      setCode('');
      setStep('setup');
    } catch (error) {
      Alert.alert(
        'MFA setup failed',
        error instanceof Error
          ? error.message
          : 'Unable to begin MFA setup.',
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyMfa = async () => {
    if (!code.trim()) {
      Alert.alert('Enter code', 'Enter your authenticator code.');
      return;
    }

    setLoading(true);

    try {
      const result = await adminAuth.verifyMfa(
        challengeToken,
        useRecoveryCode
          ? { recoveryCode: code.trim() }
          : { code: code.trim() },
      );

      finishAuthentication(result);
    } catch (error) {
      Alert.alert(
        'Verification failed',
        error instanceof Error
          ? error.message
          : 'The code could not be verified.',
      );
    } finally {
      setLoading(false);
    }
  };

  const confirmSetup = async () => {
    if (!code.trim()) {
      Alert.alert(
        'Enter code',
        'Enter the code from your authenticator app.',
      );
      return;
    }

    setLoading(true);

    try {
      const result = await adminAuth.confirmMfaSetup(
        challengeToken,
        code.trim(),
      );

      finishAuthentication(result);
    } catch (error) {
      Alert.alert(
        'MFA setup failed',
        error instanceof Error
          ? error.message
          : 'Unable to confirm MFA setup.',
      );
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    setCode('');
    setUseRecoveryCode(false);

    if (step === 'setup' || step === 'mfa') {
      setStep('credentials');
      setChallengeToken('');
      setSecret('');
      setOtpauthUri('');
    }
  };

  const renderButton = (
    label: string,
    action: () => void,
    disabled = false,
  ) => (
    <TouchableOpacity
      style={[
        styles.primaryButton,
        disabled && styles.disabledButton,
      ]}
      onPress={action}
      disabled={disabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.primaryButtonText}>{label}</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>H</Text>
          </View>

          <Text style={styles.brand}>HireMate</Text>
          <Text style={styles.subtitle}>ADMINISTRATION PORTAL</Text>
        </View>

        <View style={styles.card}>
          {step === 'credentials' && (
            <>
              <Text style={styles.heading}>Admin Sign In</Text>
              <Text style={styles.description}>
                Sign in using your authorized administrator account.
              </Text>

              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="admin@example.com"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />

              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                autoCapitalize="none"
                editable={!loading}
              />

              {renderButton('Continue', handleLogin, loading)}

              <TouchableOpacity
                style={{ marginTop: 14, alignItems: 'center' }}
                onPress={() => router.push('/admin/recover' as never)}
              >
                <Text style={{ color: Colors.light.primary, fontSize: 13, fontWeight: '600' }}>
                  Super Admin password recovery
                </Text>
              </TouchableOpacity>
            </>
          )}

          {step === 'mfa' && (
            <>
              <Text style={styles.heading}>Two-factor verification</Text>
              <Text style={styles.description}>
                Enter the code from your authenticator app.
              </Text>

              <Text style={styles.label}>
                {useRecoveryCode ? 'Recovery code' : 'Authenticator code'}
              </Text>

              <TextInput
                style={styles.input}
                value={code}
                onChangeText={setCode}
                placeholder={
                  useRecoveryCode
                    ? 'Enter recovery code'
                    : 'Enter verification code'
                }
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />

              {renderButton('Verify', verifyMfa, loading)}

              <TouchableOpacity
                style={styles.textButton}
                onPress={() => {
                  setUseRecoveryCode(!useRecoveryCode);
                  setCode('');
                }}
                disabled={loading}
              >
                <Text style={styles.linkText}>
                  {useRecoveryCode
                    ? 'Use authenticator code instead'
                    : 'Use a recovery code instead'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={goBack} disabled={loading}>
                <Text style={styles.backText}>Back to sign in</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 'setup' && (
            <>
              <Text style={styles.heading}>Set up two-factor authentication</Text>
              <Text style={styles.description}>
                Add this account to an authenticator app, then enter
                the verification code it generates.
              </Text>

              {secret ? (
                <>
                  <Text style={styles.label}>Setup key</Text>
                  <View style={styles.secretBox}>
                    <Text selectable style={styles.secretText}>
                      {secret}
                    </Text>
                  </View>

                  <Text style={styles.smallText}>
                    Keep this setup key private. Do not share it.
                  </Text>

                  <Text style={styles.label}>Authenticator URI</Text>
                  <View style={styles.secretBox}>
                    <Text selectable style={styles.secretText}>
                      {otpauthUri}
                    </Text>
                  </View>
                </>
              ) : (
                <Text style={styles.description}>
                  MFA setup is required for this administrator account.
                </Text>
              )}

              {!secret ? (
                renderButton('Begin MFA setup', beginSetup, loading)
              ) : (
                <>
                  <Text style={styles.label}>Verification code</Text>
                  <TextInput
                    style={styles.input}
                    value={code}
                    onChangeText={setCode}
                    placeholder="Enter authenticator code"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    editable={!loading}
                  />

                  {renderButton(
                    'Confirm and continue',
                    confirmSetup,
                    loading,
                  )}
                </>
              )}

              <TouchableOpacity onPress={goBack} disabled={loading}>
                <Text style={styles.backText}>Back to sign in</Text>
              </TouchableOpacity>
            </>
          )}

          {step === 'recovery' && (
            <>
              <Text style={styles.heading}>Save your recovery codes</Text>
              <Text style={styles.description}>
                These codes are shown only once. Store them somewhere
                secure. Each code can be used only once.
              </Text>

              <View style={styles.recoveryBox}>
                {recoveryCodes.map((item, index) => (
                  <Text key={`${item}-${index}`} style={styles.recoveryCode}>
                    {item}
                  </Text>
                ))}
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.replace('/admin/dashboard')}
              >
                <Text style={styles.primaryButtonText}>
                  Continue to Admin Dashboard
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <Text style={styles.footer}>
          HireMate secure administrator access
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logo: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },
  brand: {
    fontSize: 27,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    marginTop: 5,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    color: '#64748B',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  heading: {
    fontSize: 23,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  description: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 22,
  },
  label: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 14,
    color: '#111827',
    fontSize: 15,
    backgroundColor: '#FFFFFF',
  },
  primaryButton: {
    height: 50,
    borderRadius: 10,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  textButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  linkText: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  backText: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 16,
    fontSize: 14,
  },
  secretBox: {
    backgroundColor: '#F3F4F6',
    borderRadius: 9,
    padding: 12,
    marginBottom: 8,
  },
  secretText: {
    color: '#111827',
    fontSize: 13,
    lineHeight: 20,
  },
  smallText: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
  },
  recoveryBox: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    padding: 16,
    gap: 12,
  },
  recoveryCode: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 1,
  },
  footer: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 22,
  },
});