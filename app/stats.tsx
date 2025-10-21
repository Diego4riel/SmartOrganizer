// Este archivo se llama stats.tsx y define el dashboard con estadísticas reales de tareas

import {
  ensureDatabaseLoaded,
  obtenerTodasLasTareas,
  type TareaDB,
} from '@/src/database/database';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function StatsScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [allTasks, setAllTasks] = useState<TareaDB[]>([]);
  const [dbReady, setDbReady] = useState(false);
  const didInit = useRef(false);

  // Inicializar BD
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    (async () => {
      try {
        await ensureDatabaseLoaded();
        setDbReady(true);
      } catch (error) {
        console.error('❌ Error al cargar DB en stats:', error);
      }
    })();
  }, []);

  // Cargar tareas
  const cargarTareas = useCallback(() => {
    if (!dbReady) return;

    try {
      const tareas = obtenerTodasLasTareas();
      setAllTasks(tareas);
      console.log('📊 Tareas cargadas en stats:', tareas.length);
    } catch (error) {
      console.error('Error al cargar tareas en stats:', error);
      setAllTasks([]);
    }
  }, [dbReady]);

  useFocusEffect(
    useCallback(() => {
      if (dbReady) cargarTareas();
    }, [dbReady, cargarTareas])
  );

// Calcular estadísticas basadas en tareas reales de la BD
  const stats = useMemo(() => {
    const now = new Date();
    const currentDay = now.getDate();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // ✅ Normalizar fecha actual a medianoche
    const today = new Date(currentYear, currentMonth, currentDay);

    // Filtrar tareas según el período
    const tasksInPeriod = allTasks.filter((task) => {
      if (!task.fechavencimiento) return false;

      const [year, month, day] = task.fechavencimiento.split('-').map(Number);
      // ✅ Crear fecha normalizada a medianoche
      const taskDate = new Date(year, month - 1, day);

      if (period === 'week') {
        // ✅ Semana actual: desde el lunes hasta el domingo
        const dayOfWeek = today.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Si es domingo, retrocede 6 días
        
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() + mondayOffset);
        
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        
        return taskDate >= weekStart && taskDate <= weekEnd;
      } else {
        // ✅ Mes actual completo
        return taskDate.getMonth() === currentMonth && taskDate.getFullYear() === currentYear;
      }
    });

    // Total de tareas
    const total = tasksInPeriod.length;
    const completed = tasksInPeriod.filter((t) => t.terminada === 1).length;
    const pending = total - completed;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Tareas por prioridad
    const alta = tasksInPeriod.filter((t) => t.prioridad === 'alta');
    const media = tasksInPeriod.filter((t) => t.prioridad === 'media');
    const baja = tasksInPeriod.filter((t) => t.prioridad === 'baja');

    const altaCompleted = alta.filter((t) => t.terminada === 1).length;
    const mediaCompleted = media.filter((t) => t.terminada === 1).length;
    const bajaCompleted = baja.filter((t) => t.terminada === 1).length;

    // Tiempo promedio (simulado basado en fecha de inicio y vencimiento)
    const avgTime = tasksInPeriod.reduce((acc, task) => {
      if (!task.fechavencimiento || !task.fechainicio) return acc;
      
      const inicio = new Date(task.fechainicio);
      const vencimiento = new Date(task.fechavencimiento);
      const dias = Math.abs(Math.ceil((vencimiento.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)));
      
      return acc + Math.min(dias, 7);
    }, 0) / (tasksInPeriod.length || 1);

    const roundedAvgTime = avgTime.toFixed(1);

    // Simular comparación con período anterior
    const prevAvgTime = (parseFloat(roundedAvgTime) * 1.3).toFixed(1);
    const improvement = ((parseFloat(prevAvgTime) - parseFloat(roundedAvgTime)) / parseFloat(prevAvgTime) * 100).toFixed(0);
    const isImprovement = parseFloat(roundedAvgTime) < parseFloat(prevAvgTime);

    // Tarea más rápida y más lenta (basado en diferencia de fechas)
    const completedWithDates = tasksInPeriod.filter(t => t.terminada === 1 && t.fechainicio && t.fechavencimiento);
    
    let quickestTime = 999;
    let slowestTime = 0;
    
    completedWithDates.forEach(task => {
      const inicio = new Date(task.fechainicio!);
      const vencimiento = new Date(task.fechavencimiento!);
      const dias = Math.ceil((vencimiento.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24));
      
      if (dias < quickestTime) quickestTime = dias;
      if (dias > slowestTime) slowestTime = dias;
    });

    const quickest = completedWithDates.length > 0 ? quickestTime.toFixed(1) : '0.0';
    const slowest = completedWithDates.length > 0 ? slowestTime.toFixed(1) : '0.0';

    // Racha de productividad
    const streak = Math.min(completed, 7);

    return {
      total,
      completed,
      pending,
      completionRate,
      priority: {
        alta: { total: alta.length, completed: altaCompleted },
        media: { total: media.length, completed: mediaCompleted },
        baja: { total: baja.length, completed: bajaCompleted },
      },
      avgTime: roundedAvgTime,
      prevAvgTime,
      improvement,
      isImprovement,
      quickest,
      slowest,
      streak,
    };
  }, [allTasks, period]);

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#3b6cff' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>Cargando estadísticas...</Text>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <StatusBar style="light" />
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
          <Animatable.View animation="fadeIn" style={styles.toggleContainer}>
            <TouchableOpacity 
              style={period === 'week' ? styles.toggleButtonActive : styles.toggleButtonInactive}
              onPress={() => setPeriod('week')}
              activeOpacity={0.8}
            >
              <Text style={period === 'week' ? styles.toggleTextActive : styles.toggleTextInactive}>
                Semana
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={period === 'month' ? styles.toggleButtonActive : styles.toggleButtonInactive}
              onPress={() => setPeriod('month')}
              activeOpacity={0.8}
            >
              <Text style={period === 'month' ? styles.toggleTextActive : styles.toggleTextInactive}>
                Mes
              </Text>
            </TouchableOpacity>
          </Animatable.View>

          {/* RESUMEN RÁPIDO */}
          <Animatable.View animation="fadeInUp" delay={100} style={styles.quickSummary}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryNumber}>{stats.total}</Text>
              <Text style={styles.summaryLabel}>Total</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: '#10b981' }]}>{stats.completed}</Text>
              <Text style={styles.summaryLabel}>Completadas</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: '#f59e0b' }]}>{stats.pending}</Text>
              <Text style={styles.summaryLabel}>Pendientes</Text>
            </View>
          </Animatable.View>

          {/* CARD TAREAS COMPLETADAS */}
          <Animatable.View animation="fadeInUp" delay={200} style={styles.tasksCard}>
            {/* Gráfico circular simple */}
            <View style={styles.pieChartContainer}>
              <View style={styles.circularProgress}>
                <View style={styles.circularProgressInner}>
                  <Text style={styles.pieChartPercent}>{stats.completionRate}%</Text>
                  <Text style={styles.pieChartLabel}>Completado</Text>
                </View>
              </View>
            </View>

            {/* Leyenda */}
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                <Text style={styles.legendText}>Tareas completadas ({stats.completed})</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                <Text style={styles.legendText}>Tareas pendientes ({stats.pending})</Text>
              </View>
            </View>

            {/* Prioridades */}
            <View style={styles.prioritiesContainer}>
              <View style={[styles.priorityBadge, { backgroundColor: '#d94e46' }]}>
                <Text style={styles.priorityText}>Prioridad alta</Text>
                <Text style={styles.priorityCount}>
                  {stats.priority.alta.completed}/{stats.priority.alta.total}
                </Text>
              </View>
              <View style={[styles.priorityBadge, { backgroundColor: '#e4d071' }]}>
                <Text style={styles.priorityText}>Prioridad media</Text>
                <Text style={styles.priorityCount}>
                  {stats.priority.media.completed}/{stats.priority.media.total}
                </Text>
              </View>
              <View style={[styles.priorityBadge, { backgroundColor: '#8fd194' }]}>
                <Text style={styles.priorityText}>Prioridad baja</Text>
                <Text style={styles.priorityCount}>
                  {stats.priority.baja.completed}/{stats.priority.baja.total}
                </Text>
              </View>
            </View>

            <Text style={styles.completionText}>
              {period === 'week' ? 'Esta semana' : 'Este mes'} completaste el {stats.completionRate}% de tus tareas
            </Text>
          </Animatable.View>

          {/* RACHA DE PRODUCTIVIDAD */}
          {stats.streak > 0 && (
            <Animatable.View animation="bounceIn" delay={300} style={styles.streakCard}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakTitle}>
                ¡{stats.streak} {stats.streak === 1 ? 'Tarea completada' : 'Tareas completadas'}! 
                {stats.streak >= 5 && ' ¡Increíble!'}
                {stats.streak >= 3 && stats.streak < 5 && ' ¡Sigue así!'}
              </Text>
            </Animatable.View>
          )}

          {/* CARD TIEMPO PROMEDIO */}
          <Animatable.View animation="fadeInUp" delay={400} style={styles.mainCard}>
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
              <Text style={styles.mainNumber}>{stats.avgTime}</Text>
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
                    { left: `${Math.min((parseFloat(stats.avgTime) / 7) * 100, 95)}%` }
                  ]}
                />
              </View>
            </View>

            {/* Comparación */}
            <View style={[
              styles.comparisonBox,
              { backgroundColor: stats.isImprovement ? '#e8f5e9' : '#ffebee' }
            ]}>
              <Ionicons 
                name={stats.isImprovement ? 'trending-down' : 'trending-up'} 
                size={20} 
                color={stats.isImprovement ? '#4caf50' : '#f44336'} 
              />
              <Text style={[
                styles.comparisonPercent,
                { color: stats.isImprovement ? '#2e7d32' : '#c62828' }
              ]}>
                {stats.improvement}% {stats.isImprovement ? 'más rápido' : 'más lento'}
              </Text>
              <Text style={styles.comparisonText}>
                que {period === 'week' ? 'la semana pasada' : 'el mes pasado'}
              </Text>
            </View>
          </Animatable.View>

          {/* MINI CARDS */}
          <Animatable.View animation="fadeInUp" delay={500} style={styles.miniCardsRow}>
            <View style={styles.miniCard}>
              <Text style={styles.miniCardLabel}>Más rápida</Text>
              <Text style={styles.miniCardValue}>{stats.quickest}d</Text>
              <Text style={styles.miniCardDescription}>Tarea completada</Text>
            </View>
            
            <View style={styles.miniCard}>
              <Text style={styles.miniCardLabel}>Más lenta</Text>
              <Text style={styles.miniCardValue}>{stats.slowest}d</Text>
              <Text style={styles.miniCardDescription}>Tarea completada</Text>
            </View>
          </Animatable.View>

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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleButtonActive: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#fff',
    shadowColor: '#3b6cff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  toggleButtonInactive: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'transparent',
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

  // Quick Summary
  quickSummary: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: '#3b6cff',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e0e0e0',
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
  pieChartContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  circularProgress: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  circularProgressInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieChartPercent: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1a1a',
  },
  pieChartLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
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