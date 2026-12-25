import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { mobileApi, saveTokens, clearTokens, getStoredTokens } from '../api/client';
import { registerDevicePushToken } from '../utils/notifications';

export interface MobileAuthContextValue {
  authenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const MobileAuthContext = createContext<MobileAuthContextValue>({
  authenticated: false,
  loading: true,
  login: async () => {},
  logout: async () => {},
});

export function MobileAuthProvider({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { refreshToken } = await getStoredTokens();
        if (!refreshToken) {
          setAuthenticated(false);
          return;
        }

        if (Platform.OS !== 'web') {
          const hasHardware = await LocalAuthentication.hasHardwareAsync();
          const isEnrolled = await LocalAuthentication.isEnrolledAsync();
          if (hasHardware && isEnrolled) {
            const bio = await LocalAuthentication.authenticateAsync({
              promptMessage: 'Unlock Salary Mitra',
              fallbackLabel: 'Use Passcode',
            });
            if (!bio.success) {
              setAuthenticated(false);
              return;
            }
          }
        }

        const res = await mobileApi.post('/auth/refresh', { refreshToken });
        await saveTokens(res.data.accessToken, res.data.refreshToken);
        setAuthenticated(true);
        registerDevicePushToken();
      } catch {
        await clearTokens();
        setAuthenticated(false);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await mobileApi.post('/auth/login', { email, password });
    await saveTokens(res.data.accessToken, res.data.refreshToken);
    setAuthenticated(true);
    registerDevicePushToken();
  };

  const logout = async () => {
    const { refreshToken } = await getStoredTokens();
    await mobileApi.post('/auth/logout', { refreshToken }).catch(() => {});
    await clearTokens();
    setAuthenticated(false);
  };

  return (
    <MobileAuthContext.Provider value={{ authenticated, loading, login, logout }}>
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth(): MobileAuthContextValue {
  return useContext(MobileAuthContext);
}