import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

type FilterTab = 'all' | 'groups' | 'direct';

const DEMO_THREADS = [
  {
    id: '1',
    name: 'Zara Group Order',
    heName: 'הזמנה קבוצתית זרה',
    preview: 'Inbal: I added the blue dress 🎉',
    hePreview: 'ענבל: הוספתי את השמלה הכחולה 🎉',
    timestamp: '2m',
    color: '#D72638',
    letter: 'Z',
    unread: 3,
    isGroup: true,
  },
  {
    id: '2',
    name: 'Noa M.',
    heName: 'נועה מ.',
    preview: 'Are you joining the H&M order?',
    hePreview: 'את מצטרפת להזמנה של H&M?',
    timestamp: '15m',
    color: '#6E3437',
    letter: 'נ',
    unread: 1,
    isGroup: false,
  },
  {
    id: '3',
    name: 'Building Chat',
    heName: 'צ\'אט בניין',
    preview: 'Uri: Anyone doing Amazon this week?',
    hePreview: 'אורי: מישהו עושה אמזון השבוע?',
    timestamp: '1h',
    color: '#927874',
    letter: '🏠',
    unread: 0,
    isGroup: true,
  },
  {
    id: '4',
    name: 'Amazon Group Order',
    heName: 'הזמנה קבוצתית אמזון',
    preview: 'Order shipped! Arriving Thursday.',
    hePreview: 'ההזמנה נשלחה! מגיעה ביום חמישי.',
    timestamp: '3h',
    color: '#6F7A4A',
    letter: 'A',
    unread: 0,
    isGroup: true,
  },
  {
    id: '5',
    name: 'Dana L.',
    heName: 'דנה ל.',
    preview: 'Thanks for organizing!',
    hePreview: 'תודה על הארגון!',
    timestamp: 'Yesterday',
    color: '#B58787',
    letter: 'ד',
    unread: 0,
    isGroup: false,
  },
];

function SearchIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={8} stroke={colors.ink} strokeWidth={1.8} />
      <Path d="M21 21l-4.35-4.35" stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export default function MessagesTab() {
  const { language } = useLocale();
  const isHe = language === 'he';
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  const filteredThreads = DEMO_THREADS.filter((t) => {
    if (filterTab === 'groups') return t.isGroup;
    if (filterTab === 'direct') return !t.isGroup;
    return true;
  });

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.topBar}>
        <View style={{ width: 40 }} />
        <Text style={s.topBarTitle}>{isHe ? 'הודעות' : 'Messages'}</Text>
        <Pressable style={s.topBarBtn} hitSlop={8} accessibilityRole="button">
          <SearchIcon />
        </Pressable>
      </View>

      <View style={s.filterRow}>
        {(['all', 'groups', 'direct'] as FilterTab[]).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setFilterTab(tab)}
            style={[s.filterChip, filterTab === tab && s.filterChipActive]}
            accessibilityRole="button"
          >
            <Text style={[s.filterChipText, filterTab === tab && s.filterChipTextActive]}>
              {tab === 'all'
                ? (isHe ? 'הכל' : 'All')
                : tab === 'groups'
                  ? (isHe ? 'קבוצות' : 'Groups')
                  : (isHe ? 'ישיר' : 'Direct')}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        {filteredThreads.map((thread) => (
          <Pressable
            key={thread.id}
            style={({ pressed }) => [s.threadRow, pressed && { backgroundColor: colors.bgSoft }]}
            accessibilityRole="button"
          >
            <View style={[s.avatar, { backgroundColor: thread.color }]}>
              <Text style={s.avatarText}>{thread.letter}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={s.threadTopRow}>
                <Text style={[s.threadName, thread.unread > 0 && s.threadNameUnread]} numberOfLines={1}>
                  {isHe ? thread.heName : thread.name}
                </Text>
                <Text style={s.threadTimestamp}>{thread.timestamp}</Text>
              </View>
              <Text
                style={[s.threadPreview, thread.unread > 0 && s.threadPreviewUnread]}
                numberOfLines={1}
              >
                {isHe ? thread.hePreview : thread.preview}
              </Text>
            </View>
            {thread.unread > 0 ? (
              <View style={s.unreadBadge}>
                <Text style={s.unreadBadgeText}>{thread.unread}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bgPage,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topBarTitle: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    color: colors.ink,
  },
  topBarBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 16,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bgPaper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 12,
    color: colors.ink3,
  },
  filterChipTextActive: {
    color: colors.primaryInk,
  },
  scroll: {
    paddingBottom: 96,
  },
  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 18,
    color: colors.primaryInk,
  },
  threadTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  threadName: {
    flex: 1,
    fontFamily: fontFamily.bodySemi,
    fontSize: 13,
    color: colors.ink,
  },
  threadNameUnread: {
    fontFamily: fontFamily.bodyBold,
  },
  threadTimestamp: {
    fontFamily: fontFamily.body,
    fontSize: 10,
    color: colors.ink3,
    flexShrink: 0,
  },
  threadPreview: {
    fontFamily: fontFamily.body,
    fontSize: 12,
    color: colors.ink3,
  },
  threadPreviewUnread: {
    color: colors.ink,
    fontFamily: fontFamily.bodySemi,
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    flexShrink: 0,
  },
  unreadBadgeText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 10,
    color: colors.primaryInk,
  },
});
