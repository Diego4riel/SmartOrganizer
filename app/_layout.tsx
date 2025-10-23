// 📁 app/_layout.tsx (ACTUALIZADO con Notificaciones)
// ✅ Inicializa base de datos
// ✅ Solicita permisos de notificaciones
// ✅ Sincroniza notificaciones con tareas existentes
// ✅ Configura callback para sync automático

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useNotifications } from '@/hooks/useNotification';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DateProvider } from '../contexts/DateContext';
import {
  DBTaskRow,
  ensureDatabaseLoaded,
  initDatabase,
  obtenerTodasLasTareas,
  setNotificationSyncCallback
} from '../src/database/database';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const didInit = useRef(false);
  const {
    isInitialized: notificationsReady,
    permissionGranted,
    scheduleTaskNotification,
    updateAllNotifications
  } = useNotifications();
 
  // ===============================
  // 🚀 Inicialización de BD y Notificaciones
  // ===============================
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
   
    (async () => {
      try {
        console.log('[RootLayout] 🚀 Iniciando aplicación...');
        
        // 1. Inicializar base de datos
        console.log('[RootLayout] 📊 Inicializando base de datos...');
        await ensureDatabaseLoaded();
        await initDatabase();
        console.log('[RootLayout] ✅ BD lista');
        
        // 2. Esperar a que las notificaciones estén listas
        console.log('[RootLayout] 🔔 Esperando inicialización de notificaciones...');
      } catch (e) {
        console.error('[RootLayout] ❌ Error en inicialización:', e);
      }
    })();
  }, []);

  // ===============================
  // 🔄 Sincronizar notificaciones cuando estén listas
  // ===============================
  useEffect(() => {
    if (!notificationsReady || !permissionGranted) return;

    (async () => {
      try {
        console.log('[RootLayout] 🔄 Sincronizando notificaciones...');
        
        // Configurar callback para sincronización automática
        setNotificationSyncCallback(async (task: DBTaskRow) => {
          await scheduleTaskNotification(task);
        });
        
        // Sincronizar todas las tareas existentes
        const allTasks = obtenerTodasLasTareas();
        await updateAllNotifications(allTasks);
        
        console.log('[RootLayout] ✅ Notificaciones sincronizadas');
      } catch (e) {
        console.error('[RootLayout] ❌ Error al sincronizar notificaciones:', e);
      }
    })();
  }, [notificationsReady, permissionGranted, scheduleTaskNotification, updateAllNotifications]);
 
  return (
    <SafeAreaProvider>
      <DateProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="calendar" />
            <Stack.Screen name="stats" />
            <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </DateProvider>
    </SafeAreaProvider>
  );
}