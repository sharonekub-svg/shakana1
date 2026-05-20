import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { colors, radii, shadow } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
};

export function NumField({ label, value, onChange, placeholder }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, ''))}
        placeholder={placeholder}
        placeholderTextColor={colors.ink3}
        keyboardType="number-pad"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        autoComplete="off"
        style={[styles.input, { borderColor: focused ? colors.primary : colors.line }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, gap: 6 },
  label: {
    fontSize: 13,
    color: colors.ink3,
    fontFamily: fontFamily.bodyBold,
  },
  input: {
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 15,
    fontSize: 16,
    textAlign: 'center',
    color: colors.ink,
    fontFamily: fontFamily.body,
    minHeight: 54,
    ...shadow.card,
  },
});
