<<<<<<< HEAD
// 📁 app/index.tsx

=======
// Este archivo se llama index.tsx y define la pantalla principal (Home) de una aplicación de gestión de tareas con varias funcionalidades como selección de fecha, visualización de tareas por prioridad, y un modal para detalles de tareas.

import { Task, getTasksByDate } from '@/constants/taskData';
import { useDateContext } from '@/contexts/DateContext';
>>>>>>> origin/EDev
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  contarTareasPorEstado,
  convertirFechaADB,
  convertirTareaDBaTask,
  crearTarea,
  ensureDatabaseLoaded,
  exportarBaseDeDatos,
  initDatabase,
  obtenerTodasLasTareas
} from '../../src/database/database'; // ⬅️ ruta corregida

<<<<<<< HEAD
// Tipo para las tareas
type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  dueDate?: string;
  completed?: boolean;
};

=======
>>>>>>> origin/EDev
export default function HomeScreen() {
  const { selectedDate, setSelectedDate } = useDateContext(); // Solo usa selectedDate para el Home
  const [selectedSection, setSelectedSection] = useState('todo');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<'alta' | 'media' | 'baja' | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
<<<<<<< HEAD
  const [modalView, setModalView] = useState<'list' | 'detail' | 'add'>('list');
  const [fromList, setFromList] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Evita doble inicialización en dev (StrictMode / Fast Refresh)
  const didInit = useRef(false);

  // Estados para formulario
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'alta' | 'media' | 'baja'>('media');
  const [newTaskDate, setNewTaskDate] = useState('');

  // Estado para tareas
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [taskCounts, setTaskCounts] = useState({ porHacer: 0, enCurso: 0, finalizadas: 0 });

  // =============================
  // 🔹 Inicializar Base de Datos (robusto a remounts)
  // =============================
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    const init = async () => {
      try {
        console.log('Inicializando base de datos...');
        await ensureDatabaseLoaded(); // abre y deja lista la ref global
        await initDatabase();         // crea/verifica tablas
        setDbReady(true);
        console.log('✅ Base de datos lista para usarse');
      } catch (error) {
        console.error('❌ Error global al inicializar:', error);
      }
    };

    init();
  }, []);

  // =============================
  // 🔹 Cargar tareas una vez lista la DB
  // =============================
  const cargarTareas = () => {
    try {
      const tareasDB = obtenerTodasLasTareas();
      const tareasConvertidas = tareasDB.map(convertirTareaDBaTask);
      setAllTasks(tareasConvertidas);

      const conteos = contarTareasPorEstado();
      setTaskCounts(conteos);

      console.log('Tareas cargadas:', tareasConvertidas.length);
    } catch (error) {
      console.error('Error al cargar tareas:', error);
      Alert.alert('Error', 'No se pudieron cargar las tareas');
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (dbReady) {
        cargarTareas();
      }
    }, [dbReady])
  );

  useEffect(() => {
    if (dbReady) {
      const tareas = obtenerTodasLasTareas();
      console.log('Tareas en BD:', tareas);
    }
  }, [dbReady]);

  // Mostrar loading si la DB aún no está lista
  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#3b6cff' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>Cargando base de datos...</Text>
      </View>
    );
  }

  // Función para abrir el formulario de agregar tarea
  const openAddTaskModal = () => {
    setNewTaskTitle('');
    setNewTaskDescription('');
    setNewTaskPriority('media');
    setNewTaskDate('');
    setModalView('add');
    setModalVisible(true);
  };

  // Función para guardar la nueva tarea
  const handleSaveNewTask = () => {
    if (!newTaskTitle.trim()) {
      Alert.alert('Error', 'El título es obligatorio');
      return;
    }

    try {
      // Convertir la fecha si existe
      const fechaDB = newTaskDate ? convertirFechaADB(newTaskDate) : new Date().toISOString().split('T')[0];

      const nuevaTarea = crearTarea(
        newTaskTitle.trim(),
        newTaskDescription.trim() || '',
        newTaskPriority,
        fechaDB
      );

      if (nuevaTarea) {
        Alert.alert('Éxito', 'Tarea creada correctamente');
        cargarTareas(); // Recargar tareas
        exportarBaseDeDatos();
        closeModal();
      } else {
        Alert.alert('Error', 'No se pudo crear la tarea');
      }
    } catch (error) {
      console.error('Error al guardar tarea:', error);
      Alert.alert('Error', 'Hubo un problema al guardar la tarea');
    }
  };
