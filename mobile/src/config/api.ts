import Constants from 'expo-constants';

export const DEFAULT_API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string) ||
  'https://radesh-rudresh-gra1.vercel.app';

export function resolveImageUrl(path?: string, baseUrl: string = DEFAULT_API_BASE_URL): string {
  if (!path) return `${baseUrl}/assets/prod_italian_white_grand.png`;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}
