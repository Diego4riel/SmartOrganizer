const CONFIG = {
  TIME_MARGIN_FACTOR: 0.25,
  
  MAX_DAILY_WORK_HOURS: 6,
  OVERLOAD_THRESHOLD: 360,
  
  REST_TIME_START: 22,
  REST_TIME_END: 6,
  LUNCH_TIME_START: 12,
  LUNCH_TIME_END: 14,
  PEAK_HOURS_START: 9,
  PEAK_HOURS_END: 11,
  EVENING_TIME: 18,
};

export type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  dueDate?: string | null;
  completed?: boolean;
  status?: 'pendiente' | 'en_curso' | 'finalizado';
  estimatedTime?: number;
  effort?: 'bajo' | 'medio' | 'alto';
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

function getLocalDayString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function calcularTiempoAjustado(estimatedTime: number): number {
  const adjustedTime = estimatedTime * (1 + CONFIG.TIME_MARGIN_FACTOR);
  return Math.round(adjustedTime);
}

function calcularComplejidadTarea(task: Task): number {
  const baseTime = task.estimatedTime || 30;
  const adjustedTime = calcularTiempoAjustado(baseTime);
  
  const effortMultiplier = {
    bajo: 0.8,
    medio: 1.0,
    alto: 1.3,
  };
  
  const multiplier = effortMultiplier[task.effort || 'medio'];
  return adjustedTime * multiplier;
}

function esTareaRapida(task: Task): boolean {
  const baseTime = task.estimatedTime || 30;
  const isShortTime = baseTime <= 20;
  const isLowEffort = task.effort === 'bajo';
  
  return isShortTime || isLowEffort;
}

function calcularCargaTotalAjustada(tasks: Task[]): number {
  return tasks.reduce((total, task) => {
    const baseTime = task.estimatedTime || 30;
    const adjustedTime = calcularTiempoAjustado(baseTime);
    return total + adjustedTime;
  }, 0);
}

