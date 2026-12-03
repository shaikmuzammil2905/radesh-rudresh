import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

// Configure how notifications behave when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync(apiBaseUrl: string): Promise<string | null> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Radhesh & Rudresh Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#ec4899',
    });
  }

  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    const tokenResponse = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();
    const token = tokenResponse.data;

    if (token) {
      await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/notifications/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          token,
          platform: Platform.OS,
          deviceName: Device.modelName || 'Mobile Device',
        }),
      }).catch(() => {});
    }

    return token;
  } catch (err) {
    console.warn('Expo push token registration skipped:', err);
    return null;
  }
}

export async function triggerLocalExpoNotification(
  title: string,
  body: string,
  data: Record<string, any> = {}
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('Local notification error:', err);
  }
}

export async function sendExternalExpoPush(
  apiBaseUrl: string,
  params: { title: string; body: string; type?: string; to?: string }
): Promise<boolean> {
  try {
    const res = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}/api/notifications/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send',
        title: params.title,
        body: params.body,
        type: params.type || 'system',
        to: params.to,
      }),
    });
    const json = await res.json();
    return Boolean(json.success);
  } catch {
    return false;
  }
}
