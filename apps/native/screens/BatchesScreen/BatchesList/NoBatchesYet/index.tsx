import { useAppTheme } from '@/theme';
import { ScrollView, StyleSheet } from 'react-native';
import { GettingStartedSection } from './GettingStartedSection';
import { HeroSection } from './HeroSection';
import { OnboardingSection } from './OnboardingSection';

export function NoBatchesYet() {
  const theme = useAppTheme();
  
  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.colors.background }]} 
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}
    >
      <HeroSection />
      <OnboardingSection />
      <GettingStartedSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
});
