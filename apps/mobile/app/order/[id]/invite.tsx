import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Svg, { Path } from 'react-native-svg';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { BackBtn } from '@/components/primitives/BackBtn';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { trackInviteSent, useGenerateInvite } from '@/api/invites';
import { useOrder } from '@/api/orders';
import { buildAppInviteUrl, buildInviteUrl } from '@/lib/deeplinks';
import { useUiStore } from '@/stores/uiStore';
import { useLocale } from '@/i18n/locale';
import { formatAgorotMoney } from '@/utils/money';

function CopyIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M8 4H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V8l-4-4H8z" />
      <Path d="M14 4v4h4" />
      <Path d="M9 12h6M9 16h4" />
    </Svg>
  );
}

function QrIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z" />
      <Path d="M14 14h3v3h-3zM17 17h3v3h-3zM14 17h.01M17 14h.01" />
    </Svg>
  );
}

function decodeTitle(value: string | null | undefined) {
  if (!value) return null;
  return value
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'");
}

export default function InviteSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { language } = useLocale();
  const isHebrew = language === 'he';
  const copy = isHebrew
    ? {
        createError: 'לא הצלחנו ליצור קישור הזמנה.',
        shareError: 'השיתוף נכשל.',
        copied: 'קישור ההזמנה הועתק.',
        title: 'הזמן שכנים',
        lead: 'שלח את הקישור לחשבון אחר. אחרי התחברות והשלמת כתובת, החבר יצטרף לאותה הזמנה, יראה את הסל המלא ויוכל להוסיף מוצר לפני שהטיימר נסגר.',
        stepsTitle: 'איך השיתוף עובד',
        step1: '1. מעתיקים או משתפים את קישור ההזמנה.',
        step2: '2. החבר פותח את הקישור ומתחבר עם החשבון שלו.',
        step3: '3. Shakana מצרפת אותו להזמנה המדויקת הזאת.',
        step4: '4. התשלום בדמו מדומה, ורק אחרי תשלום הפריטים נכנסים לסל הקבוצתי.',
        tapCopy: 'לחץ להעתקה',
        creating: 'יוצר...',
        shareButton: 'שתף',
        qrCode: 'קוד QR',
        done: 'סיום',
        myOrder: 'ההזמנה שלי',
        shareLink: 'קישור שיתוף',
        suggested: 'מוצע · אותו בניין',
      }
    : {
        createError: 'Could not create invite link.',
        shareError: 'Sharing failed.',
        copied: 'Invite link copied.',
        title: 'Invite to order',
        lead: 'Send this link to another account. After they sign in, they will join the same order.',
        stepsTitle: 'How the share flow works',
        step1: '1. Copy or share this invite link.',
        step2: '2. Your friend opens it and logs in with their own account.',
        step3: '3. Shakana joins them to this exact order.',
        step4: '4. Payment is simulated in the demo.',
        tapCopy: 'Tap to copy',
        creating: 'creating...',
        shareButton: 'Share',
        qrCode: 'QR code',
        done: 'Done',
        myOrder: 'my order',
        shareLink: 'SHARE LINK',
        suggested: 'Suggested · same building',
      };

  const gen = useGenerateInvite();
  const { data } = useOrder(id);
  const pushToast = useUiStore((s) => s.pushToast);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    gen.mutateAsync(String(id)).then((r) => setToken(r.token)).catch((e) => {
      pushToast(e instanceof Error ? e.message : copy.createError, 'error');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const universal = token ? buildInviteUrl(token) : '';
  const order = data?.order;
  const participantCount = Math.max(1, data?.participants.length ?? 1);
  const deliveryFee = order?.estimated_shipping_agorot ?? 0;
  const freeShippingGap = order
    ? Math.max(0, (order.free_shipping_threshold_agorot ?? 0) - order.product_price_agorot * participantCount)
    : 0;
  const productTitle = decodeTitle(order?.product_title) ?? copy.myOrder;
  const orderName = order?.product_title ?? (isHebrew ? 'הזמנה קבוצתית' : 'Group order');

  const shareParts: string[] = isHebrew ? ['פתחתי הזמנה קבוצתית ב-Shakana'] : ['I opened a group order on Shakana'];
  if (productTitle !== copy.myOrder) shareParts.push(isHebrew ? `מוצר: ${productTitle}` : `Product: ${productTitle}`);
  if (order?.store_label && order.store_label !== 'Manual store') {
    shareParts.push(isHebrew ? `חנות: ${order.store_label}` : `Store: ${order.store_label}`);
  }
  const closesAt = order?.closes_at ? new Date(order.closes_at) : null;
  if (closesAt && closesAt > new Date()) {
    const msLeft = closesAt.getTime() - Date.now();
    const hLeft = Math.floor(msLeft / 3600000);
    const mLeft = Math.floor((msLeft % 3600000) / 60000);
    const timeStr = isHebrew
      ? hLeft > 0 ? `${hLeft} שעות ו-${mLeft} דקות` : `${mLeft} דקות`
      : hLeft > 0 ? `${hLeft}h ${mLeft}m` : `${mLeft}m`;
    shareParts.push(isHebrew ? `נסגר בעוד: ${timeStr}` : `Closes in: ${timeStr}`);
  }
  if (deliveryFee > 0) {
    shareParts.push(
      isHebrew
        ? `דמי משלוח נוכחיים לאדם: ${formatAgorotMoney(Math.ceil(deliveryFee / participantCount), language)}`
        : `Current delivery per person: ${formatAgorotMoney(Math.ceil(deliveryFee / participantCount), language)}`,
    );
  }
  if (freeShippingGap > 0) {
    shareParts.push(
      isHebrew
        ? `חסר למשלוח חינם: ${formatAgorotMoney(freeShippingGap, language)}`
        : `Missing for free shipping: ${formatAgorotMoney(freeShippingGap, language)}`,
    );
  }
  if (participantCount > 1) shareParts.push(isHebrew ? `הצטרפו: ${participantCount} שכנים` : `Joined: ${participantCount} neighbors`);
  const smartShareMessage = shareParts.join('\n');

  const onShare = async () => {
    if (!token || !id) return;
    try {
      await Share.share({ message: `${smartShareMessage}\n\n${universal}` });
      trackInviteSent(String(id));
    } catch (e) {
      pushToast(e instanceof Error ? e.message : copy.shareError, 'error');
    }
  };

  const onCopy = async () => {
    if (!universal) return;
    await Clipboard.setStringAsync(universal);
    pushToast(copy.copied, 'success');
  };

  const onWhatsApp = async () => {
    if (!token || !id) return;
    const msg = encodeURIComponent(`${smartShareMessage}\n\n${universal}`);
    try {
      await Linking.openURL(`whatsapp://send?text=${msg}`);
      trackInviteSent(String(id));
    } catch {
      onShare();
    }
  };

  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      {/* TopBar */}
      <View style={styles.header}>
        <BackBtn onPress={() => router.back()} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{copy.title}</Text>
          <Text style={styles.headerSub}>{orderName}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.content}>
        {/* Share link card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>{copy.shareLink}</Text>
          <View style={styles.linkRow}>
            {gen.isPending || !token ? (
              <ActivityIndicator color={colors.primary} style={{ flex: 1 }} />
            ) : (
              <Text style={styles.linkText} numberOfLines={1}>{universal}</Text>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={onCopy}
              disabled={!token}
              style={styles.copyBtn}
            >
              <CopyIcon />
            </Pressable>
          </View>
          <View style={styles.shareBtnsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={onShare}
              disabled={!token}
              style={[styles.softActionBtn, !token && { opacity: 0.5 }]}
            >
              <Text style={styles.softActionBtnText}>{copy.shareButton}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => pushToast('QR code coming soon', 'success')}
              style={styles.softActionBtn}
            >
              <QrIcon />
              <Text style={styles.softActionBtnText}>{copy.qrCode}</Text>
            </Pressable>
          </View>
        </View>

        {/* WhatsApp button */}
        {Platform.OS !== 'web' ? (
          <Pressable
            accessibilityRole="button"
            onPress={onWhatsApp}
            disabled={!token}
            style={[styles.waBtn, !token && { opacity: 0.5 }]}
          >
            <Text style={styles.waBtnText}>{isHebrew ? 'שלח בוואטסאפ' : 'Send on WhatsApp'}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={{ flex: 1 }} />

      {/* Done button */}
      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.doneBtn}
        >
          <Text style={styles.doneBtnText}>{copy.done}</Text>
        </Pressable>
      </View>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  headerSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    marginTop: 1,
  },
  content: {
    paddingHorizontal: 18,
    gap: 14,
  },
  card: {
    backgroundColor: colors.bgPaper,
    borderRadius: 22,
    padding: 14,
    gap: 12,
    ...shadow.card,
  },
  cardLabel: {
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
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtnsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  softActionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 999,
    backgroundColor: colors.bgTint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  softActionBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primary,
  },
  waBtn: {
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  waBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.4,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingBottom: 36,
    paddingTop: 14,
  },
  doneBtn: {
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.cta,
  },
  doneBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: colors.primaryInk,
    letterSpacing: 0.3,
  },
});
