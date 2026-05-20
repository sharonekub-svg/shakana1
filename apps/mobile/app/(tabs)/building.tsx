import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useEffect, useMemo, useRef, useState } from 'react';

import { ScreenBase } from '@/components/primitives/ScreenBase';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useAuthStore } from '@/stores/authStore';
import { useProfile } from '@/api/profile';
import { useUserOrders } from '@/api/orders';
import { formatAgorot } from '@/utils/format';
import { formatCompactDuration } from '@/utils/timer';
import { useLocale } from '@/i18n/locale';
import {
  useDemoCommerceStore,
  initDemoCommerceSync,
  getGoalProgress,
  getOrderTotal,
  getRemainingToGoal,
  type DemoOrder,
} from '@/stores/demoCommerceStore';
import { findProduct, FREE_SHIPPING_GOAL, demoStores } from '@/demo/catalog';

const SHOPPING_FLOWS = [
  {
    id: 'paste-link',
    enName: 'Paste any link',
    heName: 'הדבק כל קישור',
    enNote: 'Shakana detects the store from the domain automatically.',
    heNote: 'Shakana מזהה את החנות אוטומטית לפי הדומיין.',
    enCategory: 'Fashion',
    heCategory: 'אופנה',
    tone: '#111111',
    image: 'https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'auto-product',
    enName: 'Auto product read',
    heName: 'קריאת מוצר אוטומטית',
    enNote: 'Looks for product name, image, price, SKU and promotions.',
    heNote: 'מחפש שם מוצר, תמונה, מחיר, SKU ומבצעים.',
    enCategory: 'Product',
    heCategory: 'מוצר',
    tone: '#111111',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'shared-cart',
    enName: 'Shared cart',
    heName: 'סל משותף',
    enNote: 'Friends join by link and add their own items before the timer ends.',
    heNote: 'חברים מצטרפים בקישור ומוסיפים פריטים לפני שהטיימר מסתיים.',
    enCategory: 'Cart',
    heCategory: 'סל',
    tone: '#000000',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80',
  },
];

const CATEGORY_CHIPS = [
  { enName: 'Fashion', heName: 'אופנה', enDetail: 'Clothes, shoes, sizes and color choices.', heDetail: 'בגדים, נעליים, מידות וצבעים.' },
  { enName: 'Beauty', heName: 'טיפוח', enDetail: 'Care products, makeup and pharmacy essentials.', heDetail: 'טיפוח, איפור ומוצרי פארם.' },
  { enName: 'Home', heName: 'בית', enDetail: 'Home goods, cleaning, kitchen and decor.', heDetail: 'בית, ניקיון, מטבח ועיצוב.' },
  { enName: 'Kids', heName: 'ילדים', enDetail: 'Kids clothes, toys and school basics.', heDetail: 'בגדי ילדים, צעצועים וציוד לימודים.' },
  { enName: 'Electronics', heName: 'אלקטרוניקה', enDetail: 'Gadgets, chargers and building tech buys.', heDetail: 'גאדג׳טים, מטענים וקניות טכנולוגיה.' },
  { enName: 'Grocery', heName: 'סופר', enDetail: 'Food, pantry and shared delivery orders.', heDetail: 'אוכל, מזווה והזמנות משלוח משותפות.' },
];

function HomeMark() {
  return (
    <View style={styles.markWrap}>
      <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
        <Rect x="2" y="2" width="24" height="24" rx="12" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" />
        <Path d="M7.5 9.5h13" stroke={colors.primaryInk} strokeWidth="1.8" strokeLinecap="round" />
        <Path d="M7.5 18.5h13" stroke={colors.primaryInk} strokeWidth="1.8" strokeLinecap="round" />
        <Line x1="14" y1="5.5" x2="14" y2="22.5" stroke={colors.primaryInk} strokeWidth="1.5" strokeLinecap="round" />
        <Circle cx="14" cy="14" r="3.2" stroke={colors.primaryInk} strokeWidth="1.5" />
      </Svg>
    </View>
  );
}

