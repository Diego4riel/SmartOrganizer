// calendar.tsx - Versión con rangos de tareas y corrección de zona horaria local

import { useDateContext } from '@/contexts/DateContext';
import {
  convertirTareaDBaTask,
  ensureDatabaseLoaded,
  obtenerTareasPorFecha,
  obtenerTodasLasTareas,
  type UITask,
} from '@/src/database/database';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Task = UITask;

// ==========================================================
// 🎯 CORRECCIÓN FECHAS: Función para formatear fechas localmente
// Esto asegura que la fecha se guarde y filtre como YYYY-MM-DD sin desfase UTC.
// ==========================================================
const getFormattedDate = (day: number, month: number, year: number): string => {
  // El mes es base 0 en JS, pero el formato YYYY-MM-DD usa base 1 (1-12)
  const m = month + 1; 
  return `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
// ==========================================================


export default function CalendarScreen() {
  const router = useRouter();
  const { calendarDate, setCalendarDate } = useDateContext(); 
  
  const [currentMonth, setCurrentMonth] = useState(calendarDate.getMonth());
  const [currentYear, setCurrentYear] = useState(calendarDate.getFullYear());
  const [tasksForSelectedDate, setTasksForSelectedDate] = useState<Task[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [dbReady, setDbReady] = useState(false);
  const didInit = useRef(false);
  const hasSetTodayRef = useRef(false);

  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
                      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  
  const daysOfWeek = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    (async () => {
      try {
        await ensureDatabaseLoaded();
        setDbReady(true);
      } catch (error) {
        console.error('❌ Error al cargar DB en calendar:', error);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hasSetTodayRef.current && dbReady) {
      const today = new Date();
      setCalendarDate(today);
      setCurrentMonth(today.getMonth());
      setCurrentYear(today.getFullYear());
      hasSetTodayRef.current = true;
    }
  }, [dbReady, setCalendarDate]);

  const cargarTareas = useCallback(() => {
    if (!dbReady) return;
    
    try {
      // 🎯 Aquí se llama a la función de la base de datos (database.ts) para la lista inferior.
      const tareasDB = obtenerTareasPorFecha(
        calendarDate.getDate(),
        calendarDate.getMonth(),
        calendarDate.getFullYear()
      );
      
      const tareasConvertidas = tareasDB.map(convertirTareaDBaTask);
      setTasksForSelectedDate(tareasConvertidas);

      const todasTareasDB = obtenerTodasLasTareas();
      const todasTareasConvertidas = todasTareasDB.map(convertirTareaDBaTask);
      setAllTasks(todasTareasConvertidas);
      
    } catch (error) {
      console.error('Error al cargar tareas del calendario:', error);
      setTasksForSelectedDate([]);
    }
  }, [calendarDate, dbReady]);

  useFocusEffect(
    useCallback(() => {
      if (dbReady) cargarTareas();
    }, [dbReady, cargarTareas])
  );

  useEffect(() => {
    if (dbReady) cargarTareas();
  }, [calendarDate, dbReady, cargarTareas]);

  useEffect(() => {
    setCurrentMonth(calendarDate.getMonth());
    setCurrentYear(calendarDate.getFullYear());
  }, [calendarDate]);

  const goToPreviousMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  // El día 0 de JS es Domingo, queremos que Lun sea 0.
  const adjustedFirstDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1; 

  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();
  const prevMonthDays = Array.from(
    { length: adjustedFirstDay },
    (_, i) => ({ 
        day: daysInPrevMonth - adjustedFirstDay + i + 1, 
        isCurrentMonth: false,
        month: currentMonth - 1 < 0 ? 11 : currentMonth - 1,
        year: currentMonth - 1 < 0 ? currentYear - 1 : currentYear,
    })
  );

  const currentMonthDays = Array.from(
    { length: daysInCurrentMonth },
    (_, i) => ({ 
        day: i + 1, 
        isCurrentMonth: true,
        month: currentMonth,
        year: currentYear,
    })
  );

  const nextMonth = currentMonth + 1 > 11 ? 0 : currentMonth + 1;
  const nextYear = currentMonth + 1 > 11 ? currentYear + 1 : currentYear;

  const totalDays = prevMonthDays.length + currentMonthDays.length;
  const nextMonthDaysCount = totalDays % 7 === 0 ? 0 : 7 - (totalDays % 7);
  const nextMonthDays = Array.from(
    { length: nextMonthDaysCount },
    (_, i) => ({ 
        day: i + 1, 
        isCurrentMonth: false,
        month: nextMonth,
        year: nextYear,
    })
  );

  const daysInMonth = [...prevMonthDays, ...currentMonthDays, ...nextMonthDays];

  const now = new Date();
  const todayDay = now.getDate();
  const todayMonth = now.getMonth();
  const todayYear = now.getFullYear();

  const tasksByPriority = {
    alta: tasksForSelectedDate.filter(t => t.priority === 'alta'),
    media: tasksForSelectedDate.filter(t => t.priority === 'media'),
    baja: tasksForSelectedDate.filter(t => t.priority === 'baja'),
  };

  const getPriorityColor = (priority: 'alta' | 'media' | 'baja') => {
    if (priority === 'alta') return '#d94e46';
    if (priority === 'media') return '#e4d071';
    if (priority === 'baja') return '#8fd194';
    return '#d94e46';
  };

  const isDateInTaskRange = (day: number, month: number, year: number, task: Task): boolean => {
    if (!task.startDate || !task.dueDate) return false;
    
    // 🎯 CORRECCIÓN: Usar la función auxiliar para obtener la fecha local correcta (YYYY-MM-DD)
    const dateStr = getFormattedDate(day, month, year); 
    
    // La fecha seleccionada debe estar entre el inicio y el fin (ambos inclusive)
    return dateStr >= task.startDate && dateStr <= task.dueDate;
  };

  const getTaskRangesForDay = (day: number, month: number, year: number): { priority: 'alta' | 'media' | 'baja', count: number }[] => {
    // Necesitamos la fecha en formato YYYY-MM-DD para la comparación
    const dateStr = getFormattedDate(day, month, year);

    const tasksInRange = allTasks.filter(task => {
        const start = task.startDate;
        const end = task.dueDate;
        const statusOK = task.status !== 'finalizado' && !task.completed;

        if (!statusOK) return false;

        // 1. Tarea con rango (Start y End)
        if (start && end) {
            return dateStr >= start && dateStr <= end;
        }

        // 2. Tarea con solo Fecha de Inicio (activa desde el inicio en adelante)
        if (start && !end) {
            return dateStr >= start;
        }
        
        // 3. Tarea con solo Fecha de Vencimiento (activa solo en la fecha de vencimiento)
        if (end && !start) {
            return dateStr === end;
        }

        // 4. Tarea sin fechas (no debería aparecer en el calendario por rango, pero la mantenemos por consistencia)
        if (!start && !end) {
            return false; 
        }

        return false;
    });

    const grouped = tasksInRange.reduce((acc, task) => {
      const priority = task.priority;
      if (!acc[priority]) acc[priority] = 0;
      acc[priority]++;
      return acc;
    }, {} as Record<'alta' | 'media' | 'baja', number>);

    return (['alta', 'media', 'baja'] as const)
      .filter(p => grouped[p] > 0)
      .map(p => ({ priority: p, count: grouped[p] }));
  };

  const handleDayPress = (day: number, month: number, year: number) => {
    // 🎯 Crear la fecha usando componentes (año, mes, día) para asegurar que se use la hora local
    const newDate = new Date(year, month, day); 
    setCalendarDate(newDate);
  };

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#3b6cff' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>Cargando calendario...</Text>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientContainer}
    >
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.menuButton}>
            <Ionicons name="arrow-back" size={26} color="#fff" />
          </TouchableOpacity>
          <View style={styles.monthTitleContainer}>
            <View style={styles.monthNavigation}>
              <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
                <Ionicons name="chevron-back" size={20} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>{monthNames[currentMonth]} {currentYear}</Text>
              <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
                <Ionicons name="chevron-forward" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.menuButton} />
        </View>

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

          <View style={styles.daysGrid}>
            {daysInMonth.map((item, index) => {
              const isSelected = 
                item.day === calendarDate.getDate() && 
                currentMonth === calendarDate.getMonth() &&
                currentYear === calendarDate.getFullYear() &&
                item.isCurrentMonth;
              
              const isToday = 
                item.day === todayDay && 
                currentMonth === todayMonth && 
                currentYear === todayYear && 
                item.isCurrentMonth;
              
              const taskRanges = item.isCurrentMonth ? getTaskRangesForDay(item.day, currentMonth, currentYear) : [];

              return (
                <TouchableOpacity
                  key={index}
                  style={styles.dayCell}
                  onPress={() => item.isCurrentMonth && handleDayPress(item.day, item.month, item.year)}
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
                  {taskRanges.length > 0 && !isSelected && (
                    <View style={styles.taskRangesContainer}>
                      {taskRanges.map((range, i) => (
                        <View
                          key={i}
                          style={[
                            styles.taskRangeBar,
                            { backgroundColor: getPriorityColor(range.priority) }
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          style={styles.whiteSection}
        >
          <View style={styles.selectedDateHeader}>
            <Text style={styles.selectedDateNumber}>{calendarDate.getDate()}</Text>
            <Text style={styles.selectedDateDay}>
              {monthNames[calendarDate.getMonth()].slice(0, 3)}
            </Text>
          </View>

          {tasksForSelectedDate.length === 0 ? (
            <View style={styles.noTasksContainer}>
              <Ionicons name="calendar-outline" size={48} color="#cbd5e1" />
              <Text style={styles.noTasksText}>No hay tareas para este día</Text>
            </View>
          ) : (
            <>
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
  monthTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  monthNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  navButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    minWidth: 180,
    textAlign: 'center',
  },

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
    overflow: 'hidden',
  },
  daySelected: { 
    backgroundColor: '#4f7dff',
    borderRadius: 18,
  },
  dayToday: { 
    borderWidth: 2, 
    borderColor: '#4f7dff',
    borderRadius: 18,
  },
  dayText: { fontSize: 14, fontWeight: '600', color: '#000' },
  dayTextInactive: { color: '#bbb' },
  dayTextSelected: { color: '#fff', fontWeight: '800' },
  
  taskRangesContainer: {
    position: 'absolute',
    bottom: 2,
    flexDirection: 'column',
    gap: 2,
    alignItems: 'center',
  },
  taskRangeBar: {
    width: 32,
    height: 3,
    borderRadius: 1.5,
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