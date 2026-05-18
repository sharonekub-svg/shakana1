// Mobile-app palette: black and white with restrained red accents.
export const colors = {
  bg:        '#FFFFFF',
  s1:        '#FFFFFF',
  s2:        '#F5F5F5',
  s3:        '#E8E8E8',
  tx:        '#000000',
  mu:        '#666666',
  mu2:       '#9A9A9A',
  acc:       '#000000',
  hot:       '#D72638',
  hotSoft:   '#FFF1F2',
  lime:      '#000000',
  limeSoft:  '#F5F5F5',
  accLight:  '#F5F5F5',
  grn:       '#111111',
  err:       '#D72638',
  br:        '#E6E6E6',
  brBr:      '#D0D0D0',
  white:     '#FFFFFF',
  ink:       '#000000',
  pink:      '#FFF1F2',
  gold:      '#D72638',
  goldLight: '#FFF1F2',
  card:      '#FFFFFF',
  cardSoft:  '#F5F5F5',
  navy:      '#000000',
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
    shadowColor:   '#000000',
    shadowOpacity: 0.06,
    shadowRadius:  28,
    shadowOffset:  { width: 0, height: 14 },
    elevation: 2,
  },
  cta: {
    shadowColor:   '#000000',
    shadowOpacity: 0.12,
    shadowRadius:  20,
    shadowOffset:  { width: 0, height: 10 },
    elevation: 4,
  },
  glass: {
    shadowColor:   '#000000',
    shadowOpacity: 0.05,
    shadowRadius:  18,
    shadowOffset:  { width: 0, height: 8 },
    elevation: 2,
  },
} as const;

export type Colors = typeof colors;