export function getSmartRecommendation(
  tasks: Task[],
  currentHour: number,
  currentDay: number,
  forceTask: boolean = false
): Recommendation {
  const pendingTasks = tasks.filter(
    (task) => (task.status === 'pendiente' || !task.status) && !task.completed
  );

  if (!forceTask) {
    if (currentHour >= CONFIG.REST_TIME_START || currentHour < CONFIG.REST_TIME_END) {
      return {
        type: 'rest',
        title: 'Hora de descansar',
        description: 'Es momento de dormir para mantener tu productividad',
        reason: 'Las horas de sueño adecuadas son fundamentales para tu bienestar y rendimiento',
        icon: 'moon',
      };
    }

    if (pendingTasks.length === 0) {
      return {
        type: 'break',
        title: '¡Todo listo!',
        description: 'No tienes tareas pendientes por ahora',
        reason: 'Aprovecha para descansar o planificar nuevas actividades',
        icon: 'checkmark-done-circle',
      };
    }

    const todayStr = getLocalDayString(); 
    
    const tasksToday = pendingTasks.filter((task) => {
      const hasDueDateToday = task.dueDate === todayStr;
      const noDueDate = !task.dueDate;
      return hasDueDateToday || noDueDate; 
    });

    const totalMinutesTodayAdjusted = calcularCargaTotalAjustada(tasksToday);

    if (totalMinutesTodayAdjusted > CONFIG.OVERLOAD_THRESHOLD) {
      if (currentHour >= CONFIG.EVENING_TIME) {
        const hoursFormatted = Math.round(totalMinutesTodayAdjusted / 60);
        return {
          type: 'break',
          title: 'Toma un respiro',
          description: 'Has trabajado suficiente por hoy',
          reason: `Tu carga de trabajo es considerable (${hoursFormatted}h estimadas). Es momento de descansar para evitar el agotamiento y mantener tu rendimiento`,
          icon: 'cafe',
        };
      }
    }

    if (
      currentHour >= CONFIG.LUNCH_TIME_START && 
      currentHour < CONFIG.LUNCH_TIME_END && 
      tasksToday.length > 2
    ) {
      const quickTasks = tasksToday.filter(task => esTareaRapida(task));
      
      if (quickTasks.length === 0) {
        return {
          type: 'break',
          title: 'Hora de almorzar',
          description: 'Toma un descanso para recargar energías',
          reason: 'Tus tareas restantes requieren concentración. Un buen almuerzo te ayudará a mantener tu enfoque',
          icon: 'restaurant',
        };
      }
    }
  }

  if (pendingTasks.length === 0) {
    return {
      type: 'break',
      title: '¡Todo listo!',
      description: 'No tienes tareas pendientes por ahora',
      reason: 'Aprovecha para descansar o planificar nuevas actividades',
      icon: 'checkmark-done-circle',
    };
  }

  const todayStr = getLocalDayString(); 
  
  const sortedTasks = [...pendingTasks].sort((a, b) => {
    const aIsToday = a.dueDate === todayStr ? 1 : 0;
    const bIsToday = b.dueDate === todayStr ? 1 : 0;
    if (aIsToday !== bIsToday) return bIsToday - aIsToday;

    if (a.dueDate && b.dueDate) {
      const dateA = new Date(a.dueDate).getTime();
      const dateB = new Date(b.dueDate).getTime();
      if (dateA !== dateB) return dateA - dateB;
    } else if (a.dueDate && !b.dueDate) {
      return -1;
    } else if (!a.dueDate && b.dueDate) {
      return 1;
    }

    if (currentHour >= CONFIG.PEAK_HOURS_START && currentHour <= CONFIG.PEAK_HOURS_END) {
      const aIsQuick = esTareaRapida(a) ? 1 : 0;
      const bIsQuick = esTareaRapida(b) ? 1 : 0;
      if (aIsQuick !== bIsQuick) return bIsQuick - aIsQuick;
    }

    const priorityOrder = { alta: 0, media: 1, baja: 2 };
    const aPrio = priorityOrder[a.priority];
    const bPrio = priorityOrder[b.priority];
    if (aPrio !== bPrio) return aPrio - bPrio;

    const aComplexity = calcularComplejidadTarea(a);
    const bComplexity = calcularComplejidadTarea(b);
    if (Math.abs(aComplexity - bComplexity) > 5) {
      return aComplexity - bComplexity;
    }

    return parseInt(a.id) - parseInt(b.id);
  });

  const recommendedTask = sortedTasks[0];

  let reason = '';
  const isToday = recommendedTask.dueDate === todayStr;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = getLocalDayString(tomorrow);
  const isUrgent = recommendedTask.dueDate === tomorrowStr;
  const isQuick = esTareaRapida(recommendedTask);
  const taskTime = recommendedTask.estimatedTime || 30;
  const taskEffort = recommendedTask.effort || 'medio';

  if (forceTask && (currentHour >= CONFIG.REST_TIME_START || currentHour < CONFIG.REST_TIME_END)) {
    reason = `Decidiste continuar trabajando a pesar de la hora tardía. Esta tarea es de prioridad ${recommendedTask.priority} y requiere esfuerzo ${taskEffort}. Recuerda descansar pronto para mantener tu rendimiento.`;
  } else if (forceTask && currentHour >= CONFIG.EVENING_TIME) {
    reason = `Decidiste continuar trabajando. Esta es tu tarea más prioritaria (${taskTime} min, esfuerzo ${taskEffort}). No olvides tomar descansos regulares.`;
  } else if (isToday && isUrgent) {
    reason = `Esta tarea vence hoy, es de prioridad ${recommendedTask.priority} y requiere esfuerzo ${taskEffort}. ¡Es momento de completarla!`;
  } else if (isUrgent) {
    reason = `Vence mañana (${taskTime} min estimados, esfuerzo ${taskEffort}). Mejor completarla ahora para evitar presión de último minuto.`;
  } else if (isQuick && currentHour >= CONFIG.PEAK_HOURS_START && currentHour <= CONFIG.PEAK_HOURS_END) {
    reason = `Es tu horario más productivo y esta tarea es ideal para empezar: ${taskTime} min con esfuerzo ${taskEffort}. ¡Perfecto para ganar momentum!`;
  } else if (isQuick) {
    reason = `Tarea rápida y manejable (${taskTime} min, esfuerzo ${taskEffort}). Ideal para ganar impulso y sentirte productivo.`;
  } else if (taskEffort === 'alto' && currentHour >= CONFIG.PEAK_HOURS_START && currentHour <= 14) {
    reason = `Es tu momento de máxima concentración. Esta tarea requiere alto esfuerzo (${taskTime} min estimados) - ahora es el mejor momento para abordarla.`;
  } else if (currentHour >= CONFIG.PEAK_HOURS_START && currentHour <= 12) {
    reason = `Es tu horario más productivo. Esta tarea requiere esfuerzo ${taskEffort} y unos ${taskTime} minutos. Aprovecha tu energía máxima.`;
  } else {
    reason = `Basado en tu carga de trabajo y el momento del día, esta es tu tarea más importante (${taskTime} min, esfuerzo ${taskEffort}, prioridad ${recommendedTask.priority}).`;
  }

  const effortEmoji = {
    bajo: '',
    medio: '',
    alto: '',
  };
  
  const effortTitle = {
      bajo: '⚡',
      medio: '💪',
      alto: '🎯',
  };

  return {
    type: 'task',
    title: `${effortTitle[taskEffort]} ${recommendedTask.title}`,
    description: recommendedTask.description || 'Sin descripción',
    reason,
    task: recommendedTask,
    icon: 'bulb',
  };
}

