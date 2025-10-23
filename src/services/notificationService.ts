// src/services/notificationService.ts
// Servicio completo de notificaciones para SmartOrganizer
// - Gestión de permisos
// - Programación de notificaciones
// - Notificaciones de tareas próximas a vencer (1 día antes)
// - Limpieza de notificaciones antiguas

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { DBTaskRow } from '../database/database';

// ===============================
// 🔧 Configuración de comportamiento
// ===============================
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ===============================
// 📋 Tipos
// ===============================
export type NotificationData = {
  taskId: string;
  taskTitle: string;
  type: 'due_soon' | 'overdue' | 'reminder';
};

// ===============================
// 🔐 Permisos
// ===============================
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('⚠️ Permisos de notificación denegados');
      return false;
    }

    // Configurar canal de notificaciones para Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('task-reminders', {
        name: 'Recordatorios de Tareas',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#705efbff',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      });
    }

    console.log('✅ Permisos de notificación concedidos');
    return true;
  } catch (error) {
    console.error('❌ Error al solicitar permisos:', error);
    return false;
  }
}

// ===============================
// 📅 Programar notificación para tarea
// ===============================
export async function scheduleTaskNotification(task: DBTaskRow): Promise<string | null> {
  try {
    // Solo programar si la tarea no está completada y tiene fecha de vencimiento
    if (task.completed === 1 || task.status === 'finalizado' || !task.due_date) {
      return null;
    }

    // Parsear fecha de vencimiento
    const dueDate = new Date(task.due_date);
    if (isNaN(dueDate.getTime())) {
      console.warn(`⚠️ Fecha inválida para tarea ${task.id}`);
      return null;
    }

    // Calcular fecha de notificación (1 día antes a las 9:00 AM)
    const notificationDate = new Date(dueDate);
    notificationDate.setDate(notificationDate.getDate() - 1);
    notificationDate.setHours(9, 0, 0, 0);

    // No programar si la fecha de notificación ya pasó
    const now = new Date();
    if (notificationDate <= now) {
      console.log(`⏰ Fecha de notificación ya pasó para tarea ${task.id}`);
      return null;
    }

    // Cancelar notificación existente para esta tarea
    await cancelTaskNotification(task.id);

    // Crear el contenido de la notificación
    const notificationContent: Notifications.NotificationContentInput = {
      title: '⏰ Tarea próxima a vencer',
      body: `${task.title} vence mañana`,
      data: {
        taskId: String(task.id),
        taskTitle: task.title,
        type: 'due_soon',
      } as NotificationData,
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.HIGH,
      ...(Platform.OS === 'android' && {
        channelId: 'task-reminders',
      }),
    };

    // Programar la notificación
    const trigger: Notifications.NotificationTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: notificationDate,
    };

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: notificationContent,
      trigger,
      identifier: `task-${task.id}`,
    });

    console.log(`✅ Notificación programada para tarea ${task.id} el ${notificationDate.toISOString()}`);
    return notificationId;
  } catch (error) {
    console.error(`❌ Error al programar notificación para tarea ${task.id}:`, error);
    return null;
  }
}

// ===============================
// 🗑️ Cancelar notificación de tarea
// ===============================
export async function cancelTaskNotification(taskId: number): Promise<void> {
  try {
    const identifier = `task-${taskId}`;
    await Notifications.cancelScheduledNotificationAsync(identifier);
    console.log(`🗑️ Notificación cancelada para tarea ${taskId}`);
  } catch (error) {
    console.error(`❌ Error al cancelar notificación para tarea ${taskId}:`, error);
  }
}

// ===============================
// 🔄 Actualizar notificaciones de todas las tareas
// ===============================
export async function updateAllTaskNotifications(tasks: DBTaskRow[]): Promise<void> {
  try {
    console.log(`🔄 Actualizando notificaciones para ${tasks.length} tareas...`);

    // Obtener todas las notificaciones programadas actualmente
    const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
    const taskNotificationIds = new Set(
      scheduledNotifications
        .filter(n => n.identifier.startsWith('task-'))
        .map(n => n.identifier)
    );

    // Cancelar notificaciones de tareas que ya no existen
    const currentTaskIds = new Set(tasks.map(t => `task-${t.id}`));
    const toCancel = Array.from(taskNotificationIds).filter(id => !currentTaskIds.has(id));
    
    for (const identifier of toCancel) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    }

    // Programar notificaciones para todas las tareas activas
    let scheduled = 0;
    for (const task of tasks) {
      const result = await scheduleTaskNotification(task);
      if (result) scheduled++;
    }

    console.log(`✅ ${scheduled} notificaciones programadas, ${toCancel.length} canceladas`);
  } catch (error) {
    console.error('❌ Error al actualizar notificaciones:', error);
  }
}

// ===============================
// 🧹 Limpiar todas las notificaciones
// ===============================
export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log('🧹 Todas las notificaciones han sido canceladas');
  } catch (error) {
    console.error('❌ Error al cancelar todas las notificaciones:', error);
  }
}

// ===============================
// 📊 Obtener notificaciones programadas
// ===============================
export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  try {
    const notifications = await Notifications.getAllScheduledNotificationsAsync();
    console.log(`📊 ${notifications.length} notificaciones programadas`);
    return notifications;
  } catch (error) {
    console.error('❌ Error al obtener notificaciones programadas:', error);
    return [];
  }
}

// ===============================
// 🔔 Enviar notificación inmediata (para testing)
// ===============================
export async function sendImmediateNotification(
  title: string,
  body: string,
  data?: NotificationData
): Promise<string> {
  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
        ...(Platform.OS === 'android' && {
          channelId: 'task-reminders',
        }),
      },
      trigger: null, // null = inmediata
    });

    console.log(`✅ Notificación inmediata enviada: ${notificationId}`);
    return notificationId;
  } catch (error) {
    console.error('❌ Error al enviar notificación inmediata:', error);
    throw error;
  }
}