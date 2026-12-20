import { useAppTheme } from '@/theme';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AccountInfo } from './AccountInfo';
import { DataExport } from './DataExport';
import { DangerZone } from './DangerZone';
import { Support } from './Support';
import { NotificationPreferences } from './NotificationPreferences';
import { ProfileSettings } from './ProfileSettings';
import { ThemeToggle } from './ThemeToggle';
import { VolumeUnitPreference } from './VolumeUnitPreference';

export function SettingsScreen() {
  const theme = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
      >
        <AccountInfo />
        <ProfileSettings />
        <VolumeUnitPreference />
        <ThemeToggle />
        <NotificationPreferences />
        <DataExport />
        <Support />
        <DangerZone />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
});
