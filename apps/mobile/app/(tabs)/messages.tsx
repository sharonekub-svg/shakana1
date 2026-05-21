import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { colors, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';
import { useLocale } from '@/i18n/locale';

const D = {
  bg:      colors.bg,
  paper:   colors.s1,
  ink:     colors.tx,
  mu:      colors.mu,
  mu2:     colors.mu2,
  primary: colors.acc,
  br:      colors.br,
} as const;

type FilterTab = 'All' | 'Groups' | 'Direct';

const THREADS = [
  { name: 'H&M · group',    sub: 'Liat: anyone want to add a knit?', time: '2m',  unread: 3, color: '#6E3437', group: true },
  { name: 'Zara · group',   sub: 'You: shipping locked in 30m',      time: '12m', unread: 0, color: '#9C7B7B', group: true },
  { name: 'Liat',           sub: 'Sounds great, see you tomorrow',   time: '1h',  unread: 1, color: '#9C7B7B', direct: true },
  { name: 'Vital 14 ✨',    sub: 'Maya joined Zara group order',     time: '3h',  unread: 0, color: '#C8A88B', system: true },
  { name: 'Roi',            sub: 'Thanks for the cardigan tip!',     time: 'Mon', unread: 0, color: '#B58787', direct: true },
];

function SearchIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={D.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={11} cy={11} r={8} />
      <Line x1={21} y1={21} x2={16.65} y2={16.65} />
    </Svg>
  );
}

function BagIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#FBF5EA" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <Line x1="3" y1="6" x2="21" y2="6" />
      <Path d="M16 10a4 4 0 01-8 0" />
    </Svg>
  );
}

function BuildingIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#FBF5EA" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 21V5a2 2 0 012-2h7a2 2 0 012 2v16" />
      <Path d="M16 9h3a2 2 0 012 2v10" />
    </Svg>
  );
}

export default function MessagesScreen() {
  const { language } = useLocale();
  const isHe = language === 'he';
  const [filter, setFilter] = useState<FilterTab>('All');

  const FILTER_TABS: FilterTab[] = isHe
    ? (['All', 'Groups', 'Direct'] as FilterTab[])
    : (['All', 'Groups', 'Direct'] as FilterTab[]);

  const filtered = THREADS.filter((t) => {
    if (filter === 'Groups') return t.group || t.system;
    if (filter === 'Direct') return t.direct;
    return true;
  });

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Top bar */}
      <View style={s.topBar}>
        <View style={{ width: 36 }} />
        <Text style={s.topTitle}>{isHe ? 'הודעות' : 'Messages'}</Text>
        <Pressable style={s.iconBtn} accessibilityRole="button">
          <SearchIcon />
        </Pressable>
      </View>

      {/* Filter chips */}
      <View style={s.chips}>
        {FILTER_TABS.map((tab) => (
          <Pressable
            key={tab}
            style={[s.chip, filter === tab && s.chipActive]}
            onPress={() => setFilter(tab)}
            accessibilityRole="button"
          >
            <Text style={[s.chipText, filter === tab && s.chipTextActive]}>
              {isHe
                ? tab === 'All' ? 'הכל' : tab === 'Groups' ? 'קבוצות' : 'אישי'
                : tab}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Thread list */}
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {filtered.map((thread, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [s.thread, pressed && { opacity: 0.82 }]}
            accessibilityRole="button"
          >
            <View style={[s.avatar, { backgroundColor: thread.color }]}>
              {thread.group
                ? <BagIcon />
                : thread.system
                  ? <BuildingIcon />
                  : <Text style={s.avatarText}>{thread.name[0]}</Text>}
            </View>
            <View style={s.threadInfo}>
              <View style={s.threadRow}>
                <Text style={s.threadName} numberOfLines={1}>{thread.name}</Text>
                <Text style={s.threadTime}>{thread.time}</Text>
              </View>
              <View style={s.threadRow}>
                <Text
                  style={[s.threadSub, thread.unread > 0 && s.threadSubUnread]}
                  numberOfLines={1}
                >
                  {thread.sub}
                </Text>
                {thread.unread > 0 && (
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{thread.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: D.bg },
  scroll: { flex: 1 },
  content: { paddingTop: 16, paddingBottom: 32 },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  topTitle: { fontFamily: fontFamily.bodyBold, fontSize: 16, color: D.ink },
  iconBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

  chips: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
    marginBottom: 4,
  },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: D.paper,
    borderWidth: 1,
    borderColor: D.br,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive:     { backgroundColor: D.primary, borderColor: D.primary },
  chipText:       { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.mu2 },
  chipTextActive: { color: '#FBF5EA' },

  thread: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: { fontFamily: fontFamily.display, fontSize: 18, color: '#FBF5EA' },

  threadInfo: { flex: 1, minWidth: 0 },
  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  threadName:        { fontFamily: fontFamily.bodyBold, fontSize: 13, color: D.ink, flex: 1 },
  threadTime:        { fontFamily: fontFamily.body, fontSize: 10, color: D.mu2, flexShrink: 0 },
  threadSub:         { fontFamily: fontFamily.body, fontSize: 12, color: D.mu2, flex: 1, marginTop: 3 },
  threadSubUnread:   { color: D.ink, fontFamily: fontFamily.bodyBold },

  badge: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 6,
    borderRadius: 999,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  badgeText: { fontFamily: fontFamily.bodyBold, fontSize: 10, color: '#FBF5EA' },
});
