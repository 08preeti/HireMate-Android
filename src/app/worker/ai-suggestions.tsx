import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { aiService, type AiSuggestionsResponse, type AiTipsResponse } from '../../services/aiService';

function localized(val?: string | { en?: string }): string {
  if (!val) return '';
  return typeof val === 'string' ? val : val.en ?? '';
}

export default function WorkerAiSuggestionsScreen() {
  const router = useRouter();
  const { token, worker } = useAuth();

  const [skills, setSkills] = useState(worker?.skills || '');
  const [location, setLocation] = useState(worker?.location || worker?.city || '');
  const [tipSkill, setTipSkill] = useState(worker?.skills?.split(',')[0]?.trim() || '');

  const [suggestions, setSuggestions] = useState<AiSuggestionsResponse | null>(null);
  const [tips, setTips] = useState<AiTipsResponse | null>(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [loadingTips, setLoadingTips] = useState(false);
  const [error, setError] = useState('');

  const handleGetSuggestions = async () => {
    if (!token) return;
    if (!skills.trim() || !location.trim()) {
      setError('Enter your skills and preferred location.');
      return;
    }
    setError('');
    setLoadingSuggestions(true);
    try {
      const res = await aiService.getSuggestions(token, skills.trim(), location.trim());
      setSuggestions(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch AI job suggestions.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleGetTips = async () => {
    if (!token) return;
    if (!tipSkill.trim()) {
      setError('Enter a skill or trade to get career tips.');
      return;
    }
    setError('');
    setLoadingTips(true);
    try {
      const res = await aiService.getCareerTips(token, tipSkill.trim());
      setTips(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch career tips.');
    } finally {
      setLoadingTips(false);
    }
  };

  const recommendedJobs = suggestions?.recommendedJobs || suggestions?.jobs || [];
  const suggestionTextList = Array.isArray(suggestions?.suggestions)
    ? suggestions.suggestions
    : typeof suggestions?.suggestions === 'string'
      ? [suggestions.suggestions]
      : [];
  const tipsList = Array.isArray(tips?.careerTips)
    ? tips.careerTips
    : Array.isArray(tips?.tips)
      ? tips.tips
      : typeof tips?.tips === 'string'
        ? [tips.tips]
        : [];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>AI Career & Job Suggestions</Text>
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>AI Job Recommendations</Text>
          <Text style={styles.label}>Your Skills</Text>
          <TextInput
            style={styles.input}
            value={skills}
            onChangeText={setSkills}
            placeholder="e.g. Electrician, Plumbing, Helper"
            placeholderTextColor={Colors.light.textMuted}
          />
          <Text style={styles.label}>Preferred Location</Text>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. Nashik, Pune"
            placeholderTextColor={Colors.light.textMuted}
          />
          <Pressable
            style={[styles.primaryBtn, loadingSuggestions && styles.disabled]}
            onPress={() => void handleGetSuggestions()}
            disabled={loadingSuggestions}
          >
            {loadingSuggestions ? (
              <ActivityIndicator color={Colors.light.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Get AI Job Suggestions</Text>
            )}
          </Pressable>

          {suggestions?.summary ? (
            <Text style={styles.bodyText}>{suggestions.summary}</Text>
          ) : null}
          {suggestionTextList.map((item, idx) => (
            <Text key={idx} style={styles.bulletText}>• {item}</Text>
          ))}

          {recommendedJobs.map((job) => (
            <Pressable
              key={job._id}
              style={styles.jobItem}
              onPress={() => router.push(`/worker/jobs/${job._id}` as never)}
            >
              <Text style={styles.jobTitle}>{localized(job.jobTitle) || job.title || 'Job'}</Text>
              <Text style={styles.jobMeta}>
                {job.companyName ? `${job.companyName} • ` : ''}
                {localized(job.location)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>AI Career Tips</Text>
          <Text style={styles.label}>Skill or Trade</Text>
          <TextInput
            style={styles.input}
            value={tipSkill}
            onChangeText={setTipSkill}
            placeholder="e.g. Mason, Painter, Welder"
            placeholderTextColor={Colors.light.textMuted}
          />
          <Pressable
            style={[styles.secondaryBtn, loadingTips && styles.disabled]}
            onPress={() => void handleGetTips()}
            disabled={loadingTips}
          >
            {loadingTips ? (
              <ActivityIndicator color={Colors.light.primary} />
            ) : (
              <Text style={styles.secondaryBtnText}>Get Career Tips</Text>
            )}
          </Pressable>

          {tipsList.map((tip, idx) => (
            <Text key={idx} style={styles.bulletText}>• {tip}</Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.four, gap: Spacing.four },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { fontSize: 15, fontWeight: '700', color: Colors.light.primary },
  title: { fontSize: 19, fontWeight: '800', color: Colors.light.text, flex: 1 },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  label: { fontSize: 13, fontWeight: '600', color: Colors.light.textSecondary },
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
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 13,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.6 },
  errorBox: {
    backgroundColor: Colors.light.dangerLight,
    borderWidth: 1,
    borderColor: Colors.light.danger,
    borderRadius: Radius.md,
    padding: 12,
  },
  errorText: { color: Colors.light.danger, fontSize: 13 },
  bodyText: { fontSize: 14, color: Colors.light.text, lineHeight: 20 },
  bulletText: { fontSize: 14, color: Colors.light.textSecondary, lineHeight: 20 },
  jobItem: {
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.surfaceSecondary,
    gap: 2,
  },
  jobTitle: { fontSize: 15, fontWeight: '700', color: Colors.light.text },
  jobMeta: { fontSize: 12, color: Colors.light.textSecondary },
});
