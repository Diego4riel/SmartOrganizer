// Este archivo se llama iaScreen.tsx - Versión mejorada con Base de Datos

import {
  ensureDatabaseLoaded,
  obtenerTodasLasTareas,
  type DBTaskRow,
} from '@/src/database/database';
import { getMotivationalMessage, getSmartRecommendation, Recommendation, Task } from '@/utils/aiRecommendation';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type AcceptedRecommendation = {
  recommendation: Recommendation;
  acceptedAt: Date;
};

// Convertir DBTaskRow al formato que espera getSmartRecommendation
const convertirTareaParaIA = (tareaDB: DBTaskRow): Task => {
  const dueDate = tareaDB.due_date ? new Date(tareaDB.due_date) : new Date();
  
  return {
    id: tareaDB.id.toString(),
    title: tareaDB.title,
    priority: tareaDB.priority,
    dueDate: tareaDB.due_date,
    completed: tareaDB.completed === 1,
    status: tareaDB.status,
    estimatedTime: 30, // Valor por defecto, puedes ajustarlo según necesites
    effort: 'media' as const, // Valor por defecto
    description: tareaDB.description || undefined,
  };
};

export default function AIAssistantScreen() {
  const [currentRecommendation, setCurrentRecommendation] = useState<Recommendation | null>(null);
  const [acceptedRecommendation, setAcceptedRecommendation] = useState<AcceptedRecommendation | null>(null);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const didInit = useRef(false);
  const insets = useSafeAreaInsets();

  // Inicializar BD
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    (async () => {
      try {
        await ensureDatabaseLoaded();
        setDbReady(true);
      } catch (error) {
        console.error('❌ Error al cargar DB en IA:', error);
      }
    })();
  }, []);

  // Cargar tareas
  const cargarTareas = useCallback(() => {
    if (!dbReady) return;

    try {
      const tareasDB = obtenerTodasLasTareas();
      const tareasConvertidas = tareasDB.map(convertirTareaParaIA);
      setTasks(tareasConvertidas);
      console.log('🤖 Tareas cargadas en IA:', tareasConvertidas.length);
    } catch (error) {
      console.error('Error al cargar tareas en IA:', error);
      setTasks([]);
    }
  }, [dbReady]);

  useFocusEffect(
    useCallback(() => {
      if (dbReady) cargarTareas();
    }, [dbReady, cargarTareas])
  );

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

      const rec = getSmartRecommendation(tasks, currentHour, currentDay, forceTask);
      setCurrentRecommendation(rec);
      setLoading(false);
    }, 1500);
  };

  const handleAcceptRecommendation = () => {
    setAcceptModalVisible(true);
  };

  const confirmAcceptRecommendation = () => {
    if (!currentRecommendation) return;
    
    setAcceptedRecommendation({
      recommendation: currentRecommendation,
      acceptedAt: new Date(),
    });
    setCurrentRecommendation(null);
    setAcceptModalVisible(false);
  };

  const handleRejectRecommendation = () => {
    setCurrentRecommendation(null);
  };

  const handleClearAccepted = () => {
    setDeleteModalVisible(true);
  };

  const confirmClearAccepted = () => {
    setAcceptedRecommendation(null);
    setDeleteModalVisible(false);
  };

  const continueAnyway = () => {
    setLoading(true);
    setTimeout(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentDay = now.getDate();

      const rec = getSmartRecommendation(tasks, currentHour, currentDay, true);
      setCurrentRecommendation(rec);
      setLoading(false);
    }, 1500);
  };

  if (!dbReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#3b6cff' }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>Cargando asistente...</Text>
      </View>
    );
  }

  const showEmptyState = !currentRecommendation && !loading && !acceptedRecommendation;
  const showAcceptedLog = !currentRecommendation && !loading && acceptedRecommendation;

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
          {/* ESTADO INICIAL - Sin recomendaciones */}
          {showEmptyState && (
            <Animatable.View animation="fadeIn" style={styles.emptyState}>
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

          {/* LOG - Recomendación aceptada del día */}
          {showAcceptedLog && (
            <Animatable.View animation="fadeIn" style={styles.recommendationContainer}>
              <View style={styles.logHeader}>
                <View>
                  <Text style={styles.logTitle}>Tu recomendación del día</Text>
                  <Text style={styles.logSubtitle}>
                    Aceptada {acceptedRecommendation.acceptedAt.toLocaleTimeString('es-ES', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleClearAccepted}
                  style={styles.clearButton}
                >
                  <Ionicons name="trash-outline" size={20} color="#fff" />
                </TouchableOpacity>
              </View>

              <RecommendationCard recommendation={acceptedRecommendation.recommendation} />

              <TouchableOpacity
                style={styles.newRecommendationButtonFull}
                onPress={handleGenerateRecommendation}
              >
                <Ionicons name="refresh" size={20} color="#fff" />
                <Text style={styles.newRecommendationTextFull}>Generar nueva recomendación</Text>
              </TouchableOpacity>

              <View style={styles.tempNotice}>
                <Ionicons name="information-circle" size={16} color="#64748b" />
                <Text style={styles.tempNoticeText}>
                  Esta recomendación se perderá al cerrar la app. Pronto se guardarán permanentemente.
                </Text>
              </View>
            </Animatable.View>
          )}

          {/* ESTADO DE CARGA */}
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

          {/* RECOMENDACIÓN ACTUAL - Pendiente de aceptar/rechazar */}
          {currentRecommendation && !loading && (
            <Animatable.View animation="fadeInUp" style={styles.recommendationContainer}>
              <RecommendationCard 
                recommendation={currentRecommendation}
                showActions
                onAccept={handleAcceptRecommendation}
                onReject={handleRejectRecommendation}
                onContinueAnyway={continueAnyway}
              />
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

      {/* MODAL DE ACEPTAR RECOMENDACIÓN */}
      <Modal
        visible={acceptModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAcceptModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setAcceptModalVisible(false)}
        >
          <Animatable.View 
            animation="zoomIn" 
            duration={300} 
            style={styles.confirmModal}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.confirmHeader}>
              <Ionicons name="checkmark-circle" size={48} color="#10b981" />
            </View>
            <Text style={styles.confirmTitle}>¡Recomendación aceptada!</Text>
            <Text style={styles.confirmDescription}>
              Se ha guardado tu recomendación del día.
              {'\n\n'}
              Podrás verla en la pantalla principal de IA.
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={styles.confirmButtonContinue}
                onPress={confirmAcceptRecommendation}
              >
                <LinearGradient
                  colors={['#10b981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.confirmButtonGradient}
                >
                  <Text style={styles.confirmButtonContinueText}>Entendido</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>

      {/* MODAL DE ELIMINAR RECOMENDACIÓN */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setDeleteModalVisible(false)}
        >
          <Animatable.View 
            animation="zoomIn" 
            duration={300} 
            style={styles.confirmModal}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.confirmHeader}>
              <Ionicons name="warning" size={48} color="#ef4444" />
            </View>
            <Text style={styles.confirmTitle}>Limpiar recomendación</Text>
            <Text style={styles.confirmDescription}>
              ¿Estás seguro de que quieres eliminar la recomendación guardada?
              {'\n\n'}
              Esta acción no se puede deshacer.
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={styles.confirmButtonCancel}
                onPress={() => setDeleteModalVisible(false)}
              >
                <Text style={styles.confirmButtonCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmButtonContinue}
                onPress={confirmClearAccepted}
              >
                <LinearGradient
                  colors={['#ef4444', '#dc2626']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.confirmButtonGradient}
                >
                  <Text style={styles.confirmButtonContinueText}>Eliminar</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animatable.View>
        </TouchableOpacity>
      </Modal>
    </LinearGradient>
  );
}

/* COMPONENTE: Card de Recomendación */
const RecommendationCard: React.FC<{ 
  recommendation: Recommendation;
  showActions?: boolean;
  onAccept?: () => void;
  onReject?: () => void;
  onContinueAnyway?: () => void;
}> = ({ recommendation, showActions, onAccept, onReject, onContinueAnyway }) => {
  const rec = recommendation;

  return (
    <View style={[
      styles.recommendationCard,
      rec.type === 'task' && { borderLeftColor: '#4f7dff' },
      rec.type === 'break' && { borderLeftColor: '#10b981' },
      rec.type === 'rest' && { borderLeftColor: '#8b5cf6' },
    ]}>
      <View style={styles.recommendationHeader}>
        <Ionicons 
          name={rec.icon as any} 
          size={48} 
          color={
            rec.type === 'task' ? '#4f7dff' :
            rec.type === 'break' ? '#10b981' :
            '#8b5cf6'
          }
        />
        {rec.type !== 'rest' && (
          <Text style={styles.motivationalText}>
            {getMotivationalMessage(new Date().getHours())}
          </Text>
        )}
      </View>

      <Text style={styles.recommendationTitle}>{rec.title}</Text>
      <Text style={styles.recommendationDescription}>{rec.description}</Text>

      <View style={styles.reasonBox}>
        <Ionicons name="information-circle" size={20} color="#6366f1" />
        <Text style={styles.reasonText}>{rec.reason}</Text>
      </View>

      {rec.task && (
        <View style={styles.taskDetailsBox}>
          <Text style={styles.taskDetailsTitle}>Detalles de la tarea:</Text>
          
          <View style={styles.taskDetailRow}>
            <Ionicons name="time-outline" size={18} color="#64748b" />
            <Text style={styles.taskDetailText}>
              {rec.task.estimatedTime} minutos
            </Text>
          </View>

          <View style={styles.taskDetailRow}>
            <Ionicons name="calendar-outline" size={18} color="#64748b" />
            <Text style={styles.taskDetailText}>
              Vence: {rec.task.dueDate || 'Sin fecha'}
            </Text>
          </View>

          <View style={styles.taskDetailRow}>
            <Ionicons name="flag-outline" size={18} color="#64748b" />
            <Text style={styles.taskDetailText}>
              Prioridad {rec.task.priority}
            </Text>
          </View>

          <View style={styles.taskDetailRow}>
            <Ionicons name="flash-outline" size={18} color="#64748b" />
            <Text style={styles.taskDetailText}>
              Esfuerzo: {rec.task.effort}
            </Text>
          </View>
        </View>
      )}

      {showActions && (
        <>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.rejectButton}
              onPress={onReject}
            >
              <Ionicons name="close" size={20} color="#ef4444" />
              <Text style={styles.rejectButtonText}>Rechazar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.acceptButton}
              onPress={onAccept}
            >
              <Ionicons name="checkmark" size={20} color="#fff" />
              <Text style={styles.acceptButtonText}>Aceptar</Text>
            </TouchableOpacity>
          </View>

          {(rec.type === 'rest' || rec.type === 'break') && onContinueAnyway && (
            <TouchableOpacity
              style={styles.continueAnywayButton}
              onPress={onContinueAnyway}
            >
              <Text style={styles.continueAnywayText}>Continuar de todos modos</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
};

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

  // Log header
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  logTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  logSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  clearButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(239,68,68,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newRecommendationButtonFull: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#fff',
    gap: 10,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  newRecommendationTextFull: {
    fontSize: 16,
    fontWeight: '700',
    color: '#a55cff',
  },
  tempNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 12,
    borderRadius: 10,
    gap: 8,
    marginTop: 12,
  },
  tempNoticeText: {
    flex: 1,
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 16,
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
    marginTop: 20,
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fee2e2',
    backgroundColor: '#fef2f2',
    gap: 8,
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ef4444',
  },
  acceptButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#10b981',
    gap: 8,
  },
  acceptButtonText: {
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
    marginTop: 12,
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