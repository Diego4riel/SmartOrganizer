import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function StatsScreen() {
  const router = useRouter();
  
  // Datos estáticos de ejemplo
  const tiempoActual = 2.3;
  const tiempoAnterior = 3.1;
  const mejora = ((tiempoAnterior - tiempoActual) / tiempoAnterior * 100).toFixed(0);
  const mejoraPositiva = tiempoActual < tiempoAnterior;

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <TouchableOpacity 
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={28} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Ionicons name="stats-chart" size={32} color="#fff" />
              <Text style={styles.headerTitle}>Dashboard</Text>
            </View>
            <View style={styles.headerSpace} />
          </View>

          {/* BOTONES SEMANA/MES */}
          <View style={styles.toggleContainer}>
            <TouchableOpacity style={styles.toggleButtonActive}>
              <Text style={styles.toggleTextActive}>Semana</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toggleButtonInactive}>
              <Text style={styles.toggleTextInactive}>Mes</Text>
            </TouchableOpacity>
          </View>

          {/* GRÁFICO PLACEHOLDER */}
          <View style={styles.chartCard}>
            <View style={styles.chartPlaceholder}>
              <Ionicons name="bar-chart" size={80} color="#e0e0e0" />
              <Text style={styles.chartPlaceholderText}>Gráfico de productividad</Text>
            </View>
          </View>

          {/* CARD TAREAS COMPLETADAS */}
          <View style={styles.tasksCard}>
            {/* Gráfico circular placeholder */}
            <View style={styles.pieChartPlaceholder}>
              <View style={styles.pieChart}>
                <View style={[styles.pieSlice, { backgroundColor: '#d94e46' }]} />
                <View style={[styles.pieSlice, { backgroundColor: '#f4d76f' }]} />
              </View>
            </View>

            {/* Leyenda */}
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#f4d76f' }]} />
                <Text style={styles.legendText}>Tareas completadas</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#d94e46' }]} />
                <Text style={styles.legendText}>Tareas no completadas</Text>
              </View>
            </View>

            {/* Prioridades */}
            <View style={styles.prioritiesContainer}>
              <View style={[styles.priorityBadge, { backgroundColor: '#d94e46' }]}>
                <Text style={styles.priorityText}>Prioridad alta</Text>
                <Text style={styles.priorityCount}>4/5</Text>
              </View>
              <View style={[styles.priorityBadge, { backgroundColor: '#e4d071' }]}>
                <Text style={styles.priorityText}>Prioridad media</Text>
                <Text style={styles.priorityCount}>10/14</Text>
              </View>
              <View style={[styles.priorityBadge, { backgroundColor: '#8fd194' }]}>
                <Text style={styles.priorityText}>Prioridad baja</Text>
                <Text style={styles.priorityCount}>4/4</Text>
              </View>
            </View>

            <Text style={styles.completionText}>
              Esta semana completaste el 65% de tus tareas
            </Text>
          </View>

          {/* RACHA DE PRODUCTIVIDAD */}
          <View style={styles.streakCard}>
            <Text style={styles.streakEmoji}>🔥</Text>
            <Text style={styles.streakTitle}>¡5 Días de Productividad! ¡increíble!</Text>
          </View>

          {/* CARD TIEMPO PROMEDIO */}
          <View style={styles.mainCard}>
            {/* Header del card */}
            <View style={styles.cardHeader}>
              <LinearGradient
                colors={['#3b6cff', '#7a5cff']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconContainer}
              >
                <Ionicons name="time-outline" size={24} color="#fff" />
              </LinearGradient>
              <View style={styles.cardHeaderText}>
                <Text style={styles.cardTitle}>Tiempo Promedio</Text>
                <Text style={styles.cardSubtitle}>de finalización</Text>
              </View>
            </View>

            {/* Número principal */}
            <View style={styles.mainNumberContainer}>
              <Text style={styles.mainNumber}>{tiempoActual}</Text>
              <Text style={styles.mainNumberUnit}>días</Text>
            </View>
            <Text style={styles.mainDescription}>
              Completas tus tareas en promedio
            </Text>

            {/* Barra de progreso */}
            <View style={styles.progressSection}>
              <View style={styles.progressLabels}>
                <Text style={styles.progressLabel}>Rápido</Text>
                <Text style={styles.progressLabel}>Lento</Text>
              </View>
              <View style={styles.progressBarBackground}>
                <LinearGradient
                  colors={['#8fd194', '#e4d071', '#d94e46']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.progressBarGradient}
                />
                <View 
                  style={[
                    styles.progressIndicator,
                    { left: `${(tiempoActual / 7) * 100}%` }
                  ]}
                />
              </View>
            </View>

            {/* Comparación */}
            <View style={[
              styles.comparisonBox,
              { backgroundColor: mejoraPositiva ? '#e8f5e9' : '#ffebee' }
            ]}>
              <Ionicons 
                name={mejoraPositiva ? 'trending-down' : 'trending-up'} 
                size={20} 
                color={mejoraPositiva ? '#4caf50' : '#f44336'} 
              />
              <Text style={[
                styles.comparisonPercent,
                { color: mejoraPositiva ? '#2e7d32' : '#c62828' }
              ]}>
                {mejora}% {mejoraPositiva ? 'más rápido' : 'más lento'}
              </Text>
              <Text style={styles.comparisonText}>que la semana pasada</Text>
            </View>
          </View>

          {/* MINI CARDS */}
          <View style={styles.miniCardsRow}>
            <View style={styles.miniCard}>
              <Text style={styles.miniCardLabel}>Más rápida</Text>
              <Text style={styles.miniCardValue}>0.5d</Text>
              <Text style={styles.miniCardDescription}>Tarea completada</Text>
            </View>
            
            <View style={styles.miniCard}>
              <Text style={styles.miniCardLabel}>Más lenta</Text>
              <Text style={styles.miniCardValue}>6.2d</Text>
              <Text style={styles.miniCardDescription}>Tarea completada</Text>
            </View>
          </View>

        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerSpace: {
    width: 40,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
  },

  // Toggle Buttons
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 80,
    marginBottom: 20,
    padding: 4,
  },
  toggleButtonActive: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleButtonInactive: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 16,
  },
  toggleTextActive: {
    textAlign: 'center',
    fontWeight: '700',
    color: '#3b6cff',
  },
  toggleTextInactive: {
    textAlign: 'center',
    fontWeight: '600',
    color: '#999',
  },

  // Chart Card
  chartCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 24,
    padding: 20,
    height: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  chartPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartPlaceholderText: {
    marginTop: 8,
    color: '#999',
    fontSize: 14,
  },

  // Tasks Card
  tasksCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  pieChartPlaceholder: {
    alignItems: 'center',
    marginBottom: 20,
  },
  pieChart: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  pieSlice: {
    flex: 1,
  },
  legend: {
    marginBottom: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 13,
    color: '#666',
  },
  prioritiesContainer: {
    marginBottom: 16,
  },
  priorityBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  priorityText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(0,0,0,0.75)',
  },
  priorityCount: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(0,0,0,0.75)',
  },
  completionText: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },

  // Streak Card
  streakCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  streakEmoji: {
    fontSize: 40,
  },
  streakTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },

  // Main Card (Tiempo Promedio)
  mainCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },

  // Main Number
  mainNumberContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 8,
  },
  mainNumber: {
    fontSize: 64,
    fontWeight: '800',
    color: '#3b6cff',
  },
  mainNumberUnit: {
    fontSize: 24,
    fontWeight: '600',
    color: '#666',
    marginLeft: 8,
  },
  mainDescription: {
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
    marginBottom: 24,
  },

  // Progress Bar
  progressSection: {
    marginBottom: 20,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 11,
    color: '#999',
  },
  progressBarBackground: {
    height: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 6,
    overflow: 'visible',
    position: 'relative',
  },
  progressBarGradient: {
    height: '100%',
    borderRadius: 6,
  },
  progressIndicator: {
    position: 'absolute',
    top: '50%',
    width: 16,
    height: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 3,
    borderColor: '#7a5cff',
    marginLeft: -8,
    marginTop: -8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 5,
  },

  // Comparison
  comparisonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    gap: 8,
  },
  comparisonPercent: {
    fontSize: 15,
    fontWeight: '700',
  },
  comparisonText: {
    fontSize: 13,
    color: '#666',
  },

  // Mini Cards
  miniCardsRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    gap: 12,
  },
  miniCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  miniCardLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 6,
  },
  miniCardValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#7a5cff',
    marginBottom: 4,
  },
  miniCardDescription: {
    fontSize: 11,
    color: '#999',
  },
});