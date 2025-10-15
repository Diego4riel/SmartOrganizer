import { mockTasks } from '@/constants/taskData';
import { getMotivationalMessage, getSmartRecommendation, Recommendation } from '@/utils/aiRecommendation';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AIAssistantScreen() {
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [key, setKey] = useState(0);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleGenerateRecommendation = () => {
    setConfirmModalVisible(true);
  };

  const generateRecommendation = (forceTask: boolean = false) => {
    setConfirmModalVisible(false);
    setLoading(true);

    setTimeout(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentDay = now.getDate();

      const rec = getSmartRecommendation(mockTasks, currentHour, currentDay, forceTask);
      setRecommendation(rec);
      setLoading(false);
    }, 1500);
  };

  const viewTaskDetail = () => {
    router.push('/');
  };

  const resetRecommendation = () => {
    setRecommendation(null);
    setKey(prev => prev + 1);
  };

  // Función para continuar de todos modos (forzar recomendación de tarea)
  const continueAnyway = () => {
    setLoading(true);
    setTimeout(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentDay = now.getDate();

      // Forzar una recomendación de tarea (sin rest/break)
      const rec = getSmartRecommendation(mockTasks, currentHour, currentDay, true);
      setRecommendation(rec);
      setLoading(false);
    }, 1500);
  };

  return (
    <LinearGradient
      colors={['#3b6cff', '#7a5cff']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* HEADER */}
        <View style={styles.header}>
          <Ionicons name="sparkles" size={32} color="#fff" />
          <Text style={styles.headerTitle}>Asistente Inteligente</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        >
          {/* Estado inicial */}
          {!recommendation && !loading && (
            <Animatable.View key={`empty-${key}`} animation="fadeIn" style={styles.emptyState}>
              <Ionicons name="bulb-outline" size={120} color="rgba(255,255,255,0.3)" />
              <Text style={styles.emptyTitle}>¿Qué debería hacer ahora?</Text>
              <Text style={styles.emptyDescription}>
                Presiona el botón y te ayudaré a decidir qué tarea realizar según tu carga de trabajo,
                prioridades y bienestar.
              </Text>

              <TouchableOpacity
                style={styles.generateButton}
                onPress={handleGenerateRecommendation}
                activeOpacity={0.9}
              >
                <View style={styles.generateButtonContent}>
                  <Ionicons name="sparkles" size={24} color="#a55cff" />
                  <Text style={styles.generateButtonText}>Generar Recomendación</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={20} color="rgba(255,255,255,0.9)" />
                <Text style={styles.infoText}>
                  Consideraré tu hora actual, fechas límite, esfuerzo estimado y tu bienestar.
                </Text>
              </View>
            </Animatable.View>
          )}

          {/* Estado de carga */}
          {loading && (
            <Animatable.View animation="pulse" iterationCount="infinite" style={styles.loadingState}>
              <View style={styles.loadingCircle}>
                <Ionicons name="hourglass-outline" size={48} color="#a55cff" />
              </View>
              <Text style={styles.loadingTitle}>Analizando...</Text>
              <Text style={styles.loadingDescription}>
                Revisando tus tareas, prioridades y carga de trabajo
              </Text>
            </Animatable.View>
          )}

          {/* Recomendación generada */}
          {recommendation && !loading && (
            <Animatable.View animation="fadeInUp" style={styles.recommendationContainer}>
              <View style={[
                styles.recommendationCard,
                recommendation.type === 'task' && { borderLeftColor: '#4f7dff' },
                recommendation.type === 'break' && { borderLeftColor: '#10b981' },
                recommendation.type === 'rest' && { borderLeftColor: '#8b5cf6' },
              ]}>
                <View style={styles.recommendationHeader}>
                  <Ionicons 
                    name={recommendation.icon as any} 
                    size={48} 
                    color={
                      recommendation.type === 'task' ? '#4f7dff' :
                      recommendation.type === 'break' ? '#10b981' :
                      '#8b5cf6'
                    }
                  />
                  {recommendation.type !== 'rest' && (
                    <Text style={styles.motivationalText}>
                      {getMotivationalMessage(new Date().getHours())}
                    </Text>
                  )}
                </View>

                <Text style={styles.recommendationTitle}>{recommendation.title}</Text>
                <Text style={styles.recommendationDescription}>{recommendation.description}</Text>

                <View style={styles.reasonBox}>
                  <Ionicons name="information-circle" size={20} color="#6366f1" />
                  <Text style={styles.reasonText}>{recommendation.reason}</Text>
                </View>

                {recommendation.task && (
                  <View style={styles.taskDetailsBox}>
                    <Text style={styles.taskDetailsTitle}>Detalles de la tarea:</Text>
                    
                    <View style={styles.taskDetailRow}>
                      <Ionicons name="time-outline" size={18} color="#64748b" />
                      <Text style={styles.taskDetailText}>
                        {recommendation.task.estimatedTime} minutos
                      </Text>
                    </View>

                    <View style={styles.taskDetailRow}>
                      <Ionicons name="calendar-outline" size={18} color="#64748b" />
                      <Text style={styles.taskDetailText}>
                        Vence: {recommendation.task.dueDate} {recommendation.task.dueMonth}
                      </Text>
                    </View>

                    <View style={styles.taskDetailRow}>
                      <Ionicons name="flag-outline" size={18} color="#64748b" />
                      <Text style={styles.taskDetailText}>
                        Prioridad {recommendation.task.priority}
                      </Text>
                    </View>

                    <View style={styles.taskDetailRow}>
                      <Ionicons name="flash-outline" size={18} color="#64748b" />
                      <Text style={styles.taskDetailText}>
                        Esfuerzo: {recommendation.task.effort}
                      </Text>
                    </View>
                  </View>
                )}

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.newRecommendationButton}
                    onPress={resetRecommendation}
                  >
                    <Ionicons name="refresh" size={20} color="#64748b" />
                    <Text style={styles.newRecommendationText}>Nueva recomendación</Text>
                  </TouchableOpacity>

                  {recommendation.type === 'task' && (
                    <TouchableOpacity
                      style={styles.viewTaskButton}
                      onPress={viewTaskDetail}
                    >
                      <Text style={styles.viewTaskText}>Ir a Home</Text>
                      <Ionicons name="arrow-forward" size={20} color="#fff" />
                    </TouchableOpacity>
                  )}

                  {/* Botón "Continuar de todos modos" si es rest o break */}
                  {(recommendation.type === 'rest' || recommendation.type === 'break') && (
                    <TouchableOpacity
                      style={styles.continueAnywayButton}
                      onPress={continueAnyway}
                    >
                      <Text style={styles.continueAnywayText}>Continuar de todos modos</Text>
                      <Ionicons name="arrow-forward" size={20} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </Animatable.View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* MODAL DE CONFIRMACIÓN */}
      <Modal
        visible={confirmModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setConfirmModalVisible(false)}
        >
          <Animatable.View 
            animation="zoomIn" 
            duration={300} 
            style={styles.confirmModal}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.confirmHeader}>
              <Ionicons name="sparkles" size={48} color="#a55cff" />
            </View>
            <Text style={styles.confirmTitle}>Asistente Inteligente</Text>
            <Text style={styles.confirmDescription}>
              Voy a analizar tus tareas, la hora actual y tu carga de trabajo para sugerirte qué hacer ahora.
              {'\n\n'}
              Consideraré:
              {'\n'}• Fechas de vencimiento
              {'\n'}• Prioridades
              {'\n'}• Tiempo estimado
              {'\n'}• Tu bienestar
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={styles.confirmButtonCancel}
                onPress={() => setConfirmModalVisible(false)}
              >
                <Text style={styles.confirmButtonCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmButtonContinue}
                onPress={() => generateRecommendation(false)}
              >
                <LinearGradient
                  colors={['#a55cff', '#4f7dff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.confirmButtonGradient}
                >
                  <Text style={styles.confirmButtonContinueText}>Continuar</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  scrollContent: {
    padding: 20,
  },

  // Estado vacío
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    marginTop: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  generateButton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  generateButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 12,
  },
  generateButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#a55cff',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 16,
    borderRadius: 12,
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: 'rgba(255,255,255,0.95)',
    lineHeight: 18,
  },

  // Estado de carga
  loadingState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  loadingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  loadingDescription: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
  },

  // Recomendación
  recommendationContainer: {
    flex: 1,
  },
  recommendationCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    borderLeftWidth: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  recommendationHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  motivationalText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 12,
  },
  recommendationTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
  },
  recommendationDescription: {
    fontSize: 16,
    color: '#64748b',
    lineHeight: 24,
    marginBottom: 20,
  },
  reasonBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f1f5f9',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 20,
  },
  reasonText: {
    flex: 1,
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  taskDetailsBox: {
    backgroundColor: '#fafafa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  taskDetailsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  taskDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  taskDetailText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  newRecommendationButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    gap: 8,
    minWidth: 150,
  },
  newRecommendationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  viewTaskButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#4f7dff',
    gap: 8,
    minWidth: 150,
  },
  viewTaskText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  continueAnywayButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f97316',
    gap: 8,
    marginTop: 8,
  },
  continueAnywayText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },

  // Modal de confirmación
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmModal: {
    width: '88%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  confirmHeader: {
    marginBottom: 16,
  },
  confirmTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'center',
  },
  confirmDescription: {
    fontSize: 15,
    color: '#64748b',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmButtonCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  confirmButtonCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  confirmButtonContinue: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmButtonContinueText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});