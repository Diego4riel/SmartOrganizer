import { useDateContext } from '@/contexts/DateContext';
import {
  cambiarEstadoTarea,
  convertirTareaDBaTask,
  eliminarTarea,
  ensureDatabaseLoaded,
  exportarBaseDeDatos,
  obtenerTareasPorFecha,
  obtenerTodasLasTareas,
  type UITask
} from '@/src/database/database';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView } from 'react-native-safe-area-context';

type Task = UITask;

const getFormattedDate = (day: number, month: number, year: number): string => {
  const m = month + 1; 
  return `${year}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isTaskOverdue(task: Task): boolean {
  if (task.status === 'finalizado' || task.completed) {
    return false;
  }
 
  if (!task.dueDate) {
    return false;
  }
 
  const today = getFormattedDate(new Date().getDate(), new Date().getMonth(), new Date().getFullYear());
  return today > task.dueDate;
}

function getTaskStatus(task: Task): 'pendiente' | 'en_curso' | 'finalizado' {
  if (task.status) return task.status;
  if (task.completed) return 'finalizado';
  return 'pendiente';
}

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

  // Estados para el modal de detalle
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusAnimating, setStatusAnimating] = useState(false);
  const statusScale = useRef(new Animated.Value(1)).current;
  const statusOpacity = useRef(new Animated.Value(1)).current;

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

  async function playSuccessSound() {
    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/success.mp3'),
        { shouldPlay: true }
      );
      setSound(newSound);
     
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          newSound.unloadAsync();
        }
      });
    } catch (error) {
      console.log('Error al reproducir sonido:', error);
    }
  }

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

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

  const getTaskRangesForDay = (day: number, month: number, year: number): { priority: 'alta' | 'media' | 'baja', count: number }[] => {
    const dateStr = getFormattedDate(day, month, year);

    const tasksInRange = allTasks.filter(task => {
        const start = task.startDate;
        const end = task.dueDate;
        const statusOK = task.status !== 'finalizado' && !task.completed;

        if (!statusOK) return false;

        if (start && end) {
            return dateStr >= start && dateStr <= end;
        }

        if (start && !end) {
            return dateStr >= start;
        }
        
        if (end && !start) {
            return dateStr === end;
        }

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
    const newDate = new Date(year, month, day); 
    setCalendarDate(newDate);
    
    setCurrentMonth(month);
    setCurrentYear(year);
  };

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedTask(null);
    }, 300);
  };

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorModalVisible(true);
  };

  const handleDeleteTask = (task: Task) => {
    setTaskToDelete(task);
    setDeleteModalVisible(true);
  };

  const confirmDeleteTask = () => {
    if (!taskToDelete) return;
   
    const ok = eliminarTarea(Number(taskToDelete.id));
    if (ok) {
      setSuccessMessage('¡Tarea eliminada correctamente!');
      setSuccessModalVisible(true);
      cargarTareas();
      exportarBaseDeDatos();
      closeModal();
      setDeleteModalVisible(false);
      setTaskToDelete(null);
    } else {
      showError('No se pudo eliminar la tarea');
      setDeleteModalVisible(false);
    }
  };

  const cambiarEstado = (task: Task, nuevoEstado: 'pendiente' | 'en_curso' | 'finalizado') => {
    const ok = cambiarEstadoTarea(Number(task.id), nuevoEstado);
    if (!ok) {
      showError('No se pudo cambiar el estado');
      return;
    }

    if (nuevoEstado === 'finalizado') {
      playSuccessSound();
    }

    setStatusAnimating(true);

    const completada = nuevoEstado === 'finalizado';
    const updatedTask: Task = { ...task, completed: completada, status: nuevoEstado };
   
    setSelectedTask(updatedTask);

    setTasksForSelectedDate((prev) =>
      prev.map((t) => (t.id === updatedTask.id ? updatedTask : t))
    );

    Animated.parallel([
      Animated.timing(statusOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(statusScale, { toValue: 0.85, duration: 150, useNativeDriver: true }),
    ]).start(() => {
     
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(statusOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
          Animated.spring(statusScale, { toValue: 1, friction: 4, tension: 50, useNativeDriver: true }),
        ]).start(() => {
          setStatusAnimating(false);
          exportarBaseDeDatos();
          cargarTareas();
        });
      }, 10);
    });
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
                item.month === calendarDate.getMonth() &&
                item.year === calendarDate.getFullYear();
              
              const isToday = 
                item.day === todayDay && 
                item.month === todayMonth && 
                item.year === todayYear;
              
              const taskRanges = item.isCurrentMonth 
                ? getTaskRangesForDay(item.day, item.month, item.year)
                : [];

              return (
                <TouchableOpacity
                  key={index}
                  style={styles.dayCell}
                  onPress={() => handleDayPress(item.day, item.month, item.year)}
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
                      <TouchableOpacity 
                        key={task.id} 
                        style={styles.taskItem}
                        onPress={() => openTaskDetail(task)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.taskBullet, { backgroundColor: getPriorityColor('alta') }]} />
                        <Text style={styles.taskText}>{task.title}</Text>
                      </TouchableOpacity>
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
                      <TouchableOpacity 
                        key={task.id} 
                        style={styles.taskItem}
                        onPress={() => openTaskDetail(task)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.taskBullet, { backgroundColor: getPriorityColor('media') }]} />
                        <Text style={styles.taskText}>{task.title}</Text>
                      </TouchableOpacity>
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
                      <TouchableOpacity 
                        key={task.id} 
                        style={styles.taskItem}
                        onPress={() => openTaskDetail(task)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.taskBullet, { backgroundColor: getPriorityColor('baja') }]} />
                        <Text style={styles.taskText}>{task.title}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Modal de detalle de tarea */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View
              style={[
                styles.modalHeader,
                { backgroundColor: selectedTask ? getPriorityColor(selectedTask.priority) : '#d94e46' }
              ]}
            >
              <TouchableOpacity onPress={closeModal} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Detalle de tarea</Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {selectedTask && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.taskDetailContainer}>
                  {isTaskOverdue(selectedTask) && (
                    <View style={styles.overdueAlert}>
                      <Ionicons name="warning" size={24} color="#ef4444" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.overdueAlertTitle}>¡Tarea vencida!</Text>
                        <Text style={styles.overdueAlertText}>Esta tarea ya pasó su fecha límite</Text>
                      </View>
                    </View>
                  )}

                  <View style={styles.taskDetailHeader}>
                    <Text style={styles.taskDetailTitle}>{selectedTask.title}</Text>
                    <View>
                      {selectedTask.startDate && (
                        <Text style={styles.taskDetailDate}>Inicio: {selectedTask.startDate}</Text>
                      )}
                      {selectedTask.dueDate && (
                        <Text style={styles.taskDetailDate}>Vence: {selectedTask.dueDate}</Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.taskDetailStatus}>
                    <View style={[styles.statusCircle, selectedTask.completed && styles.statusCircleCompleted]}>
                      {selectedTask.completed && <Ionicons name="checkmark" size={16} color="#fff" />}
                    </View>
                    <Text style={styles.statusText}>{selectedTask.completed ? 'Completada' : 'Pendiente'}</Text>
                  </View>

                  <View style={{ marginBottom: 20 }}>
                    <Text style={styles.statusSelectorLabel}>Estado de la tarea</Text>
                    <Animated.View style={{ opacity: statusOpacity, transform: [{ scale: statusScale }] }}>
                      <View style={styles.statusSelector}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => cambiarEstado(selectedTask, 'pendiente')}
                          disabled={statusAnimating || getTaskStatus(selectedTask) === 'pendiente'}
                          style={{ flex: 1 }}
                        >
                          <LinearGradient
                            colors={getTaskStatus(selectedTask) === 'pendiente' ? ['#f59e0b', '#d97706'] : ['#e5e7eb', '#d1d5db']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={[styles.statusOption, getTaskStatus(selectedTask) === 'pendiente' && styles.statusOptionActive]}
                          >
                            <Ionicons name="time-outline" size={20} color={getTaskStatus(selectedTask) === 'pendiente' ? '#fff' : '#6b7280'} />
                            <Text style={[styles.statusOptionText, getTaskStatus(selectedTask) === 'pendiente' && styles.statusOptionTextActive]}>Pendiente</Text>
                          </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => cambiarEstado(selectedTask, 'en_curso')}
                          disabled={statusAnimating || getTaskStatus(selectedTask) === 'en_curso'}
                          style={{ flex: 1 }}
                        >
                          <LinearGradient
                            colors={getTaskStatus(selectedTask) === 'en_curso' ? ['#3b82f6', '#2563eb'] : ['#e5e7eb', '#d1d5db']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={[styles.statusOption, getTaskStatus(selectedTask) === 'en_curso' && styles.statusOptionActive]}
                          >
                            <Ionicons name="play-circle-outline" size={20} color={getTaskStatus(selectedTask) === 'en_curso' ? '#fff' : '#6b7280'} />
                            <Text style={[styles.statusOptionText, getTaskStatus(selectedTask) === 'en_curso' && styles.statusOptionTextActive]}>En curso</Text>
                          </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => cambiarEstado(selectedTask, 'finalizado')}
                          disabled={statusAnimating || getTaskStatus(selectedTask) === 'finalizado'}
                          style={{ flex: 1 }}
                        >
                          <LinearGradient
                            colors={getTaskStatus(selectedTask) === 'finalizado' ? ['#10b981', '#059669'] : ['#e5e7eb', '#d1d5db']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={[styles.statusOption, getTaskStatus(selectedTask) === 'finalizado' && styles.statusOptionActive]}
                          >
                            <Ionicons name="checkmark-circle" size={20} color={getTaskStatus(selectedTask) === 'finalizado' ? '#fff' : '#6b7280'} />
                            <Text style={[styles.statusOptionText, getTaskStatus(selectedTask) === 'finalizado' && styles.statusOptionTextActive]}>Finalizado</Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      </View>
                    </Animated.View>
                  </View>

                  <View style={styles.taskDetailPriority}>
                    <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(selectedTask.priority) }]}>
                      <Text style={styles.priorityBadgeText}>{selectedTask.priority.toUpperCase()}</Text>
                    </View>
                  </View>

                  <View style={styles.taskDetailDescription}>
                    <Text style={styles.descriptionLabel}>Detalles de la tarea:</Text>
                    <Text style={styles.descriptionText}>
                      Tiempo estimado: {selectedTask.estimatedTime ?? 30} minutos
                    </Text>
                    <Text style={styles.descriptionText}>
                      Nivel de Esfuerzo: {selectedTask.effort ?? 'media'}
                    </Text>
                  </View>

                  {selectedTask.description && (
                    <View style={styles.taskDetailDescription}>
                      <Text style={styles.descriptionLabel}>Descripción:</Text>
                      <Text style={styles.descriptionText}>{selectedTask.description}</Text>
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                    <TouchableOpacity 
                      activeOpacity={0.8} 
                      onPress={() => handleDeleteTask(selectedTask)} 
                      style={{ flex: 1, borderRadius: 12, backgroundColor: '#fee2e2' }}
                    >
                      <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                        <Text style={{ color: '#ef4444', fontWeight: '700' }}>Eliminar</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal de éxito */}
      <Modal visible={successModalVisible} transparent animationType="fade" onRequestClose={() => setSuccessModalVisible(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setSuccessModalVisible(false)}>
          <Animatable.View animation="zoomIn" duration={300} style={styles.successModal} onStartShouldSetResponder={() => true}>
            <View style={styles.successHeader}>
              <Ionicons name="checkmark-circle" size={64} color="#10b981" />
            </View>
            <Text style={styles.successTitle}>{successMessage}</Text>
            <Text style={styles.successDescription}>Los cambios se han guardado exitosamente.</Text>
            <TouchableOpacity style={styles.successButton} onPress={() => setSuccessModalVisible(false)}>
              <LinearGradient colors={['#10b981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.successButtonGradient}>
                <Text style={styles.successButtonText}>Entendido</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>

      {/* Modal de confirmación de eliminación */}
      <Modal visible={deleteModalVisible} transparent animationType="fade" onRequestClose={() => setDeleteModalVisible(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setDeleteModalVisible(false)}>
          <Animatable.View animation="zoomIn" duration={300} style={styles.confirmModal} onStartShouldSetResponder={() => true}>
            <View style={styles.confirmHeader}>
              <Ionicons name="warning" size={64} color="#ef4444" />
            </View>
            <Text style={styles.confirmTitle}>¿Eliminar tarea?</Text>
            <Text style={styles.confirmDescription}>Esta acción no se puede deshacer.{'\n\n'}¿Estás seguro de que deseas eliminar esta tarea?</Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity style={styles.confirmButtonCancel} onPress={() => setDeleteModalVisible(false)}>
                <Text style={styles.confirmButtonCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmButtonDelete} onPress={confirmDeleteTask}>
                <LinearGradient colors={['#ef4444', '#dc2626']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.confirmButtonGradient}>
                  <Text style={styles.confirmButtonDeleteText}>Eliminar</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>

      {/* Modal de error */}
      <Modal visible={errorModalVisible} transparent animationType="fade" onRequestClose={() => setErrorModalVisible(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setErrorModalVisible(false)}>
          <Animatable.View animation="zoomIn" duration={300} style={styles.successModal} onStartShouldSetResponder={() => true}>
            <View style={styles.successHeader}>
              <Ionicons name="alert-circle" size={64} color="#ef4444" />
            </View>
            <Text style={styles.successTitle}>Error</Text>
            <Text style={styles.successDescription}>{errorMessage}</Text>
            <TouchableOpacity style={styles.successButton} onPress={() => setErrorModalVisible(false)}>
              <LinearGradient colors={['#ef4444', '#dc2626']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.successButtonGradient}>
                <Text style={styles.successButtonText}>Entendido</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>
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
  dayText: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#000',
    zIndex: 10,
  },
  dayTextInactive: { color: '#bbb' },
  dayTextSelected: { 
    color: '#fff', 
    fontWeight: '800',
  },
  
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

  // Estilos del modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalCard: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16
  },
  backButton: {
    marginRight: 12
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    flex: 1
  },
  modalContent: {
    padding: 20
  },
  taskDetailContainer: {
    paddingVertical: 10
  },
  overdueAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fee2e2',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444'
  },
  overdueAlertTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#991b1b',
    marginBottom: 2
  },
  overdueAlertText: {
    fontSize: 13,
    color: '#7f1d1d'
  },
  taskDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20
  },
  taskDetailTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
    marginRight: 12
  },
  taskDetailDate: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2
  },
  taskDetailStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10
  },
  statusCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center'
  },
  statusCircleCompleted: {
    backgroundColor: '#10b981',
    borderColor: '#10b981'
  },
  statusText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500'
  },
  statusSelectorLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10
  },
  statusSelector: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#f8fafc',
    padding: 6,
    borderRadius: 14
  },
  statusOption: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  statusOptionActive: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4
  },
  statusOptionText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6b7280'
  },
  statusOptionTextActive: {
    color: '#fff',
    fontWeight: '700'
  },
  taskDetailPriority: {
    marginBottom: 20
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8
  },
  priorityBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5
  },
  taskDetailDescription: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  descriptionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8
  },
  descriptionText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20
  },

  // Modales de éxito, confirmación y error
  successModal: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10
  },
  successHeader: {
    marginBottom: 20
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'center'
  },
  successDescription: {
    fontSize: 15,
    color: '#64748b',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24
  },
  successButton: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden'
  },
  successButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center'
  },
  successButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff'
  },
  confirmModal: {
    width: '88%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10
  },
  confirmHeader: {
    marginBottom: 20
  },
  confirmTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'center'
  },
  confirmDescription: {
    fontSize: 15,
    color: '#64748b',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 28
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 4
  },
  confirmButtonCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    backgroundColor: '#f8fafc'
  },
  confirmButtonCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b'
  },
  confirmButtonDelete: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden'
  },
  confirmButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center'
  },
  confirmButtonDeleteText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff'
  },
});