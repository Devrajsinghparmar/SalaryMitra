import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileAuthProvider, useMobileAuth } from '../context/MobileAuthContext';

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
      <View style={{ flex: 1, backgroundColor: '#090d16', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#090d16' } }}>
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