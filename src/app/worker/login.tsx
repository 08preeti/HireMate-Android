
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';

import { useRouter } from 'expo-router';
import { Colors } from '../../constants/theme';
import { workerAuth } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';

export default function WorkerLoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');

  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const colors = Colors.light;

  const normalizedPhone = phone.replace(/[\s-]/g, '');

  const handleSendOtp = async () => {
    if (!/^\+?\d{10,15}$/.test(normalizedPhone)) {
      Alert.alert(
        'Invalid phone number',
        'Please enter a valid phone number with country code if required.',
      );
      return;
    }

    try {
      setSendingOtp(true);

      const response = await workerAuth.sendOtp(normalizedPhone);

      setOtpSent(true);

      Alert.alert(
        'OTP requested',
        response.message || 'Please check your phone for the OTP.',
      );
    } catch (error) {
      Alert.alert(
        'Unable to send OTP',
        error instanceof Error
          ? error.message
          : 'Please try again.',
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!/^\d{6}$/.test(otp)) {
      Alert.alert(
        'Invalid OTP',
        'Please enter the six-digit OTP.',
      );
      return;
    }

    if (name.trim() && name.trim().length < 2) {
      Alert.alert(
        'Invalid name',
        'Your name must contain at least two characters.',
      );
      return;
    }

    try {
      setVerifying(true);

      const response = await workerAuth.verifyOtp({
        phone: normalizedPhone,
        otp,
        ...(name.trim() ? { name: name.trim() } : {}),
      });

      await login({
        role: 'worker',
        token: response.token,
        user: response.worker,
      });

      router.replace('/worker/dashboard');
    } catch (error) {
      Alert.alert(
        'Verification failed',
        error instanceof Error
          ? error.message
          : 'Unable to verify OTP. Please try again.',
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={styles.keyboard}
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
            <Text style={styles.backText}>‹  Back</Text>
          </Pressable>

          <View style={styles.brand}>
            <Text style={styles.brandText}>
              Hire<Text style={styles.brandAccent}>Mate</Text>
            </Text>
            <Text style={styles.tagline}>
              Your next opportunity starts here.
            </Text>
          </View>

          <View style={styles.heading}>
            <Text style={styles.title}>Worker Login</Text>
            <Text style={styles.subtitle}>
              Enter your phone number to access your
              HireMate account.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Phone Number</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter phone number"
              placeholderTextColor={colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={16}
              editable={!sendingOtp && !verifying}
            />

            {otpSent && (
              <>
                <Text style={[styles.label, styles.fieldSpacing]}>
                  OTP
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor={colors.textMuted}
                  value={otp}
                  onChangeText={(value) =>
                    setOtp(value.replace(/\D/g, '').slice(0, 6))
                  }
                  keyboardType="number-pad"
                  maxLength={6}
                  editable={!verifying}
                />

                <Text style={styles.helper}>
                  New to HireMate? Enter your name below
                  to complete registration.
                </Text>

                <Text style={[styles.label, styles.fieldSpacing]}>
                  Name (for new accounts)
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor={colors.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  maxLength={60}
                  editable={!verifying}
                />
              </>
            )}

            {!otpSent ? (
              <Pressable
                style={[
                  styles.primaryButton,
                  sendingOtp && styles.disabledButton,
                ]}
                onPress={handleSendOtp}
                disabled={sendingOtp}
              >
                {sendingOtp ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Send OTP
                  </Text>
                )}
              </Pressable>
            ) : (
              <>
                <Pressable
                  style={[
                    styles.primaryButton,
                    verifying && styles.disabledButton,
                  ]}
                  onPress={handleVerifyOtp}
                  disabled={verifying}
                >
                  {verifying ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      Verify & Continue
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  style={styles.resendButton}
                  onPress={handleSendOtp}
                  disabled={sendingOtp || verifying}
                >
                  <Text style={styles.resendText}>
                    {sendingOtp ? 'Sending...' : 'Resend OTP'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By continuing, you agree to use HireMate
              responsibly.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: 15,
    paddingBottom: 30,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
  },
  backText: {
    fontSize: 16,
    color: Colors.light.primary,
    fontWeight: '600',
  },
  brand: {
    alignItems: 'center',
    marginTop: 35,
  },
  brandText: {
    fontSize: 34,
    fontWeight: '800',
    color: Colors.light.primaryDark,
  },
  brandAccent: {
    color: Colors.light.primary,
  },
  tagline: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 5,
  },
  heading: {
    marginTop: 65,
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.light.text,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    lineHeight: 22,
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 9,
  },
  fieldSpacing: {
    marginTop: 22,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 15,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
  },
  helper: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 15,
    lineHeight: 19,
  },
  primaryButton: {
    height: 54,
    backgroundColor: Colors.light.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.65,
  },
  resendButton: {
    alignItems: 'center',
    padding: 18,
  },
  resendText: {
    color: Colors.light.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 50,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: Colors.light.textMuted,
    textAlign: 'center',
  },
});
