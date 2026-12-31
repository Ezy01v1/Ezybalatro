import { Jersey15_400Regular } from '@expo-google-fonts/jersey-15';
import { VT323_400Regular } from '@expo-google-fonts/vt323';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { queryClient } from '@/api/queryClient';
import { ensureGuestSession } from '@/auth/session';
import { BackgroundMusic } from '@/feedback/BackgroundMusic';
import { useGame } from '@/game/store';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const pathname = usePathname();
  const hydrate = useGame((s) => s.hydrate);
  const [fontsLoaded, fontError] = useFonts({
    Jersey15_400Regular,
    VT323_400Regular,
    NaipesIcons: require('../../assets/fonts/NaipesIcons.ttf'),
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    void ensureGuestSession();
  }, []);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={styles.root}>
        <BackgroundMusic inRun={pathname === '/run'} />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'fade',
          }}
        />
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
