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

  const tasksByPriority = {
    alta: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas semper.',
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas semper.',
    ],
    media: [
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas semper.',
      'Maecenas semper sit amet.',
    ],
    baja: ['Lorem ipsum dolor sit amet, consectetur adipiscing elit.'],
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
            <Ionicons name="menu" size={26} color="#fff" />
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
            <Text style={styles.selectedDateDay}>Sáb</Text>
          </View>

          {/* Prioridades */}
          {[
            { color: '#d94e46', title: 'Prioridad alta', tasks: tasksByPriority.alta },
            { color: '#e4d071', title: 'Prioridad media', tasks: tasksByPriority.media },
            { color: '#8fd194', title: 'Prioridad baja', tasks: tasksByPriority.baja },
          ].map((prio, index) => (
            <View key={index} style={styles.prioritySection}>
              <View style={[styles.priorityHeader, { backgroundColor: prio.color }]}>
                <Text style={styles.priorityTitle}>{prio.title}</Text>
                <Ionicons name="chevron-up" size={20} color="#000" />
              </View>

              {prio.tasks && (
                <View style={styles.tasksList}>
                  {prio.tasks.map((task, i) => (
                    <View key={i} style={styles.taskItem}>
                      <Text style={styles.bulletPoint}>•</Text>
                      <Text style={styles.taskText}>{task}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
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
  },
  daySelected: { backgroundColor: '#4f7dff' },
  dayToday: { borderWidth: 2, borderColor: '#4f7dff' },
  dayText: { fontSize: 14, fontWeight: '600', color: '#000' },
  dayTextInactive: { color: '#bbb' },
  dayTextSelected: { color: '#fff', fontWeight: '800' },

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
  },
  priorityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  priorityTitle: { fontSize: 15, fontWeight: '700', color: 'rgba(0,0,0,0.8)' },
  tasksList: { backgroundColor: '#fff', padding: 16, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  taskItem: { flexDirection: 'row', marginBottom: 8, paddingRight: 8 },
  bulletPoint: { fontSize: 16, marginRight: 8, color: '#000', fontWeight: '700' },
  taskText: { flex: 1, fontSize: 13, lineHeight: 20, color: '#333' },
});
