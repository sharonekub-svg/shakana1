// Warm bakery/cream palette — Shakana design system
export const colors = {
  bgPage:      '#F4ECDE',
  bgPaper:     '#FBF5EA',
  bgSoft:      '#EFE3D2',
  bgTint:      '#E6CFC9',
  ink:         '#2B1A18',
  ink2:        '#5B423F',
  ink3:        '#927874',
  primary:     '#6E3437',
  primary2:    '#8A4145',
  primaryInk:  '#FBF5EA',
  mauve:       '#B58787',
  mauve2:      '#C9A1A1',
  leaf:        '#6F7A4A',
  gold:        '#B8843F',
  error:       '#B33E3E',
  line:        'rgba(43,26,24,0.10)',
  line2:       'rgba(43,26,24,0.18)',
  white:       '#FFFFFF',

  // Legacy aliases for backwards compatibility
  bg:        '#F4ECDE',
  s1:        '#FBF5EA',
  s2:        '#EFE3D2',
  s3:        '#E6CFC9',
  tx:        '#2B1A18',
  mu:        '#927874',
  mu2:       '#B58787',
  acc:       '#6E3437',
  hot:       '#8A4145',
  hotSoft:   '#E6CFC9',
  lime:      '#6F7A4A',
  limeSoft:  '#EFE3D2',
  accLight:  '#E6CFC9',
  grn:       '#6F7A4A',
  err:       '#B33E3E',
  br:        'rgba(43,26,24,0.10)',
  brBr:      'rgba(43,26,24,0.18)',
  ink2Alias: '#5B423F',
  pink:      '#E6CFC9',
  goldLight: '#EFE3D2',
  card:      '#FBF5EA',
  cardSoft:  '#F4ECDE',
  navy:      '#2B1A18',
} as const;

export const radii = {
  sm:   8,
  md:   14,
  lg:   22,
  xl:   28,
  xxl:  28,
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
    shadowOpacity: 0.05,
    shadowRadius:  8,
    shadowOffset:  { width: 0, height: 2 },
    elevation: 2,
  },
  cta: {
    shadowColor:   '#6E3437',
    shadowOpacity: 0.25,
    shadowRadius:  16,
    shadowOffset:  { width: 0, height: 8 },
    elevation: 4,
  },
  strong: {
    shadowColor:   '#2B1A18',
    shadowOpacity: 0.14,
    shadowRadius:  40,
    shadowOffset:  { width: 0, height: 18 },
    elevation: 6,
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
