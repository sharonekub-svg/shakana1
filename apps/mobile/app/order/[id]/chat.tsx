import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import Svg, { Path, Circle } from 'react-native-svg';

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

function PlusIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.ink3} strokeWidth={2.2} strokeLinecap="round">
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

function SendIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke={colors.primaryInk} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function MoreIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="5" cy="12" r="1.5" fill={colors.ink3} />
      <Circle cx="12" cy="12" r="1.5" fill={colors.ink3} />
      <Circle cx="19" cy="12" r="1.5" fill={colors.ink3} />
    </Svg>
  );
}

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
            <Pressable key={q} accessibilityRole="button" style={styles.menuItem} onPress={() => onQuickQuestion(q)}>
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

function AvatarStack({ count }: { count: number }) {
  const shown = Math.min(count, 4);
  return (
    <View style={styles.avatarStack}>
      {Array.from({ length: shown }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.avatarStackCircle,
            { marginLeft: i > 0 ? -10 : 0, zIndex: shown - i },
          ]}
        >
          <Text style={styles.avatarStackText}>{i + 1}</Text>
        </View>
      ))}
    </View>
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
  const participantCount = participants?.length ?? 0;

  return (
    <ScreenBase padded={false} safeEdges={['top']} style={{ backgroundColor: colors.bgPage }}>
      {/* Chat header */}
      <View style={styles.header}>
        <BackBtn />
        <AvatarStack count={participantCount} />
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerName} numberOfLines={1}>{headerTitle}</Text>
        </View>
        <Pressable accessibilityRole="button" style={styles.moreBtn}>
          <MoreIcon />
        </Pressable>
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
            renderItem={({ item, index }) => {
              const mine = item.sender_id === me;
              const label = participantLabel(item, participants, me, isHe);
              const prevItem = index > 0 ? grouped[index - 1] : null;
              const showSenderLabel = !mine && (!prevItem || prevItem.sender_id !== item.sender_id);
              return (
                <View style={styles.messageGroup}>
                  {item.sender_id === null ? (
                    <Text style={styles.systemMsg}>{item.body}</Text>
                  ) : (
                    <Pressable
                      onLongPress={() => handleLongPress(item)}
                      delayLongPress={400}
                      style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}
                    >
                      {!mine ? (
                        <View style={styles.avatarBubble}>
                          <Text style={styles.avatarBubbleText}>{label.slice(0, 1).toUpperCase()}</Text>
                        </View>
                      ) : null}
                      <View style={styles.bubbleCol}>
                        {showSenderLabel && !mine && (
                          <Text style={styles.senderLabel}>{label}</Text>
                        )}
                        <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                          <Text style={[styles.body, mine && styles.bodyMine]}>{item.body}</Text>
                        </View>
                        <Text style={[styles.time, mine && styles.timeMine]}>
                          {formatTime(item.created_at, isHe)}
                        </Text>
                      </View>
                    </Pressable>
                  )}
                </View>
              );
            }}
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <Pressable accessibilityRole="button" style={styles.plusBtn}>
            <PlusIcon />
          </Pressable>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={isHe ? 'כתוב הודעה לשכנים…' : 'Message your neighbours…'}
            placeholderTextColor={colors.ink3}
            style={styles.input}
            multiline
            maxLength={1000}
            editable={!sending}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleSend()}
            disabled={!canSend}
            style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
          >
            <SendIcon />
          </Pressable>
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bgPaper,
    gap: 8,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarStackCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bgTint,
    borderWidth: 2,
    borderColor: colors.bgPaper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarStackText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    color: colors.primary,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  moreBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 8 },
  emptyTitle: { fontFamily: fontFamily.display, fontSize: 22, color: colors.ink, textAlign: 'center' },
  emptyBody: { fontFamily: fontFamily.body, fontSize: 14, color: colors.ink3, textAlign: 'center', lineHeight: 21 },
  list: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8, gap: 10 },
  messageGroup: {},
  systemMsg: {
    textAlign: 'center',
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.ink3,
    fontWeight: '600',
    paddingVertical: 4,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  avatarBubble: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarBubbleText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    color: colors.primary,
  },
  bubbleCol: {
    alignItems: 'flex-start',
    maxWidth: '72%',
    gap: 2,
  },
  senderLabel: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.ink3,
    paddingLeft: 12,
    marginBottom: 2,
  },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: colors.bgPaper,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  body: { fontFamily: fontFamily.body, fontSize: 14, color: colors.ink, lineHeight: 19 },
  bodyMine: { color: colors.primaryInk },
  time: { fontFamily: fontFamily.body, fontSize: 9, color: colors.ink3, paddingHorizontal: 4 },
  timeMine: { color: colors.ink3, alignSelf: 'flex-end' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bgPaper,
  },
  plusBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  input: {
    flex: 1,
    minHeight: 38,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.bgPage,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    fontFamily: fontFamily.body,
    fontSize: 14,
    color: colors.ink,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  sendBtnDisabled: { backgroundColor: colors.line2 },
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
    color: colors.ink3,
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