=======
  const [modalView, setModalView] = useState<'list' | 'detail'>('list');
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Obtener semana actual (siempre la semana de HOY, no de la fecha seleccionada)
  const getWeekDays = () => {
    const days = [];
    const today = new Date(); // Siempre usar HOY, no selectedDate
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

  // Formatear fecha para mostrar
  const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
                      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  
  const formattedDate = `${selectedDate.getDate()} de ${monthNames[selectedDate.getMonth()].toLowerCase()}`;

  // Determinar el texto dinámico (Hoy o El día)
  const getDayLabel = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const selected = new Date(selectedDate);
    selected.setHours(0, 0, 0, 0);
    
    const diffTime = selected.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays === 0 ? 'Hoy' : 'El día';
  };

  const dayLabel = getDayLabel();

  // Obtener tareas del día seleccionado
  const tasksForSelectedDay = getTasksByDate(
    selectedDate.getDate(),
    selectedDate.getMonth(),
    selectedDate.getFullYear()
  );

  // Contar tareas urgentes (prioridad alta)
  const urgentTasksCount = tasksForSelectedDay.filter(t => t.priority === 'alta').length;
>>>>>>> origin/EDev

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

<<<<<<< HEAD
  // Volver a la lista desde el detalle
  const handleBackPress = () => {
    if (modalView === 'add') {
      closeModal();
    } else if (fromList) {
      setSelectedTask(null);
      setModalView('list');
    } else {
      closeModal();
    }
=======
  const backToList = () => {
    setSelectedTask(null);
    setModalView('list');
>>>>>>> origin/EDev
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

<<<<<<< HEAD
  // Filtrar tareas por prioridad
  const getTasksByPriority = (priority: 'alta' | 'media' | 'baja') => {
    return allTasks.filter(task => task.priority === priority);
=======
  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  // Filtrar tareas del día seleccionado por prioridad
  const tasksByPriorityForDay = {
    alta: tasksForSelectedDay.filter(t => t.priority === 'alta'),
    media: tasksForSelectedDay.filter(t => t.priority === 'media'),
    baja: tasksForSelectedDay.filter(t => t.priority === 'baja'),
>>>>>>> origin/EDev
  };

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView
        style={[
          styles.safe,
          {
            paddingTop: insets.top,
          },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 90,
          }}
        >
          {/* HEADER */}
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
<<<<<<< HEAD
            <Text style={styles.date}>17 de septiembre</Text>
            <Text style={styles.notice}>
              {taskCounts.porHacer > 0 
                ? `¡Te quedan ${taskCounts.porHacer} tareas pendientes!` 
                : '¡No tienes tareas pendientes!'}
=======
            <Text style={styles.date}>{formattedDate}</Text>
            <Text style={styles.notice}>
              {urgentTasksCount > 0 
                ? `¡Te quedan ${urgentTasksCount} tarea${urgentTasksCount > 1 ? 's' : ''} urgente${urgentTasksCount > 1 ? 's' : ''}!`
                : '¡No tienes tareas urgentes!'}
>>>>>>> origin/EDev
            </Text>

            {/* BURBUJAS */}
            <View style={styles.bubblesRow}>
              {[
<<<<<<< HEAD
                { key: 'todo', label: 'Por hacer', count: taskCounts.porHacer },
                { key: 'progress', label: 'En curso', count: taskCounts.enCurso },
                { key: 'done', label: 'Finalizado', count: taskCounts.finalizadas },
=======
                { key: 'todo', label: 'Por hacer', count: tasksForSelectedDay.filter(t => t.status === 'todo').length },
                { key: 'progress', label: 'En curso', count: tasksForSelectedDay.filter(t => t.status === 'progress').length },
                { key: 'done', label: 'Finalizado', count: tasksForSelectedDay.filter(t => t.status === 'done').length },
>>>>>>> origin/EDev
              ].map((item) => {
                const isActive = selectedSection === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.9}
                    onPress={() => {
                      requestAnimationFrame(() => setSelectedSection(item.key));
                    }}
                    style={[
                      styles.bubble,
                      {
                        backgroundColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.12)',
                        borderColor: isActive ? '#ffffff' : 'rgba(255,255,255,0.45)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleNumber,
                        {
                          color: isActive ? '#3b6cff' : '#ffffff',
                        },
                      ]}
                    >
                      {item.count}
                    </Text>
                    <Text
                      style={[
                        styles.bubbleLabel,
                        {
                          color: isActive ? '#3b6cff' : '#ffffff',
                          fontWeight: isActive ? '700' : '500',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* PESTAÑAS */}
            <View style={styles.tabsContainer}>
              {[
                { key: 'todo', label: 'Por hacer' },
                { key: 'progress', label: 'En curso' },
                { key: 'done', label: 'Finalizado' },
              ].map((tab) => {
                const active = tab.key === selectedSection;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.tabsItem, active && styles.tabsSelected]}
                    onPress={() => setSelectedSection(tab.key)}
                  >
                    {active ? (
                      <LinearGradient
                        colors={['#4f7dff', '#a55cff']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.tabsFill}
                      >
                        <Text style={styles.tabsTextActive}>{tab.label}</Text>
                      </LinearGradient>
                    ) : (
                      <Text style={styles.tabsText}>{tab.label}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* DÍAS DE LA SEMANA */}
            <View style={styles.daysRow}>
              {weekDays.map((day, index) => {
                const isSelected = 
                  day.getDate() === selectedDate.getDate() &&
                  day.getMonth() === selectedDate.getMonth() &&
                  day.getFullYear() === selectedDate.getFullYear();
                
                const isToday = 
                  day.getDate() === new Date().getDate() &&
                  day.getMonth() === new Date().getMonth() &&
                  day.getFullYear() === new Date().getFullYear();
                
                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => setSelectedDate(new Date(day))}
                    activeOpacity={0.8}
                    style={[
                      styles.dayPill, 
                      isSelected && styles.dayPillActive,
                      isToday && !isSelected && {
                        borderWidth: 2,
                        borderColor: '#4f7dff',
                      }
                    ]}
                  >
                    <Text style={[styles.dayName, isSelected && styles.dayTextActive]}>
                      {dayNames[index]}
                    </Text>
                    <Text style={[styles.dayNumber, isSelected && styles.dayTextActive]}>
                      {day.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* PRIORIDADES */}
          <Animatable.View 
            key={selectedDate.toISOString()} 
            animation="fadeIn" 
            duration={250}
          >
            <PriorityGroup
              priority="alta"
              barColor="#d94e46ff"
<<<<<<< HEAD
              tasks={getTasksByPriority('alta').slice(0, 3)}
=======
              tasks={tasksByPriorityForDay.alta.slice(0, 3)}
>>>>>>> origin/EDev
              onBarPress={() => openPriorityModal('alta')}
              onTaskPress={(task) => {
                setSelectedTask(task);
                setModalView('detail');
                setFromList(false);
                setModalVisible(true);
              }}
            />
            <PriorityGroup
              priority="media"
              barColor="#e4d071"
              tasks={tasksByPriorityForDay.media.slice(0, 3)}
              onBarPress={() => openPriorityModal('media')}
              onTaskPress={(task) => {
                setSelectedTask(task);
                setModalView('detail');
                setFromList(false);
                setModalVisible(true);
              }}
            />
            <PriorityGroup
              priority="baja"
              barColor="#8fd194"
              tasks={tasksByPriorityForDay.baja.slice(0, 3)}
              collapsed
              onBarPress={() => openPriorityModal('baja')}
              onTaskPress={(task) => {
                setSelectedTask(task);
                setModalView('detail');
                setFromList(false);
                setModalVisible(true);
              }}
            />
          </Animatable.View>
        </ScrollView>

        {/* BOTÓN FLOTANTE PARA AGREGAR TAREA */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={openAddTaskModal}
          style={[
            styles.fab,
            { bottom: insets.bottom + 100 }
          ]}
        >
          <LinearGradient
            colors={['#ff6b6b', '#ff8787']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Ionicons name="add" size={32} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </SafeAreaView>

      {/* MODAL DE TAREAS */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={closeModal}
        >
          <Animatable.View
            animation="slideInUp"
            duration={300}
            style={styles.modalCard}
            onStartShouldSetResponder={() => true}
          >
            {/* HEADER */}
            <View
              style={[
                styles.modalHeader,
                { 
                  backgroundColor: modalView === 'add' 
                    ? '#ff6b6b' 
                    : selectedPriority 
                      ? getPriorityColor(selectedPriority) 
                      : '#d94e46' 
                },
              ]}
            >
              {(modalView === 'detail' || modalView === 'add') && (
                <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
                  <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
              )}
              <Text style={styles.modalTitle}>
                {modalView === 'list'
                  ? (selectedPriority ? getPriorityTitle(selectedPriority) : '')
                  : modalView === 'add' 
                    ? 'Nueva tarea'
                    : 'Detalle de tarea'
                }
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* VISTA 1: LISTA DE TAREAS */}
            {modalView === 'list' && selectedPriority && (
              <ScrollView style={styles.modalContent}>
                <Text style={styles.modalDescription}>
                  Selecciona una tarea para ver más detalles
                </Text>
<<<<<<< HEAD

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
                      <Text style={styles.taskListTitle}>{task.title}</Text>
                      <Text style={styles.taskListDate}>{task.dueDate || 'Sin fecha'}</Text>
                    </TouchableOpacity>
                  ))
=======
                {tasksForSelectedDay.filter(t => t.priority === selectedPriority).map((task) => (
                  <TouchableOpacity
                    key={task.id}
                    activeOpacity={0.7}
                    onPress={() => openTaskDetail(task)}
                    style={[styles.taskListItem, { borderLeftColor: getPriorityColor(selectedPriority) }]}
                  >
                    <Text style={styles.taskListTitle}>{task.title}</Text>
                    <Text style={styles.taskListDate}>{task.dueDate}/{task.dueMonth + 1}</Text>
                  </TouchableOpacity>
                ))}
                {tasksForSelectedDay.filter(t => t.priority === selectedPriority).length === 0 && (
                  <Text style={styles.noTasksText}>No hay tareas de esta prioridad para este día</Text>
>>>>>>> origin/EDev
                )}
              </ScrollView>
            )}

            {/* VISTA 2: DETALLE DE TAREA */}
            {modalView === 'detail' && selectedTask && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.taskDetailContainer}>
                  <View style={styles.taskDetailHeader}>
                    <Text style={styles.taskDetailTitle}>{selectedTask.title}</Text>
                    <Text style={styles.taskDetailDate}>{selectedTask.dueDate}/{selectedTask.dueMonth + 1}</Text>
                  </View>

                  <View style={styles.taskDetailStatus}>
                    <View style={[
                      styles.statusCircle,
                      selectedTask.completed && styles.statusCircleCompleted
                    ]}>
                      {selectedTask.completed && (
                        <Ionicons name="checkmark" size={16} color="#fff" />
                      )}
                    </View>
                    <Text style={styles.statusText}>
                      {selectedTask.completed ? 'Completada' : 'Pendiente'}
                    </Text>
                  </View>

<<<<<<< HEAD
                  {/* Prioridad */}
                  <View style={styles.taskDetailPriority}>
                    <View 
                      style={[
                        styles.priorityBadge, 
                        { backgroundColor: getPriorityColor(selectedTask.priority) }
                      ]}
                    >
                      <Text style={styles.priorityBadgeText}>
                        {selectedTask.priority.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  {/* Descripción */}
=======
>>>>>>> origin/EDev
                  {selectedTask.description && (
                    <View style={styles.taskDetailDescription}>
                      <Text style={styles.descriptionLabel}>Descripción:</Text>
                      <Text style={styles.descriptionText}>
<<<<<<< HEAD
                        {selectedTask.description}
=======
                        {truncateText(selectedTask.description, 200)}
>>>>>>> origin/EDev
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
            )}
<<<<<<< HEAD

            {/* VISTA 3: AGREGAR NUEVA TAREA */}
            {modalView === 'add' && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.formContainer}>
                  {/* Título */}
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Título *</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Ej: Terminar el informe"
                      placeholderTextColor="#94a3b8"
                      value={newTaskTitle}
                      onChangeText={setNewTaskTitle}
                      maxLength={30}
                    />
                  </View>

                  {/* Descripción */}
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Descripción</Text>
                    <TextInput
                      style={[styles.formInput, styles.formTextArea]}
                      placeholder="Describe la tarea..."
                      placeholderTextColor="#94a3b8"
                      value={newTaskDescription}
                      onChangeText={setNewTaskDescription}
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      maxLength={200}
                    />
                  </View>

                  {/* Prioridad */}
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Prioridad</Text>
                    <View style={styles.priorityButtonsRow}>
                      {(['alta', 'media', 'baja'] as const).map((priority) => (
                        <TouchableOpacity
                          key={priority}
                          activeOpacity={0.8}
                          onPress={() => setNewTaskPriority(priority)}
                          style={[
                            styles.priorityButton,
                            newTaskPriority === priority && styles.priorityButtonActive,
                            { borderColor: getPriorityColor(priority) }
                          ]}
                        >
                          <View
                            style={[
                              styles.priorityDot,
                              { backgroundColor: getPriorityColor(priority) }
                            ]}
                          />
                          <Text
                            style={[
                              styles.priorityButtonText,
                              newTaskPriority === priority && styles.priorityButtonTextActive
                            ]}
                          >
                            {priority.charAt(0).toUpperCase() + priority.slice(1)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Fecha */}
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Fecha de vencimiento</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Ej: 20 Sep"
                      placeholderTextColor="#94a3b8"
                      value={newTaskDate}
                      onChangeText={setNewTaskDate}
                    />
                    <Text style={styles.formHint}>Formato: DD Mes (ej: 15 Oct)</Text>
                  </View>

                  {/* Botón Guardar */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleSaveNewTask}
                    disabled={!newTaskTitle.trim()}
                    style={[
                      styles.saveButton,
                      !newTaskTitle.trim() && styles.saveButtonDisabled
                    ]}
                  >
                    <LinearGradient
                      colors={newTaskTitle.trim() ? ['#4f7dff', '#a55cff'] : ['#cbd5e1', '#cbd5e1']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.saveButtonGradient}
                    >
                      <Text style={styles.saveButtonText}>Guardar tarea</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
=======
          </Animatable.View>
        </TouchableOpacity>
>>>>>>> origin/EDev
      </Modal>
    </LinearGradient>
  );
}

/** Componente PriorityGroup */
type PGProps = {
  priority: 'alta' | 'media' | 'baja';
  barColor: string;
  tasks: Task[];
  collapsed?: boolean;
  onBarPress: () => void;
  onTaskPress: (task: Task) => void;
};

const PriorityGroup: React.FC<PGProps> = ({
  priority,
  barColor,
  tasks,
  collapsed,
  onBarPress,
  onTaskPress,
}) => {
  const [open, setOpen] = useState(!collapsed);
  const heightAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(heightAnim, {
      toValue: open ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [open]);

  const getPriorityTitle = () => {
    if (priority === 'alta') return 'Prioridad alta';
    if (priority === 'media') return 'Prioridad media';
    if (priority === 'baja') return 'Prioridad baja';
    return 'Prioridad';
  };

  return (
    <View style={styles.pgWrapper}>
      <View
        style={[
          styles.pgBar,
          {
            backgroundColor: barColor,
            borderBottomLeftRadius: open ? 0 : 16,
            borderBottomRightRadius: open ? 0 : 16,
          },
        ]}
      >
        <TouchableOpacity
          onPress={onBarPress}
          activeOpacity={0.7}
        >
          <Text style={styles.pgTitle}>{getPriorityTitle()}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setOpen((v) => !v)}
          activeOpacity={0.7}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}
        >
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(0,0,0,0.7)" />
        </TouchableOpacity>
      </View>
      <Animated.View
        style={{
          maxHeight: heightAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 1000],
          }),
          opacity: heightAnim,
          overflow: 'hidden',
        }}
      >
        <View style={styles.pgCard}>
          {tasks.length === 0 ? (
<<<<<<< HEAD
            <Text style={styles.emptyPriorityText}>No hay tareas</Text>
=======
            <Text style={styles.noTasksInGroup}>No hay tareas para este día</Text>
>>>>>>> origin/EDev
          ) : (
            <>
              {tasks.map((task) => (
                <TouchableOpacity
                  key={task.id}
                  activeOpacity={0.8}
                  onPress={() => onTaskPress(task)}
                  style={styles.taskBox}
                >
                  <Text style={styles.pgItem}>{task.title}</Text>
<<<<<<< HEAD
                  {task.dueDate && (
                    <Text style={styles.taskDateSmall}>{task.dueDate}</Text>
                  )}
=======
>>>>>>> origin/EDev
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

/* Estilos */
const WHITE = '#ffffff';
const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { alignItems: 'center', paddingTop: 24, paddingBottom: 10 },
  headerRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 20,
  },
  headerButton: {
    width: 50,
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  hoy: { 
    color: WHITE, 
    fontSize: 50, 
    fontWeight: '800',
    textAlign: 'center',
  },
  date: { color: WHITE, marginTop: 4, fontSize: 15, opacity: 0.95 },
  notice: { color: WHITE, marginTop: 6, fontSize: 14, opacity: 0.9 },
  bubblesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '84%',
    marginTop: 18,
  },
  bubble: {
    width: 96,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  bubbleNumber: { fontSize: 22, fontWeight: '800', lineHeight: 24 },
  bubbleLabel: { fontSize: 12, marginTop: 4, opacity: 0.95 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    marginRight: 12,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    flex: 1,
  },
  modalContent: {
    padding: 20,
  },
  modalDescription: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
<<<<<<< HEAD

  // Empty state
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    color: '#94a3b8',
    fontSize: 15,
    marginTop: 12,
  },

  // Lista de tareas
=======
>>>>>>> origin/EDev
  taskListItem: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskListTitle: {
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
  },
  taskListDate: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  taskDetailContainer: {
    paddingVertical: 10,
  },
  taskDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  taskDetailTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
    marginRight: 12,
  },
  taskDetailDate: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  taskDetailStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  statusCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCircleCompleted: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  statusText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500',
  },
  taskDetailPriority: {
    marginBottom: 20,
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  priorityBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  taskDetailDescription: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 12,
  },
  descriptionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginTop: 18,
    backgroundColor: WHITE,
    borderRadius: 24,
    padding: 4,
    width: '88%',
    alignSelf: 'center',
  },
  tabsItem: {
    flex: 1,
    height: 36,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsSelected: { overflow: 'hidden' },
  tabsFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsText: { color: '#9aa1ad', fontWeight: '600' },
  tabsTextActive: { color: WHITE, fontWeight: '700' },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '88%',
    alignSelf: 'center',
    marginTop: 12,
  },
  dayPill: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    minWidth: 44,
  },
  dayPillActive: { backgroundColor: WHITE },
  dayName: { 
    color: WHITE, 
    fontWeight: '600',
    fontSize: 11,
    marginBottom: 2,
  },
  dayNumber: { 
    color: WHITE, 
    fontWeight: '700',
    fontSize: 14,
  },
  dayTextActive: { color: '#3b6cff' },
  pgWrapper: { marginTop: 18, paddingHorizontal: 16 },
  pgBar: {
    height: 44,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  pgTitle: { fontWeight: '700', color: 'rgba(0,0,0,0.75)' },
  pgCard: {
    backgroundColor: WHITE,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 14,
    marginTop: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 14,
  },
  pgItem: { 
    fontSize: 14, 
    lineHeight: 20, 
    color: '#2b2b2b', 
    marginBottom: 4,
  },
  taskDateSmall: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  emptyPriorityText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    paddingVertical: 12,
  },
  taskBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  seeAllButton: {
    alignItems: 'center',
    paddingVertical: 8,
    marginTop: 4,
  },
  seeAllText: {
    color: '#3b6cff',
    fontWeight: '600',
    fontSize: 14,
  },
<<<<<<< HEAD

  // FAB (Floating Action Button)
  fab: {
    position: 'absolute',
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Formulario
  formContainer: {
    paddingVertical: 10,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#1e293b',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  formTextArea: {
    height: 100,
    paddingTop: 14,
  },
  formHint: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 6,
    fontStyle: 'italic',
  },
  priorityButtonsRow: {
    flexDirection: 'row',
    gap: 10,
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
    gap: 8,
  },
  priorityButtonActive: {
    backgroundColor: '#fff',
  },
  priorityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  priorityButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  priorityButtonTextActive: {
    color: '#1e293b',
    fontWeight: '700',
  },
  saveButton: {
    marginTop: 10,
    borderRadius: 16,
    overflow: 'hidden',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
=======
  noTasksText: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 20,
  },
  noTasksInGroup: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 13,
    fontStyle: 'italic',
    paddingVertical: 12,
  },
});
>>>>>>> origin/EDev
