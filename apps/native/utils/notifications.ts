import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";


/**
 * Ensures notification permissions are granted.
 * - If already granted → returns true
 * - If never asked → prompts once
 * - If denied → shows alert with option to open system settings
 */
export async function ensureNotificationPermission(): Promise<boolean> {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }
        if (finalStatus !== 'granted') {
            console.log('Permission not granted to get push token for push notification!');
            return false;
        }
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
        if (!projectId) {
            alert('Project ID not found');
            throw new Error('Project ID not found');
        }
        try {
            await Notifications.getExpoPushTokenAsync({
                projectId,
            });
            return true;
        } catch (e: unknown) {
            alert(`${e}`);
            throw new Error(`${e}`);
        }
    } else {
        alert('Must use physical device for push notifications');
        throw new Error('Must use physical device for push notifications');
    }
}

/**
 * Permission for local (on-device) notifications only. Unlike
 * ensureNotificationPermission it doesn't fetch a push token or alert, so it
 * suits background scheduling: asks once if never asked, otherwise returns the
 * current answer.
 */
export async function ensureLocalNotificationPermission(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
}
