
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type EmployerProfileData = {
  _id?: string;
  companyName?: string;
  email?: string;
  contactName?: string;
  phone?: string;
  industry?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  website?: string;
  companySize?: string;
  about?: string;
  status?: string;
  verified?: boolean;
  verificationStatus?: string;
};

type ProfileResponse = {
  employer?: EmployerProfileData;
  profile?: EmployerProfileData;
};

export default function EmployerProfile() {
  const router = useRouter();
  const { session } = useAuth();

  const [profile, setProfile] = useState<EmployerProfileData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [industry, setIndustry] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [website, setWebsite] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [about, setAbout] = useState('');

  const loadProfile = useCallback(async () => {
    if (!session || session.role !== 'employer') {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.get<ProfileResponse>(
        '/employer/profile',
        session.token,
      );

      const data = response.employer ?? response.profile ?? {};

      setProfile(data);
      setCompanyName(data.companyName ?? '');
      setContactName(data.contactName ?? '');
      setPhone(data.phone ?? '');
      setIndustry(data.industry ?? '');
      setAddress(data.address ?? '');
      setCity(data.city ?? '');
      setState(data.state ?? '');
      setPincode(data.pincode ?? '');
      setWebsite(data.website ?? '');
      setCompanySize(data.companySize ?? '');
      setAbout(data.about ?? '');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your employer profile.',
      );
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function saveProfile() {
    if (!session || session.role !== 'employer') {
      router.replace('/employer/login');
      return;
    }

    if (!companyName.trim()) {
      setError('Company name is required.');
      return;
    }

    if (pincode.trim() && !/^\d{6}$/.test(pincode.trim())) {
      setError('Enter a valid 6-digit PIN code.');
      return;
    }

    if (phone.trim() && !/^[+\d\s()-]{8,18}$/.test(phone.trim())) {
      setError('Enter a valid contact number.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await api.put(
        '/employer/profile',
        {
          companyName: companyName.trim(),
          contactName: contactName.trim(),
          phone: phone.trim(),
          industry: industry.trim(),
          address: address.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          website: website.trim(),
          companySize: companySize.trim(),
          about: about.trim(),
        },
        session.token,
      );

      Alert.alert('Profile updated', 'Your company profile has been saved.');
      await loadProfile();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save your profile.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.muted}>Loading employer profile...</Text>
      </SafeAreaView>
    );
  }

  if (!session || session.role !== 'employer') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.heading}>Employer login required</Text>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/employer/login')}
        >
          <Text style={styles.primaryButtonText}>Employer Login</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HireMate</Text>
            <Text style={styles.muted}>Employer workspace</Text>
          </View>

          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/employer/dashboard')}
          >
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Company Profile</Text>
        <Text style={styles.description}>
          Keep your company information up to date.
        </Text>

        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Account status</Text>
            <Text style={styles.statusValue}>
              {profile.status
                ? profile.status.replace(/_/g, ' ').toUpperCase()
                : 'Not specified'}
            </Text>
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Verification</Text>
            <Text style={styles.statusValue}>
              {profile.verificationStatus
                ? profile.verificationStatus.replace(/_/g, ' ').toUpperCase()
                : profile.verified
                  ? 'VERIFIED'
                  : 'NOT VERIFIED'}
            </Text>
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Registered email</Text>
            <Text style={styles.emailValue}>
              {profile.email || 'Not available'}
            </Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Company Information</Text>

          <Field
            label="Company name *"
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Company name"
          />

          <Field
            label="Industry"
            value={industry}
            onChangeText={setIndustry}
            placeholder="e.g. Construction, Retail"
          />

          <Field
            label="Company size"
            value={companySize}
            onChangeText={setCompanySize}
            placeholder="e.g. 1-10 employees"
          />

          <Field
            label="Website"
            value={website}
            onChangeText={setWebsite}
            placeholder="https://example.com"
            keyboardType="url"
          />

          <Field
            label="About company"
            value={about}
            onChangeText={setAbout}
            placeholder="Tell workers about your company..."
            multiline
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>

          <Field
            label="Contact person"
            value={contactName}
            onChangeText={setContactName}
            placeholder="Contact person's name"
          />

          <Field
            label="Contact number"
            value={phone}
            onChangeText={setPhone}
            placeholder="Mobile number"
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Company Address</Text>

          <Field
            label="Address"
            value={address}
            onChangeText={setAddress}
            placeholder="Street or building address"
            multiline
          />

          <Field
            label="City"
            value={city}
            onChangeText={setCity}
            placeholder="City"
          />

          <Field
            label="State"
            value={state}
            onChangeText={setState}
            placeholder="State"
          />

          <Field
            label="PIN code"
            value={pincode}
            onChangeText={setPincode}
            placeholder="6-digit PIN code"
            keyboardType="number-pad"
            maxLength={6}
          />
        </View>

        <Pressable
          style={[styles.primaryButton, saving && styles.disabledButton]}
          onPress={() => void saveProfile()}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Save Changes</Text>
          )}
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => void loadProfile()}
        >
          <Text style={styles.secondaryButtonText}>Reload Profile</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad' | 'url';
  multiline?: boolean;
  maxLength?: number;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.light.textMuted}
        keyboardType={keyboardType ?? 'default'}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        maxLength={maxLength}
        autoCapitalize={keyboardType === 'url' ? 'none' : 'sentences'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  brand: {
    color: Colors.light.primary,
    fontSize: 25,
    fontWeight: '800',
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
  backButton: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.full,
  },
  backText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  heading: {
    color: Colors.light.text,
    fontSize: 27,
    fontWeight: '800',
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    marginTop: 7,
    marginBottom: 20,
  },
  statusCard: {
    backgroundColor: Colors.light.primaryLight,
    borderRadius: Radius.lg,
    padding: 15,
    marginBottom: 18,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 5,
  },
  statusLabel: {
    color: Colors.light.textSecondary,
    fontSize: 12,
  },
  statusValue: {
    color: Colors.light.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  emailValue: {
    color: Colors.light.text,
    fontSize: 11,
    fontWeight: '600',
  },
  section: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.lg,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 18,
  },
  field: {
    marginBottom: 15,
  },
  label: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
    fontSize: 13,
  },
  multilineInput: {
    minHeight: 90,
    paddingTop: 12,
  },
  errorCard: {
    padding: 13,
    backgroundColor: Colors.light.dangerLight,
    borderRadius: Radius.md,
    marginBottom: 16,
  },
  errorText: {
    color: Colors.light.danger,
    fontSize: 12,
  },
  primaryButton: {
    minHeight: 50,
    backgroundColor: Colors.light.primary,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  secondaryButtonText: {
    color: Colors.light.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
