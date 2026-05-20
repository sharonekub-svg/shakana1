import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const THREADS = [
  { name: 'Maison group', sub: 'Liat: I can pick up at 18:30', time: '2m', unread: 2, tone: '#9C7B7B' },
  { name: 'Vital 14 lobby', sub: 'Maya added a Zara order for tonight', time: '18m', unread: 0, tone: '#C8A88B' },
  { name: 'Atlas electronics', sub: 'Order shipped to the building', time: '1h', unread: 0, tone: '#6F7A4A' },
  { name: 'Support', sub: 'We received your bug report', time: 'Tue', unread: 0, tone: '#B8843F' },
];

function SearchIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
      <Path
        d="M9 16a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-1.5 3.5 3.5"
        stroke={colors.mu2}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function MessagesScreen() {
  const router = useRouter();
  const { language } = useLocale();
  const isHe = language === 'he';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.bg} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>{isHe ? 'השכנים שלך' : 'Your building'}</Text>
            <Text style={styles.title}>{isHe ? 'הודעות' : 'Messages'}</Text>
          </View>
          <Pressable accessibilityRole="button" style={styles.iconButton}>
            <SearchIcon />
          </Pressable>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroKicker}>{isHe ? 'עדכונים חיים' : 'Live updates'}</Text>
          <Text style={styles.heroTitle}>{isHe ? 'כל שיחה מחוברת להזמנה.' : 'Every chat is tied to an order.'}</Text>
          <Text style={styles.heroBody}>
            {isHe
              ? 'שאלות, איסוף, תשלום וסטטוס משלוח נשארים במקום אחד וברור.'
              : 'Questions, pickup notes, payments, and delivery status stay in one clear place.'}
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{isHe ? 'שיחות פעילות' : 'Active conversations'}</Text>
          <Text style={styles.sectionMeta}>{THREADS.length}</Text>
        </View>

        <View style={styles.list}>
          {THREADS.map((thread, index) => (
            <Pressable
              key={thread.name}
              accessibilityRole="button"
              onPress={() => router.push(index === 0 ? '/user' : '/(tabs)/building')}
              style={({ pressed }) => [styles.thread, pressed && styles.pressed]}
            >
              <View style={[styles.avatar, { backgroundColor: thread.tone }]}>
                <Text style={styles.avatarText}>{thread.name.charAt(0)}</Text>
              </View>
              <View style={styles.threadCopy}>
                <Text style={styles.threadName}>{thread.name}</Text>
                <Text style={styles.threadSub} numberOfLines={1}>{thread.sub}</Text>
              </View>
              <View style={styles.threadMeta}>
                <Text style={styles.time}>{thread.time}</Text>
                {thread.unread > 0 ? (
                  <View style={styles.unread}>
                    <Text style={styles.unreadText}>{thread.unread}</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  bg: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 18, paddingBottom: 96, gap: 18, maxWidth: 520, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  kicker: { fontFamily: fontFamily.bodyBold, fontSize: 10, color: colors.mu2, letterSpacing: 1.5, textTransform: 'uppercase' },
  title: { fontFamily: fontFamily.display, fontSize: 32, lineHeight: 38, color: colors.tx },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.br,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.glass,
  },
  heroCard: { borderRadius: 24, backgroundColor: colors.ink, padding: 20, gap: 7, ...shadow.cta },
  heroKicker: { fontFamily: fontFamily.bodyBold, fontSize: 10, color: 'rgba(251,245,234,0.65)', letterSpacing: 1.6, textTransform: 'uppercase' },
  heroTitle: { fontFamily: fontFamily.display, fontSize: 26, lineHeight: 30, color: colors.white },
  heroBody: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 20, color: 'rgba(251,245,234,0.75)' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.tx, letterSpacing: 0.2 },
  sectionMeta: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: colors.mu2 },
  list: { gap: 10 },
  thread: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    backgroundColor: colors.card,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.br,
    ...shadow.card,
  },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  avatar: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fontFamily.display, fontSize: 18, color: colors.white },
  threadCopy: { flex: 1, minWidth: 0, gap: 2 },
  threadName: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: colors.tx },
  threadSub: { fontFamily: fontFamily.body, fontSize: 12, color: colors.mu2 },
  threadMeta: { alignItems: 'flex-end', gap: 6 },
  time: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: colors.mu2 },
  unread: { minWidth: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.acc },
  unreadText: { fontFamily: fontFamily.bodyBold, fontSize: 11, color: colors.white },
});
