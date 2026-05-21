import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

const D = {
  bg:      colors.bg,
  paper:   colors.s1,
  ink:     colors.tx,
  mu:      colors.mu,
  mu2:     colors.mu2,
  primary: colors.acc,
  tint:    colors.accLight,
} as const;

const AVATARS = [
  { initial: 'L', color: '#9C7B7B', left: 0,   top: 20  },
  { initial: 'A', color: '#C8A88B', left: 100,  top: 0   },
  { initial: 'R', color: '#6E3437', right: 0,   top: 30  },
];

function BagIcon() {
  return (
    <Svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke="#FBF5EA" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <Line x1="3" y1="6" x2="21" y2="6" />
      <Path d="M16 10a4 4 0 01-8 0" />
    </Svg>
  );
}

function Line({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 - 30;
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0, width: 260, height: 220 }} viewBox="0 0 260 220">
      <Path
        d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`}
        stroke={D.primary}
        strokeWidth={1.5}
        strokeDasharray="3 4"
        fill="none"
        opacity={0.5}
      />
    </Svg>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      {/* Decorative blobs */}
      <View style={s.blobTopRight} />
      <View style={s.blobTopLeft} />

      <View style={s.container}>
        {/* Wordmark */}
        <Text style={s.wordmark}>shakana</Text>

        {/* Visual: avatars + bag */}
        <View style={s.visual}>
          {/* SVG connection lines */}
          <Line x1={28} y1={47} x2={130} y2={170} />
          <Line x1={128} y1={28} x2={130} y2={170} />
          <Line x1={232} y1={57} x2={130} y2={170} />

          {/* Avatar circles */}
          {AVATARS.map((av) => (
            <View
              key={av.initial}
              style={[
                s.avatar,
                { backgroundColor: av.color },
                av.left !== undefined ? { left: av.left } : { right: av.right ?? 0 },
                { top: av.top },
              ]}
            >
              <Text style={s.avatarText}>{av.initial}</Text>
            </View>
          ))}

          {/* Center bag icon */}
          <View style={s.bagWrap}>
            <BagIcon />
          </View>
        </View>

        {/* Headline */}
        <Text style={s.headline}>Shop together,{'\n'}split the shipping.</Text>
        <Text style={s.sub}>
          Team up with neighbors on one order from the same store — pay only for your items.
        </Text>

        <View style={s.flex1} />

        {/* CTA buttons */}
        <View style={s.buttons}>
          <Pressable
            style={({ pressed }) => [s.btnPrimary, pressed && { opacity: 0.88 }]}
            onPress={() => router.push('/login')}
            accessibilityRole="button"
          >
            <Text style={s.btnPrimaryText}>Continue</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.btnGhost, pressed && { opacity: 0.75 }]}
            onPress={() => router.push('/login')}
            accessibilityRole="button"
          >
            <Text style={s.btnGhostText}>I already have an account</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: D.bg },
  container: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 20,
    paddingBottom: 36,
  },
  blobTopRight: {
    position: 'absolute',
    top: -130,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#E6CFC9',
  },
  blobTopLeft: {
    position: 'absolute',
    top: 120,
    left: -100,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#B58787',
    opacity: 0.35,
  },

  wordmark: {
    fontFamily: fontFamily.display,
    fontSize: 14,
    letterSpacing: 3,
    textTransform: 'uppercase',
    color: D.primary,
    textAlign: 'center',
    marginBottom: 36,
  },

  visual: {
    position: 'relative',
    width: 260,
    height: 220,
    alignSelf: 'center',
  },
  avatar: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: D.bg,
  },
  avatarText: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    color: '#FBF5EA',
  },
  bagWrap: {
    position: 'absolute',
    bottom: 0,
    left: '50%' as any,
    marginLeft: -55,
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: D.primary,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
    elevation: 12,
  },

  headline: {
    fontFamily: fontFamily.display,
    fontSize: 34,
    lineHeight: 38,
    color: D.ink,
    marginTop: 28,
  },
  sub: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    color: D.mu,
    lineHeight: 20,
    marginTop: 12,
    maxWidth: 280,
  },

  flex1: { flex: 1 },

  buttons: { gap: 10 },
  btnPrimary: {
    height: 50,
    borderRadius: 999,
    backgroundColor: D.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 15,
    color: '#FBF5EA',
  },
  btnGhost: {
    height: 50,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhostText: {
    fontFamily: fontFamily.bodyBold,
    fontSize: 14,
    color: D.mu,
  },
});
