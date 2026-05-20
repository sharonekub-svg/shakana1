import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useOrder } from '@/api/orders';
import { useGenerateInvite } from '@/api/invites';
import { buildInviteUrl } from '@/lib/deeplinks';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';
import { useEffect, useState } from 'react';

function SparkIcon() {
  return (
    <Svg width={42} height={42} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke={colors.primaryInk} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function CopyIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M8 4H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V8l-4-4H8z" />
      <Path d="M14 4v4h4" />
    </Svg>
  );
}

export default function OrderCreated() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHebrew = language === 'he';
  const { data } = useOrder(id);
  const gen = useGenerateInvite();
  const pushToast = useUiStore((s) => s.pushToast);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    gen.mutateAsync(String(id))
      .then((r) => setToken(r.token))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const order = data?.order;
  const inviteUrl = token ? buildInviteUrl(token) : (isHebrew ? 'יוצר קישור...' : 'Creating link...');

  const onCopy = async () => {
    if (!token) return;
    await Clipboard.setStringAsync(inviteUrl);
    pushToast(isHebrew ? 'קישור הועתק.' : 'Link copied.', 'success');
  };

  const copy = isHebrew
    ? {
        title: 'ההזמנה נוצרה!',
        sub: 'ההזמנה פתוחה ומחכה לשכנים. שלח קישור להצטרפות.',
        shareLink: 'שתף קישור',
        inviteNeighbors: 'הזמן שכנים',
        addItems: 'הוסף פריט ראשון',
        shareLabel: 'SHARE LINK',
      }
    : {
        title: 'Order created!',
        sub: 'Your order is open and waiting for neighbors. Share the invite link.',
        shareLink: 'Share link',
        inviteNeighbors: 'Invite neighbors',
        addItems: 'Add my first item',
        shareLabel: 'SHARE LINK',
      };

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* Decorative blob */}
      <View style={styles.blobTopRight} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Centered content */}
        <View style={styles.centerContent}>
          <View style={styles.successCircle}>
            <SparkIcon />
          </View>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.sub}>{copy.sub}</Text>

          {/* Share link card */}
          <View style={styles.linkCard}>
            <Text style={styles.linkLabel}>{copy.shareLabel}</Text>
            <View style={styles.linkRow}>
              <Text style={styles.linkText} numberOfLines={1}>{inviteUrl}</Text>
              <Pressable accessibilityRole="button" onPress={onCopy} style={styles.copyBtn}>
                <CopyIcon />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom CTAs */}
      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/order/${id}/invite`)}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>{copy.inviteNeighbors}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace(`/order/${id}`)}
          style={styles.ghostBtn}
        >
          <Text style={styles.ghostBtnText}>{copy.addItems}</Text>
        </Pressable>
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  blobTopRight: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.bgTint,
    opacity: 0.6,
  },
  scroll: {
    paddingHorizontal: 28,
    paddingTop: 32,
  },
  centerContent: {
    alignItems: 'center',
    gap: 14,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.strong,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.ink,
    textAlign: 'center',
    marginTop: 14,
  },
  sub: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    color: colors.ink3,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },
  linkCard: {
    width: '100%',
    marginTop: 12,
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 14,
    gap: 10,
    ...shadow.card,
  },
  linkLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgPage,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  linkText: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.ink2,
  },
  copyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 36,
    backgroundColor: colors.bgPage,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 10,
  },
  primaryBtn: {
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  primaryBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.3,
  },
  ghostBtn: {
    height: 50,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
});
