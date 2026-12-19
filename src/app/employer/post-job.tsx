
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

type Category = {
  name: string;
  slug: string;
};

type Place = {
  label: string;
  short: string;
  lat: number;
  lng: number;
  city?: string;
  state?: string;
  postalCode?: string;
};

const PAY_UNITS = [
  { label: 'Hourly', value: 'hour' },
  { label: 'Daily', value: 'day' },
  { label: 'Weekly', value: 'week' },
  { label: 'Monthly', value: 'month' },
] as const;

const PAYMENT_METHODS = ['Cash', 'UPI', 'After Work'];

const JOB_TYPES = [
  { label: 'One day', value: 'one_day' },
  { label: 'Multi-day', value: 'multi_day' },
  { label: 'Part time', value: 'part_time' },
  { label: 'Full time', value: 'full_time' },
  { label: 'Contract', value: 'contract' },
];

export default function EmployerPostJob() {
  const router = useRouter();
  const { session } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState('');
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [skills, setSkills] = useState('');
  const [experience, setExperience] = useState('');
  const [summary, setSummary] = useState('');
  const [workInstructions, setWorkInstructions] = useState('');

  const [vacancies, setVacancies] = useState('1');
  const [salary, setSalary] = useState('');
  const [salaryUnit, setSalaryUnit] =
    useState<'hour' | 'day' | 'week' | 'month'>('day');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentDetails, setPaymentDetails] = useState('');

  const [jobType, setJobType] = useState('one_day');
  const [duration, setDuration] = useState('');
  const [urgent, setUrgent] = useState(false);

  const [contactInfo, setContactInfo] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session?.role === 'employer') {
      const user = session.user as { companyName?: string };
      setCompanyName(user.companyName ?? '');
    }
  }, [session]);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const response = await api.get<{ categories: Category[] }>(
          '/public/job-categories',
        );

        if (!active) return;

        const list = Array.isArray(response.categories)
          ? response.categories
          : [];

        setCategories(list);

        if (list.length > 0) {
          setCategory(list[0].name);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? `Could not load job categories: ${err.message}`
              : 'Could not load job categories.',
          );
        }
      } finally {
        if (active) setCategoriesLoading(false);
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, []);

  async function searchLocations() {
    const query = locationQuery.trim();

    if (query.length < 3) {
      setError('Enter at least 3 characters to search for a location.');
      return;
    }

    setError('');
    setSearchingPlaces(true);
    setPlaces([]);

    try {
      const response = await api.get<{ results: Place[] }>(
        `/location/search?q=${encodeURIComponent(query)}`,
        session?.token,
      );

      setPlaces(Array.isArray(response.results) ? response.results : []);

      if (!response.results?.length) {
        setError('No matching locations found. Try a nearby landmark or address.');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Location search failed.',
      );
    } finally {
      setSearchingPlaces(false);
    }
  }

  async function submitJob() {
    if (!session || session.role !== 'employer') {
      router.replace('/employer/login');
      return;
    }

    const phone = contactInfo.replace(/\D/g, '');
    const wage = Number(salary);
    const workerCount = Number(vacancies);

    if (!jobTitle.trim()) {
      setError('Enter a job title.');
      return;
    }

    if (!category) {
      setError('Select a job category.');
      return;
    }

    if (!companyName.trim()) {
      setError('Enter the hiring company or contractor name.');
      return;
    }

    if (!selectedPlace) {
      setError('Search and select the exact work location.');
      return;
    }

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit on-site contact number.');
      return;
    }

    if (!Number.isFinite(wage) || wage <= 0) {
      setError('Enter a valid pay amount.');
      return;
    }

    if (
      !Number.isInteger(workerCount) ||
      workerCount < 1 ||
      workerCount > 500
    ) {
      setError('Workers required must be between 1 and 500.');
      return;
    }

    if (summary.length > 3000 || workInstructions.length > 1500) {
      setError('Please shorten the job description or work instructions.');
      return;
    }

    setError('');
    setSubmitting(true);

    const today = new Date();
    const startDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');

    try {
      await api.post(
        '/jobs',
        {
          jobTitle: jobTitle.trim(),
          companyName: companyName.trim(),
          location: selectedPlace.label,
          latitude: selectedPlace.lat,
          longitude: selectedPlace.lng,
          city: selectedPlace.city ?? '',
          state: selectedPlace.state ?? '',
          postalCode: selectedPlace.postalCode ?? '',
          salary: wage,
          salaryUnit,
          skills: skills.trim() || category,
          category,
          experience: experience.trim(),
          paymentMethod,
          paymentDetails: paymentDetails.trim(),
          duration: duration.trim(),
          workInstructions: workInstructions.trim(),
          isUrgent: urgent,
          vacancies: workerCount,
          jobType,
          startDate,
          contactInfo: `+91${phone}`,
        },
        session.token,
      );

      Alert.alert(
        'Job submitted',
        'Your job has been submitted successfully.',
        [
          {
            text: 'View My Jobs',
            onPress: () => router.replace('/employer/my-jobs'),
          },
        ],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to post the job. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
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

        <Text style={styles.heading}>Post a Job</Text>
        <Text style={styles.description}>
          Add the work details so suitable workers can find your job.
        </Text>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Section title="1. Job Information">
          <Field
            label="Job title *"
            value={jobTitle}
            onChangeText={setJobTitle}
            placeholder="e.g. Construction Helper Required"
          />

          <Text style={styles.label}>Job category *</Text>

          {categoriesLoading ? (
            <ActivityIndicator color={Colors.light.primary} />
          ) : categories.length === 0 ? (
            <Text style={styles.muted}>
              No active categories are available. Please contact the administrator.
            </Text>
          ) : (
            <View style={styles.chipContainer}>
              {categories.map((item) => (
                <Chip
                  key={item.slug}
                  label={item.name}
                  selected={category === item.name}
                  onPress={() => setCategory(item.name)}
                />
              ))}
            </View>
          )}

          <Field
            label="Company / contractor name *"
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Company name"
          />

          <Field
            label="Required skills"
            value={skills}
            onChangeText={setSkills}
            placeholder="e.g. Loading, construction, cleaning"
          />

          <Field
            label="Experience required"
            value={experience}
            onChangeText={setExperience}
            placeholder="e.g. Fresher or 1 year"
          />

          <Field
            label="Job description"
            value={summary}
            onChangeText={setSummary}
            placeholder="Describe the work..."
            multiline
          />

          <Text style={styles.label}>Job type</Text>
          <View style={styles.chipContainer}>
            {JOB_TYPES.map((item) => (
              <Chip
                key={item.value}
                label={item.label}
                selected={jobType === item.value}
                onPress={() => setJobType(item.value)}
              />
            ))}
          </View>

          <Field
            label="Duration"
            value={duration}
            onChangeText={setDuration}
            placeholder="e.g. 3 days or 2 months"
          />
        </Section>

        <Section title="2. Workers and Payment">
          <Field
            label="Number of workers required *"
            value={vacancies}
            onChangeText={setVacancies}
            placeholder="1"
            keyboardType="number-pad"
          />

          <Field
            label="Pay amount per worker *"
            value={salary}
            onChangeText={setSalary}
            placeholder="e.g. 700"
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Payment period</Text>
          <View style={styles.chipContainer}>
            {PAY_UNITS.map((item) => (
              <Chip
                key={item.value}
                label={item.label}
                selected={salaryUnit === item.value}
                onPress={() => setSalaryUnit(item.value)}
              />
            ))}
          </View>

          <Text style={styles.label}>Payment method</Text>
          <View style={styles.chipContainer}>
            {PAYMENT_METHODS.map((item) => (
              <Chip
                key={item}
                label={item}
                selected={paymentMethod === item}
                onPress={() => setPaymentMethod(item)}
              />
            ))}
          </View>

          <Field
            label="Additional payment details"
            value={paymentDetails}
            onChangeText={setPaymentDetails}
            placeholder="e.g. Payment at the end of each day"
          />
        </Section>

        <Section title="3. Work Location">
          <Field
            label="Search work address or landmark *"
            value={locationQuery}
            onChangeText={(value) => {
              setLocationQuery(value);
              setSelectedPlace(null);
              setPlaces([]);
            }}
            placeholder="Enter address, area or landmark"
          />

          <Pressable
            style={styles.secondaryButton}
            onPress={() => void searchLocations()}
            disabled={searchingPlaces}
          >
            {searchingPlaces ? (
              <ActivityIndicator color={Colors.light.primary} />
            ) : (
              <Text style={styles.secondaryButtonText}>
                Search Locations
              </Text>
            )}
          </Pressable>

          {places.map((place, index) => (
            <Pressable
              key={`${place.lat}-${place.lng}-${index}`}
              style={[
                styles.placeOption,
                selectedPlace?.lat === place.lat &&
                  selectedPlace?.lng === place.lng &&
                  styles.selectedPlace,
              ]}
              onPress={() => {
                setSelectedPlace(place);
                setLocationQuery(place.label);
                setPlaces([]);
              }}
            >
              <Text style={styles.placeTitle}>{place.short || place.label}</Text>
              <Text style={styles.placeDescription}>{place.label}</Text>
            </Pressable>
          ))}

          {selectedPlace ? (
            <View style={styles.selectedLocation}>
              <Text style={styles.selectedLocationTitle}>
                <Text style={{ fontWeight: '800' }}>Selected location</Text>
              </Text>
              <Text style={styles.selectedLocationText}>
                {selectedPlace.label}
              </Text>
              <Text style={styles.coordinateText}>
                {selectedPlace.lat.toFixed(5)}, {selectedPlace.lng.toFixed(5)}
              </Text>
            </View>
          ) : null}
        </Section>

        <Section title="4. Contact and Instructions">
          <Field
            label="On-site contact number *"
            value={contactInfo}
            onChangeText={setContactInfo}
            placeholder="10-digit mobile number"
            keyboardType="phone-pad"
            maxLength={10}
          />

          <Field
            label="Work instructions"
            value={workInstructions}
            onChangeText={setWorkInstructions}
            placeholder="Entry instructions, reporting details..."
            multiline
          />

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Urgent job</Text>
              <Text style={styles.muted}>
                Mark this job as urgent.
              </Text>
            </View>
            <Switch
              value={urgent}
              onValueChange={setUrgent}
              trackColor={{
                false: Colors.light.border,
                true: Colors.light.primary,
              }}
            />
          </View>
        </Section>

        <Pressable
          style={[
            styles.primaryButton,
            (submitting || categoriesLoading || categories.length === 0) &&
              styles.disabledButton,
          ]}
          onPress={() => void submitJob()}
          disabled={submitting || categoriesLoading || categories.length === 0}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Submit Job</Text>
          )}
        </Pressable>

        <Text style={styles.footer}>
          Please review all job details before submitting.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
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
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad' | 'phone-pad';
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
      />
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.activeChip]}
    >
      <Text style={[styles.chipText, selected && styles.activeChipText]}>
        {label}
      </Text>
    </Pressable>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: Colors.light.surface,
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
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 20,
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
    minHeight: 95,
    paddingTop: 12,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.full,
    backgroundColor: Colors.light.background,
  },
  activeChip: {
    backgroundColor: Colors.light.primaryLight,
    borderColor: Colors.light.primary,
  },
  chipText: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  activeChipText: {
    color: Colors.light.primary,
  },
  secondaryButton: {
    minHeight: 43,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: Colors.light.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  placeOption: {
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    marginBottom: 8,
  },
  selectedPlace: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primaryLight,
  },
  placeTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
  },
  placeDescription: {
    color: Colors.light.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  selectedLocation: {
    padding: 13,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.successLight,
    marginTop: 5,
  },
  selectedLocationTitle: {
    color: Colors.light.success,
    fontSize: 12,
  },
  selectedLocationText: {
    color: Colors.light.text,
    fontSize: 12,
    marginTop: 5,
  },
  coordinateText: {
    color: Colors.light.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  switchTitle: {
    color: Colors.light.text,
    fontSize: 13,
    fontWeight: '700',
  },
  errorCard: {
    padding: 13,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.dangerLight,
    marginBottom: 15,
  },
  errorText: {
    color: Colors.light.danger,
    fontSize: 12,
    lineHeight: 18,
  },
  primaryButton: {
    minHeight: 51,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  footer: {
    color: Colors.light.textMuted,
    textAlign: 'center',
    fontSize: 11,
    marginTop: 18,
  },
});
