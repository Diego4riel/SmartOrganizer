import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDateContext } from '../../contexts/DateContext';
import {
  actualizarTarea,
  cambiarEstadoTarea,
  contarTareasPorEstado,
  convertirTareaDBaTask,
  crearTarea,
  eliminarTarea,
  ensureDatabaseLoaded,
  exportarBaseDeDatos,
  obtenerTodasLasTareas,
} from '../../src/database/database';

type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  startDate?: string | null;
  dueDate?: string | null;
  completed?: boolean;
  status?: 'pendiente' | 'en_curso' | 'finalizado';
  estimatedTime?: number; 
  effort?: 'bajo' | 'medio' | 'alto';
};

// ==========================================================
// 🎯 CORRECCIÓN FECHAS: Función para formatear fechas localmente (sin desfase UTC)
// ==========================================================
function formatDateForDatabase(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
// ==========================================================

function getTaskCategoryByDate(task: Task, selectedDateStr: string): 'todo' | 'progress' | 'done' | null {
  // 1. Prioridad máxima: el estado manual
  if (task.status === 'finalizado' || task.completed) {
    return 'done';
  }
  
  if (task.status === 'pendiente') {
    return 'todo';
  }
  if (task.status === 'en_curso') {
    return 'progress';
  }

  // 2. Lógica automática basada en fechas (solo si no tiene status manual)
  const today = selectedDateStr;
  const start = task.startDate;
  const end = task.dueDate;

  if (start && end && today >= start && today <= end) {
    return 'progress';
  }
  
  if (!start && end && today >= end) {
      return 'progress';
  }

  if (start && today >= start) {
      return 'progress';
  }

  if (start && today < start) {
    return 'todo';
  }

  if (!start && !end) {
    return 'progress'; 
  }
  
  return 'progress';
}

function isTaskVisibleOnDate(task: Task, selectedDateStr: string): boolean {
  const today = selectedDateStr;
  
  if (!task.startDate && !task.dueDate) {
    return true;
  }

  const start = task.startDate;
  const end = task.dueDate;

  if (start && end) {
    return today >= start && today <= end;
  }

  if (start && !end) {
    return today >= start;
  }
  
  if (end && !start) {
    return today === end;
  }
  
  return false;
}

function isTaskOverdue(task: Task): boolean {
  if (task.status === 'finalizado' || task.completed) {
    return false;
  }
  
  if (!task.dueDate) {
    return false;
  }
  
  const today = formatDateForDatabase(new Date()); 
  return today > task.dueDate;
}

export default function HomeScreen() {
  const { selectedDate, setSelectedDate } = useDateContext();
  const [selectedSection, setSelectedSection] = useState<'todo' | 'progress' | 'done'>('todo');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<'alta' | 'media' | 'baja' | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [modalView, setModalView] = useState<'list' | 'detail' | 'add' | 'edit'>('list');
  const [fromList, setFromList] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [dbReady, setDbReady] = useState(false);
  const didInit = useRef(false);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'alta' | 'media' | 'baja'>('media');
  
  // 🎯 Estado temporal para EstimatedTime: Usamos string para permitir el borrado
  const [newTaskEstimatedTimeStr, setNewTaskEstimatedTimeStr] = useState<string>('30');
  const [newTaskEffort, setNewTaskEffort] = useState<'bajo' | 'medio' | 'alto'>('medio');

  const [newTaskStartDate, setNewTaskStartDate] = useState<Date>(new Date());
  const [newTaskDueDate, setNewTaskDueDate] = useState<Date>(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showDueDatePicker, setShowDueDatePicker] = useState(false);
  const [hasStartDate, setHasStartDate] = useState(true); // 🎯 NUEVO: Controla si la fecha de inicio es opcional

  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [taskCounts, setTaskCounts] = useState({ porHacer: 0, enCurso: 0, finalizadas: 0 });

  const [statusAnimating, setStatusAnimating] = useState(false);
  const statusScale = useRef(new Animated.Value(1)).current;
  const statusOpacity = useRef(new Animated.Value(1)).current;

  const insets = useSafeAreaInsets();
  const router = useRouter();

// Función para reproducir sonido de éxito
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

  // Limpiar sonido al desmontar componente
  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const getWeekDays = () => {
    const days: Date[] = [];
    const today = new Date();
    const currentDay = today.getDay();
    const monday = new Date(today);
    const diff = currentDay === 0 ? -6 : 1 - currentDay;
    monday.setDate(today.getDate() + diff);
    for (let i = 0; i < 7; i++) {
      const day = new Date(monday);
      day.setDate(monday.getDate() + i);
      days.push(day);
    }
    return days;
  };
  const weekDays = getWeekDays();
  const dayNames = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'];

  const monthNames = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
  ];
  const formattedDate = `${selectedDate.getDate()} de ${monthNames[selectedDate.getMonth()].toLowerCase()}`;
  const getDayLabel = () => {
    const today = new Date(); today.setHours(0,0,0,0);
    const selected = new Date(selectedDate); selected.setHours(0,0,0,0);
    const diffDays = Math.round((selected.getTime() - today.getTime()) / (1000*60*60*24));
    return diffDays === 0 ? 'Hoy' : 'Día';
  };
  const dayLabel = getDayLabel();

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    (async () => {
      try {
        await ensureDatabaseLoaded();
        await initIfNeeded();
        setDbReady(true);
      } catch (error) {
        console.error('❌ Error al asegurar DB:', error);
      }
    })();
  }, []);

  async function initIfNeeded() {
    try {
      const { initDatabase } = await import('../../src/database/database');
      await initDatabase();
    } catch {}
  }

  const cargarTareas = useCallback(() => {
    try {
      const tareasDB = obtenerTodasLasTareas();
      const tareasConvertidas = tareasDB.map(convertirTareaDBaTask);
      setAllTasks(tareasConvertidas);

      const conteos = contarTareasPorEstado();
      setTaskCounts(conteos);
    } catch (error) {
      console.error('Error al cargar tareas:', error);
      showError('No se pudieron cargar las tareas');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (dbReady) cargarTareas();
    }, [dbReady, cargarTareas])
  );

  const { selectedDayPendingCount, selectedDayInProgressCount, selectedDayDoneCount } = useMemo(() => {
    const selectedDateStr = formatDateForDatabase(selectedDate);
    const visibleTasks = allTasks.filter((t) => isTaskVisibleOnDate(t, selectedDateStr));
    
    return {
      selectedDayPendingCount: visibleTasks.filter((t) => getTaskCategoryByDate(t, selectedDateStr) === 'todo').length,
      selectedDayInProgressCount: visibleTasks.filter((t) => getTaskCategoryByDate(t, selectedDateStr) === 'progress').length,
      selectedDayDoneCount: visibleTasks.filter((t) => getTaskCategoryByDate(t, selectedDateStr) === 'done').length,
    };
  }, [allTasks, selectedDate]);

  const getPriorityColor = (priority: 'alta' | 'media' | 'baja') => {
    if (priority === 'alta') return '#d94e46';
    if (priority === 'media') return '#e4d071';
    if (priority === 'baja') return '#8fd194';
    return '#d94e46';
  };

  const getPriorityTitle = (priority: 'alta' | 'media' | 'baja') => {
    if (priority === 'alta') return 'Prioridad alta';
    if (priority === 'media') return 'Prioridad media';
    if (priority === 'baja') return 'Prioridad baja';
    return 'Prioridad';
  };

  function getTaskStatus(task: Task): 'pendiente' | 'en_curso' | 'finalizado' {
    if (task.status) return task.status;
    if (task.completed) return 'finalizado';
    
    const today = formatDateForDatabase(new Date());
    const category = getTaskCategoryByDate(task, today);
    
    if (category === 'done') return 'finalizado';
    if (category === 'progress') return 'en_curso';
    return 'pendiente';
  }

  const getTasksByPriority = (priority: 'alta' | 'media' | 'baja') => {
    const selectedDateStr = formatDateForDatabase(selectedDate);
    
    let filteredTasks = allTasks.filter((t) => t.priority === priority);
    filteredTasks = filteredTasks.filter((t) => isTaskVisibleOnDate(t, selectedDateStr));
    filteredTasks = filteredTasks.filter((t) => {
      const category = getTaskCategoryByDate(t, selectedDateStr);
      return category === selectedSection;
    });
    
    return filteredTasks;
  };

  const openPriorityModal = (priority: 'alta' | 'media' | 'baja') => {
    setSelectedPriority(priority);
    setModalView('list');
    setModalVisible(true);
  };

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setModalView('detail');
    setFromList(true);
  };

  const openAddTaskModal = () => {
    setNewTaskTitle('');
    setNewTaskDescription('');
    setNewTaskPriority('media');
    
    // 🎯 Reiniciar estados nuevos
    setNewTaskEstimatedTimeStr('30');
    setNewTaskEffort('medio');

    setNewTaskStartDate(new Date());
    setNewTaskDueDate(new Date());
    setHasStartDate(true); // 🎯 NUEVO: Por defecto tiene fecha de inicio
    setModalView('add');
    setModalVisible(true);
  };

  const openEditTask = (task: Task) => {
    setSelectedTask(task);
    setNewTaskTitle(task.title);
    setNewTaskDescription(task.description ?? '');
    setNewTaskPriority(task.priority);
    
    // 🎯 Cargar valores de la tarea para edición (estimatedTime como string)
    setNewTaskEstimatedTimeStr(task.estimatedTime ? String(task.estimatedTime) : '30');
    setNewTaskEffort((task.effort as 'bajo' | 'medio' | 'alto') ?? 'medio');

    // 🎯 CAMBIO: Verificar si tiene fecha de inicio
    if (task.startDate) {
      const [y, m, d] = task.startDate.split('-').map(Number);
      setNewTaskStartDate(new Date(y, m - 1, d));
      setHasStartDate(true); // 🎯 NUEVO
    } else {
      setNewTaskStartDate(new Date());
      setHasStartDate(false); // 🎯 NUEVO
    }
    
    if (task.dueDate) {
      const [y, m, d] = task.dueDate.split('-').map(Number);
      setNewTaskDueDate(new Date(y, m - 1, d));
    } else {
      setNewTaskDueDate(new Date());
    }
    
    setModalView('edit');
  };

  const handleBackPress = () => {
    if (modalView === 'add' || modalView === 'edit') {
      closeModal();
    } else if (fromList) {
      setSelectedTask(null);
      setModalView('list');
    } else {
      closeModal();
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedPriority(null);
      setSelectedTask(null);
      setModalView('list');
      setFromList(false);
    }, 300);
  };

  const showError = (message: string) => {
    setErrorMessage(message);
    setErrorModalVisible(true);
  };
  
  // 🎯 Función para obtener el valor numérico del tiempo estimado (o el defecto si está vacío)
  const getNumericEstimatedTime = (timeStr: string): number => {
      const num = parseInt(timeStr.replace(/[^0-9]/g, ''));
      return isNaN(num) || num <= 0 ? 30 : num;
  };

  const handleSaveNewTask = () => {
    if (!dbReady) {
      showError('La base de datos aún se está inicializando. Intenta de nuevo en un momento.');
      return;
    }

    try {
      const startDateDB = hasStartDate ? formatDateForDatabase(newTaskStartDate) : null; // 🎯 CAMBIO: Opcional
      const dueDateDB = formatDateForDatabase(newTaskDueDate);
      const estimatedTimeNum = getNumericEstimatedTime(newTaskEstimatedTimeStr); // 🎯 Usar la función de conversión

      const created = crearTarea(
        newTaskTitle.trim(),
        newTaskDescription.trim() || '',
        newTaskPriority,
        startDateDB, // 🎯 Ahora puede ser null
        dueDateDB,
        estimatedTimeNum, // 🎯 AÑADIDO
        newTaskEffort // 🎯 AÑADIDO
      );

      if (created) {
        setSuccessMessage('¡Tarea creada correctamente!');
        setSuccessModalVisible(true);
        cargarTareas();
        exportarBaseDeDatos();
        closeModal();
      } else {
        showError('No se pudo crear la tarea');
      }
    } catch (error) {
      console.error('Error al crear tarea:', error);
      showError('Hubo un problema al crear la tarea');
    }
  };

  const handleUpdateTask = () => {
    if (!selectedTask) return;

    try {
      const startDateDB = hasStartDate ? formatDateForDatabase(newTaskStartDate) : null; // 🎯 CAMBIO: Opcional
      const dueDateDB = formatDateForDatabase(newTaskDueDate);
      const estimatedTimeNum = getNumericEstimatedTime(newTaskEstimatedTimeStr); // 🎯 Usar la función de conversión

      const ok = actualizarTarea(
        Number(selectedTask.id),
        newTaskTitle.trim(),
        newTaskDescription.trim(),
        newTaskPriority,
        startDateDB, // 🎯 Ahora puede ser null
        dueDateDB,
        estimatedTimeNum, // 🎯 AÑADIDO
        newTaskEffort // 🎯 AÑADIDO
      );

      if (ok) {
        setSuccessMessage('¡Tarea actualizada correctamente!');
        setSuccessModalVisible(true);
        cargarTareas();
        exportarBaseDeDatos();
        closeModal();
      } else {
        showError('No se pudo actualizar la tarea');
      }
    } catch (e) {
      console.error('update error', e);
      showError('Hubo un problema al actualizar');
    }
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

  // Reproducir sonido si se marca como finalizado
  if (nuevoEstado === 'finalizado') {
    playSuccessSound(); 
  }

  setStatusAnimating(true);

  // 1. Preparamos el objeto actualizado
  const completada = nuevoEstado === 'finalizado';
  const updatedTask: Task = { ...task, completed: completada, status: nuevoEstado };
  
  // 2. Actualizamos el detalle de la tarea seleccionada en el modal
  setSelectedTask(updatedTask); 

  // 3. ACTUALIZACIÓN CRÍTICA DEL ESTADO LOCAL (allTasks)
  setAllTasks((prev) => 
    prev.map((t) => (t.id === updatedTask.id ? updatedTask : t))
  );

  // 4. Animación de cambio de estado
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
      });
    }, 10);
  });
};

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#3b6cff' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>Cargando base de datos...</Text>
      </View>
    );
  }

  return (
    <LinearGradient colors={['#3b6cff', '#7a5cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <SafeAreaView style={[styles.safe, { paddingTop: insets.top }]}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.headerButton}>
                <TouchableOpacity onPress={() => router.push('/stats')}>
                  <Ionicons name="stats-chart" size={30} color="#fff" />
                </TouchableOpacity>
              </View>

              <View style={styles.headerCenter}>
                <Text style={styles.hoy}>{dayLabel}</Text>
              </View>

              <View style={styles.headerButton}>
                <TouchableOpacity onPress={() => router.push('/calendar')}>
                  <Ionicons name="calendar-outline" size={30} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.date}>{formattedDate}</Text>

            <Text style={styles.notice}>
              {selectedDayPendingCount > 0 
                ? `¡Te quedan ${selectedDayPendingCount} tareas pendientes en el ${dayLabel.toLowerCase()}!` 
                : `¡No tienes tareas pendientes en el ${dayLabel.toLowerCase()}!`}
            </Text>

            <View style={styles.bubblesRow}>
              {[
                { key: 'todo', label: 'Por hacer', count: selectedDayPendingCount },
                { key: 'progress', label: 'En curso', count: selectedDayInProgressCount },
                { key: 'done', label: 'Finalizado', count: selectedDayDoneCount },
              ].map((item) => {
                const isActive = selectedSection === (item.key as typeof selectedSection);
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.9}
                    onPress={() => requestAnimationFrame(() => setSelectedSection(item.key as any))}
                    style={[
                      styles.bubble,
                      {
                        backgroundColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.12)',
                        borderColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.45)',
                      },
                    ]}
                  >
                    <Text style={[styles.bubbleNumber, { color: isActive ? '#3b6cff' : '#ffffff' }]}>{item.count}</Text>
                    <Text
                      style={[
                        styles.bubbleLabel,
                        { color: isActive ? '#3b6cff' : '#ffffff', fontWeight: isActive ? '700' : '500' },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.tabsContainer}>
              {[
                { key: 'todo', label: 'Por hacer' },
                { key: 'progress', label: 'En curso' },
                { key: 'done', label: 'Finalizado' },
              ].map((tab) => {
                const active = tab.key === selectedSection;
                return (
                  <TouchableOpacity key={tab.key} style={[styles.tabsItem, active && styles.tabsSelected]} onPress={() => setSelectedSection(tab.key as any)}>
                    {active ? (
                      <LinearGradient colors={['#4f7dff', '#a55cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tabsFill}>
                        <Text style={styles.tabsTextActive}>{tab.label}</Text>
                      </LinearGradient>
                    ) : (
                      <Text style={styles.tabsText}>{tab.label}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.daysRow}>
              {weekDays.map((day, index) => {
                const isSelected =
                  day.getDate() === selectedDate.getDate() &&
                  day.getMonth() === selectedDate.getMonth() &&
                  day.getFullYear() === selectedDate.getFullYear();

                const today = new Date();
                const isToday = day.getDate() === today.getDate() && day.getMonth() === today.getMonth() && day.getFullYear() === today.getFullYear();

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => setSelectedDate(new Date(day))}
                    activeOpacity={0.8}
                    style={[styles.dayPill, isSelected && styles.dayPillActive, isToday && !isSelected && styles.dayPillToday]}
                  >
                    <Text style={[styles.dayName, isSelected && styles.dayTextActive]}>{dayNames[index]}</Text>
                    <Text style={[styles.dayNumber, isSelected && styles.dayTextActive]}>{day.getDate()}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Animatable.View animation="fadeIn" duration={250}>
            <PriorityGroup
              priority="alta"
              barColor="#d94e46ff"
              tasks={getTasksByPriority('alta').slice(0, 3)}
              onBarPress={() => openPriorityModal('alta')}
              onTaskPress={(task) => {
                openTaskDetail(task);
                setFromList(false);
                setModalVisible(true);
              }}
            />

            <PriorityGroup
              priority="media"
              barColor="#e4d071"
              tasks={getTasksByPriority('media').slice(0, 3)}
              onBarPress={() => openPriorityModal('media')}
              onTaskPress={(task) => {
                openTaskDetail(task);
                setFromList(false);
                setModalVisible(true);
              }}
            />

            <PriorityGroup
              priority="baja"
              barColor="#8fd194"
              tasks={getTasksByPriority('baja').slice(0, 3)}
              collapsed
              onBarPress={() => openPriorityModal('baja')}
              onTaskPress={(task) => {
                openTaskDetail(task);
                setFromList(false);
                setModalVisible(true);
              }}
            />
          </Animatable.View>
        </ScrollView>

        <TouchableOpacity activeOpacity={0.9} onPress={openAddTaskModal} style={[styles.fab, { bottom: insets.bottom + 100 }]}>
          <LinearGradient colors={['#ad16ffff', '#ff29e6ff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabGradient}>
            <Ionicons name="add" size={32} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </SafeAreaView>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={closeModal}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View
              style={[
                styles.modalHeader,
                {
                  backgroundColor:
                    modalView === 'add'
                      ? '#ff6b6b'
                      : modalView === 'edit'
                      ? '#10b981'
                      : modalView === 'detail' && selectedTask
                      ? getPriorityColor(selectedTask.priority)
                      : selectedPriority
                      ? getPriorityColor(selectedPriority)
                      : '#d94e46',
                },
              ]}
            >
              {(modalView === 'detail' || modalView === 'add' || modalView === 'edit') && (
                <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
                  <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
              )}
              <Text style={styles.modalTitle}>
                {modalView === 'list'
                  ? selectedPriority
                    ? getPriorityTitle(selectedPriority)
                    : ''
                  : modalView === 'add'
                  ? 'Nueva tarea'
                  : modalView === 'edit'
                  ? 'Editar tarea'
                  : 'Detalle de tarea'}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {modalView === 'list' && selectedPriority && (
              <ScrollView style={styles.modalContent}>
                <Text style={styles.modalDescription}>Selecciona una tarea para ver más detalles</Text>

                {getTasksByPriority(selectedPriority).length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="checkmark-circle-outline" size={64} color="#cbd5e1" />
                    <Text style={styles.emptyStateText}>No hay tareas con esta prioridad</Text>
                  </View>
                ) : (
                  getTasksByPriority(selectedPriority).map((task) => (
                    <TouchableOpacity
                      key={task.id}
                      activeOpacity={0.7}
                      onPress={() => openTaskDetail(task)}
                      style={[styles.taskListItem, { borderLeftColor: getPriorityColor(selectedPriority) }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.taskListTitle}>{task.title}</Text>
                        {isTaskOverdue(task) && (
                          <View style={styles.overdueWarning}>
                            <Ionicons name="alert-circle" size={14} color="#ef4444" />
                            <Text style={styles.overdueText}>¡Vencida!</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.taskListDate}>{task.dueDate ?? 'Sin fecha'}</Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            )}

            {modalView === 'detail' && selectedTask && (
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

                  {/* 🎯 Mostrar detalles de Tiempo y Esfuerzo en el detalle de tarea */}
                  <View style={styles.taskDetailDescription}>
                    <Text style={styles.descriptionLabel}>Detalles de la tarea:</Text>
                    <Text style={styles.descriptionText}>
                      Tiempo estimado: {selectedTask.estimatedTime ?? 30} minutos
                    </Text>
                    <Text style={styles.descriptionText}>
                      Nivel de Esfuerzo: {selectedTask.effort ?? 'media'}
                    </Text>
                  </View>
                  {/* FIN detalles de Tiempo y Esfuerzo */}

                  {selectedTask.description && (
                    <View style={styles.taskDetailDescription}>
                      <Text style={styles.descriptionLabel}>Descripción:</Text>
                      <Text style={styles.descriptionText}>{selectedTask.description}</Text>
                    </View>
                  )}

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => openEditTask(selectedTask)} style={{ flex: 1, borderRadius: 12, overflow: 'hidden' }}>
                      <LinearGradient colors={['#4f7dff', '#a55cff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 14, alignItems: 'center' }}>
                        <Text style={{ color: '#fff', fontWeight: '700' }}>Editar</Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity activeOpacity={0.8} onPress={() => handleDeleteTask(selectedTask)} style={{ flex: 1, borderRadius: 12, backgroundColor: '#fee2e2' }}>
                      <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                        <Text style={{ color: '#ef4444', fontWeight: '700' }}>Eliminar</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            )}

            {modalView === 'add' && (
              <ScrollView style={styles.modalContent} contentContainerStyle={{ paddingBottom: 30 }}>
                <FormFields
                  title={newTaskTitle}
                  setTitle={setNewTaskTitle}
                  description={newTaskDescription}
                  setDescription={setNewTaskDescription}
                  priority={newTaskPriority}
                  setPriority={setNewTaskPriority}
                  startDate={newTaskStartDate}
                  setStartDate={setNewTaskStartDate}
                  dueDate={newTaskDueDate}
                  setDueDate={setNewTaskDueDate}
                  showStartDatePicker={showStartDatePicker}
                  setShowStartDatePicker={setShowStartDatePicker}
                  showDueDatePicker={showDueDatePicker}
                  setShowDueDatePicker={setShowDueDatePicker}
                  getPriorityColor={getPriorityColor}
                  estimatedTimeStr={newTaskEstimatedTimeStr} // 🎯 PASAR STRING
                  setEstimatedTimeStr={setNewTaskEstimatedTimeStr} // 🎯 PASAR STRING
                  effort={newTaskEffort} 
                  setEffort={setNewTaskEffort}
                  hasStartDate={hasStartDate} // 🎯 NUEVO
                  setHasStartDate={setHasStartDate} // 🎯 NUEVO
                />

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleSaveNewTask}
                  disabled={!newTaskTitle.trim() || !dbReady}
                  style={[styles.saveButton, (!newTaskTitle.trim() || !dbReady) && styles.saveButtonDisabled]}
                >
                  <LinearGradient
                    colors={newTaskTitle.trim() && dbReady ? ['#4f7dff', '#a55cff'] : ['#cbd5e1', '#cbd5e1']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.saveButtonGradient}
                  >
                    <Text style={styles.saveButtonText}>Guardar tarea</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}

            {modalView === 'edit' && (
              <ScrollView style={styles.modalContent} contentContainerStyle={{ paddingBottom: 30 }}>
                <FormFields
                  title={newTaskTitle}
                  setTitle={setNewTaskTitle}
                  description={newTaskDescription}
                  setDescription={setNewTaskDescription}
                  priority={newTaskPriority}
                  setPriority={setNewTaskPriority}
                  startDate={newTaskStartDate}
                  setStartDate={setNewTaskStartDate}
                  dueDate={newTaskDueDate}
                  setDueDate={setNewTaskDueDate}
                  showStartDatePicker={showStartDatePicker}
                  setShowStartDatePicker={setShowStartDatePicker}
                  showDueDatePicker={showDueDatePicker}
                  setShowDueDatePicker={setShowDueDatePicker}
                  getPriorityColor={getPriorityColor}
                  estimatedTimeStr={newTaskEstimatedTimeStr} // 🎯 PASAR STRING
                  setEstimatedTimeStr={setNewTaskEstimatedTimeStr} // 🎯 PASAR STRING
                  effort={newTaskEffort} 
                  setEffort={setNewTaskEffort}
                  hasStartDate={hasStartDate} // 🎯 NUEVO
                  setHasStartDate={setHasStartDate} // 🎯 NUEVO
                />

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleUpdateTask}
                  disabled={!newTaskTitle.trim()}
                  style={[styles.saveButton, !newTaskTitle.trim() && styles.saveButtonDisabled]}
                >
                  <LinearGradient colors={newTaskTitle.trim() ? ['#10b981', '#059669'] : ['#cbd5e1', '#cbd5e1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.saveButtonGradient}>
                    <Text style={styles.saveButtonText}>Guardar cambios</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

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

// 🎯 COMPONENTE FormFields ACTUALIZADO PARA ACEPTAR Y MANEJAR STRING
function FormFields({
  title, setTitle,
  description, setDescription,
  priority, setPriority,
  startDate, setStartDate,
  dueDate, setDueDate,
  showStartDatePicker, setShowStartDatePicker,
  showDueDatePicker, setShowDueDatePicker,
  getPriorityColor,
  estimatedTimeStr, setEstimatedTimeStr, // 🎯 NUEVO: Acepta y establece string
  effort, setEffort,
  hasStartDate, setHasStartDate, // 🎯 NUEVO: Control de fecha opcional
}: {
  title: string; setTitle: (v: string) => void;
  description: string; setDescription: (v: string) => void;
  priority: 'alta' | 'media' | 'baja'; setPriority: (v: 'alta' | 'media' | 'baja') => void;
  startDate: Date; setStartDate: (v: Date) => void;
  dueDate: Date; setDueDate: (v: Date) => void;
  showStartDatePicker: boolean; setShowStartDatePicker: (v: boolean) => void;
  showDueDatePicker: boolean; setShowDueDatePicker: (v: boolean) => void;
  getPriorityColor: (p: 'alta' | 'media' | 'baja') => string;
  estimatedTimeStr: string; setEstimatedTimeStr: (v: string) => void; // 🎯 NUEVO
  effort: 'bajo' | 'medio' | 'alto'; setEffort: (v: 'bajo' | 'medio' | 'alto') => void;
  hasStartDate: boolean; setHasStartDate: (v: boolean) => void; // 🎯 NUEVO
}) {
  const formatearFecha = (fecha: Date) => {
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return `${fecha.getDate()} de ${meses[fecha.getMonth()]} ${fecha.getFullYear()}`;
  };

  const onStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      const adjustedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 0, 0, 0, 0);
      setStartDate(adjustedDate);
    }
  };

  const onDueDateChange = (event: any, selectedDate?: Date) => {
    setShowDueDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      const adjustedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 0, 0, 0, 0);
      setDueDate(adjustedDate);
    }
  };
  
  return (
    <View style={styles.formContainer}>
      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Título *</Text>
        <TextInput
          style={styles.formInput}
          placeholder="Ej: Terminar el informe"
          placeholderTextColor="#94a3b8"
          value={title}
          onChangeText={setTitle}
          maxLength={30}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Descripción</Text>
        <TextInput
          style={[styles.formInput, styles.formTextArea]}
          placeholder="Describe la tarea..."
          placeholderTextColor="#94a3b8"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          maxLength={200}
        />
      </View>
      
      {/* 🎯 CAMPO: Tiempo Estimado (Corregido el manejo de texto) */}
      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Tiempo estimado (min)</Text>
        <TextInput
          style={styles.formInput}
          placeholder="Ej: 30"
          placeholderTextColor="#94a3b8"
          value={estimatedTimeStr} // 🎯 Usar el estado string
          onChangeText={(text) => {
            // Solo permitir números, pero permitir que esté vacío temporalmente
            setEstimatedTimeStr(text.replace(/[^0-9]/g, ''));
          }}
          keyboardType="numeric"
          maxLength={3}
        />
      </View>
      
      {/* 🎯 CAMPO: Esfuerzo */}
      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Esfuerzo</Text>
        <View style={styles.effortButtonsRow}>
          {(['bajo', 'medio', 'alto'] as const).map((e) => (
            <TouchableOpacity
              key={e}
              activeOpacity={0.8}
              onPress={() => setEffort(e)}
              style={[
                styles.effortButton, 
                effort === e && styles.effortButtonActive, 
              ]}
            >
              <Text style={[styles.effortButtonText, effort === e && { color: '#fff' }]}>
                {e.charAt(0).toUpperCase() + e.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Prioridad</Text>
        <View style={styles.priorityButtonsRow}>
          {(['alta', 'media', 'baja'] as const).map((p) => (
            <TouchableOpacity
              key={p}
              activeOpacity={0.8}
              onPress={() => setPriority(p)}
              style={[
                styles.priorityButton, 
                priority === p && styles.priorityButtonActive, 
                priority !== p && styles.priorityButtonInactive,
                { borderColor: getPriorityColor(p) }
              ]}
            >
              <View style={[styles.priorityDot, { backgroundColor: getPriorityColor(p) }]} />
              <Text style={[styles.priorityButtonText, priority === p && styles.priorityButtonTextActive]}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 🎯 NUEVO: Fecha de inicio opcional con switch */}
      <View style={styles.formGroup}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <Text style={styles.formLabel}>Fecha de inicio</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 13, color: hasStartDate ? '#10b981' : '#94a3b8', fontWeight: '600' }}>
              {hasStartDate ? 'Activa' : 'Sin fecha'}
            </Text>
            <Switch
              value={hasStartDate}
              onValueChange={setHasStartDate}
              trackColor={{ false: '#cbd5e1', true: '#86efac' }}
              thumbColor={hasStartDate ? '#10b981' : '#f1f5f9'}
            />
          </View>
        </View>
        
        {hasStartDate && (
          <>
            <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowStartDatePicker(true)} activeOpacity={0.7}>
              <Ionicons name="calendar-outline" size={20} color="#64748b" />
              <Text style={styles.datePickerText}>{formatearFecha(startDate)}</Text>
              <Ionicons name="chevron-down" size={20} color="#64748b" />
            </TouchableOpacity>

            {showStartDatePicker && (
              <DateTimePicker
                value={startDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={onStartDateChange}
                locale="es-ES"
                minimumDate={new Date()}
              />
            )}
          </>
        )}
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.formLabel}>Fecha de vencimiento</Text>
        <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowDueDatePicker(true)} activeOpacity={0.7}>
          <Ionicons name="calendar-outline" size={20} color="#64748b" />
          <Text style={styles.datePickerText}>{formatearFecha(dueDate)}</Text>
          <Ionicons name="chevron-down" size={20} color="#64748b" />
        </TouchableOpacity>

        {showDueDatePicker && (
          <DateTimePicker
            value={dueDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onDueDateChange}
            locale="es-ES"
            minimumDate={new Date()}
          />
        )}
      </View>
    </View>
  );
}

type PGProps = {
  priority: 'alta' | 'media' | 'baja';
  barColor: string;
  tasks: Task[];
  collapsed?: boolean;
  onBarPress: () => void;
  onTaskPress: (task: Task) => void;
};

const PriorityGroup: React.FC<PGProps> = ({ priority, barColor, tasks, collapsed, onBarPress, onTaskPress }) => {
  const [open, setOpen] = useState(!collapsed);
  const heightAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(heightAnim, { toValue: open ? 1 : 0, duration: 250, useNativeDriver: false }).start();
  }, [open]);

  const getPriorityTitle = () => {
    if (priority === 'alta') return 'Prioridad alta';
    if (priority === 'media') return 'Prioridad media';
    if (priority === 'baja') return 'Prioridad baja';
    return 'Prioridad';
  };

  return (
    <View style={styles.pgWrapper}>
      <View style={[styles.pgBar, { backgroundColor: barColor, borderBottomLeftRadius: open ? 0 : 16, borderBottomRightRadius: open ? 0 : 16 }]}>
        <TouchableOpacity onPress={onBarPress} activeOpacity={0.7}>
          <Text style={styles.pgTitle}>{getPriorityTitle()}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setOpen((v) => !v)} activeOpacity={0.7} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(0,0,0,0.7)" />
        </TouchableOpacity>
      </View>

      <Animated.View style={{ maxHeight: heightAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1000] }), opacity: heightAnim, overflow: 'hidden' }}>
        <View style={styles.pgCard}>
          {tasks.length === 0 ? (
            <Text style={styles.emptyPriorityText}>No hay tareas</Text>
          ) : (
            <>
              {tasks.map((task) => (
                <TouchableOpacity key={task.id} activeOpacity={0.8} onPress={() => onTaskPress(task)} style={styles.taskBox}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pgItem}>{task.title}</Text>
                      {isTaskOverdue(task) && (
                        <View style={styles.overdueWarningSmall}>
                          <Ionicons name="alert-circle" size={12} color="#ef4444" />
                          <Text style={styles.overdueTextSmall}>Vencida</Text>
                        </View>
                      )}
                    </View>
                    {task.dueDate && <Text style={styles.taskDateSmall}>{task.dueDate}</Text>}
                  </View>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={onBarPress} style={styles.seeAllButton}>
                <Text style={styles.seeAllText}>Ver todas →</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Animated.View>
    </View>
  );
};

const WHITE = '#ffffff';

const styles = StyleSheet.create({
  safe: {
    flex: 1
  },
  header: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 10
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20
  },
  headerButton: {
    width: 50,
    alignItems: 'center'
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center'
  },
  hoy: {
    color: WHITE,
    fontSize: 50,
    fontWeight: '800',
    textAlign: 'center'
  },
  date: {
    color: WHITE,
    marginTop: 4,
    fontSize: 15,
    opacity: 0.95
  },
  notice: {
    color: WHITE,
    marginTop: 6,
    fontSize: 14,
    opacity: 0.9
  },
  seeAllButton: {
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 4
  },
  seeAllText: {
    color: '#3b6cff',
    fontWeight: '600',
    fontSize: 14
  },
  bubblesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '84%',
    marginTop: 18
  },
  bubble: {
    width: 96,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5
  },
  bubbleNumber: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 24
  },
  bubbleLabel: {
    fontSize: 12,
    marginTop: 4,
    opacity: 0.95
  },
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
  modalDescription: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40
  },
  emptyStateText: {
    color: '#94a3b8',
    fontSize: 15,
    marginTop: 12
  },
  taskListItem: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  taskListTitle: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '600',
    flex: 1,
    marginRight: 12
  },
  taskListDate: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500'
  },
  overdueWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4
  },
  overdueText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600'
  },
  overdueWarningSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4
  },
  overdueTextSmall: {
    fontSize: 11,
    color: '#ef4444',
    fontWeight: '600'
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
  taskDetailContainer: {
    paddingVertical: 10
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
  tabsContainer: {
    flexDirection: 'row',
    marginTop: 18,
    backgroundColor: WHITE,
    borderRadius: 24,
    padding: 4,
    width: '88%',
    alignSelf: 'center'
  },
  tabsItem: {
    flex: 1,
    height: 36,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabsSelected: {
    overflow: 'hidden'
  },
  tabsFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tabsText: {
    color: '#9aa1ad',
    fontWeight: '600'
  },
  tabsTextActive: {
    color: WHITE,
    fontWeight: '700'
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '88%',
    alignSelf: 'center',
    marginTop: 12
  },
  dayPill: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    minWidth: 44,
    borderWidth: 2,
    borderColor: 'transparent'
  },
  dayPillActive: {
    backgroundColor: WHITE,
    borderColor: 'transparent'
  },
  dayPillToday: {
    borderWidth: 2,
    borderColor: WHITE,
    backgroundColor: 'rgba(255,255,255,0.15)'
  },
  dayName: {
    color: WHITE,
    fontWeight: '600',
    fontSize: 12
  },
  dayNumber: {
    color: WHITE,
    fontWeight: '700',
    fontSize: 14,
    marginTop: 2
  },
  dayTextActive: {
    color: '#3b6cff'
  },
  pgWrapper: {
    marginTop: 18,
    paddingHorizontal: 16
  },
  pgBar: {
    height: 48,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2
  },
  pgTitle: {
    fontWeight: '700',
    color: 'rgba(0,0,0,0.75)',
    fontSize: 15
  },
  pgCard: {
    backgroundColor: WHITE,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 14,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8
    },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 14
  },
  pgItem: {
    fontSize: 14,
    lineHeight: 20,
    color: '#2b2b2b',
    marginBottom: 4
  },
  taskDateSmall: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2
  },
  emptyPriorityText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    paddingVertical: 12
  },
  taskBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center'
  },
  formContainer: {
    paddingVertical: 10
  },
  formGroup: {
    marginBottom: 20
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8
  },
  formInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#1e293b',
    borderWidth: 1.5,
    borderColor: '#e2e8f0'
  },
  formTextArea: {
    height: 100,
    paddingTop: 14
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    gap: 10
  },
  datePickerText: {
    flex: 1,
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '500'
  },
  priorityButtonsRow: {
    flexDirection: 'row',
    gap: 10
  },
  effortButtonsRow: { 
    flexDirection: 'row',
    gap: 10
  },
  priorityButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: '#f8fafc',
    gap: 8
  },
  priorityButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  priorityButtonInactive: {
    opacity: 0.5,
    backgroundColor: '#f1f5f9'
  },
  priorityDot: {
    width: 12,
    height: 12,
    borderRadius: 6
  },
  priorityButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b'
  },
  priorityButtonTextActive: {
    color: '#1e293b',
    fontWeight: '700'
  },
  effortButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  effortButtonActive: {
    backgroundColor: '#4f7dff', 
    borderColor: '#4f7dff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  effortButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  saveButton: {
    marginTop: 10,
    borderRadius: 16,
    overflow: 'hidden'
  },
  saveButtonDisabled: {
    opacity: 0.5
  },
  saveButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700'
  },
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