import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useColors } from '../../theme';
import { useText } from '../../language';

export function SearchField({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
}) {
  const c = useColors(),
    t = useText();
  return (
    <View className="flex-row items-center gap-2 rounded-full border border-divider bg-surface pl-4 pr-1">
      <Search size={21} color={c.muted} />
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        value={value}
        onChangeText={change}
        className="min-h-[50px] flex-1 font-poppins text-ink text-[15px]"
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Clear search')}
          className="h-11 w-11 items-center justify-center"
          onPress={() => change('')}
        >
          <X color={c.muted} size={20} />
        </Pressable>
      )}
    </View>
  );
}
