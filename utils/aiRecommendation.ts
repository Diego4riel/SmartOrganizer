// Este archivo se llama aiRecommendation.ts y contiene funciones para generar recomendaciones inteligentes de tareas y descansos basadas en reglas deterministas.

// Tipo local para las tareas (compatible con UITask de database.ts)
export type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  dueDate?: string | null;
  completed?: boolean;
  status?: 'pendiente' | 'en_curso' | 'finalizado';
  estimatedTime?: number; // 🎯 Usado en la lógica
  effort?: 'rapida' | 'media' | 'larga'; // 🎯 Usado en la lógica
};

export type RecommendationType = 'task' | 'break' | 'rest';

export type Recommendation = {
  type: RecommendationType;
  title: string;
  description: string;
  reason: string;
  task?: Task;
  icon: string;
};

// ==========================================================
// 🎯 Función auxiliar para obtener la fecha YYYY-MM-DD local (sin desfase UTC)
// Se utiliza para comparar fechas en la lógica de la IA.
// ==========================================================
function getLocalDayString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Sistema de recomendaciones basado en reglas deterministas
 * Según la tesis: prioriza por fecha de vencimiento, esfuerzo estimado y antigüedad
 * @param forceTask - Si es true, siempre devuelve una tarea ignorando descansos
 */
