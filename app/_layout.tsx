// Este archivo se llama _layout.tsx y define el diseño principal de la aplicación, incluyendo la configuración de temas y la navegación entre pantallas.

import { DateProvider } from '@/contexts/DateContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
<<<<<<< HEAD

import { useColorScheme } from '@/hooks/use-color-scheme';
import { initDatabase } from '../src/database/database';
=======
>>>>>>> origin/EDev

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
<<<<<<< HEAD

  // Inicializar la base de datos al montar la app
  useEffect(() => {
    console.log('Inicializando base de datos...');
    initDatabase();
  }, []);

=======
  
>>>>>>> origin/EDev
  return (
    <SafeAreaProvider>
      <DateProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="calendar" options={{ headerShown: false }} />
            <Stack.Screen name="stats" options={{ headerShown: false }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </DateProvider>
    </SafeAreaProvider>
  );
}