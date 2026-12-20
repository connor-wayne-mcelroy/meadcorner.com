import { Icons } from '@/components/Icons';
import { InAppReviewProvider } from '@/contexts/InAppReviewContext';
import { useAuthContext } from '@/hooks/useAuthContext';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {
  DrawerContentScrollView,
  DrawerItemList,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { PageHeader } from '@/components/ui/PageHeader';
import { useAppTheme } from '@/theme';
import { Icon } from '@/components/ui/Icon';
import { AppText } from '@/components/ui/Typography';
import { Drawer } from 'expo-router/drawer';
import React from 'react';
import { Alert, Linking, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function CustomDrawerContent(props: DrawerContentComponentProps) {
  const theme = useAppTheme();
  const { signOut } = useAuthContext();
  const insets = useSafeAreaInsets();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', onPress: signOut },
    ]);
  };

  return (
    <View style={[styles.drawerContainer, { backgroundColor: theme.colors.surface }]}>
      <DrawerContentScrollView {...props}>
        <AppText variant="title" style={styles.brand}>
          Batch Journal
        </AppText>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>
      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + 8, borderColor: theme.colors.divider },
        ]}
      >
        <TouchableOpacity
          accessibilityRole="link"
          style={styles.row}
          onPress={() =>
            Linking.openURL('https://x.com/i/communities/0000000000000000000').catch(() =>
              Alert.alert('Could not open X', 'Please try again later.')
            )
          }
        >
          <Icon name="open-in-new" color={theme.colors.muted} size={21} />
          <AppText variant="label" style={{ flex: 1 }}>
            Mead community on X
          </AppText>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" style={styles.row} onPress={handleSignOut}>
          <Icon name="logout" color={theme.colors.muted} size={21} />
          <AppText variant="label">Sign out</AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function AppLayout() {
  const theme = useAppTheme();

  return (
    <InAppReviewProvider>
      <Drawer
        screenOptions={{
          header: ({ options, route }) => <PageHeader title={options.title ?? route.name} />,
          drawerStyle: { backgroundColor: theme.colors.background },
          drawerItemStyle: { borderRadius: 9 },
          drawerLabelStyle: { fontWeight: '600' },
          drawerActiveBackgroundColor: theme.colors.subtle,
          drawerActiveTintColor: theme.colors.primary,
          drawerInactiveTintColor: theme.colors.text,
        }}
        drawerContent={(props: DrawerContentComponentProps) => <CustomDrawerContent {...props} />}
      >
        <Drawer.Screen
          name="(batches)"
          options={{
            title: 'Batches',
            headerShown: false,
            drawerIcon: ({ color }) => (
              <Icon name={Icons.batch} size={24} color={color} type="material-community" />
            ),
          }}
        />
        <Drawer.Screen
          name="ingredients"
          options={{
            title: 'Ingredients',
            headerShown: false,
            drawerIcon: ({ color }) => (
              <Icon name={Icons.ingredients} size={24} color={color} type="material-community" />
            ),
          }}
        />
        <Drawer.Screen
          name="insights"
          options={{
            title: 'Insights',
            drawerIcon: ({ color }) => <Icon name={Icons.insights} size={24} color={color} />,
          }}
        />
        <Drawer.Screen
          name="community"
          options={{
            title: 'Community (Beta)',
            headerShown: false,
            drawerIcon: ({ color }) => (
              <Icon name="group" size={24} color={color} type="material" />
            ),
          }}
        />
        <Drawer.Screen
          name="tools"
          options={{
            title: 'Tools',
            headerShown: false,
            drawerIcon: ({ color }) => (
              <Icon name="calculator" size={24} color={color} type="material-community" />
            ),
          }}
        />
        <Drawer.Screen
          name="tags"
          options={{
            title: 'Bottle Tags',
            drawerIcon: ({ color }) => (
              <Icon name="qrcode" size={24} color={color} type="material-community" />
            ),
          }}
        />
        <Drawer.Screen
          name="labels"
          options={{
            title: 'Labels',
            drawerIcon: ({ color }) => (
              <Icon name="collections" size={24} color={color} type="material" />
            ),
          }}
        />
        <Drawer.Screen
          name="supplies"
          options={{
            title: 'Supplies',
            drawerIcon: ({ color }) => (
              <Icon name={Icons.supplies} size={24} color={color} type="material" />
            ),
            drawerItemStyle: {
              display: Platform.OS === 'android' ? 'none' : 'flex',
            },
          }}
        />
        <Drawer.Screen
          name="hydrometers"
          options={{
            title: 'Hydrometers',
            drawerIcon: ({ color }) => (
              <Icon name="sensors" size={24} color={color} type="material" />
            ),
          }}
        />
        <Drawer.Screen
          name="feedback"
          options={{
            title: 'Feedback',
            drawerIcon: ({ color }) => (
              <Icon name={Icons.feedback} size={24} color={color} type="material" />
            ),
          }}
        />
        <Drawer.Screen
          name="settings"
          options={{
            title: 'Settings',
            drawerIcon: ({ color }) => <MaterialIcons name="settings" size={24} color={color} />,
          }}
        />
        <Drawer.Screen
          name="profile"
          options={{
            headerShown: false,
            drawerItemStyle: { display: 'none' },
          }}
        />
      </Drawer>
    </InAppReviewProvider>
  );
}

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
  },

  brand: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  footer: { borderTopWidth: 1, paddingHorizontal: 24, paddingTop: 6 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 14 },
});
