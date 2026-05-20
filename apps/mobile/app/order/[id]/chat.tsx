import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { useOrder } from '@/api/orders';
import { useOrderMessages, useSendMessage } from '@/api/messages';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import type { OrderMessage, Participant } from '@/types/domain';

function formatTime(iso: string, isHe: boolean) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(isHe ? 'he-IL' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
}

function participantLabel(
  message: OrderMessage,
  participants: Participant[] | undefined,
  meId: string | null,
  isHe: boolean,
): string {
  if (message.sender_id === meId) return isHe ? 'אתה' : 'You';
  if (!participants) return isHe ? 'משתתף' : 'Participant';
  const idx = participants.findIndex((x) => x.user_id === message.sender_id);
  if (idx >= 0) return isHe ? `משתתף ${idx + 1}` : `Participant ${idx + 1}`;
  return isHe ? 'משתתף' : 'Participant';
}

const QUICK_QUESTIONS_HE = [
  'מתי המשלוח מגיע?',
  'מה הכתובת לאיסוף?',
  'האם ניתן לשנות את המוצר?',
  'מי אחראי על האיסוף?',
  'האם ההזמנה עדיין פתוחה?',
];

const QUICK_QUESTIONS_EN = [
  'When does the delivery arrive?',
  'What\'s the pickup address?',
  'Can I change my item?',
  'Who is responsible for pickup?',
  'Is the order still open?',
];

type ProfileMenuProps = {
  visible: boolean;
  participantLabel: string;
  isHe: boolean;
  onClose: () => void;
  onOpenDm: () => void;
  onQuickQuestion: (q: string) => void;
};

