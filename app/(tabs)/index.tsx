// Este archivo se llama index.tsx y define la pantalla principal (Home) de una aplicación de gestión de tareas con varias funcionalidades como selección de fecha, visualización de tareas por prioridad, y un modal para detalles de tareas.

import { Task, getTasksByDate } from '@/constants/taskData';
import { useDateContext } from '@/contexts/DateContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HomeScreen() {
  const { selectedDate, setSelectedDate } = useDateContext(); // Solo usa selectedDate para el Home
  const [selectedSection, setSelectedSection] = useState('todo');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<'alta' | 'media' | 'baja' | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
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

  const openPriorityModal = (priority: 'alta' | 'media' | 'baja') => {
    setSelectedPriority(priority);
    setModalView('list');
    setModalVisible(true);
  };

  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setModalView('detail');
  };

  const backToList = () => {
    setSelectedTask(null);
    setModalView('list');
  };

  const closeModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedPriority(null);
      setSelectedTask(null);
      setModalView('list');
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
            <Text style={styles.date}>{formattedDate}</Text>
            <Text style={styles.notice}>
              {urgentTasksCount > 0 
                ? `¡Te quedan ${urgentTasksCount} tarea${urgentTasksCount > 1 ? 's' : ''} urgente${urgentTasksCount > 1 ? 's' : ''}!`
                : '¡No tienes tareas urgentes!'}
            </Text>

            {/* BURBUJAS */}
            <View style={styles.bubblesRow}>
              {[
                { key: 'todo', label: 'Por hacer', count: tasksForSelectedDay.filter(t => t.status === 'todo').length },
                { key: 'progress', label: 'En curso', count: tasksForSelectedDay.filter(t => t.status === 'progress').length },
                { key: 'done', label: 'Finalizado', count: tasksForSelectedDay.filter(t => t.status === 'done').length },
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
              tasks={tasksByPriorityForDay.alta.slice(0, 3)}
              onBarPress={() => openPriorityModal('alta')}
              onTaskPress={(task) => {
                setSelectedTask(task);
                setModalView('detail');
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
                setModalVisible(true);
              }}
            />
          </Animatable.View>
        </ScrollView>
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
                { backgroundColor: selectedPriority ? getPriorityColor(selectedPriority) : '#d94e46' },
              ]}
            >
              {modalView === 'detail' && (
                <TouchableOpacity onPress={backToList} style={styles.backButton}>
                  <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
              )}
              <Text style={styles.modalTitle}>
                {modalView === 'list'
                  ? (selectedPriority ? getPriorityTitle(selectedPriority) : '')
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

                  {selectedTask.description && (
                    <View style={styles.taskDetailDescription}>
                      <Text style={styles.descriptionLabel}>Descripción:</Text>
                      <Text style={styles.descriptionText}>
                        {truncateText(selectedTask.description, 200)}
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
            )}
          </Animatable.View>
        </TouchableOpacity>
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
            <Text style={styles.noTasksInGroup}>No hay tareas para este día</Text>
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
  pgItem: { fontSize: 14, lineHeight: 20, color: '#2b2b2b', marginBottom: 6 },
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