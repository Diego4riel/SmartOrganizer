import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { DBTaskRow } from '../database/database';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export type NotificationData = {
  taskId: string;
  taskTitle: string;
  type: 'due_soon' | 'overdue' | 'reminder' | 'start_day' | 'overdue_day' | 'daily_summary';
};

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Permisos de notificación denegados');
      return false;
    }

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

    console.log('Permisos de notificación concedidos');
    return true;
  } catch (error) {
    console.error('Error al solicitar permisos:', error);
    return false;
  }
}

export async function scheduleTaskNotification(task: DBTaskRow): Promise<string | null> {
  await cancelTaskNotification(task.id);

  if (task.completed === 1 || task.status === 'finalizado') {
    return null;
  }
  
  const scheduledIds: string[] = [];
  const now = new Date();

  if (task.due_date) {
    const dueDate = new Date(task.due_date);
    const notificationDate = new Date(dueDate);
    notificationDate.setDate(notificationDate.getDate() - 1);
    notificationDate.setHours(9, 0, 0, 0);

    if (notificationDate > now) {
      const content: Notifications.NotificationContentInput = {
        title: 'Tarea próxima a vencer',
        body: `${task.title} vence mañana`,
        data: { taskId: String(task.id), taskTitle: task.title, type: 'due_soon' } as NotificationData,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
        ...(Platform.OS === 'android' && { channelId: 'task-reminders' }),
      };
      
      const trigger: Notifications.NotificationTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationDate,
      };

      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger,
        identifier: `task-due-${task.id}`,
      });
      scheduledIds.push(notificationId);
      console.log(`Notif. de Vencimiento para ${task.id} el ${notificationDate.toISOString()}`);
    }
  }
  
  if (task.start_date) {
    const startDate = new Date(task.start_date);
    const notificationDate = new Date(startDate);
    notificationDate.setHours(9, 0, 0, 0);

    if (notificationDate > now && notificationDate.toISOString().split('T')[0] >= now.toISOString().split('T')[0]) {
      const content: Notifications.NotificationContentInput = {
        title: '¡Es hora de empezar!',
        body: `${task.title} debe comenzar hoy. ¡A por ello!`,
        data: { taskId: String(task.id), taskTitle: task.title, type: 'start_day' } as NotificationData,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.DEFAULT,
        ...(Platform.OS === 'android' && { channelId: 'task-reminders' }),
      };
      
      const trigger: Notifications.NotificationTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationDate,
      };

      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger,
        identifier: `task-start-${task.id}`,
      });
      scheduledIds.push(notificationId);
      console.log(`Notif. de Inicio para ${task.id} el ${notificationDate.toISOString()}`);
    }
  }

  return scheduledIds.join(',');
}

export async function cancelTaskNotification(taskId: number): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(`task-due-${taskId}`);
    await Notifications.cancelScheduledNotificationAsync(`task-start-${taskId}`);
    console.log(`Notificaciones de task-${taskId} canceladas`);
  } catch (error) {
    console.error(`Error al cancelar notificación para tarea ${taskId}:`, error);
  }
}

export async function updateAllTaskNotifications(tasks: DBTaskRow[]): Promise<void> {
  try {
    console.log(`Actualizando notificaciones para ${tasks.length} tareas...`);

    const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
    const taskNotificationIds = new Set(
      scheduledNotifications
        .filter(n => n.identifier.startsWith('task-'))
        .map(n => n.identifier)
    );

    const currentTaskIds = new Set(tasks.map(t => `task-due-${t.id}`).concat(tasks.map(t => `task-start-${t.id}`)));
    const toCancel = Array.from(taskNotificationIds).filter(id => !currentTaskIds.has(id));
    
    for (const identifier of toCancel) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    }

    let scheduled = 0;
    for (const task of tasks) {
      const result = await scheduleTaskNotification(task);
      if (result) scheduled++;
    }

    console.log(`${scheduled} notificaciones de tareas programadas, ${toCancel.length} canceladas`);
  } catch (error) {
    console.error('Error al actualizar notificaciones:', error);
  }
}

export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    console.log('Todas las notificaciones han sido canceladas');
  } catch (error) {
    console.error('Error al cancelar todas las notificaciones:', error);
  }
}

export async function getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
  try {
    const notifications = await Notifications.getAllScheduledNotificationsAsync();
    console.log(`${notifications.length} notificaciones programadas`);
    return notifications;
  } catch (error) {
    console.error('Error al obtener notificaciones programadas:', error);
    return [];
  }
}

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
      trigger: null,
    });

    console.log(`Notificación inmediata enviada: ${notificationId}`);
    return notificationId;
  } catch (error) {
    console.error('Error al enviar notificación inmediata:', error);
    throw error;
  }
}

export async function scheduleDailySummaryNotification(
  getDailySummary: () => { pendientesHoy: number; vencidas: number; enCurso: number; }
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync('daily-summary-morning');
  await Notifications.cancelScheduledNotificationAsync('daily-summary-random');

  const summary = getDailySummary();
  const totalTasks = summary.pendientesHoy + summary.enCurso;

  if (summary.vencidas > 0) {
    const content: Notifications.NotificationContentInput = {
      title: 'Atención! Tareas Vencidas',
      body: `Tienes ${summary.vencidas} tareas que debiste haber completado antes. ¡Revisa tu lista ahora!`,
      data: { type: 'overdue_day' } as NotificationData,
      priority: Notifications.AndroidNotificationPriority.MAX,
      ...(Platform.OS === 'android' && { channelId: 'task-reminders' }),
    };

    const trigger: Notifications.NotificationTriggerInput = { 
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      channelId: Platform.OS === 'android' ? 'task-reminders' : undefined,
      hour: 7,
      minute: 0,
    };

    await Notifications.scheduleNotificationAsync({
      content,
      trigger,
      identifier: 'daily-summary-morning',
    });
    console.log(`Notif. de Vencidas programada para 7:00 AM`);
  }
  
  if (totalTasks > 0) {
      const isMotivational = Math.random() > 0.5;
      
      const randomHour = Math.floor(Math.random() * (19 - 9 + 1) + 9);
      const randomMinute = Math.floor(Math.random() * 60);

      const title = isMotivational 
          ? 'No te quedes atrás!'
          : 'Echemos un vistazo a tu día';
          
      const body = isMotivational
          ? `Tienes ${totalTasks} tareas activas hoy. ¡Concentración para completarlas!`
          : `Veamos qué tienes que hacer hoy: ${summary.pendientesHoy} por hacer y ${summary.enCurso} en curso.`;

      const content: Notifications.NotificationContentInput = {
          title,
          body,
          data: { type: 'daily_summary' } as NotificationData,
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
          ...(Platform.OS === 'android' && { channelId: 'task-reminders' }),
      };

      const trigger: Notifications.NotificationTriggerInput = { 
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          channelId: Platform.OS === 'android' ? 'task-reminders' : undefined,
          hour: randomHour,
          minute: randomMinute,
      };

      await Notifications.scheduleNotificationAsync({
          content,
          trigger,
          identifier: 'daily-summary-random',
      });
      console.log(`Notif. de Resumen/Motivación programada para ${randomHour}:${String(randomMinute).padStart(2, '0')}`);
  }
}