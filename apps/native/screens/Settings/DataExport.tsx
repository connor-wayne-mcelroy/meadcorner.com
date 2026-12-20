import { useAccountExport } from '@/hooks/exports/useAccountExport';
import { useAppTheme } from '@/theme';
import { Section } from '@/components/ui/Surfaces';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { ActionButton } from '@/components/ui/Actions';
import { StyleSheet, View } from 'react-native';

// Full-account JSON backup. Free for everyone: your data is yours to take.
export function DataExport() {
  const theme = useAppTheme();
  const accountExport = useAccountExport();

  return (
    <Section>
      <View style={styles.header}>
        <Icon
          name="download"
          type="material"
          size={20}
          color={theme.colors.primary}
          style={styles.icon}
        />
        <AppText variant="title" style={{ flex: 1 }}>
          Your Data
        </AppText>
      </View>

      <AppText variant="caption" style={{ marginBottom: 12 }}>
        Download your full account with links to photos. For a spreadsheet of one batch, choose
        Export CSV in its menu.
      </AppText>

      <ActionButton
        title="Download my data (JSON)"
        variant="outline"
        loading={accountExport.isPending}
        disabled={accountExport.isPending}
        onPress={() => accountExport.mutate()}
        buttonStyle={styles.button}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    marginRight: 8,
  },
  button: {
    borderRadius: 8,
  },
});