export function getSmartRecommendation(
  tasks: Task[],
  currentHour: number,
  currentDay: number,
  forceTask: boolean = false
): Recommendation {
  // Filtrar solo tareas pendientes
  const pendingTasks = tasks.filter(
    (task) => (task.status === 'pendiente' || !task.status) && !task.completed
  );

  // Si forceTask es false, aplicar reglas de descanso normales
  if (!forceTask) {
    // REGLA 1: Detectar si es hora de descanso (22:00 - 06:00)
    if (currentHour >= 22 || currentHour < 6) {
      return {
        type: 'rest',
        title: '😴 Hora de descansar',
        description: 'Es momento de dormir para mantener tu productividad',
        reason: 'Las horas de sueño adecuadas son fundamentales para tu bienestar y rendimiento',
        icon: 'moon',
      };
    }

    // REGLA 2: Si no hay tareas pendientes
    if (pendingTasks.length === 0) {
      return {
        type: 'break',
        title: '🎉 ¡Todo listo!',
        description: 'No tienes tareas pendientes por ahora',
        reason: 'Aprovecha para descansar o planificar nuevas actividades',
        icon: 'checkmark-done-circle',
      };
    }

    // Calcular carga de trabajo total para hoy
    const todayStr = getLocalDayString(); 
    
    // Las tareas que vencen hoy, o que están en curso (sin fecha de vencimiento pasada)
    const tasksToday = pendingTasks.filter((task) => {
        const hasDueDateToday = task.dueDate === todayStr;
        const noDueDate = !task.dueDate;
        
        // Si no tiene fecha de vencimiento o si la tiene hoy, la consideramos para la carga de hoy.
        return hasDueDateToday || noDueDate; 
    });

    const totalMinutesToday = tasksToday.reduce(
      (sum, task) => sum + (task.estimatedTime || 30),
      0
    );

    // REGLA 3: Detectar sobrecarga (más de 6 horas de trabajo)
    if (totalMinutesToday > 360) {
      // Si es tarde (después de las 18:00) y hay sobrecarga
      if (currentHour >= 18) {
        return {
          type: 'break',
          title: '☕ Toma un respiro',
          description: 'Has trabajado suficiente por hoy',
          reason: `Tienes ${Math.round(totalMinutesToday / 60)} horas de tareas. Es momento de descansar para evitar el agotamiento`,
          icon: 'cafe',
        };
      }
    }

    // REGLA 4: Sugerir descanso si es mediodía (12:00 - 14:00)
    if (currentHour >= 12 && currentHour < 14 && tasksToday.length > 2) {
      const quickTasks = tasksToday.filter(
        (task) => task.effort === 'rapida' && (task.estimatedTime || 30) <= 20
      );
      
      if (quickTasks.length === 0) {
        return {
          type: 'break',
          title: '🍽️ Hora de almorzar',
          description: 'Toma un descanso para recargar energías',
          reason: 'Un buen almuerzo te ayudará a mantener tu concentración',
          icon: 'restaurant',
        };
      }
    }
  }

  // Verificar que haya tareas disponibles
  if (pendingTasks.length === 0) {
    return {
      type: 'break',
      title: '🎉 ¡Todo listo!',
      description: 'No tienes tareas pendientes por ahora',
      reason: 'Aprovecha para descansar o planificar nuevas actividades',
      icon: 'checkmark-done-circle',
    };
  }

  // REGLA 5: Priorizar tareas según algoritmo de la tesis
  const todayStr = getLocalDayString(); 
  
  const sortedTasks = [...pendingTasks].sort((a, b) => {
    // 1. Priorizar tareas de HOY
    const aIsToday = a.dueDate === todayStr ? 1 : 0;
    const bIsToday = b.dueDate === todayStr ? 1 : 0;
    if (aIsToday !== bIsToday) return bIsToday - aIsToday;

    // 2. Luego por fecha de vencimiento más cercana (solo si tienen fecha)
    if (a.dueDate && b.dueDate) {
      const dateA = new Date(a.dueDate).getTime();
      const dateB = new Date(b.dueDate).getTime();
      if (dateA !== dateB) return dateA - dateB;
    } else if (a.dueDate && !b.dueDate) {
        return -1; // 'a' va primero porque tiene fecha
    } else if (!a.dueDate && b.dueDate) {
        return 1; // 'b' va primero
    }


    // 3. Priorizar tareas rápidas en horas pico (9:00 - 11:00)
    // 🎯 Utiliza el campo effort real (ya no es un valor por defecto)
    if (currentHour >= 9 && currentHour <= 11) {
      const effortOrder = { rapida: 0, media: 1, larga: 2 };
      const aEffort = effortOrder[a.effort || 'media'];
      const bEffort = effortOrder[b.effort || 'media'];
      if (aEffort !== bEffort) return aEffort - bEffort;
    }

    // 4. Por prioridad (alta > media > baja)
    const priorityOrder = { alta: 0, media: 1, baja: 2 };
    const aPrio = priorityOrder[a.priority];
    const bPrio = priorityOrder[b.priority];
    if (aPrio !== bPrio) return aPrio - bPrio;

    // 5. Por tiempo estimado (más cortas primero)
    // 🎯 Utiliza el campo estimatedTime real
    const aTime = a.estimatedTime || 30;
    const bTime = b.estimatedTime || 30;
    if (aTime !== bTime) return aTime - bTime;

    // 6. Por antigüedad (ID más bajo)
    return parseInt(a.id) - parseInt(b.id);
  });

  const recommendedTask = sortedTasks[0];

  // Generar razón contextual
  let reason = '';
  const isToday = recommendedTask.dueDate === todayStr;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = getLocalDayString(tomorrow);
  const isUrgent = recommendedTask.dueDate === tomorrowStr;
  const isQuick = (recommendedTask.estimatedTime || 30) <= 30;

  // Si el usuario forzó la recomendación, agregar nota especial
  if (forceTask && (currentHour >= 22 || currentHour < 6)) {
    reason = `⚠️ Decidiste continuar trabajando a pesar de la hora tardía. Esta tarea es de prioridad ${recommendedTask.priority}. Recuerda descansar pronto.`;
  } else if (forceTask && currentHour >= 18) {
    reason = `⚠️ Decidiste continuar trabajando. Esta es tu tarea más prioritaria. No olvides tomar descansos.`;
  } else if (isToday && isUrgent) {
    reason = `Esta tarea vence hoy y es de prioridad ${recommendedTask.priority}. ¡Es momento de completarla!`;
  } else if (isUrgent) {
    reason = `Vence mañana y requiere tu atención. Mejor terminarla ahora.`;
  } else if (isQuick) {
    reason = `Es una tarea rápida (${recommendedTask.estimatedTime} min). Perfecto para comenzar el día.`;
  } else if (currentHour >= 9 && currentHour <= 12) {
    reason = `Es tu horario más productivo. Aprovecha para enfocarte en esta tarea.`;
  } else {
    reason = `Basado en tu carga de trabajo, esta es la tarea más importante ahora.`;
  }

  // Agregar emoji según esfuerzo
  const effortEmoji = {
    rapida: '⚡',
    media: '💪',
    larga: '🎯',
  };

  return {
    type: 'task',
    title: `${effortEmoji[recommendedTask.effort || 'media']} ${recommendedTask.title}`,
    description: recommendedTask.description || 'Sin descripción',
    reason,
    task: recommendedTask,
    icon: 'bulb',
  };
}

/**
 * Obtener mensaje de motivación según la hora del día
 */
export function getMotivationalMessage(hour: number): string {
  if (hour >= 6 && hour < 12) {
    return '¡Buenos días! Comencemos el día con energía 🌅';
  } else if (hour >= 12 && hour < 18) {
    return '¡Buenas tardes! Mantén el enfoque 💪';
  } else if (hour >= 18 && hour < 22) {
    return '¡Buenas noches! Ya casi terminas el día 🌙';
  } else {
    return 'Es hora de descansar para mañana rendir al máximo 😴';
  }
}