export function getMotivationalMessage(hour: number): string {
  if (hour >= 6 && hour < 12) {
    return '¡Buenos días! Comencemos el día con energía';
  } else if (hour >= 12 && hour < 18) {
    return '¡Buenas tardes! Mantén el enfoque';
  } else if (hour >= 18 && hour < 22) {
    return '¡Buenas noches! Ya casi terminas el día';
  } else {
    return 'Es hora de descansar para mañana rendir al máximo';
  }
}

export function analizarCargaDeTrabajo(tasks: Task[]): {
  totalTasks: number;
  totalMinutesOriginal: number;
  totalMinutesAdjusted: number;
  workloadLevel: 'light' | 'moderate' | 'heavy' | 'overload';
  recommendation: string;
} {
  const todayStr = getLocalDayString();
  const pendingTasks = tasks.filter(
    (task) => (task.status === 'pendiente' || !task.status) && !task.completed
  );
  
  const tasksToday = pendingTasks.filter((task) => {
    const hasDueDateToday = task.dueDate === todayStr;
    const noDueDate = !task.dueDate;
    return hasDueDateToday || noDueDate; 
  });

  const totalMinutesOriginal = tasksToday.reduce(
    (sum, task) => sum + (task.estimatedTime || 30),
    0
  );
  
  const totalMinutesAdjusted = calcularCargaTotalAjustada(tasksToday);

  let workloadLevel: 'light' | 'moderate' | 'heavy' | 'overload';
  let recommendation: string;

  if (totalMinutesAdjusted <= 120) {
    workloadLevel = 'light';
    recommendation = 'Carga ligera. Buen día para tareas de bajo esfuerzo o planificación.';
  } else if (totalMinutesAdjusted <= 240) {
    workloadLevel = 'moderate';
    recommendation = 'Carga moderada. Mantén un ritmo constante y toma descansos breves.';
  } else if (totalMinutesAdjusted <= 360) {
    workloadLevel = 'heavy';
    recommendation = 'Carga pesada. Prioriza tareas importantes y considera posponer las menos urgentes.';
  } else {
    workloadLevel = 'overload';
    recommendation = 'Sobrecarga detectada. Considera reprogramar tareas no urgentes para mantener tu bienestar.';
  }

  return {
    totalTasks: tasksToday.length,
    totalMinutesOriginal,
    totalMinutesAdjusted,
    workloadLevel,
    recommendation,
  };
}