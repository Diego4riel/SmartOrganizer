import * as FileSystem from 'expo-file-system';
import * as SQLite from 'expo-sqlite';
const db = SQLite.openDatabaseSync('smart_organizer.db');

// Inicializar la base de datos
export const initDatabase = () => {
  try {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS tareas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo VARCHAR(30),
        descripcion VARCHAR(30),
        prioridad VARCHAR(10),
        fechavencimiento DATE,
        fechainicio DATE,
        terminada INTEGER DEFAULT 0
      );
    `);
    console.log('Base de datos inicializada correctamente');
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
  }
};

export const exportarBaseDeDatos = async () => {
  try {
    const fs: any = FileSystem;
    const origen = fs.documentDirectory + 'SQLite/smart_organizer.db';
    const destino = fs.cacheDirectory + 'smart_organizer_export.db';

    await fs.copyAsync({ from: origen, to: destino });
    console.log('✅ Base exportada correctamente');
    console.log('📂 Archivo guardado en carpeta pública (cacheDirectory):', destino);
  } catch (error) {
    console.error('❌ Error al exportar BD:', error);
  }
};


// Tipo de tarea según tu estructura
export type TareaDB = {
  id: number;
  titulo: string;
  descripcion: string | null;
  prioridad: 'alta' | 'media' | 'baja';
  fechavencimiento: string | null;
  fechainicio: string | null;
  terminada: number; // 0 = false, 1 = true
};

// CREAR una nueva tarea
export const crearTarea = (
  titulo: string,
  descripcion: string,
  prioridad: 'alta' | 'media' | 'baja',
  fechavencimiento: string,
  fechainicio: string = new Date().toISOString().split('T')[0]
): TareaDB | null => {
  try {
    const result = db.runSync(
      `INSERT INTO tareas (titulo, descripcion, prioridad, fechavencimiento, fechainicio, terminada) 
       VALUES (?, ?, ?, ?, ?, 0)`,
      [titulo, descripcion, prioridad, fechavencimiento, fechainicio]
    );

    console.log('Tarea creada con ID:', result.lastInsertRowId);

    // Retornar la tarea recién creada
    return obtenerTareaPorId(result.lastInsertRowId);
  } catch (error) {
    console.error('Error al crear tarea:', error);
    return null;
  }
};

// OBTENER una tarea por ID
export const obtenerTareaPorId = (id: number): TareaDB | null => {
  try {
    const result = db.getFirstSync<TareaDB>(
      'SELECT * FROM tareas WHERE id = ?',
      [id]
    );
    return result || null;
  } catch (error) {
    console.error('Error al obtener tarea por ID:', error);
    return null;
  }
};

// OBTENER todas las tareas
export const obtenerTodasLasTareas = (): TareaDB[] => {
  try {
    const tareas = db.getAllSync<TareaDB>(
      'SELECT * FROM tareas ORDER BY fechavencimiento ASC'
    );
    return tareas;
  } catch (error) {
    console.error('Error al obtener todas las tareas:', error);
    return [];
  }
};

// OBTENER tareas por prioridad
export const obtenerTareasPorPrioridad = (prioridad: 'alta' | 'media' | 'baja'): TareaDB[] => {
  try {
    const tareas = db.getAllSync<TareaDB>(
      'SELECT * FROM tareas WHERE prioridad = ? ORDER BY fechavencimiento ASC',
      [prioridad]
    );
    return tareas;
  } catch (error) {
    console.error('Error al obtener tareas por prioridad:', error);
    return [];
  }
};

// OBTENER tareas por estado (terminada o no)
export const obtenerTareasPorEstado = (terminada: boolean): TareaDB[] => {
  try {
    const tareas = db.getAllSync<TareaDB>(
      'SELECT * FROM tareas WHERE terminada = ? ORDER BY fechavencimiento ASC',
      [terminada ? 1 : 0]
    );
    return tareas;
  } catch (error) {
    console.error('Error al obtener tareas por estado:', error);
    return [];
  }
};

// ACTUALIZAR una tarea
export const actualizarTarea = (
  id: number,
  datos: {
    titulo?: string;
    descripcion?: string;
    prioridad?: 'alta' | 'media' | 'baja';
    fechavencimiento?: string;
    terminada?: boolean;
  }
): boolean => {
  try {
    const campos: string[] = [];
    const valores: any[] = [];

    if (datos.titulo !== undefined) {
      campos.push('titulo = ?');
      valores.push(datos.titulo);
    }
    if (datos.descripcion !== undefined) {
      campos.push('descripcion = ?');
      valores.push(datos.descripcion);
    }
    if (datos.prioridad !== undefined) {
      campos.push('prioridad = ?');
      valores.push(datos.prioridad);
    }
    if (datos.fechavencimiento !== undefined) {
      campos.push('fechavencimiento = ?');
      valores.push(datos.fechavencimiento);
    }
    if (datos.terminada !== undefined) {
      campos.push('terminada = ?');
      valores.push(datos.terminada ? 1 : 0);
    }

    if (campos.length === 0) {
      console.log('No hay campos para actualizar');
      return false;
    }

    valores.push(id);

    const query = `UPDATE tareas SET ${campos.join(', ')} WHERE id = ?`;
    db.runSync(query, valores);

    console.log('Tarea actualizada:', id);
    return true;
  } catch (error) {
    console.error('Error al actualizar tarea:', error);
    return false;
  }
};

// MARCAR tarea como terminada/no terminada
export const toggleTareaTerminada = (id: number, terminada: boolean): boolean => {
  try {
    db.runSync(
      'UPDATE tareas SET terminada = ? WHERE id = ?',
      [terminada ? 1 : 0, id]
    );
    console.log('Estado de tarea actualizado:', id);
    return true;
  } catch (error) {
    console.error('Error al actualizar estado de tarea:', error);
    return false;
  }
};

// ELIMINAR una tarea
export const eliminarTarea = (id: number): boolean => {
  try {
    db.runSync('DELETE FROM tareas WHERE id = ?', [id]);
    console.log('Tarea eliminada:', id);
    return true;
  } catch (error) {
    console.error('Error al eliminar tarea:', error);
    return false;
  }
};

// ELIMINAR todas las tareas
export const eliminarTodasLasTareas = (): boolean => {
  try {
    db.runSync('DELETE FROM tareas');
    console.log('Todas las tareas eliminadas');
    return true;
  } catch (error) {
    console.error('Error al eliminar todas las tareas:', error);
    return false;
  }
};

// CONTAR tareas por estado
export const contarTareasPorEstado = (): { porHacer: number; enCurso: number; finalizadas: number } => {
  try {
    const total = db.getFirstSync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tareas WHERE terminada = 0'
    );
    const finalizadas = db.getFirstSync<{ count: number }>(
      'SELECT COUNT(*) as count FROM tareas WHERE terminada = 1'
    );

    // Por ahora, asumimos que "en curso" son las que tienen fecha de inicio y no están terminadas
    return {
      porHacer: total?.count || 0,
      enCurso: 0, // Puedes ajustar esta lógica según tus necesidades
      finalizadas: finalizadas?.count || 0,
    };
  } catch (error) {
    console.error('Error al contar tareas:', error);
    return { porHacer: 0, enCurso: 0, finalizadas: 0 };
  }
};

// Función auxiliar para convertir TareaDB al formato usado en el componente
export const convertirTareaDBaTask = (tareaDB: TareaDB) => {
  return {
    id: tareaDB.id.toString(),
    title: tareaDB.titulo,
    description: tareaDB.descripcion || undefined,
    priority: tareaDB.prioridad,
    dueDate: tareaDB.fechavencimiento 
      ? formatearFecha(tareaDB.fechavencimiento) 
      : undefined,
    completed: tareaDB.terminada === 1,
  };
};

// Formatear fecha de YYYY-MM-DD a "DD MMM"
const formatearFecha = (fecha: string): string => {
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const [year, month, day] = fecha.split('-');
  return `${parseInt(day)} ${meses[parseInt(month) - 1]}`;
};

// Convertir fecha del formato "DD MMM" a "YYYY-MM-DD"
export const convertirFechaADB = (fechaStr: string): string => {
  const meses: { [key: string]: string } = {
    'Ene': '01', 'Feb': '02', 'Mar': '03', 'Abr': '04',
    'May': '05', 'Jun': '06', 'Jul': '07', 'Ago': '08',
    'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dic': '12'
  };
  
  const partes = fechaStr.trim().split(' ');
  if (partes.length === 2) {
    const dia = partes[0].padStart(2, '0');
    const mes = meses[partes[1]] || '01';
    const año = new Date().getFullYear();
    return `${año}-${mes}-${dia}`;
  }
  
  // Si no se puede convertir, retorna fecha actual
  return new Date().toISOString().split('T')[0];
};