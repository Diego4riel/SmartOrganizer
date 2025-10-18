// 📁 app/_layout.tsx

import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { DateProvider } from '../contexts/DateContext';
import { ensureDatabaseLoaded, initDatabase } from '../src/database/database';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const didInit = useRef(false);

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    (async () => {
      try {
        console.log('[RootLayout] Inicializando base de datos...');
        await ensureDatabaseLoaded(); // abrir DB (singleton)
        await initDatabase();         // crear/verificar tablas
        console.log('[RootLayout] ✅ BD lista');
      } catch (e) {
        console.error('[RootLayout] ❌ Error init BD:', e);
      }
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <DateProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </DateProvider>
    </SafeAreaProvider>
  );
}
