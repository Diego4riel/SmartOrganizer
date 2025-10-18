// Este archivo se llama taskData.ts y contiene datos simulados de tareas para la aplicación de gestión de tareas.

export type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  status: 'todo' | 'progress' | 'done';
  dueDate: number; // Día del mes (1-31)
  dueMonth: number; // Mes (0-11, donde 0=Enero, 9=Octubre)
  dueYear: number; // Año (2025, 2026, etc.)
  completed?: boolean;
  estimatedTime?: number; // Tiempo estimado en minutos
  effort?: 'rapida' | 'media' | 'larga'; // Esfuerzo estimado
};

// Tareas simuladas - Después vendrán de SQLite
export const mockTasks: Task[] = [
  // Prioridad Alta
  {
    id: '1',
    title: 'Terminar el informe para mañana',
    description: 'Completar las secciones pendientes del informe trimestral y enviar al equipo',
    priority: 'alta',
    status: 'todo',
    dueDate: 20,
    dueMonth: 9, // Octubre (0-11)
    dueYear: 2025,
    completed: false,
    estimatedTime: 90,
    effort: 'larga',
  },
  {
    id: '2',
    title: 'Reunión con el equipo de desarrollo a las 15:00',
    description: 'Discutir avances del sprint actual y planificar próximas tareas',
    priority: 'alta',
    status: 'todo',
    dueDate: 15,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 45,
    effort: 'media',
  },
  {
    id: '3',
    title: 'Preparar presentación cliente',
    description: 'Diseñar slides y preparar demo del producto',
    priority: 'alta',
    status: 'todo',
    dueDate: 25,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 120,
    effort: 'larga',
  },
  {
    id: '4',
    title: 'Enviar reporte de ventas',
    description: 'Compilar datos del último trimestre y generar gráficos',
    priority: 'alta',
    status: 'todo',
    dueDate: 18,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 60,
    effort: 'media',
  },

  // Prioridad Media
  {
    id: '5',
    title: 'Revisar avances del diseño de interfaz',
    description: 'Validar mockups y dar feedback al equipo de diseño',
    priority: 'media',
    status: 'todo',
    dueDate: 20,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 30,
    effort: 'rapida',
  },
  {
    id: '6',
    title: 'Actualizar documentación',
    description: 'Agregar nuevas funcionalidades al manual de usuario',
    priority: 'media',
    status: 'todo',
    dueDate: 22,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 45,
    effort: 'media',
  },
  {
    id: '7',
    title: 'Revisar pull requests pendientes',
    description: 'Validar código y aprobar cambios del equipo',
    priority: 'media',
    status: 'progress',
    dueDate: 24,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 25,
    effort: 'rapida',
  },

  // Prioridad Baja
  {
    id: '8',
    title: 'Leer artículo sobre productividad',
    description: 'Revisar artículo recomendado sobre metodologías ágiles',
    priority: 'baja',
    status: 'todo',
    dueDate: 25,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 20,
    effort: 'rapida',
  },
  {
    id: '9',
    title: 'Organizar escritorio',
    description: 'Limpiar y organizar espacio de trabajo',
    priority: 'baja',
    status: 'todo',
    dueDate: 20,
    dueMonth: 9,
    dueYear: 2025,
    completed: false,
    estimatedTime: 15,
    effort: 'rapida',
  },
];

// Función helper para obtener tareas por prioridad
export const getTasksByPriority = (priority: 'alta' | 'media' | 'baja') => {
  return mockTasks.filter(task => task.priority === priority);
};

// Función helper para obtener tareas por fecha
export const getTasksByDate = (day: number, month: number = 9, year: number = 2025) => {
  return mockTasks.filter(task => 
    task.dueDate === day && 
    task.dueMonth === month && 
    task.dueYear === year
  );
};

// Función helper para obtener tareas por estado
export const getTasksByStatus = (status: 'todo' | 'progress' | 'done') => {
  return mockTasks.filter(task => task.status === status);
};

// Función helper para verificar si un día tiene tareas
export const hasTasks = (day: number, month: number = 9, year: number = 2025) => {
  return mockTasks.some(task => 
    task.dueDate === day && 
    task.dueMonth === month && 
    task.dueYear === year
  );
};