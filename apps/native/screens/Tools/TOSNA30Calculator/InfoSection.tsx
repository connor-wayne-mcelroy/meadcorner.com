import { AppText } from '@/components/ui/Typography';
import { useAppTheme } from '@/theme';
import { View } from 'react-native';
import { FERMAIDO_EFFECTIVE_YAN, GOFERM_YAN_PER_GRAM } from './constants';

export function InfoSection() {
  const { colors } = useAppTheme();
  return (
    <View style={{ borderTopWidth: 1, borderColor: colors.divider, paddingVertical: 16, gap: 8 }}>
      <AppText variant="title">How the estimate works</AppText>
      <AppText variant="caption">
        The calculator converts gravity to Brix, then multiplies by the yeast factor and volume in
        liters to estimate total YAN.
      </AppText>
      <AppText variant="caption">
        It assumes 1 g of Go-Ferm per liter at {GOFERM_YAN_PER_GRAM} mg YAN/g and{' '}
        {FERMAIDO_EFFECTIVE_YAN} mg of effective YAN per gram of Fermaid O.
      </AppText>
      <AppText variant="caption" style={{ color: colors.warning }}>
        This formula hasn’t been independently verified. Check the estimate against your nutrient
        instructions before use.
      </AppText>
    </View>
  );
}