function ProfileMenu({ visible, participantLabel: label, isHe, onClose, onOpenDm, onQuickQuestion }: ProfileMenuProps) {
  const questions = isHe ? QUICK_QUESTIONS_HE : QUICK_QUESTIONS_EN;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <View style={styles.menuSheet}>
          <Text style={styles.menuTitle}>{label}</Text>
          <View style={styles.menuDivider} />

          <Pressable accessibilityRole="button" style={styles.menuItem} onPress={onOpenDm}>
            <Text style={styles.menuItemText}>
              {isHe ? `פתח שיח פרטי עם ${label}` : `Open private chat with ${label}`}
            </Text>
          </Pressable>

          <View style={styles.menuDivider} />
          <Text style={styles.menuSectionLabel}>{isHe ? 'שאלות נפוצות' : 'Quick questions'}</Text>

          {questions.map((q) => (
            <Pressable
              key={q}
              accessibilityRole="button"
              style={styles.menuItem}
              onPress={() => onQuickQuestion(q)}
            >
              <Text style={styles.menuItemText}>{q}</Text>
            </Pressable>
          ))}

          <Pressable accessibilityRole="button" style={[styles.menuItem, styles.menuItemCancel]} onPress={onClose}>
            <Text style={[styles.menuItemText, { color: colors.ink3 }]}>{isHe ? 'ביטול' : 'Cancel'}</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

export default function OrderChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = typeof id === 'string' ? id : undefined;
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const me = useAuthStore((s) => s.session?.user.id ?? null);
  const pushToast = useUiStore((s) => s.pushToast);

  const order = useOrder(orderId);
  const messages = useOrderMessages(orderId);
  const send = useSendMessage(orderId);

  const [draft, setDraft] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState<{ userId: string; label: string } | null>(null);
  const listRef = useRef<FlatList<OrderMessage>>(null);

  const participants = order.data?.participants;
  const data = messages.data ?? [];
  const grouped = useMemo(() => data, [data]);

  useEffect(() => {
    if (data.length === 0) return;
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }, [data.length]);

  const sending = send.isPending;
  const canSend = draft.trim().length > 0 && !sending && !!orderId;

  async function handleSend(body?: string) {
    const text = body ?? draft;
    if (!text.trim() || !orderId) return;
    if (!body) setDraft('');
    try {
      await send.mutateAsync(text);
    } catch (e) {
      if (!body) setDraft(text);
      const msg = e instanceof Error ? e.message : 'send_failed';
      pushToast(
        msg === 'too_long'
          ? isHe ? 'הודעה ארוכה מדי' : 'Message too long'
          : isHe ? 'שליחת ההודעה נכשלה' : 'Failed to send message',
        'error',
      );
    }
  }

  const handleLongPress = (message: OrderMessage) => {
    if (message.sender_id === me) return;
    const idx = participants?.findIndex((x) => x.user_id === message.sender_id) ?? -1;
    const label = isHe
      ? idx >= 0 ? `משתתף ${idx + 1}` : 'משתתף'
      : idx >= 0 ? `Participant ${idx + 1}` : 'Participant';
    setSelectedParticipant({ userId: message.sender_id, label });
  };

  const handleOpenDm = () => {
    if (!selectedParticipant || !orderId) { setSelectedParticipant(null); return; }
    setSelectedParticipant(null);
    router.push(`/order/${orderId}/dm/${selectedParticipant.userId}` as never);
  };

  const handleQuickQuestion = async (q: string) => {
    setSelectedParticipant(null);
    await handleSend(q);
  };

  const headerTitle = order.data?.order.product_title ?? (isHe ? 'צ׳אט קבוצתי' : 'Group chat');

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      <View style={styles.header}>
        <BackBtn />
        <View style={{ flex: 1, paddingHorizontal: 12 }}>
          <Text style={styles.headerKicker}>{isHe ? 'צ׳אט קבוצתי' : 'GROUP CHAT'}</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>{headerTitle}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        {messages.isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : grouped.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{isHe ? 'אין הודעות עדיין' : 'No messages yet'}</Text>
            <Text style={styles.emptyBody}>
              {isHe
                ? 'שלח הודעה ראשונה לתאם איסוף, לשאול שאלה או פשוט להגיד היי.'
                : 'Send the first message to coordinate pickup, ask a question, or just say hi.'}
            </Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={grouped}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            renderItem={({ item }) => {
              const mine = item.sender_id === me;
              const label = participantLabel(item, participants, me, isHe);
              return (
                <Pressable
                  onLongPress={() => handleLongPress(item)}
                  delayLongPress={400}
                  style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}
                >
                  {!mine ? (
                    <Pressable
                      onLongPress={() => handleLongPress(item)}
                      delayLongPress={400}
                      style={styles.avatarBubble}
                    >
                      <Text style={styles.avatarBubbleText}>{label.slice(0, 1).toUpperCase()}</Text>
                    </Pressable>
                  ) : null}
                  <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                    {!mine && (
                      <Text style={styles.author}>{label}</Text>
                    )}
                    <Text style={[styles.body, mine && styles.bodyMine]}>{item.body}</Text>
                    <Text style={[styles.time, mine && styles.timeMine]}>
                      {formatTime(item.created_at, isHe)}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        )}

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={isHe ? 'כתוב הודעה לשכנים…' : 'Message your neighbours…'}
              placeholderTextColor={colors.mauve}
              style={styles.input}
              multiline
              maxLength={1000}
              editable={!sending}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleSend()}
              disabled={!canSend}
              style={({ pressed }) => [
                styles.sendBtn,
                !canSend && styles.sendBtnDisabled,
                pressed && canSend && { opacity: 0.92 },
              ]}
            >
              <Text style={styles.sendBtnText}>
                {sending ? '…' : isHe ? 'שלח' : 'Send'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ProfileMenu
        visible={!!selectedParticipant}
        participantLabel={selectedParticipant?.label ?? ''}
        isHe={isHe}
        onClose={() => setSelectedParticipant(null)}
        onOpenDm={handleOpenDm}
        onQuickQuestion={(q) => void handleQuickQuestion(q)}
      />
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  headerKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.primary,
  },
  headerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
    marginTop: 2,
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 8 },
  emptyTitle: { fontFamily: fontFamily.display, fontSize: 22, color: colors.ink, textAlign: 'center' },
  emptyBody: { fontFamily: fontFamily.body, fontSize: 14, color: colors.ink3, textAlign: 'center', lineHeight: 21 },
  list: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 18, gap: 6 },
  row: { flexDirection: 'row', marginVertical: 2, alignItems: 'flex-end', gap: 6 },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  avatarBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarBubbleText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primaryInk,
  },
  bubble: {
    maxWidth: '72%',
    borderRadius: radii.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 2,
  },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.bgPaper, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.line },
  author: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: colors.ink3 },
  body: { fontFamily: fontFamily.body, fontSize: 14, color: colors.ink, lineHeight: 19 },
  bodyMine: { color: colors.primaryInk },
  time: { fontFamily: fontFamily.body, fontSize: 10, color: colors.mauve, alignSelf: 'flex-end', marginTop: 2 },
  timeMine: { color: 'rgba(251,245,234,0.75)' },
  composerWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bgPage,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.bgPaper,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink,
  },
  sendBtn: {
    minHeight: 44,
    minWidth: 64,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  sendBtnDisabled: { backgroundColor: colors.line2 },
  sendBtnText: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: colors.primaryInk },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    backgroundColor: colors.bgPaper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 2,
  },
  menuTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
    textAlign: 'center',
    paddingVertical: 12,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 4,
  },
  menuSectionLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
    color: colors.mauve,
    textTransform: 'uppercase',
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  menuItem: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  menuItemCancel: {
    marginTop: 8,
    backgroundColor: colors.bgSoft,
    alignItems: 'center',
  },
  menuItemText: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 15,
    color: colors.ink,
  },
});
