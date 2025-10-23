// hooks/useNotifications.ts
// Hook personalizado para gestionar notificaciones en la app
// - Inicialización automática de permisos
// - Sincronización con base de datos
// - Listeners para notificaciones recibidas y clickeadas

import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { DBTaskRow } from '../src/database/database';
import * as NotificationService from '../src/services/notificationService';

export function useNotifications() {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  // ===============================
  // 🚀 Inicializar notificaciones
  // ===============================
  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      try {
        console.log('[useNotifications] Inicializando sistema de notificaciones...');
        
        // Solicitar permisos
        const granted = await NotificationService.requestNotificationPermissions();
        
        if (isMounted) {
          setPermissionGranted(granted);
          setIsInitialized(true);
          console.log(`[useNotifications] ✅ Inicializado (permisos: ${granted})`);
        }
      } catch (error) {
        console.error('[useNotifications] ❌ Error en inicialización:', error);
        if (isMounted) {
          setIsInitialized(true);
        }
      }
    }

    initialize();

    return () => {
      isMounted = false;
    };
  }, []);

  // ===============================
  // 👂 Listeners de notificaciones
  // ===============================
  useEffect(() => {
    if (!isInitialized) return;

    // Listener cuando se recibe una notificación (app en foreground)
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('[useNotifications] 📬 Notificación recibida:', notification.request.content.title);
        // Aquí puedes agregar lógica adicional cuando se recibe una notificación
      }
    );

    // Listener cuando el usuario toca una notificación
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('[useNotifications] 👆 Notificación tocada');
        const data = response.notification.request.content.data as NotificationService.NotificationData;
        
        if (data?.taskId) {
          console.log(`[useNotifications] Navegando a tarea ${data.taskId}`);
          // Aquí puedes agregar navegación a la tarea específica
          // Por ejemplo: router.push(`/task/${data.taskId}`);
        }
      }
    );

    // Cleanup
    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [isInitialized]);

  // ===============================
  // 📤 Funciones expuestas
  // ===============================
  
  // Programar notificación para una tarea
  const scheduleTaskNotification = async (task: DBTaskRow) => {
    if (!permissionGranted) {
      console.warn('[useNotifications] ⚠️ No hay permisos para programar notificación');
      return null;
    }
    return await NotificationService.scheduleTaskNotification(task);
  };

  // Cancelar notificación de una tarea
  const cancelTaskNotification = async (taskId: number) => {
    return await NotificationService.cancelTaskNotification(taskId);
  };

  // Actualizar todas las notificaciones
  const updateAllNotifications = async (tasks: DBTaskRow[]) => {
    if (!permissionGranted) {
      console.warn('[useNotifications] ⚠️ No hay permisos para actualizar notificaciones');
      return;
    }
    return await NotificationService.updateAllTaskNotifications(tasks);
  };

  // Cancelar todas las notificaciones
  const cancelAllNotifications = async () => {
    return await NotificationService.cancelAllNotifications();
  };

  // Obtener notificaciones programadas
  const getScheduledNotifications = async () => {
    return await NotificationService.getScheduledNotifications();
  };

  // Enviar notificación de prueba
  const sendTestNotification = async () => {
    if (!permissionGranted) {
      console.warn('[useNotifications] ⚠️ No hay permisos para enviar notificación');
      return null;
    }
    return await NotificationService.sendImmediateNotification(
      '🎉 Notificación de prueba',
      'El sistema de notificaciones está funcionando correctamente',
      {
        taskId: 'test',
        taskTitle: 'Prueba',
        type: 'reminder',
      }
    );
  };

  return {
    isInitialized,
    permissionGranted,
    scheduleTaskNotification,
    cancelTaskNotification,
    updateAllNotifications,
    cancelAllNotifications,
    getScheduledNotifications,
    sendTestNotification,
  };
}