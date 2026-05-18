// Mobile-app palette: soft grey canvas, white cards, black actions, red accent.
export const colors = {
  bg:        '#F2F2F2',
  s1:        '#FFFFFF',
  s2:        '#EDEDED',
  s3:        '#E0E0E0',
  tx:        '#151515',
  mu:        '#6C6C6C',
  mu2:       '#9A9A9A',
  acc:       '#D63B30',
  hot:       '#D63B30',
  hotSoft:   '#FAEAE9',
  lime:      '#D63B30',
  limeSoft:  '#FAEAE9',
  accLight:  '#FAEAE9',
  grn:       '#A82820',
  err:       '#B65348',
  br:        '#E3E3E3',
  brBr:      '#D4D4D4',
  white:     '#FFFFFF',
  ink:       '#151515',
  pink:      '#E7D8D0',
  gold:      '#D63B30',
  goldLight: '#FAEAE9',
  card:      '#FFFFFF',
  cardSoft:  '#EDEDED',
  navy:      '#151515',
} as const;

export const radii = {
  sm:  12,
  md:  16,
  lg:  20,
  xl:  24,
  xxl: 28,
  pill: 999,
} as const;

export const spacing = {
  xs:   4,
  sm:   8,
  md:   12,
  lg:   16,
  xl:   20,
  xxl:  24,
  xxxl: 32,
} as const;

export const shadow = {
  card: {
    shadowColor:   '#151515',
    shadowOpacity: 0.06,
    shadowRadius:  28,
    shadowOffset:  { width: 0, height: 14 },
    elevation: 2,
  },
  cta: {
    shadowColor:   '#151515',
    shadowOpacity: 0.12,
    shadowRadius:  20,
    shadowOffset:  { width: 0, height: 10 },
    elevation: 4,
  },
  glass: {
    shadowColor:   '#151515',
    shadowOpacity: 0.05,
    shadowRadius:  18,
    shadowOffset:  { width: 0, height: 8 },
    elevation: 2,
  },
} as const;

export type Colors = typeof colors;
