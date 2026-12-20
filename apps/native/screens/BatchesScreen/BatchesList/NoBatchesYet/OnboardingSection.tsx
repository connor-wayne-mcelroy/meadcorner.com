import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export function OnboardingSection() {
  const theme = useAppTheme();

  return (
    <Section>
      <View style={styles.headerRow}>
        <View style={[styles.iconPill, { backgroundColor: theme.colors.primary }]}>
          <Icon name="auto-awesome" type="material" size={18} color={theme.colors.surface} />
        </View>
        <AppText style={[styles.title, { color: theme.colors.text }]}>
          The Journal is Everything
        </AppText>
      </View>
      <AppText style={[styles.description, { color: theme.colors.muted }]}>
        Every reading, photo, note, and observation goes into your batch journal. This becomes your complete brewing record and drives all the insights throughout the app.
      </AppText>

      <AppText style={[styles.subtitle, { color: theme.colors.text }]}>
        Recipe & Beyond
      </AppText>
      <AppText style={[styles.description, { color: theme.colors.muted }]}>
        Fill out your recipe to plan ahead or let others import it to try. Then explore the rest of the app - tools, insights, and more - as you build your brewing knowledge.
      </AppText>
    </Section>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  iconPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    lineHeight: 22,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
    lineHeight: 20,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
});
