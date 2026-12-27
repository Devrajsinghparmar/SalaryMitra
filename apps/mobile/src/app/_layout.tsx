import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { MobileAuthProvider, useMobileAuth } from '../context/MobileAuthContext';
import { Theme } from '../constants/theme';

const queryClient = new QueryClient();

function AuthGate() {
  const { authenticated, loading } = useMobileAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuthScreen = segments[0] === 'login';

    if (!authenticated && !inAuthScreen) {
      router.replace('/login');
    } else if (authenticated && inAuthScreen) {
      router.replace('/(tabs)');
    }
  }, [authenticated, loading, segments]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: Theme.bg,
          justifyContent: 'center',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            backgroundColor: Theme.emeraldSoft,
            borderWidth: 1,
            borderColor: Theme.emeraldBorder,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Ionicons name="wallet" size={24} color={Theme.emerald} />
        </View>
        <ActivityIndicator size="small" color={Theme.emerald} />
        <Text style={{ color: Theme.textMuted, fontSize: 13, fontWeight: '500' }}>
          Loading your workspace...
        </Text>
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Theme.bg } }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <MobileAuthProvider>
          <AuthGate />
        </MobileAuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}