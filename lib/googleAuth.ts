import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { supabase } from './supabase';

export type GoogleAccountRole = 'citizen' | 'volunteer' | 'shelter';

const GOOGLE_ROLE_STORAGE_KEY = 'pawvera_google_role';

WebBrowser.maybeCompleteAuthSession();

function parseParamsFromUrl(url: string) {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');

  const queryRaw =
    queryIndex !== -1
      ? url.slice(queryIndex + 1, hashIndex !== -1 && hashIndex > queryIndex ? hashIndex : undefined)
      : '';
  const hashRaw = hashIndex !== -1 ? url.slice(hashIndex + 1) : '';

  const queryParams = new URLSearchParams(queryRaw);
  const hashParams = new URLSearchParams(hashRaw);

  const get = (key: string) => hashParams.get(key) || queryParams.get(key);

  return {
    access_token: get('access_token'),
    refresh_token: get('refresh_token'),
    code: get('code'),
    error: get('error'),
    error_description: get('error_description'),
  };
}

export function getSavedGoogleRole(): GoogleAccountRole | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(GOOGLE_ROLE_STORAGE_KEY);
    if (raw === 'citizen' || raw === 'volunteer' || raw === 'shelter') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveGoogleRole(role: GoogleAccountRole) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(GOOGLE_ROLE_STORAGE_KEY, role);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSavedGoogleRole() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(GOOGLE_ROLE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function consumeOAuthErrorFromWebUrl(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const { error, error_description } = parseParamsFromUrl(window.location.href);
  if (!error && !error_description) return null;

  try {
    window.history.replaceState({}, document.title, window.location.pathname);
  } catch {
    // ignore history errors
  }

  return error_description
    ? decodeURIComponent(error_description.replace(/\+/g, ' '))
    : error || 'Google sign-in failed.';
}

export async function signInWithGoogle(role: GoogleAccountRole = 'citizen') {
  saveGoogleRole(role);

  const redirectTo =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : Linking.createURL('auth/callback');

  if (Platform.OS === 'web') {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw error;
    if (!data?.url) {
      throw new Error(
        'Could not get Google sign-in URL from Supabase. Ensure Google provider is enabled in Supabase Authentication → Providers.'
      );
    }
    window.location.assign(data.url);
    return;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
  if (!data?.url) throw new Error('Missing Google OAuth URL from Supabase.');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success' || !result.url) {
    return;
  }

  const { access_token, refresh_token, code, error: oauthErr, error_description } =
    parseParamsFromUrl(result.url);

  if (oauthErr || error_description) {
    throw new Error(error_description || oauthErr || 'Google sign-in was rejected.');
  }

  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) throw exchangeError;
    return;
  }

  if (access_token && refresh_token) {
    const { error: sessionError } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });
    if (sessionError) throw sessionError;
  }
}
