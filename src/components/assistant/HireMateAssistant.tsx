import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname } from 'expo-router';

import { Colors, Radius, Shadows, Spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useAssistant } from '../../context/AssistantContext';
import { usePlatformSettings } from '../../context/PlatformSettingsContext';

const WORKER_SUGGESTIONS = [
  'Show jobs near me',
  'Check my applications',
  'Give me my daily briefing',
];

const EMPLOYER_SUGGESTIONS = [
  'Summarize my posted jobs',
  'Show pending applications',
  'Give me my daily briefing',
];

export function HireMateAssistant() {
  const pathname = usePathname();
  const { authenticated, suspended, role } = useAuth();
  const { jarvisEnabled } = usePlatformSettings();
  const {
    isOpen,
    orbState,
    messages,
    loading,
    isMuted,
    pendingAction,
    toggleAssistant,
    closeAssistant,
    toggleMute,
    sendMessage,
    confirmAction,
    cancelAction,
    loadBriefing,
    clearHistory,
  } = useAssistant();

  const [input, setInput] = useState('');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const isAdminPath = pathname.startsWith('/admin');
  if (!authenticated || suspended || !jarvisEnabled || isAdminPath) {
    return null;
  }

  const quickPrompts =
    role === 'employer' ? EMPLOYER_SUGGESTIONS : WORKER_SUGGESTIONS;

  const handleSend = () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    void sendMessage(text);
  };

  return (
    <>
      {/* Floating JARVIS Orb */}
      <Pressable
        style={({ pressed }) => [
          styles.orb,
          orbState === 'speaking' && styles.orbSpeaking,
          orbState === 'thinking' && styles.orbThinking,
          pressed && { transform: [{ scale: 0.94 }] },
        ]}
        onPress={toggleAssistant}
        accessibilityLabel="Open JARVIS Assistant"
      >
        <Ionicons
          name={orbState === 'speaking' ? 'volume-high' : 'sparkles'}
          size={22}
          color={Colors.light.white}
        />
      </Pressable>

      {/* JARVIS HUD Modal */}
      <Modal
        visible={isOpen}
        animationType="slide"
        transparent
        onRequestClose={closeAssistant}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}
        >
          <View style={styles.sheet}>
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.headerDot} />
                <View>
                  <Text style={styles.headerTitle}>JARVIS</Text>
                  <Text style={styles.headerSub}>
                    {role === 'employer' ? 'Employer Assistant' : 'Worker Assistant'}
                  </Text>
                </View>
              </View>
              <View style={styles.headerActions}>
                <Pressable onPress={() => void loadBriefing()} style={styles.iconBtn}>
                  <Ionicons name="newspaper-outline" size={18} color={Colors.light.text} />
                </Pressable>
                <Pressable onPress={toggleMute} style={styles.iconBtn}>
                  <Ionicons
                    name={isMuted ? 'volume-mute-outline' : 'volume-high-outline'}
                    size={18}
                    color={Colors.light.text}
                  />
                </Pressable>
                <Pressable onPress={() => void clearHistory()} style={styles.iconBtn}>
                  <Ionicons name="trash-outline" size={18} color={Colors.light.textSecondary} />
                </Pressable>
                <Pressable onPress={closeAssistant} style={styles.iconBtn}>
                  <Ionicons name="close" size={22} color={Colors.light.text} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              ref={scrollRef}
              style={styles.messagesList}
              contentContainerStyle={styles.messagesContent}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.map((msg) => (
                <View
                  key={msg.id}
                  style={[
                    styles.bubble,
                    msg.role === 'user' ? styles.userBubble : styles.botBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      msg.role === 'user' && styles.userBubbleText,
                    ]}
                  >
                    {msg.content}
                  </Text>
                  {msg.suggestedQueries?.length ? (
                    <View style={styles.chipsWrap}>
                      {msg.suggestedQueries.slice(0, 3).map((q) => (
                        <Pressable
                          key={q}
                          style={styles.chip}
                          onPress={() => void sendMessage(q)}
                        >
                          <Text style={styles.chipText}>{q}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              ))}

              {loading ? (
                <View style={styles.thinkingRow}>
                  <ActivityIndicator size="small" color={Colors.light.primary} />
                  <Text style={styles.thinkingText}>JARVIS is thinking...</Text>
                </View>
              ) : null}
            </ScrollView>

            {pendingAction ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>{pendingAction.text}</Text>
                <View style={styles.confirmBtns}>
                  <Pressable style={styles.confirmBtn} onPress={() => void confirmAction()}>
                    <Text style={styles.confirmBtnText}>Confirm</Text>
                  </Pressable>
                  <Pressable style={styles.cancelBtn} onPress={cancelAction}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {messages.length <= 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickRow}
              >
                {quickPrompts.map((p) => (
                  <Pressable
                    key={p}
                    style={styles.chip}
                    onPress={() => void sendMessage(p)}
                  >
                    <Text style={styles.chipText}>{p}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={input}
                onChangeText={setInput}
                placeholder="Ask JARVIS anything..."
                placeholderTextColor={Colors.light.textMuted}
                onSubmitEditing={handleSend}
                returnKeyType="send"
              />
              <Pressable
                style={[styles.sendBtn, (!input.trim() || loading) && { opacity: 0.5 }]}
                onPress={handleSend}
                disabled={!input.trim() || loading}
              >
                <Ionicons name="send" size={18} color={Colors.light.white} />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
    right: 18,
    bottom: 78,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    ...Shadows.lift,
  },
  orbThinking: { backgroundColor: Colors.light.warning },
  orbSpeaking: { backgroundColor: Colors.light.success },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    height: '78%',
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.primary,
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: Colors.light.text },
  headerSub: { fontSize: 11, color: Colors.light.textSecondary },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 6 },
  messagesList: { flex: 1 },
  messagesContent: { padding: Spacing.four, gap: 10 },
  bubble: {
    maxWidth: '85%',
    padding: 12,
    borderRadius: Radius.lg,
    gap: 8,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.light.primary,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.light.surfaceSecondary,
  },
  bubbleText: { fontSize: 14, color: Colors.light.text, lineHeight: 20 },
  userBubbleText: { color: Colors.light.white },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  quickRow: { paddingHorizontal: Spacing.four, paddingVertical: 6, gap: 8 },
  chip: {
    backgroundColor: Colors.light.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.light.primary },
  thinkingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  thinkingText: { fontSize: 13, color: Colors.light.textSecondary },
  confirmBox: {
    marginHorizontal: Spacing.four,
    marginBottom: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.light.warningLight,
    borderWidth: 1,
    borderColor: Colors.light.warning,
    gap: 8,
  },
  confirmText: { fontSize: 13, fontWeight: '600', color: Colors.light.text },
  confirmBtns: { flexDirection: 'row', gap: 10 },
  confirmBtn: {
    flex: 1,
    backgroundColor: Colors.light.primary,
    paddingVertical: 9,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  confirmBtnText: { color: Colors.light.white, fontWeight: '700', fontSize: 13 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    paddingVertical: 9,
    borderRadius: Radius.md,
    alignItems: 'center',
    backgroundColor: Colors.light.surface,
  },
  cancelBtnText: { color: Colors.light.text, fontWeight: '600', fontSize: 13 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.four,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radius.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
