import type { TemperatureReading } from '@/api/temperatureReadings';
import type { TemperatureUnit } from '@/schemas/temperatureReadings';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { SegmentedControl } from '@/components/ui/Actions';
import { useState } from 'react';
import { View } from 'react-native';
import { manualTemperaturePoints } from './hydrometer/chartData';
import { TrendChart } from './TrendChart';

export function TemperatureChart({ readings }: { readings: TemperatureReading[] }) {
  const theme = useAppTheme();
  const [choice, setChoice] = useState<TemperatureUnit>();
  if (!readings.length)
    return <AppText variant="caption">Log a temperature in the journal to see the trend.</AppText>;
  const latest = readings.reduce((a, b) => (Date.parse(b.date) > Date.parse(a.date) ? b : a));
  const unit = choice ?? latest.unit;
  return (
    <View>
      <SegmentedControl
        buttons={['°F', '°C']}
        selectedIndex={unit === 'F' ? 0 : 1}
        onPress={(i) => setChoice(i ? 'C' : 'F')}
        style={{ width: 124, marginBottom: 10 }}
      />
      <TrendChart
        points={manualTemperaturePoints(readings, unit)}
        precision={1}
        suffix={'°' + unit}
        color={theme.mode === 'dark' ? '#7EC9FF' : '#1267AA'}
      />
    </View>
  );
}
