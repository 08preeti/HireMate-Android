import React, { useCallback, useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../../../constants/theme';
import { useAuth } from '../../../../context/AuthContext';
import { jobService } from '../../../../services/jobService';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function EmployerEditJobScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const jobId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [skills, setSkills] = useState('');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [vacancies, setVacancies] = useState('1');
  const [summary, setSummary] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);

  const loadJob = useCallback(async () => {
    if (!token || !jobId) {
      setLoading(false);
      return;
    }
    try {
      const res = await jobService.getMyJob(token, jobId);
      const job = res.job ?? res;
      setJobTitle(localized(job.jobTitle) || job.title || '');
      setSkills(localized(job.skills));
      setLocation(localized(job.location));
      setSalary(job.salary != null ? String(job.salary) : '');
      setVacancies(job.vacancies != null ? String(job.vacancies) : '1');
      setSummary(localized(job.summary) || localized(job.description));
      setIsUrgent(Boolean(job.isUrgent));
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Unable to load job.');
    } finally {
      setLoading(false);
    }
  }, [token, jobId]);

  useEffect(() => {
    void loadJob();
  }, [loadJob]);

  const handleSave = async () => {
    if (!token || !jobId) return;
    if (!jobTitle.trim() || !location.trim() || !skills.trim()) {
      Alert.alert('Missing Fields', 'Title, skills, and location are required.');
      return;
    }
    setSaving(true);
    try {
      await jobService.updateJob(token, jobId, {
        jobTitle: jobTitle.trim(),
        skills: skills.trim(),
        location: location.trim(),
        salary: salary.trim() ? Number(salary) || salary.trim() : undefined,
        vacancies: Math.max(1, Number(vacancies) || 1),
        summary: summary.trim(),
        isUrgent,
      });
      Alert.alert('Saved', 'Job updated successfully.');
      router.back();
    } catch (err) {
      Alert.alert('Update Failed', err instanceof Error ? err.message : 'Could not update job.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Edit Job</Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.label}>Job Title</Text>
            <TextInput style={styles.input} value={jobTitle} onChangeText={setJobTitle} />

            <Text style={styles.label}>Required Skills</Text>
            <TextInput style={styles.input} value={skills} onChangeText={setSkills} />

            <Text style={styles.label}>Location</Text>
            <TextInput style={styles.input} value={location} onChangeText={setLocation} />

            <Text style={styles.label}>Salary (₹)</Text>
            <TextInput style={styles.input} value={salary} onChangeText={setSalary} keyboardType="numeric" />

            <Text style={styles.label}>Vacancies</Text>
            <TextInput style={styles.input} value={vacancies} onChangeText={setVacancies} keyboardType="numeric" />

            <Text style={styles.label}>Summary / Work Details</Text>
            <TextInput
              style={[styles.input, { minHeight: 90 }]}
              value={summary}
              onChangeText={setSummary}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.switchRow}>
              <Text style={styles.label}>Mark as Urgent</Text>
              <Switch
                value={isUrgent}
                onValueChange={setIsUrgent}
                trackColor={{ true: Colors.light.primary, false: Colors.light.border }}
              />
            </View>

            <Pressable
              style={[styles.primaryBtn, saving && { opacity: 0.6 }]}
              onPress={() => void handleSave()}
              disabled={saving}
            >
              <Text style={styles.primaryBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  center: { padding: Spacing.seven, alignItems: 'center' },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  label: { fontSize: 13, fontWeight: '700', color: Colors.light.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 15 },
});
