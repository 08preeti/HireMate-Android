import React, { useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Colors, Radius, Spacing } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';

const SLIDES = [
  {
    emoji: '🔍',
    color: '#006491',
    titleEn: 'Find Work Near You',
    titleHi: 'पास में काम खोजें',
    titleMr: 'जवळ काम शोधा',
    descEn: 'See jobs within 2km of where you are right now. New jobs added every day.',
    descHi: 'अभी आप जहाँ हैं उसके 2km के अंदर नौकरियां देखें। हर रोज़ नई नौकरियां।',
    descMr: 'तुम्ही जिथे आहात त्याच्या 2km आत नोकऱ्या पहा. रोज नवीन नोकऱ्या.',
  },
  {
    emoji: '💵',
    color: '#10B981',
    titleEn: 'Get Paid Same Day',
    titleHi: 'उसी दिन पैसे मिलें',
    titleMr: 'त्याच दिवशी पैसे मिळवा',
    descEn: 'Many jobs pay cash on the same day. Know the salary before you apply.',
    descHi: 'बहुत सी नौकरियों में उसी दिन नकद मिलता है। आवेदन से पहले वेतन जानें।',
    descMr: 'अनेक नोकऱ्यांमध्ये त्याच दिवशी रोख मिळते. अर्ज करण्यापूर्वी पगार जाणा.',
  },
  {
    emoji: '⭐',
    color: '#F59E0B',
    titleEn: 'Build Your Reputation',
    titleHi: 'अपनी पहचान बनाएं',
    titleMr: 'तुमची ओळख तयार करा',
    descEn: 'Good work earns you 5-star ratings. Higher rating = more job offers.',
    descHi: 'अच्छे काम पर 5-स्टार रेटिंग मिलती है। ज़्यादा रेटिंग = ज़्यादा नौकरी।',
    descMr: 'चांगल्या कामावर 5-स्टार रेटिंग मिळते. जास्त रेटिंग = जास्त नोकऱ्या.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { L } = useLanguage();
  const [current, setCurrent] = useState(0);

  const slide = SLIDES[current];
  const isLast = current === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      router.replace('/');
    } else {
      setCurrent((c) => c + 1);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.replace('/')}>
          <Text style={styles.skip}>{L('Skip', 'छोड़ें', 'वगळा')}</Text>
        </Pressable>
      </View>

      <View style={styles.center}>
        <View style={[styles.circle, { backgroundColor: `${slide.color}18` }]}>
          <Text style={styles.emoji}>{slide.emoji}</Text>
        </View>
        <Text style={styles.title}>{L(slide.titleEn, slide.titleHi, slide.titleMr)}</Text>
        <Text style={styles.desc}>{L(slide.descEn, slide.descHi, slide.descMr)}</Text>
      </View>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                idx === current && { backgroundColor: slide.color, width: 22 },
              ]}
            />
          ))}
        </View>

        <Pressable
          style={[styles.btn, { backgroundColor: slide.color }]}
          onPress={handleNext}
        >
          <Text style={styles.btnText}>
            {isLast
              ? L('Get Started', 'शुरू करें', 'सुरू करा')
              : L('Next', 'आगे', 'पुढे')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background, padding: Spacing.six, justifyContent: 'space-between' },
  topRow: { alignItems: 'flex-end' },
  skip: { fontSize: 15, fontWeight: '700', color: Colors.light.textSecondary },
  center: { alignItems: 'center', gap: 16, paddingHorizontal: 12 },
  circle: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 52 },
  title: { fontSize: 24, fontWeight: '800', color: Colors.light.text, textAlign: 'center' },
  desc: { fontSize: 15, color: Colors.light.textSecondary, textAlign: 'center', lineHeight: 22 },
  bottom: { gap: 20 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.light.border },
  btn: { paddingVertical: 15, borderRadius: Radius.lg, alignItems: 'center' },
  btnText: { color: Colors.light.white, fontSize: 16, fontWeight: '800' },
});
