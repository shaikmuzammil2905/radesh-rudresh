import Constants from 'expo-constants';

export const DEFAULT_API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string) ||
  'https://radeshrudresh.com';

export const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ||
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
  (Constants.expoConfig?.extra?.googleWebClientId as string) ||
  '210912764180-p0fsqsvhtvut17oqbqrj6u745eh4s7v5.apps.googleusercontent.com';

export const GOOGLE_ANDROID_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ||
  '210912764180-5ia9b6qi1q2u1l7areukefe7v19op3a3.apps.googleusercontent.com';

export function resolveImageUrl(path?: string, baseUrl: string = DEFAULT_API_BASE_URL): string {
  if (!path) return `${baseUrl}/assets/prod_italian_white_grand.png`;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}
