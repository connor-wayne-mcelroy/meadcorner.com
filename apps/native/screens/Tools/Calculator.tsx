import { NumberInput } from '@/components/NumberInput';
import { ActionButton, SegmentedControl } from '@/components/ui/Actions';
import { FormField } from '@/components/ui/Fields';
import { AppText } from '@/components/ui/Typography';
import { useAppTheme } from '@/theme';
import { useMe } from '@/hooks/useMe';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useState, useEffect, type ReactNode } from 'react';
import {
  Controller,
  type Control,
  type FieldValues,
  type FieldPathByValue,
  type UseFormWatch,
} from 'react-hook-form';
import { Keyboard, ScrollView, View } from 'react-native';

export type Metrics = [string, string][];

// Any change, including a unit change or reset, invalidates the displayed calculation.
export function useCalculation<T extends FieldValues, R = Metrics>(watch: UseFormWatch<T>) {
  const [result, setResult] = useState<R | null>(null);
  useEffect(() => {
    const subscription = watch(() => setResult(null));
    return () => subscription.unsubscribe();
  }, [watch]);
  return { result, setResult };
}

export function DecimalField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
}: {
  control: Control<T>;
  name: FieldPathByValue<T, string>;
  label: string;
  placeholder?: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          keyboardType="decimal-pad"
          label={label}
          placeholder={placeholder}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function NumericField<T extends FieldValues>({
  control,
  name,
  label,
}: {
  control: Control<T>;
  name: FieldPathByValue<T, number | undefined>;
  label: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <NumberInput
          label={label}
          value={field.value}
          onChange={field.onChange}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function Calculator({
  children,
  description,
  title,
  calculate,
  clear,
  result,
  note,
}: {
  children: ReactNode;
  description: string;
  title: string;
  calculate: () => void;
  clear: () => void;
  result: Metrics | null;
  note?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: 56 }}
    >
      <AppText variant="caption" style={{ marginBottom: 18 }}>
        {description}
      </AppText>
      {children}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
        <ActionButton
          title={title}
          containerStyle={{ flex: 1 }}
          onPress={() => {
            Keyboard.dismiss();
            calculate();
          }}
        />
        <ActionButton
          variant="clear"
          title="Clear"
          onPress={() => {
            Keyboard.dismiss();
            clear();
          }}
        />
      </View>
      {result && (
        <View
          accessibilityLiveRegion="polite"
          style={{ borderTopWidth: 1, borderColor: colors.divider, paddingTop: 16, gap: 14 }}
        >
          {result.map(([label, value], index) => (
            <View
              key={label}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                columnGap: 12,
                rowGap: 4,
              }}
            >
              <AppText variant="caption">{label}</AppText>
              <AppText
                variant={index === 0 ? 'metric' : 'body'}
                style={{
                  fontWeight: '700',
                  color: index === 0 ? colors.primary : colors.text,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {value}
              </AppText>
            </View>
          ))}
        </View>
      )}
      {note && (
        <AppText variant="caption" style={{ marginTop: 20 }}>
          {note}
        </AppText>
      )}
    </ScrollView>
  );
}

export function WithPreferredUnits({ children }: { children: (metric: boolean) => ReactNode }) {
  const user = useMe();
  const units = useUnits();
  if (user.isLoading || units.isLoading)
    return (
      <AppText variant="caption" style={{ padding: 20 }}>
        Loading units…
      </AppText>
    );
  const preferred = units.data?.find((unit) => unit.id === user.data?.preferredVolumeUnitId);
  return children(preferred?.key === 'liters');
}

export function HoneyUnits({
  weight,
  volume,
  onWeight,
  onVolume,
}: {
  weight: 'kg' | 'lbs';
  volume: 'gal' | 'L';
  onWeight: (unit: 'kg' | 'lbs') => void;
  onVolume: (unit: 'gal' | 'L') => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 18 }}>
      <View style={{ flex: 1, gap: 6 }}>
        <AppText variant="label">Honey</AppText>
        <SegmentedControl
          buttons={['lbs', 'kg']}
          selectedIndex={weight === 'kg' ? 1 : 0}
          onPress={(i) => onWeight(i ? 'kg' : 'lbs')}
        />
      </View>
      <View style={{ flex: 1, gap: 6 }}>
        <AppText variant="label">Volume</AppText>
        <SegmentedControl
          buttons={['gal', 'L']}
          selectedIndex={volume === 'L' ? 1 : 0}
          onPress={(i) => onVolume(i ? 'L' : 'gal')}
        />
      </View>
    </View>
  );
}
