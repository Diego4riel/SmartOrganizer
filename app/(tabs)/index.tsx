import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

// Tipo para las tareas con campos adicionales
type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  dueDate?: string;
  completed?: boolean;
};

/* Pantalla principal */
export default function HomeScreen() {
  const [selectedDay, setSelectedDay] = useState('Lu');
  const [selectedSection, setSelectedSection] = useState('todo');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<'alta' | 'media' | 'baja' | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [modalView, setModalView] = useState<'list' | 'detail'>('list'); // Vista del modal
  const [fromList, setFromList] = useState(false);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Todas las tareas (simuladas - después vendrán de SQLite)
  const allTasks: Task[] = [
    { id: '1', title: 'Terminar el informe para mañana', description: 'Completar las secciones pendientes del informe trimestral y enviar al equipo', priority: 'alta', dueDate: '18 Sep', completed: false },
    { id: '2', title: 'Reunión con el equipo de desarrollo a las 15:00', description: 'Discutir avances del sprint actual y planificar próximas tareas', priority: 'alta', dueDate: '17 Sep', completed: false },
    { id: '3', title: 'Preparar presentación cliente', description: 'Diseñar slides y preparar demo del producto', priority: 'alta', dueDate: '19 Sep', completed: false },
    { id: '4', title: 'Enviar reporte de ventas', description: 'Compilar datos del último trimestre y generar gráficos', priority: 'alta', dueDate: '18 Sep', completed: false },
    { id: '5', title: 'Revisar avances del diseño de interfaz', description: 'Validar mockups y dar feedback al equipo de diseño', priority: 'media', dueDate: '20 Sep', completed: false },
    { id: '6', title: 'Actualizar documentación', description: 'Agregar nuevas funcionalidades al manual de usuario', priority: 'media', dueDate: '22 Sep', completed: false },
    { id: '7', title: 'Leer artículo sobre productividad', description: 'Revisar artículo recomendado sobre metodologías ágiles', priority: 'baja', dueDate: '25 Sep', completed: false },
  ];

  // Función para abrir modal con lista de tareas de una prioridad
  const openPriorityModal = (priority: 'alta' | 'media' | 'baja') => {
    setSelectedPriority(priority);
    setModalView('list');
    setModalVisible(true);
  };

  // Función para abrir detalle de una tarea específica
  const openTaskDetail = (task: Task) => {
    setSelectedTask(task);
    setModalView('detail');
    setFromList(true);
  };

  // Volver a la lista desde el detalle
const handleBackPress = () => {
  if (fromList) {
    // Si venís desde "Ver todas", vuelve a la lista
    setSelectedTask(null);
    setModalView('list');
  } else {
    // Si abriste el detalle directo desde el inicio, cierra todo
    closeModal();
  }
};

  // Cerrar modal completamente
  const closeModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedPriority(null);
      setSelectedTask(null);
      setModalView('list');
    }, 300);
  };

  // Obtener color según prioridad
  const getPriorityColor = (priority: 'alta' | 'media' | 'baja') => {
    if (priority === 'alta') return '#d94e46';
    if (priority === 'media') return '#e4d071';
    if (priority === 'baja') return '#8fd194';
    return '#d94e46';
  };

  // Obtener título según prioridad
  const getPriorityTitle = (priority: 'alta' | 'media' | 'baja') => {
    if (priority === 'alta') return 'Prioridad alta';
    if (priority === 'media') return 'Prioridad media';
    if (priority === 'baja') return 'Prioridad baja';
    return 'Prioridad';
  };

  // Filtrar tareas por prioridad
  const getTasksByPriority = (priority: 'alta' | 'media' | 'baja') => {
    return allTasks.filter(task => task.priority === priority);
  };

  // Truncar descripción
  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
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
              <TouchableOpacity onPress={() => router.push('/stats')}>
                <Ionicons name="stats-chart" size={30} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.hoy}>Hoy</Text>
              <TouchableOpacity onPress={() => router.push('/calendar')}>
                <Ionicons name="calendar-outline" size={30} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.date}>17 de septiembre</Text>
            <Text style={styles.notice}>¡Te quedan 2 tareas urgentes!</Text>

            {/* BURBUJAS */}
            <View style={styles.bubblesRow}>
              {[
                { key: 'todo', label: 'Por hacer', count: 2 },
                { key: 'progress', label: 'En curso', count: 1 },
                { key: 'done', label: 'Finalizado', count: 3 },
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

            {/* DÍAS */}
            <View style={styles.daysRow}>
              {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa', 'Do'].map((d) => {
                const active = d === selectedDay;
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setSelectedDay(d)}
                    activeOpacity={0.8}
                    style={[styles.dayPill, active && styles.dayPillActive]}
                  >
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{d}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* PRIORIDADES */}
          <Animatable.View key={selectedDay} animation="fadeIn" duration={250}>
            <PriorityGroup
              priority="alta"
              barColor="#d94e46ff"
              tasks={getTasksByPriority('alta').slice(0, 3)} // Primeras 3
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
              tasks={getTasksByPriority('media').slice(0, 3)}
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
              tasks={getTasksByPriority('baja').slice(0, 3)}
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

      {/* MODAL CON VISTAS CAMBIABLES */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {/* HEADER */}
            <View
              style={[
                styles.modalHeader,
                { backgroundColor: selectedPriority ? getPriorityColor(selectedPriority) : '#d94e46' },
              ]}
            >
              {modalView === 'detail' && (
                <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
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

                {getTasksByPriority(selectedPriority).map((task) => (
                  <TouchableOpacity
                    key={task.id}
                    activeOpacity={0.7}
                    onPress={() => openTaskDetail(task)}
                    style={[styles.taskListItem, { borderLeftColor: getPriorityColor(selectedPriority) }]}
                  >
                    <Text style={styles.taskListTitle}>{task.title}</Text>
                    <Text style={styles.taskListDate}>{task.dueDate || 'Sin fecha'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* VISTA 2: DETALLE DE TAREA */}
            {modalView === 'detail' && selectedTask && (
              <ScrollView style={styles.modalContent}>
                <View style={styles.taskDetailContainer}>
                  {/* Título y fecha */}
                  <View style={styles.taskDetailHeader}>
                    <Text style={styles.taskDetailTitle}>{selectedTask.title}</Text>
                    <Text style={styles.taskDetailDate}>{selectedTask.dueDate || 'Sin fecha'}</Text>
                  </View>

                  {/* Estado */}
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

                  {/* Descripción */}
                  {selectedTask.description && (
                    <View style={styles.taskDetailDescription}>
                      <Text style={styles.descriptionLabel}>Descripción:</Text>
                      <Text style={styles.descriptionText}>
                        {truncateText(selectedTask.description, 80)}
                      </Text>
                    </View>
                  )}
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

/** Componente PriorityGroup modificado */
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
          onPress={() => {
            setOpen((v) => !v);
          }}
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
          {tasks.length > 0 && (
            <TouchableOpacity onPress={onBarPress} style={styles.seeAllButton}>
              <Text style={styles.seeAllText}>Ver todas →</Text>
            </TouchableOpacity>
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
  headerRow: { flexDirection: 'row', alignItems: 'center', columnGap: 50 },
  hoy: { color: WHITE, fontSize: 50, fontWeight: '800' },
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

  // Lista de tareas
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

  // Detalle de tarea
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  dayPillActive: { backgroundColor: WHITE },
  dayText: { color: WHITE, fontWeight: '600' },
  dayTextActive: { color: '#3b6cff' },

  pgWrapper: { marginTop: 18, paddingHorizontal: 16 },
  pgBar: {
    height: 36,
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
});