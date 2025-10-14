import { getTasksByDate } from '@/constants/taskData';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CalendarScreen() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(24);

  const daysOfWeek = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const daysInMonth = [ 
    { day: 29, isCurrentMonth: false },
    { day: 30, isCurrentMonth: false },
    { day: 31, isCurrentMonth: false },
    ...Array.from({ length: 30 }, (_, i) => ({ day: i + 1, isCurrentMonth: true })),
    { day: 1, isCurrentMonth: false },
    { day: 2, isCurrentMonth: false },
  ];

  // Obtener tareas del día seleccionado agrupadas por prioridad
  const tasksForSelectedDate = getTasksByDate(selectedDate);
  
  const tasksByPriority = {
    alta: tasksForSelectedDate.filter(t => t.priority === 'alta'),
    media: tasksForSelectedDate.filter(t => t.priority === 'media'),
    baja: tasksForSelectedDate.filter(t => t.priority === 'baja'),
  };

  // Función para obtener el color según prioridad
  const getPriorityColor = (priority: 'alta' | 'media' | 'baja') => {
    if (priority === 'alta') return '#d94e46';
    if (priority === 'media') return '#e4d071';
    if (priority === 'baja') return '#8fd194';
    return '#d94e46';
  };

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientContainer}
    >
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.menuButton}>
            <Ionicons name="arrow-back" size={26} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>Septiembre</Text>
          <View style={styles.headerSpace} />
        </View>

        {/* CALENDARIO */}
        <View style={styles.calendarCard}>
          <LinearGradient
            colors={['#4a6cff', '#865cff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.weekDaysRow}
          >
            {daysOfWeek.map((day, index) => (
              <View key={index} style={styles.weekDayCell}>
                <Text style={styles.weekDayText}>{day}</Text>
              </View>
            ))}
          </LinearGradient>

          {/* Días */}
          <View style={styles.daysGrid}>
            {daysInMonth.map((item, index) => {
              const isSelected = item.day === selectedDate && item.isCurrentMonth;
              const isToday = item.day === 24 && item.isCurrentMonth;
              
              // Obtener tareas del día
              const dayTasks = item.isCurrentMonth ? getTasksByDate(item.day) : [];
              const hasAlta = dayTasks.some(t => t.priority === 'alta');
              const hasMedia = dayTasks.some(t => t.priority === 'media');
              const hasBaja = dayTasks.some(t => t.priority === 'baja');
              
              // Crear array de colores de puntos
              const priorityDots = [];
              if (hasAlta) priorityDots.push('#d94e46');
              if (hasMedia) priorityDots.push('#e4d071');
              if (hasBaja) priorityDots.push('#8fd194');

              return (
                <TouchableOpacity
                  key={index}
                  style={styles.dayCell}
                  onPress={() => item.isCurrentMonth && setSelectedDate(item.day)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isSelected && styles.daySelected,
                      isToday && !isSelected && styles.dayToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        !item.isCurrentMonth && styles.dayTextInactive,
                        isSelected && styles.dayTextSelected,
                      ]}
                    >
                      {item.day}
                    </Text>
                  </View>
                  {priorityDots.length > 0 && !isSelected && (
                    <View style={styles.priorityDotsContainer}>
                      {priorityDots.map((color, i) => (
                        <View
                          key={i}
                          style={[styles.priorityDot, { backgroundColor: color }]}
                        />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECCIÓN BLANCA */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          style={styles.whiteSection}
        >
          {/* Fecha seleccionada */}
          <View style={styles.selectedDateHeader}>
            <Text style={styles.selectedDateNumber}>{selectedDate}</Text>
            <Text style={styles.selectedDateDay}>Sep</Text>
          </View>

          {/* Mostrar mensaje si no hay tareas */}
          {tasksForSelectedDate.length === 0 ? (
            <View style={styles.noTasksContainer}>
              <Ionicons name="calendar-outline" size={48} color="#cbd5e1" />
              <Text style={styles.noTasksText}>No hay tareas para este día</Text>
            </View>
          ) : (
            <>
              {/* Prioridad Alta */}
              {tasksByPriority.alta.length > 0 && (
                <View style={styles.prioritySection}>
                  <View style={[styles.priorityHeader, { backgroundColor: getPriorityColor('alta') }]}>
                    <Text style={styles.priorityTitle}>Prioridad alta</Text>
                    <View style={styles.taskCount}>
                      <Text style={styles.taskCountText}>{tasksByPriority.alta.length}</Text>
                    </View>
                  </View>

                  <View style={styles.tasksList}>
                    {tasksByPriority.alta.map((task) => (
                      <View key={task.id} style={styles.taskItem}>
                        <View style={[styles.taskBullet, { backgroundColor: getPriorityColor('alta') }]} />
                        <Text style={styles.taskText}>{task.title}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Prioridad Media */}
              {tasksByPriority.media.length > 0 && (
                <View style={styles.prioritySection}>
                  <View style={[styles.priorityHeader, { backgroundColor: getPriorityColor('media') }]}>
                    <Text style={styles.priorityTitle}>Prioridad media</Text>
                    <View style={styles.taskCount}>
                      <Text style={styles.taskCountText}>{tasksByPriority.media.length}</Text>
                    </View>
                  </View>

                  <View style={styles.tasksList}>
                    {tasksByPriority.media.map((task) => (
                      <View key={task.id} style={styles.taskItem}>
                        <View style={[styles.taskBullet, { backgroundColor: getPriorityColor('media') }]} />
                        <Text style={styles.taskText}>{task.title}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Prioridad Baja */}
              {tasksByPriority.baja.length > 0 && (
                <View style={styles.prioritySection}>
                  <View style={[styles.priorityHeader, { backgroundColor: getPriorityColor('baja') }]}>
                    <Text style={styles.priorityTitle}>Prioridad baja</Text>
                    <View style={styles.taskCount}>
                      <Text style={styles.taskCountText}>{tasksByPriority.baja.length}</Text>
                    </View>
                  </View>

                  <View style={styles.tasksList}>
                    {tasksByPriority.baja.map((task) => (
                      <View key={task.id} style={styles.taskItem}>
                        <View style={[styles.taskBullet, { backgroundColor: getPriorityColor('baja') }]} />
                        <Text style={styles.taskText}>{task.title}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  menuButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  headerSpace: { width: 40 },

  calendarCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 10,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },

  weekDaysRow: {
    flexDirection: 'row',
    borderRadius: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  weekDayCell: { flex: 1, alignItems: 'center' },
  weekDayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },

  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  daySelected: { backgroundColor: '#4f7dff' },
  dayToday: { borderWidth: 2, borderColor: '#4f7dff' },
  dayText: { fontSize: 14, fontWeight: '600', color: '#000' },
  dayTextInactive: { color: '#bbb' },
  dayTextSelected: { color: '#fff', fontWeight: '800' },
  
  priorityDotsContainer: {
    position: 'absolute',
    bottom: 4,
    flexDirection: 'row',
    gap: 3,
  },
  priorityDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },

  whiteSection: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: 8,
  },
  scrollContent: { paddingBottom: 60 },

  selectedDateHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 10,
    backgroundColor: '#fff',
    gap: 8,
  },
  selectedDateNumber: { fontSize: 36, fontWeight: '800', color: '#000' },
  selectedDateDay: { fontSize: 18, fontWeight: '600', color: '#666' },

  noTasksContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  noTasksText: {
    marginTop: 16,
    fontSize: 16,
    color: '#94a3b8',
    fontWeight: '500',
  },

  prioritySection: {
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    overflow: 'hidden',
  },
  priorityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  priorityTitle: { fontSize: 15, fontWeight: '700', color: 'rgba(0,0,0,0.8)' },
  taskCount: {
    backgroundColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  taskCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(0,0,0,0.7)',
  },
  tasksList: { 
    backgroundColor: '#fff', 
    padding: 16,
  },
  taskItem: { 
    flexDirection: 'row', 
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  taskBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    marginRight: 12,
  },
  taskText: { 
    flex: 1, 
    fontSize: 14, 
    lineHeight: 20, 
    color: '#334155',
    fontWeight: '500',
  },
});