function FeaturedCard({
  name,
  note,
  image,
  tone,
  onPress,
}: {
  name: string;
  note: string;
  image: string;
  tone: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.featureCard, pressed && { transform: [{ scale: 0.98 }] }]}>
      <View style={styles.featureImageWrap}>
        <ImageBackground source={{ uri: image }} style={styles.featureImage} imageStyle={styles.featureImageRadius}>
          <View style={[styles.featureChip, { backgroundColor: tone }]}>
            <Text style={styles.featureChipText}>{name.slice(0, 1)}</Text>
          </View>
        </ImageBackground>
      </View>
      <View style={styles.featureBody}>
        <Text style={styles.featureName}>{name}</Text>
        <Text style={styles.featureNote}>{note}</Text>
      </View>
    </Pressable>
  );
}

const AVATAR_COLORS = ['#D72638', '#D72638', '#F5F5F5', '#111111', '#767676'];

const DEMO_NEIGHBORS = [
  { name: 'ענבל כ.', enName: 'Inbal K.', initial: 'ע', store: 'Zara', heStore: 'זרה', spots: 2, color: '#D72638' },
  { name: 'נועה מ.', enName: 'Noa M.', initial: 'נ', store: 'H&M', heStore: 'H&M', spots: 1, color: '#D72638' },
  { name: 'אורי ש.', enName: 'Uri S.', initial: 'א', store: 'Amazon', heStore: 'אמזון', spots: 3, color: '#111111' },
];

