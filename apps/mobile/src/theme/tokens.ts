// UX Pilot inspired palette: warm paper, soft coral accent, dark espresso CTAs.
export const colors = {
  bg:        '#FBF7F2',
  s1:        '#FFFDF9',
  s2:        '#F7EEE6',
  s3:        '#EFE1D6',
  tx:        '#2D2926',
  mu:        '#786E67',
  mu2:       '#AA9D93',
  acc:       '#FF8A72',
  hot:       '#FF775E',
  hotSoft:   '#FFF0EA',
  lime:      '#FF8A72',
  limeSoft:  '#FFF3EC',
  accLight:  '#FFF0EA',
  grn:       '#3B2F2A',
  err:       '#C95543',
  br:        '#EADFD5',
  brBr:      '#D8C9BD',
  white:     '#FFFFFF',
  ink:       '#312723',
  pink:      '#FFF0EA',
  gold:      '#FF8A72',
  goldLight: '#FFF0EA',
  card:      '#FFFDF9',
  cardSoft:  '#F8EFE7',
  navy:      '#312723',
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
    shadowColor:   '#8D6E5F',
    shadowOpacity: 0.12,
    shadowRadius:  26,
    shadowOffset:  { width: 0, height: 16 },
    elevation: 2,
  },
  cta: {
    shadowColor:   '#C46B58',
    shadowOpacity: 0.2,
    shadowRadius:  20,
    shadowOffset:  { width: 0, height: 10 },
    elevation: 4,
  },
  glass: {
    shadowColor:   '#8D6E5F',
    shadowOpacity: 0.1,
    shadowRadius:  18,
    shadowOffset:  { width: 0, height: 8 },
    elevation: 2,
  },
} as const;

export type Colors = typeof colors;
