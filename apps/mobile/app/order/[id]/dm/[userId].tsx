import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Svg, { Path, Circle } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import type { Profile } from '@/types/domain';

type DmMessage = {
  id: string;
  order_id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
};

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

const QUICK_QUESTIONS_HE = [
  'מתי המשלוח מגיע?',
  'מה הכתובת לאיסוף?',
  'האם ניתן לשנות את המוצר?',
  'מי אחראי על האיסוף?',
];

const QUICK_QUESTIONS_EN = [
  'When does the delivery arrive?',
  'What\'s the pickup address?',
  'Can I change my item?',
  'Who is responsible for pickup?',
];

export default function DmChat() {
  const { id: orderId, userId: recipientId } = useLocalSearchParams<{ id: string; userId: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';
  const me = useAuthStore((s) => s.session?.user.id ?? null);
  const pushToast = useUiStore((s) => s.pushToast);
  const qc = useQueryClient();

  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<DmMessage>>(null);

  const recipientProfile = useQuery({
    queryKey: ['profile', recipientId],
    enabled: !!recipientId,
    queryFn: async (): Promise<Profile | null> => {
      const { data } = await supabase.from('profiles').select('*').eq('id', recipientId).maybeSingle();
      return data;
    },
  });

  const messagesQuery = useQuery({
    queryKey: ['dm', orderId, me, recipientId],
    enabled: !!orderId && !!me && !!recipientId,
    queryFn: async (): Promise<DmMessage[]> => {
      const dm = supabase.from('direct_messages' as never) as unknown as {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            or: (filter: string) => {
              order: (col: string, opts: { ascending: boolean }) => {
                limit: (n: number) => Promise<{ data: DmMessage[] | null; error: { code?: string } | null }>;
              };
            };
          };
        };
      };
      const { data, error } = await dm
        .select('*')
        .eq('order_id', orderId!)
        .or(`and(sender_id.eq.${me},recipient_id.eq.${recipientId}),and(sender_id.eq.${recipientId},recipient_id.eq.${me})`)
        .order('created_at', { ascending: true })
        .limit(200);
      if (error) {
        if (error.code === '42P01') return [];
        throw error;
      }
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!orderId || !me || !recipientId) return;
    const ch = supabase
      .channel(`dm:${orderId}:${[me, recipientId].sort().join(':')}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `order_id=eq.${orderId}` },
        () => qc.invalidateQueries({ queryKey: ['dm', orderId, me, recipientId] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [orderId, me, recipientId, qc]);

  const sendMessage = useMutation({
    mutationFn: async (body: string) => {
      const dm = supabase.from('direct_messages' as never) as unknown as {
        insert: (row: { order_id: string; sender_id: string; recipient_id: string; body: string }) => Promise<{ error: { code?: string; message?: string } | null }>;
      };
      const { error } = await dm.insert({ order_id: orderId!, sender_id: me!, recipient_id: recipientId!, body });
      if (error) {
        if (error.code === '42P01') throw new Error(isHe ? 'שירות ה-DM עדיין לא פעיל' : 'DM service not available yet');
        throw new Error(error.message ?? 'insert failed');
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dm', orderId, me, recipientId] }),
  });

  const data = messagesQuery.data ?? [];

  useEffect(() => {
    if (data.length === 0) return;
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  }, [data.length]);

  const handleSend = async (body?: string) => {
    const text = (body ?? draft).trim();
    if (!text) return;
    if (!body) setDraft('');
    try {
      await sendMessage.mutateAsync(text);
    } catch (e) {
      if (!body) setDraft(text);
      pushToast(e instanceof Error ? e.message : isHe ? 'שליחה נכשלה' : 'Send failed', 'error');
    }
  };

  const recipientName = recipientProfile.data
    ? `${recipientProfile.data.first_name ?? ''} ${recipientProfile.data.last_name ?? ''}`.trim()
    : (isHe ? 'משתתף' : 'Participant');

  const canSend = draft.trim().length > 0 && !sendMessage.isPending;
  const questions = isHe ? QUICK_QUESTIONS_HE : QUICK_QUESTIONS_EN;

  return (
    <ScreenBase padded={false} safeEdges={['top']} style={{ backgroundColor: colors.bgPage }}>
      {/* DM header */}
      <View style={styles.header}>
        <BackBtn />
        <View style={styles.recipientAvatar}>
          <Text style={styles.recipientAvatarText}>{recipientName.slice(0, 1).toUpperCase()}</Text>
          <View style={styles.onlineDot} />
        </View>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerName} numberOfLines={1}>{recipientName}</Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {isHe ? `בנוגע להזמנה` : `About this order`}
          </Text>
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
        {messagesQuery.isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : data.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{isHe ? 'התחל שיח' : 'Start a conversation'}</Text>
            <Text style={styles.emptyBody}>
              {isHe
                ? `שלח הודעה פרטית ל-${recipientName} — רק אתם שניכם תוכלו לראות אותה.`
                : `Send a private message to ${recipientName} — only you two will see it.`}
            </Text>
            <View style={styles.quickQuestionsWrap}>
              <Text style={styles.quickQLabel}>{isHe ? 'שאלות נפוצות:' : 'Quick questions:'}</Text>
              {questions.map((q) => (
                <Pressable
                  key={q}
                  accessibilityRole="button"
                  style={styles.quickQChip}
                  onPress={() => void handleSend(q)}
                >
                  <Text style={styles.quickQText}>{q}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={data}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            renderItem={({ item }) => {
              const mine = item.sender_id === me;
              return (
                <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}>
                  <View style={styles.bubbleCol}>
                    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                      <Text style={[styles.body, mine && styles.bodyMine]}>{item.body}</Text>
                    </View>
                    <Text style={[styles.time, mine && styles.timeMine]}>
                      {formatTime(item.created_at, isHe)}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={isHe ? `כתוב ל-${recipientName}…` : `Message ${recipientName}…`}
            placeholderTextColor={colors.ink3}
            style={styles.input}
            multiline
            maxLength={1000}
            editable={!sendMessage.isPending}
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
    gap: 10,
  },
  recipientAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipientAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.leaf,
    borderWidth: 2,
    borderColor: colors.bgPaper,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.ink,
  },
  headerSub: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
    marginTop: 1,
  },
  moreBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12 },
  emptyTitle: { fontFamily: fontFamily.display, fontSize: 22, color: colors.ink, textAlign: 'center' },
  emptyBody: { fontFamily: fontFamily.body, fontSize: 14, color: colors.ink3, textAlign: 'center', lineHeight: 21 },
  quickQuestionsWrap: { width: '100%', gap: 8, marginTop: 8 },
  quickQLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.ink3,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  quickQChip: {
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  quickQText: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  list: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 18, gap: 6 },
  row: { flexDirection: 'row', marginVertical: 2 },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  bubbleCol: {
    maxWidth: '78%',
    gap: 2,
  },
  bubble: {
    borderRadius: radii.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.bgPaper, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.line },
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
});
