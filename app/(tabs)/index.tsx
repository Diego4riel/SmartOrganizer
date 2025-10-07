import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';


/* Pantalla principal */
export default function HomeScreen() {
  const [selectedDay, setSelectedDay] = useState('Lu');
  const [selectedSection, setSelectedSection] = useState('todo');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPriority, setSelectedPriority] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const getPriorityColor = () => {
    if (selectedPriority?.toLowerCase().includes('alta')) return '#d94e46';
    if (selectedPriority?.toLowerCase().includes('media')) return '#e4d071';
    if (selectedPriority?.toLowerCase().includes('baja')) return '#8fd194';
    return '#d94e46';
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
              title="Prioridad alta"
              barColor="#d94e46ff"
              cardBullets={[
                'Terminar el informe para mañana.',
                'Reunión con el equipo de desarrollo a las 15:00.',
              ]}
              chevron="up"
              onOpenModal={(priority) => {
                setSelectedPriority(priority);
                setModalVisible(true);
              }}
            />

            <PriorityGroup
              title="Prioridad media"
              barColor="#e4d071"
              cardBullets={['Revisar avances del diseño de interfaz.', 'Actualizar documentación.']}
              chevron="down"
              onOpenModal={(priority) => {
                setSelectedPriority(priority);
                setModalVisible(true);
              }}
            />

            <PriorityGroup
              title="Prioridad baja"
              barColor="#8fd194"
              cardBullets={['Leer artículo sobre productividad.']}
              chevron="down"
              collapsed
              onOpenModal={(priority) => {
                setSelectedPriority(priority);
                setModalVisible(true);
              }}
            />
          </Animatable.View>
        </ScrollView>
      </SafeAreaView>

      {/* MODAL */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View
              style={[
                styles.modalHeader,
                { backgroundColor: getPriorityColor() },
              ]}
            >
              <Text style={styles.modalTitle}>{selectedPriority}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              Gestiona tus tareas desde aquí. Selecciona una para ver más detalles y realizar cambios.
            </Text>

            <View style={{ marginTop: 16 }}>
              <View style={[styles.modalTask, { backgroundColor: getPriorityColor() }]}>
                <Text style={styles.modalTaskText}>Lorem ipsum dolor sit amet...</Text>
              </View>
              <View style={[styles.modalTask, { backgroundColor: getPriorityColor() }]}>
                <Text style={styles.modalTaskText}>Maecenas semper sit amet...</Text>
              </View>
            </View>

            <TouchableOpacity style={[styles.modalAddButton, { backgroundColor: getPriorityColor() }]}>
              <Ionicons name="add" size={30} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

/** Componente reutilizable */
type PGProps = {
  title: string;
  barColor: string;
  cardBullets: string[];
  chevron: 'up' | 'down';
  collapsed?: boolean;
  onOpenModal: (priority: string) => void;
};

const PriorityGroup: React.FC<PGProps> = ({
  title,
  barColor,
  cardBullets,
  chevron,
  collapsed,
  onOpenModal,
}) => {
  const [open, setOpen] = useState(!collapsed);

  return (
    <View style={styles.pgWrapper}>
      <TouchableOpacity
        onPress={() => setOpen((v) => !v)}
        activeOpacity={0.85}
        style={[styles.pgBar, { backgroundColor: barColor }]}
      >
        <Text style={styles.pgTitle}>{title}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(0,0,0,0.7)" />
      </TouchableOpacity>

      {open && (
        <View style={styles.pgCard}>
          {cardBullets.map((t, i) => (
            <TouchableOpacity
              key={i}
              activeOpacity={0.8}
              onPress={() => onOpenModal(title)}
              style={styles.taskBox}
            >
              <Text style={styles.pgItem}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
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
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '88%',
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  modalDescription: {
    padding: 20,
    color: '#333',
    fontSize: 14,
    textAlign: 'center',
  },
modalTask: {
  marginHorizontal: 20,
  marginBottom: 10,
  borderRadius: 12,
  padding: 12,
  },
  modalTaskText: { 
    color: '#fff', 
    fontSize: 14, 
    lineHeight: 18 
  },
  modalAddButton: {
  alignSelf: 'center',
  width: 48,
  height: 48,
  borderRadius: 24,
  alignItems: 'center',
  justifyContent: 'center',
  marginVertical: 16,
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
    borderRadius: 12,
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
    borderRadius: 16,
    padding: 14,
    marginTop: 8,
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
});
