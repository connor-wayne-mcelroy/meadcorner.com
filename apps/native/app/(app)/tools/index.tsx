import { type Href, router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { useAppTheme } from '@/theme';

type Tool = { title: string; description: string; route: Href; icon: string };
const sections: { title: string; tools: Tool[] }[] = [
  {
    title: 'Gravity & alcohol',
    tools: [
      {
        title: 'ABV calculator',
        description: 'Estimate alcohol and sweetness from two gravity readings.',
        icon: 'percent',
        route: '/tools/abv-calculator',
      },
      {
        title: 'Brix converter',
        description: 'Convert between Brix and specific gravity.',
        icon: 'swap-horizontal',
        route: '/tools/brix-calculator',
      },
      {
        title: 'Refractometer correction',
        description: 'Adjust for alcohol in a fermented sample.',
        icon: 'test-tube',
        route: '/tools/refractometer-correction-calculator',
      },
      {
        title: 'OG estimator',
        description: 'Estimate starting gravity from honey and water.',
        icon: 'scale-balance',
        route: '/tools/og-calculator',
      },
    ],
  },
  {
    title: 'Integrations',
    tools: [
      {
        title: 'Connect AI apps (MCP)',
        description: 'Ask Claude or ChatGPT about your batches and log readings. Open setup guide.',
        icon: 'creation',
        route: 'https://www.journal.example.test/mcp',
      },
    ],
  },
  {
    title: 'Feeding & nutrients',
    tools: [
      {
        title: 'TOSNA 3.0',
        description: 'Calculate staggered nutrient additions.',
        icon: 'flask',
        route: '/tools/tosna30-calculator',
      },
      {
        title: 'Step feed planner',
        description: 'Schedule honey additions for a higher final ABV.',
        icon: 'stairs-up',
        route: '/tools/step-feed-calculator',
      },
    ],
  },
  {
    title: 'Finishing',
    tools: [
      {
        title: 'Backsweetening',
        description: 'Find how much sweetener to add.',
        icon: 'water-plus-outline',
        route: '/tools/backsweetening-calculator',
      },
      {
        title: 'Fortification',
        description: 'Calculate spirit volume or final ABV.',
        icon: 'bottle-tonic',
        route: '/tools/fortification-calculator',
      },
    ],
  },
];

export default function ToolsListScreen() {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      {sections.map((section) => (
        <View key={section.title}>
          <AppText variant="title" style={[styles.section, { color: colors.muted }]}>
            {section.title}
          </AppText>
          <View>
            {section.tools.map((tool, index) => (
              <Pressable
                key={tool.title}
                accessibilityRole="link"
                onPress={() => router.push(tool.route)}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.divider,
                  },
                  pressed && { backgroundColor: colors.subtle },
                ]}
              >
                <View style={[styles.icon, { backgroundColor: colors.subtle }]}>
                  <Icon type="material-community" name={tool.icon} color={colors.primary} size={23} />
                </View>
                <View style={styles.copy}>
                  <AppText style={styles.name}>{tool.title}</AppText>
                  <AppText style={[styles.description, { color: colors.muted }]}>
                    {tool.description}
                  </AppText>
                </View>
                <Icon name="chevron-right" color={colors.muted} size={21} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  section: { fontSize: 15, marginBottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  icon: { width: 42, height: 42, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  copy: { flex: 1, gap: 3 },
  name: { fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  description: { fontSize: 14, lineHeight: 19 },
});
