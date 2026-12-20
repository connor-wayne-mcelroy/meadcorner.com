import { useMe } from '@/hooks/useMe';
import type { Unit } from '@/api/units';
import { useUnits } from '@/screens/BatchDetails/hooks/useUnits';
import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { SegmentedControl } from '@/components/ui/Actions';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { ActivityIndicator, View } from 'react-native';
import { useUpdateMe } from './useUpdateMe';

export function VolumeUnitPreference() {
  const theme = useAppTheme();
  const { data: me } = useMe();
  const { data: units = [], isLoading } = useUnits();
  const updateMeMutation = useUpdateMe();

  // Filter to only volume units
  const volumeUnits = units.filter((unit: Unit) => unit.key === 'gallons' || unit.key === 'liters');

  return (
    <Section style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="water-drop" type="material" size={20} color={theme.colors.primary} />
        <AppText variant="title" style={{ flex: 1 }}>
          Volume units
        </AppText>
        {(isLoading || updateMeMutation.isPending) && (
          <ActivityIndicator color={theme.colors.primary} />
        )}
      </View>
      {volumeUnits.length ? (
        <SegmentedControl
          buttons={volumeUnits.map((unit) => unit.name)}
          selectedIndex={volumeUnits.findIndex((unit) => unit.id === me?.preferredVolumeUnitId)}
          disabled={!me || updateMeMutation.isPending}
          onPress={(index) =>
            updateMeMutation.mutate({ preferredVolumeUnitId: volumeUnits[index].id })
          }
        />
      ) : (
        !isLoading && <AppText>Volume units unavailable</AppText>
      )}
    </Section>
  );
}
