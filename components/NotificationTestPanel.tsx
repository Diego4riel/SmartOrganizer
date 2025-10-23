// components/NotificationTestPanel.tsx
// Panel de pruebas para verificar el sistema de notificaciones
// Úsalo temporalmente en tu pantalla principal para probar

import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNotifications } from '../hooks/useNotification';
import { crearTarea, obtenerTodasLasTareas } from '../src/database/database';

export function NotificationTestPanel() {
  const {
    isInitialized,
    permissionGranted,
    sendTestNotification,
    getScheduledNotifications,
    updateAllNotifications,
  } = useNotifications();

  const [scheduledCount, setScheduledCount] = useState<number>(0);

  // ===============================
  // 🧪 Funciones de prueba
  // ===============================

  const handleSendTest = async () => {
    try {
      await sendTestNotification();
      Alert.alert('✅ Éxito', 'Notificación de prueba enviada');
    } catch (error) {
      Alert.alert('❌ Error', 'No se pudo enviar la notificación');
    }
  };

  const handleCheckScheduled = async () => {
    try {
      const scheduled = await getScheduledNotifications();
      setScheduledCount(scheduled.length);
      
      const info = scheduled.map((n, i) => 
        `${i + 1}. ${n.content.title}\n   ID: ${n.identifier}\n   Fecha: ${n.trigger && 'date' in n.trigger ? new Date(n.trigger.date).toLocaleString('es-ES') : 'Inmediata'}`
      ).join('\n\n');

      Alert.alert(
        '📊 Notificaciones Programadas',
        `Total: ${scheduled.length}\n\n${info || 'No hay notificaciones programadas'}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('❌ Error', 'No se pudo obtener las notificaciones');
    }
  };

  const handleCreateTestTask = async () => {
    try {
      // Crear tarea que vence mañana
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2); // Vence en 2 días
      const dueDate = tomorrow.toISOString().split('T')[0];

      const taskId = crearTarea(
        'Tarea de prueba de notificación',
        'Esta tarea vence en 2 días y debería generar una notificación mañana a las 9 AM',
        'alta',
        null,
        dueDate,
        60,
        'medio'
      );

      Alert.alert(
        '✅ Tarea creada',
        `Tarea #${taskId} creada con vencimiento: ${dueDate}\n\nDeberías recibir una notificación mañana a las 9:00 AM`
      );

      // Refrescar conteo de notificaciones
      setTimeout(() => handleCheckScheduled(), 1000);
    } catch (error) {
      Alert.alert('❌ Error', 'No se pudo crear la tarea de prueba');
    }
  };

  const handleSyncAll = async () => {
    try {
      const tasks = obtenerTodasLasTareas();
      await updateAllNotifications(tasks);
      Alert.alert('✅ Sincronizado', `${tasks.length} tareas procesadas`);
      setTimeout(() => handleCheckScheduled(), 1000);
    } catch (error) {
      Alert.alert('❌ Error', 'No se pudo sincronizar');
    }
  };

  // ===============================
  // 🎨 UI
  // ===============================

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔔 Panel de Pruebas de Notificaciones</Text>
      
      {/* Estado del sistema */}
      <View style={styles.statusContainer}>
        <StatusItem 
          label="Sistema inicializado" 
          value={isInitialized} 
        />
        <StatusItem 
          label="Permisos concedidos" 
          value={permissionGranted} 
        />
        <StatusItem 
          label="Notificaciones programadas" 
          value={scheduledCount > 0}
          extra={`${scheduledCount}`}
        />
      </View>

      {/* Botones de acción */}
      <ScrollView style={styles.buttonsContainer}>
        <TestButton
          title="📬 Enviar notificación inmediata"
          onPress={handleSendTest}
          disabled={!permissionGranted}
        />

        <TestButton
          title="📊 Ver notificaciones programadas"
          onPress={handleCheckScheduled}
          disabled={!isInitialized}
        />

        <TestButton
          title="➕ Crear tarea de prueba (vence en 2 días)"
          onPress={handleCreateTestTask}
          disabled={!permissionGranted}
        />

        <TestButton
          title="🔄 Sincronizar todas las tareas"
          onPress={handleSyncAll}
          disabled={!permissionGranted}
        />
      </ScrollView>

      <Text style={styles.note}>
        💡 Tip: Las notificaciones se envían 1 día antes a las 9:00 AM
      </Text>
    </View>
  );
}

// ===============================
// 📦 Componentes auxiliares
// ===============================

function StatusItem({ 
  label, 
  value, 
  extra 
}: { 
  label: string; 
  value: boolean; 
  extra?: string;
}) {
  return (
    <View style={styles.statusItem}>
      <Text style={styles.statusLabel}>{label}</Text>
      <View style={styles.statusValue}>
        <Text style={[styles.statusDot, value ? styles.active : styles.inactive]}>
          {value ? '●' : '○'}
        </Text>
        {extra && <Text style={styles.statusExtra}>{extra}</Text>}
      </View>
    </View>
  );
}

function TestButton({ 
  title, 
  onPress, 
  disabled 
}: { 
  title: string; 
  onPress: () => void; 
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

// ===============================
// 🎨 Estilos
// ===============================

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    marginVertical: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  statusContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statusLabel: {
    fontSize: 14,
    color: '#666',
  },
  statusValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    fontSize: 20,
  },
  active: {
    color: '#4CAF50',
  },
  inactive: {
    color: '#999',
  },
  statusExtra: {
    fontSize: 14,
    color: '#705efb',
    fontWeight: '600',
  },
  buttonsContainer: {
    maxHeight: 300,
  },
  button: {
    backgroundColor: '#705efb',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  buttonTextDisabled: {
    color: '#999',
  },
  note: {
    marginTop: 15,
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});