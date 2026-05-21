// Shakana warm bakery palette from the supplied webpage design package.
export const colors = {
  bg:        '#F4ECDE',
  s1:        '#FBF5EA',
  s2:        '#EFE3D2',
  s3:        '#E6CFC9',
  tx:        '#2B1A18',
  mu:        '#5B423F',
  mu2:       '#927874',
  acc:       '#6E3437',
  hot:       '#8A4145',
  hotSoft:   '#E6CFC9',
  lime:      '#6F7A4A',
  limeSoft:  'rgba(111,122,74,0.14)',
  accLight:  'rgba(110,52,55,0.10)',
  grn:       '#6F7A4A',
  err:       '#B33E3E',
  br:        'rgba(43,26,24,0.10)',
  brBr:      'rgba(43,26,24,0.18)',
  white:     '#FBF5EA',
  ink:       '#6E3437',
  pink:      '#E6CFC9',
  gold:      '#B8843F',
  goldLight: 'rgba(184,132,63,0.15)',
  card:      '#FBF5EA',
  cardSoft:  '#EFE3D2',
  navy:      '#2B1A18',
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
    shadowColor:   '#2B1A18',
    shadowOpacity: 0.08,
    shadowRadius:  16,
    shadowOffset:  { width: 0, height: 4 },
    elevation: 2,
  },
  cta: {
    shadowColor:   '#2B1A18',
    shadowOpacity: 0.14,
    shadowRadius:  40,
    shadowOffset:  { width: 0, height: 18 },
    elevation: 4,
  },
  glass: {
    shadowColor:   '#2B1A18',
    shadowOpacity: 0.05,
    shadowRadius:  8,
    shadowOffset:  { width: 0, height: 2 },
    elevation: 2,
  },
} as const;

export type Colors = typeof colors;
