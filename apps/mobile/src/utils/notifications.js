import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { mobileApi } from '../api/client';

const isExpoGoAndroid =
  Platform.OS === 'android' && Constants.appOwnership === 'expo';

if (Platform.OS !== 'web' && !isExpoGoAndroid) {
  import('expo-notifications')
    .then((Notifications) => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    })
    .catch(() => {});
}

export async function registerDevicePushToken() {
  if (Platform.OS === 'web' || !Device.isDevice || isExpoGoAndroid) {
    return null;
  }

  const Notifications = await import('expo-notifications');

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;

  const tokenResponse = await Notifications.getExpoPushTokenAsync();
  const token = tokenResponse.data;

  await mobileApi
    .post('/push-tokens', {
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
    })
    .catch(() => {});

  return token;
}