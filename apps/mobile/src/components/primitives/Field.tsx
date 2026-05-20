import { forwardRef, useState } from 'react';
import {
  KeyboardTypeOptions,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors, radii } from '@/theme/tokens';
import { fontFamily } from '@/theme/fonts';

type Props = Omit<TextInputProps, 'onChange'> & {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  ltr?: boolean;
};

export const Field = forwardRef<TextInput, Props>(function Field(
  { label, value, onChange, placeholder, keyboardType, ltr = false, style, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.ink3}
        keyboardType={keyboardType}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        autoComplete="off"
        style={[
          styles.input,
          { borderColor: focused ? 'rgba(110,52,55,0.10)' : colors.line },
          ltr && { textAlign: 'left', writingDirection: 'ltr' },
          style,
        ]}
        {...rest}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: {
    fontSize: 13,
    color: colors.ink3,
    fontFamily: fontFamily.bodyMedium,
  },
  input: {
    backgroundColor: colors.bgPaper,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 15,
    fontSize: 16,
    color: colors.ink,
    fontFamily: fontFamily.body,
    writingDirection: 'rtl',
    textAlign: 'right',
    minHeight: 54,
  },
});
