import { useAppTheme } from '@/theme';
import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function FeedbackScreen() {
  const theme = useAppTheme();

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerSection}>
          <Text style={[styles.welcomeText, { color: theme.colors.text }]}>
            Welcome to Batch Journal!
          </Text>
          <Text style={[styles.subText, { color: theme.colors.muted }]}>
            Your personal mead-making companion
          </Text>
        </View>

        <Text style={[styles.text, { color: theme.colors.muted }]}>
          Found a bug? Have a suggestion? We&apos;d love to hear from you!
        </Text>

        <View style={[styles.story, { borderColor: theme.colors.divider }]}>
          <Text style={[styles.storyText, { color: theme.colors.muted }]}>
            Hey there! 👋{'\n\n'}
            We&apos;re just two brothers who love mead and built this app in our spare time.
            We&apos;re doing our best to make Batch Journal awesome, but we&apos;re not a big company
            with tons of resources.{'\n\n'}
            If you run into issues or have ideas, we&apos;ll do everything we can to help! Just keep
            in mind we might not be able to fix everything overnight. Thanks for being part of our
            mead community! 🍯
          </Text>
        </View>

        <View style={[styles.contact, { borderColor: theme.colors.divider }]}>
          <Text style={[styles.contactTitle, { color: theme.colors.text }]}>Get in Touch</Text>
          <TouchableOpacity onPress={() => Linking.openURL('mailto:hello@journal.example.test')}>
            <Text style={[styles.contactText, { color: theme.colors.primary }]}>
              hello@journal.example.test
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  headerSection: { marginBottom: 16 },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subText: {
    fontSize: 14,
  },
  text: {
    fontSize: 16,
    marginBottom: 12,
    lineHeight: 24,
  },
  story: { paddingVertical: 14, borderBottomWidth: 1 },
  storyText: {
    fontSize: 15,
    lineHeight: 22,
  },
  contact: { paddingVertical: 14, borderBottomWidth: 1 },
  contactTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  contactText: {
    fontSize: 16,
    lineHeight: 24,
  },
});