function OrderCard({
  title,
  subtitle,
  status,
  meta,
  storeInitial,
  participantCount,
  onPress,
}: {
  title: string;
  subtitle: string;
  status: string;
  meta: string;
  storeInitial: string;
  participantCount: number;
  onPress: () => void;
}) {
  const avatars = Array.from({ length: Math.min(participantCount, 4) }, (_, i) => i);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.orderCard, pressed && { transform: [{ scale: 0.99 }] }]}>
      <View style={styles.orderTopRow}>
        <View style={styles.orderBadge}>
          <Text style={styles.orderBadgeText}>{storeInitial}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text numberOfLines={1} style={styles.orderTitle}>{title}</Text>
            {status === 'OPEN' || status === 'JOINED' ? (
              <View style={styles.orderStatus}>
                <Text style={styles.orderStatusText}>{status}</Text>
              </View>
            ) : null}
          </View>
          <Text numberOfLines={1} style={styles.orderSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.orderFooter}>
        <View style={styles.orderAvatarRow}>
          {avatars.map((i) => (
            <View key={i} style={[styles.orderAvatar, { marginLeft: i ? -6 : 0, backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }]}>
              <Text style={styles.orderAvatarText}>{i + 1}</Text>
            </View>
          ))}
          {participantCount > 4 ? <Text style={styles.orderAvatarMore}>+{participantCount - 4}</Text> : null}
        </View>
        <View style={styles.orderTimer}>
          <Text style={styles.orderMeta}>{meta}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function BuildingOrderCard({ order, isHe, nowMs }: { order: DemoOrder; isHe: boolean; nowMs: number }) {
  const store = demoStores[order.brand];
  const msLeft = order.closesAt - nowMs;
  const timerEnded = msLeft <= 0;
  const timeLeft = timerEnded
    ? (isHe ? 'הסתיים' : 'Ended')
    : formatCompactDuration(msLeft);
  const remaining = getRemainingToGoal(order);
  const progress = getGoalProgress(order);
  const orderTotal = getOrderTotal(order);

  const itemsByParticipant = order.participants.map((p) => ({
    participant: p,
    isFounder: p.id === order.createdBy,
    items: order.items.filter((item) => item.participantId === p.id),
  }));

  return (
    <View style={bStyles.card}>
      {/* Header */}
      <View style={bStyles.cardHeader}>
        <View style={bStyles.storeBadge}>
          <Text style={bStyles.storeBadgeText}>{store.name.slice(0, 2).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={bStyles.orderId}>{order.id}</Text>
            <View style={[bStyles.statusPill, timerEnded && bStyles.statusPillDone]}>
              <Text style={[bStyles.statusPillText, timerEnded && bStyles.statusPillTextDone]}>
                {timerEnded ? (isHe ? 'נסגר' : 'CLOSED') : (isHe ? 'פעיל' : 'OPEN')}
              </Text>
            </View>
          </View>
          <Text style={bStyles.storeNameText}>{store.name}</Text>
        </View>
        <View style={bStyles.timerChip}>
          <Text style={bStyles.timerChipText}>{timeLeft}</Text>
        </View>
      </View>

      {/* Address */}
      {order.deliveryAddress ? (
        <View style={bStyles.addressRow}>
          <Text style={bStyles.addressIcon}>📍</Text>
          <Text style={bStyles.addressText} numberOfLines={1}>{order.deliveryAddress}</Text>
        </View>
      ) : null}

      {/* Free-shipping progress */}
      <View style={bStyles.goalBox}>
        <View style={bStyles.goalTopRow}>
          <Text style={bStyles.goalLabel}>
            {isHe ? 'התקדמות למשלוח חינם' : 'Free delivery progress'}
          </Text>
          <Text style={[bStyles.goalRemaining, remaining <= 0 && bStyles.goalReached]}>
            {remaining <= 0
              ? (isHe ? '🎉 משלוח חינם!' : '🎉 Free shipping!')
              : isHe
                ? `עוד ₪${Math.ceil(remaining)} לחופשי`
                : `₪${Math.ceil(remaining)} to free`}
          </Text>
        </View>
        <View style={bStyles.progressTrack}>
          <View style={[bStyles.progressFill, { width: `${Math.min(progress, 100)}%` as `${number}%` }]} />
        </View>
        <View style={bStyles.goalFooterRow}>
          <Text style={bStyles.goalFooterText}>₪{Math.round(orderTotal)}</Text>
          <Text style={bStyles.goalFooterText}>₪{FREE_SHIPPING_GOAL} {isHe ? 'יעד' : 'goal'}</Text>
        </View>
      </View>

      {/* Participants + items */}
      <Text style={bStyles.participantsHeading}>
        {isHe
          ? `${order.participants.length} משתתפים`
          : `${order.participants.length} participant${order.participants.length === 1 ? '' : 's'}`}
      </Text>
      {itemsByParticipant.map(({ participant, isFounder, items }) => (
        <View key={participant.id} style={bStyles.participantBlock}>
          <View style={bStyles.participantRow}>
            <View style={bStyles.pAvatar}>
              <Text style={bStyles.pAvatarText}>{participant.name.slice(0, 1).toUpperCase()}</Text>
            </View>
            <Text style={bStyles.pName}>{participant.name}</Text>
            {isFounder ? (
              <View style={bStyles.founderTag}>
                <Text style={bStyles.founderTagText}>{isHe ? 'מייסד' : 'Founder'}</Text>
              </View>
            ) : (
              <View style={bStyles.memberTag}>
                <Text style={bStyles.memberTagText}>{isHe ? 'חבר' : 'Member'}</Text>
              </View>
            )}
          </View>
          {items.length > 0 ? (
            <View style={bStyles.itemsList}>
              {items.map((item) => {
                const product = findProduct(item.productId);
                const lineTotal = (product?.price ?? 0) * item.quantity;
                if (item.private) {
                  return (
                    <View key={item.id} style={bStyles.itemRow}>
                      <Text style={bStyles.privateItemText}>{isHe ? '🔒 פריט פרטי' : '🔒 Private item'}</Text>
                    </View>
                  );
                }
                return (
                  <View key={item.id} style={bStyles.itemRow}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={bStyles.itemName} numberOfLines={1}>
                        {item.quantity > 1 ? `${item.quantity}× ` : ''}{product?.name ?? 'Unknown product'}
                      </Text>
                      {item.size || item.color ? (
                        <Text style={bStyles.itemDetail}>
                          {[item.size, item.color].filter(Boolean).join(' · ')}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={bStyles.itemPrice}>₪{lineTotal}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={bStyles.noItemsText}>
              {isHe ? 'טרם נוספו פריטים' : 'No items yet'}
            </Text>
          )}
        </View>
      ))}

      {/* Order total footer */}
      <View style={bStyles.totalsRow}>
        <Text style={bStyles.totalsLabel}>{isHe ? 'סה"כ הזמנה' : 'Order total'}</Text>
        <Text style={bStyles.totalsValue}>₪{Math.round(orderTotal)}</Text>
      </View>
    </View>
  );
}

export default function BuildingTab() {
  const router = useRouter();
  const [selectedCat, setSelectedCat] = useState(0);
  const { language, setLanguage, t } = useLocale();
  const isHebrew = language === 'he';
  const homeCopy = isHebrew
    ? {
        smartFlow: 'זרימת הזמנה חכמה',
        anyStore: 'קישור מכל חנות',
        order: 'הזמנה',
        seats: 'מקומות',
      }
    : {
        smartFlow: 'Smart order flow',
        anyStore: 'Any store link',
        order: 'Order',
        seats: 'seats',
      };
  const user = useAuthStore((s) => s.user);
  const { data: profile } = useProfile(user?.id);
  const { data: orders = [] } = useUserOrders(user?.id);
  const demoOrders = useDemoCommerceStore((s) => s.orders);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    initDemoCommerceSync();
    timerRef.current = setInterval(() => setNowMs(Date.now()), 10_000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const completedOrders = orders.filter((order) => order.status === 'completed').length;
  const openOrders = orders.filter((order) => !['completed', 'cancelled'].includes(order.status));
  const topOrders = orders.slice(0, 3);
  const totalSavingsAgorot = useMemo(
    () =>
      orders
        .filter((o) => ['completed', 'delivered'].includes(o.status))
        .reduce((sum, o) => {
          const n = o.max_participants;
          if (!n || n <= 1) return sum;
          return sum + Math.round((o.estimated_shipping_agorot ?? 0) * (1 - 1 / n));
        }, 0),
    [orders],
  );
  const orderMeta = (order: (typeof orders)[number]) => {
    const timing = order.closes_at
      ? `${isHebrew ? 'נסגר בעוד' : 'closes in'} ${formatCompactDuration(Math.max(0, new Date(order.closes_at).getTime() - Date.now()))}`
      : isHebrew ? 'ללא טיימר' : 'No timer';
    return `${formatAgorot(order.product_price_agorot)} · ${timing}`;
  };
  const dashboardStats = [
    { value: String(openOrders.length), label: t('tabs.home.openOrders'), featured: true },
    { value: String(completedOrders), label: t('tabs.home.completed') },
    { value: String(topOrders.length), label: isHebrew ? 'הזמנות מוכנות' : 'Ready orders' },
    { value: '1', label: isHebrew ? 'שיתוף עובד' : 'Share flow' },
  ];
  return (
    <ScreenBase padded={false} safeEdges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.shell}>
          <View style={styles.topBar}>
            <View style={styles.brandBlock}>
              <HomeMark />
              <View style={{ flex: 1 }}>
                <Text style={styles.brandTag}>SHAKANA</Text>
                <Text style={styles.brandTitle}>{t('tabs.home.title')}</Text>
              </View>
            </View>
          <View style={styles.topRight}>
            <View style={styles.langPill}>
              <Pressable
                accessibilityRole="button"
                onPress={() => void setLanguage('he')}
                style={[styles.langOpt, language === 'he' && styles.langOptActive]}
              >
                <Text style={[styles.langOptText, language === 'he' && styles.langOptTextActive]}>עברית</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void setLanguage('en')}
                style={[styles.langOpt, language === 'en' && styles.langOptActive]}
              >
                <Text style={[styles.langOptText, language === 'en' && styles.langOptTextActive]}>EN</Text>
              </Pressable>
            </View>
            <Pressable style={styles.topAction} onPress={() => router.push('/(tabs)/account' as never)}>
              <Text style={styles.topActionText}>{t('tabs.home.profile')}</Text>
            </Pressable>
          </View>
          </View>

          {/* Dark savings hero */}
          <View style={styles.heroCard}>
            <View style={styles.heroMeta}>
              <Text style={styles.heroKicker}>
                {completedOrders > 0
                  ? (isHebrew ? 'אתה + שכניך חסכתם' : 'You + your neighbors saved')
                  : (isHebrew ? 'קנה ביחד · חסוך בשליח' : 'Buy together · split shipping')}
              </Text>
            </View>
            <View style={styles.heroAmountRow}>
              {totalSavingsAgorot > 0 ? (
                <>
                  <Text style={styles.heroAmount}>₪{Math.round(totalSavingsAgorot / 100).toLocaleString()}</Text>
                  <Text style={styles.heroAmountSub}>{isHebrew ? 'נחסך' : 'saved'}</Text>
                </>
              ) : (
                <Text style={styles.heroAmount}>{isHebrew ? 'הזמן ראשון' : 'First order'}</Text>
              )}
            </View>
            <View style={styles.heroFooter}>
              <View style={styles.heroAvatarRow}>
                {['AL','YE','NO'].map((initials, i) => (
                  <View key={initials} style={[styles.heroAvatar, { marginLeft: i ? -8 : 0, backgroundColor: ['#D72638','#F5F5F5','#D72638'][i] }]}>
                    <Text style={styles.heroAvatarText}>{initials}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.heroNeighbors}>
                {completedOrders > 0
                  ? `${openOrders.length} ${isHebrew ? 'שכנים פעילים' : 'active neighbors'}`
                  : (isHebrew ? 'בחר חנות · קבע טיימר · שתף' : 'pick store · set timer · share')}
              </Text>
              <Pressable style={styles.heroButton} onPress={() => router.push('/order/new')}>
                <Text style={styles.heroButtonText}>{t('tabs.home.createOrder')}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.statsRow}>
            {dashboardStats.map((stat) => (
              <View key={stat.label} style={[styles.statCard, stat.featured && styles.statCardFeatured]}>
                <Text style={[styles.statValue, stat.featured && styles.statValueFeatured]}>{stat.value}</Text>
                <Text style={[styles.statLabel, stat.featured && styles.statLabelFeatured]}>{stat.label}</Text>
              </View>
            ))}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
            {CATEGORY_CHIPS.map((category, index) => (
              <Pressable
                key={category.enName}
                style={[styles.categoryChip, index === selectedCat && styles.categoryChipActive]}
                onPress={() => {
                  setSelectedCat(index);
                  router.push(`/order/new?store=${encodeURIComponent(category.enName.toLowerCase())}`);
                }}
              >
                <Text style={[styles.categoryChipText, index === selectedCat && styles.categoryChipTextActive]}>
                  {isHebrew ? category.heName : category.enName}
                </Text>
                <Text style={[styles.categoryChipDetail, index === selectedCat && styles.categoryChipDetailActive]}>
                  {isHebrew ? category.heDetail : category.enDetail}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{isHebrew ? 'שכנים פעילים' : 'Active neighbors'}</Text>
            <Text style={styles.sectionLink}>{DEMO_NEIGHBORS.length} {isHebrew ? 'בבניין' : 'in building'}</Text>
          </View>
          <View style={styles.neighborRow}>
            {DEMO_NEIGHBORS.map((n) => (
              <Pressable
                key={n.initial}
                style={styles.neighborCard}
                onPress={() => router.push('/order/new')}
                accessibilityRole="button"
              >
                <View style={[styles.neighborAvatar, { backgroundColor: n.color }]}>
                  <Text style={styles.neighborAvatarText}>{n.initial}</Text>
                </View>
                <Text style={styles.neighborName}>{isHebrew ? n.name : n.enName}</Text>
                <View style={styles.neighborStorePill}>
                  <Text style={styles.neighborStore}>{isHebrew ? n.heStore : n.store}</Text>
                </View>
                <Text style={styles.neighborSpots}>
                  {n.spots} {isHebrew ? 'מקומות פנויים' : 'spots open'}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{homeCopy.smartFlow}</Text>
            <Text style={styles.sectionLink}>{homeCopy.anyStore}</Text>
          </View>

          <View style={styles.featureGrid}>
            {SHOPPING_FLOWS.map((store) => (
              <FeaturedCard
                key={store.id}
                name={isHebrew ? store.heName : store.enName}
                note={isHebrew ? store.heNote : store.enNote}
                image={store.image}
                tone={store.tone}
                onPress={() => router.push('/order/new')}
              />
            ))}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('tabs.home.recent')}</Text>
            <Text style={styles.sectionLink}>{t('common.recommended')}</Text>
          </View>

          {openOrders.length > 0 ? (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{isHebrew ? 'פעיל בבניין שלך' : 'ACTIVE IN YOUR BUILDING'}</Text>
              <Text style={styles.sectionLink}>{openOrders.length} {isHebrew ? 'פתוח' : 'open'}</Text>
            </View>
          ) : null}

          <View style={styles.ordersList}>
            {topOrders.length > 0 ? (
              topOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  title={order.store_label ?? order.product_title ?? t('tabs.home.noOrdersTitle')}
                  subtitle={order.product_title ?? order.product_url}
                  status={order.status === 'open' ? (isHebrew ? 'פתוחה' : 'JOINED') : order.status.toUpperCase()}
                  meta={orderMeta(order)}
                  storeInitial={(order.store_label ?? order.product_title ?? 'ORD').slice(0, 1).toUpperCase()}
                  participantCount={order.max_participants}
                  onPress={() => router.push(`/order/${order.id}`)}
                />
              ))
            ) : (
              <Pressable style={styles.emptyBlock} onPress={() => router.push('/order/new')}>
                <Text style={styles.emptyTitle}>{isHebrew ? 'אין הזמנות עדיין' : 'No orders yet'}</Text>
                <Text style={styles.emptyBody}>
                  {isHebrew
                    ? 'צור הזמנה קבוצתית ראשונה — שלח קישור לשכנים ויחד תחסכו בדמי שליח.'
                    : 'Start your first group order — share the link with neighbors and split shipping costs together.'}
                </Text>
                <View style={styles.emptyButton}>
                  <Text style={styles.emptyButtonText}>{isHebrew ? '+ הזמנה חדשה' : '+ New order'}</Text>
                </View>
              </Pressable>
            )}
          </View>

          {/* ── BUILDING ORDERS SECTION ─────────────────────────── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isHebrew ? 'הזמנות הבניין' : 'Building orders'}
            </Text>
            <Text style={styles.sectionLink}>
              {demoOrders.length} {isHebrew ? 'הזמנות' : 'orders'}
            </Text>
          </View>

          {demoOrders.length > 0 ? (
            <View style={styles.ordersList}>
              {demoOrders.map((order) => (
                <BuildingOrderCard key={order.id} order={order} isHe={isHebrew} nowMs={nowMs} />
              ))}
            </View>
          ) : (
            <View style={bStyles.emptyOrders}>
              <Text style={bStyles.emptyOrdersTitle}>
                {isHebrew ? 'אין הזמנות בניין עדיין' : 'No building orders yet'}
              </Text>
              <Text style={bStyles.emptyOrdersBody}>
                {isHebrew
                  ? 'פתח הזמנה חדשה ושכנים שנמצאים באותה כתובת יראו אותה כאן.'
                  : 'Open a new order and neighbors at the same address will see it here.'}
              </Text>
              <Pressable style={bStyles.emptyOrdersBtn} onPress={() => router.push('/order/new')}>
                <Text style={bStyles.emptyOrdersBtnText}>{isHebrew ? '+ הזמנה חדשה' : '+ New order'}</Text>
              </Pressable>
            </View>
          )}

          <Pressable style={({ pressed }) => [styles.newOrderCta, pressed && { opacity: 0.88 }]} onPress={() => router.push('/order/new')}>
            <View style={styles.newOrderCtaLeft}>
              <Text style={styles.newOrderCtaPlus}>+</Text>
              <View>
                <Text style={styles.newOrderCtaTitle}>{isHebrew ? 'התחל הזמנה חדשה' : 'Start a new order'}</Text>
                <Text style={styles.newOrderCtaSub}>{isHebrew ? 'בחר חנות · קבע טיימר · הזמן שכנים' : 'Pick a store · set a timer · invite your stairwell'}</Text>
              </View>
            </View>
            <Text style={styles.newOrderCtaArrow}>→</Text>
          </Pressable>
        </View>
      </ScrollView>
    </ScreenBase>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: 96,
  },
  shell: {
    width: '100%',
    alignSelf: 'stretch',
    paddingHorizontal: 14,
    paddingTop: 8,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  brandBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  markWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    ...shadow.card,
  },
  brandTag: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 2.4,
    color: colors.primary,
  },
  brandTitle: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    color: colors.ink,
    lineHeight: 28,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
    padding: 2,
    ...shadow.card,
  },
  langOpt: {
    minWidth: 32,
    minHeight: 28,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  langOptActive: { backgroundColor: colors.primary },
  langOptText: { color: colors.ink3, fontFamily: fontFamily.bodyBold, fontSize: 10 },
  langOptTextActive: { color: colors.primaryInk },
  topAction: {
    paddingHorizontal: 14,
    height: 42,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  topActionText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.ink,
  },
  heroCard: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.primary,
    padding: 22,
    gap: 8,
    position: 'relative',
    ...shadow.cta,
  },
  heroMeta: {
    marginBottom: 2,
  },
  heroKicker: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.55)',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  heroAmount: {
    fontFamily: fontFamily.display,
    fontSize: 56,
    lineHeight: 56,
    letterSpacing: -2,
    color: colors.primaryInk,
    fontStyle: 'italic',
  },
  heroAmountSub: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 8,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  heroAvatarRow: {
    flexDirection: 'row',
  },
  heroAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  heroAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 7,
    color: colors.ink,
  },
  heroNeighbors: {
    flex: 1,
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  heroButton: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(251,245,234,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(251,245,234,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroButtonText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.primaryInk,
  },
  categoryRow: {
    gap: 8,
    paddingRight: 4,
  },
  categoryChip: {
    width: 164,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
  },
  categoryChipActive: {
    backgroundColor: colors.leaf,
    borderColor: colors.leaf,
  },
  categoryChipText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.ink,
  },
  categoryChipTextActive: {
    color: colors.primaryInk,
  },
  categoryChipDetail: {
    marginTop: 4,
    fontFamily: fontFamily.body,
    fontSize: 10,
    lineHeight: 14,
    color: colors.ink3,
  },
  categoryChipDetailActive: {
    color: 'rgba(255,255,255,0.80)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 19,
    color: colors.ink,
  },
  sectionLink: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.primary,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    width: '100%',
  },
  featureCard: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 280,
    minWidth: 0,
    borderRadius: 22,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...shadow.card,
  },
  featureImageWrap: {
    padding: 8,
  },
  featureImage: {
    height: 164,
    justifyContent: 'space-between',
    borderRadius: 22,
    overflow: 'hidden',
  },
  featureImageRadius: {
    borderRadius: 22,
  },
  featureChip: {
    alignSelf: 'flex-start',
    margin: 10,
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureChipText: {
    color: colors.primaryInk,
    fontFamily: fontFamily.display,
    fontSize: 16,
    lineHeight: 18,
  },
  featureBody: {
    paddingHorizontal: 14,
    paddingBottom: 16,
    gap: 4,
  },
  featureName: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 17,
    color: colors.ink,
  },
  featureNote: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: colors.leaf,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: 150,
    paddingVertical: 16,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow.card,
  },
  statCardFeatured: {
    backgroundColor: colors.leaf,
    borderColor: colors.leaf,
  },
  statValue: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    color: colors.ink,
    lineHeight: 28,
  },
  statLabel: {
    marginTop: 8,
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  statValueFeatured: {
    color: colors.primaryInk,
  },
  statLabelFeatured: {
    color: 'rgba(255,255,255,0.80)',
  },
  ordersList: {
    gap: 12,
  },
  orderCard: {
    padding: 16,
    borderRadius: 22,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
    ...shadow.card,
  },
  orderTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  orderBadge: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgSoft,
    borderWidth: 1,
    borderColor: colors.line,
    flexShrink: 0,
  },
  orderBadgeText: {
    color: colors.ink,
    fontFamily: fontFamily.display,
    fontSize: 18,
    letterSpacing: -0.5,
  },
  orderStatus: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.bgTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderStatusText: {
    color: colors.primary,
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  orderTitle: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 15,
    color: colors.ink,
  },
  orderSubtitle: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
  },
  orderFooter: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.primaryInk,
  },
  orderAvatarText: {
    color: colors.primaryInk,
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
  },
  orderAvatarMore: {
    marginLeft: 4,
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    color: colors.ink3,
  },
  orderTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  orderMeta: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 12,
    color: colors.primary,
  },
  orderAction: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.primary,
  },
  emptyBlock: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 10,
    ...shadow.card,
  },
  emptyTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: colors.ink,
  },
  emptyBody: {
    fontFamily: fontFamily.body,
    fontSize: 14,
    lineHeight: 22,
    color: colors.ink3,
  },
  emptyButton: {
    alignSelf: 'flex-start',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.primaryInk,
  },
  neighborRow: {
    flexDirection: 'row',
    gap: 10,
  },
  neighborCard: {
    flex: 1,
    minWidth: 90,
    backgroundColor: colors.bgPaper,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    alignItems: 'center',
    gap: 6,
    ...shadow.card,
  },
  neighborAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  neighborAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 16,
    color: colors.primaryInk,
  },
  neighborName: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 12,
    color: colors.ink,
    textAlign: 'center',
  },
  neighborStorePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.bgTint,
  },
  neighborStore: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.ink,
  },
  neighborSpots: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.primary2,
    textAlign: 'center',
  },
  newOrderCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 12,
    ...shadow.cta,
  },
  newOrderCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  newOrderCtaPlus: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.primaryInk,
    lineHeight: 36,
  },
  newOrderCtaTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.primaryInk,
    fontStyle: 'italic',
  },
  newOrderCtaSub: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
    lineHeight: 17,
  },
  newOrderCtaArrow: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 20,
    color: colors.primaryInk,
  },
});

const bStyles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 14,
    ...shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  storeBadge: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    flexShrink: 0,
  },
  storeBadgeText: {
    color: colors.primaryInk,
    fontFamily: fontFamily.display,
    fontSize: 15,
    letterSpacing: -0.5,
  },
  orderId: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 13,
    color: colors.ink,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.bgTint,
  },
  statusPillDone: {
    backgroundColor: colors.bgSoft,
  },
  statusPillText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.primary,
  },
  statusPillTextDone: {
    color: colors.ink3,
  },
  storeNameText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
  },
  timerChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgSoft,
  },
  timerChipText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.ink,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bgSoft,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  addressIcon: {
    fontSize: 13,
  },
  addressText: {
    flex: 1,
    fontFamily: fontFamily.bodySemi,
    fontSize: 12,
    color: colors.ink,
  },
  goalBox: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgSoft,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    gap: 8,
  },
  goalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
  },
  goalLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.ink3,
  },
  goalRemaining: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primary,
  },
  goalReached: {
    color: colors.leaf,
  },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.bgTint,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  goalFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  goalFooterText: {
    fontFamily: fontFamily.body,
    fontSize: 11,
    color: colors.ink3,
  },
  participantsHeading: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.ink3,
  },
  participantBlock: {
    borderRadius: radii.lg,
    backgroundColor: colors.bgSoft,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 10,
    gap: 8,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink2,
    flexShrink: 0,
  },
  pAvatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.primaryInk,
  },
  pName: {
    flex: 1,
    fontFamily: fontFamily.bodySemi,
    fontSize: 13,
    color: colors.ink,
  },
  founderTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.bgTint,
    borderWidth: 1,
    borderColor: colors.mauve,
  },
  founderTagText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 0.3,
  },
  memberTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSoft,
    borderWidth: 1,
    borderColor: colors.line,
  },
  memberTagText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.ink3,
    letterSpacing: 0.3,
  },
  itemsList: {
    gap: 6,
    paddingLeft: 38,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemName: {
    fontFamily: fontFamily.bodySemi,
    fontSize: 12,
    color: colors.ink,
  },
  itemDetail: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.ink3,
  },
  itemPrice: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.ink,
    flexShrink: 0,
  },
  privateItemText: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
    fontStyle: 'italic',
  },
  noItemsText: {
    paddingLeft: 38,
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.mauve,
    fontStyle: 'italic',
  },
  totalsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  totalsLabel: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: colors.ink3,
    textTransform: 'uppercase',
  },
  totalsValue: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
  },
  emptyOrders: {
    borderRadius: 22,
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 10,
    ...shadow.card,
  },
  emptyOrdersTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.ink,
  },
  emptyOrdersBody: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    lineHeight: 20,
    color: colors.ink3,
  },
  emptyOrdersBtn: {
    alignSelf: 'flex-start',
    height: 40,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyOrdersBtnText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.primaryInk,
  },
});
