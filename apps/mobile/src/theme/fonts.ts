import {
  useFonts as usePlayfair,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  useFonts as useDMSans,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { Platform } from 'react-native';

const webBodyFont = "'DM Sans', system-ui, sans-serif";
const webDisplayFont = "'Playfair Display', Georgia, 'Times New Roman', serif";

export function useAppFonts(): boolean {
  const [playfairLoaded] = usePlayfair({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
  });
  const [dmSansLoaded] = useDMSans({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });
  return playfairLoaded && dmSansLoaded;
}

export const fontFamily = {
  display:    Platform.OS === 'web' ? webDisplayFont : 'PlayfairDisplay_400Regular',
  body:       Platform.OS === 'web' ? webBodyFont : 'DMSans_400Regular',
  bodyMedium: Platform.OS === 'web' ? webBodyFont : 'DMSans_500Medium',
  bodySemi:   Platform.OS === 'web' ? webBodyFont : 'DMSans_600SemiBold',
  bodyBold:   Platform.OS === 'web' ? webBodyFont : 'DMSans_700Bold',
} as const;
