import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../../constants/theme';
import { usePlatformSettings } from '../../context/PlatformSettingsContext';

const FAQS = [
  {
    q: 'How do I get verified as a worker?',
    a: 'Complete your profile details, upload a valid government ID in the Verification section, and tap Submit for Verification.',
  },
  {
    q: 'How does the work lifecycle work?',
    a: 'Once an employer accepts your application, confirm the offer, update your status to On the Way / Arrived, and request completion when finished.',
  },
  {
    q: 'When is my live location shared?',
    a: 'Your GPS is only shared when you explicitly enable Live Location Sharing for a confirmed or active job, and you can stop sharing anytime.',
  },
  {
    q: 'How do I report an unsafe or fake job?',
    a: 'Open the job details screen or go to Reports & Safety to file a report with evidence.',
  },
];

export default function WorkerHelpScreen() {
  const router = useRouter();
  const { supportEmail, platformName } = usePlatformSettings();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </Pressable>
          <Text style={styles.title}>Help & Support</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Contact {platformName} Support</Text>
          <Text style={styles.helper}>
            Need help with an application, payment dispute, or verification? Reach out to our support team.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void Linking.openURL(`mailto:${supportEmail}`)}
          >
            <Text style={styles.primaryBtnText}>Email {supportEmail}</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
          {FAQS.map((item, idx) => (
            <View key={idx} style={styles.faqItem}>
              <Text style={styles.faqQ}>{item.q}</Text>
              <Text style={styles.faqA}>{item.a}</Text>
            </View>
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
  title: { fontSize: 20, fontWeight: '800', color: Colors.light.text },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.four,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.light.text },
  helper: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
  primaryBtn: {
    backgroundColor: Colors.light.primary,
    paddingVertical: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 14 },
  faqItem: {
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
    paddingTop: 10,
    gap: 4,
  },
  faqQ: { fontSize: 14, fontWeight: '700', color: Colors.light.text },
  faqA: { fontSize: 13, color: Colors.light.textSecondary, lineHeight: 19 },
});
