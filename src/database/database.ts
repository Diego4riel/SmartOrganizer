// 📁 src/database/database.ts

import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';

// ===============================
// 🧩 CONFIGURACIÓN PRINCIPAL
// ===============================
const DB_NAME = 'smart_organizer.db';
let db: SQLite.SQLiteDatabase | null = null;

// ===============================
// 🧠 COPIA INICIAL DE LA BASE EXISTENTE (DESDE ASSETS)
// ===============================
// ✅ Modifica esto en database.ts
export const ensureDatabaseLoaded = async (): Promise<SQLite.SQLiteDatabase> => {
  try {
    const sqliteDir = FileSystem.documentDirectory + 'SQLite/';
    const dbPath = sqliteDir + DB_NAME;

    const folderInfo = await FileSystem.getInfoAsync(sqliteDir);
    if (!folderInfo.exists) await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });

    const fileInfo = await FileSystem.getInfoAsync(dbPath);
    if (!fileInfo.exists) {
      console.log('📦 Copiando base de datos inicial desde assets...');
      const asset = Asset.fromModule(require('../../assets/database/smart_organizer.db'));
      await asset.downloadAsync();
      await FileSystem.copyAsync({ from: asset.localUri!, to: dbPath });
      console.log('✅ Base copiada correctamente al sandbox.');
    } else {
      console.log('📂 Base de datos ya existente en sandbox');
    }
    console.log("SQLite keys:", Object.keys(SQLite));
    const dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
    db = dbInstance;
    console.log('✅ Conexión a la base de datos establecida');
    return dbInstance;
  } catch (error) {
    console.error('❌ Error al preparar la base de datos:', error);
    throw error;
  }
};



// ===============================
// ⚙️ FUNCIONES DE EXPORTACIÓN
// ===============================
export const exportarBaseDeDatos = async () => {
  try {
    const origen = FileSystem.documentDirectory + 'SQLite/' + DB_NAME;
    const destino = FileSystem.cacheDirectory + 'smart_organizer_export.db';
    await FileSystem.copyAsync({ from: origen, to: destino });
    console.log('✅ Base exportada correctamente');
    console.log('📂 Archivo guardado en:', destino);
  } catch (error) {
    console.error('❌ Error al exportar BD:', error);
  }
};

// ===============================
// 📦 INICIALIZACIÓN DE TABLAS (solo si no existe)
// ===============================
export const initDatabase = async (database: SQLite.SQLiteDatabase) => {
  try {
    await database.execAsync(`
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
    console.log('🧱 Tabla "tareas" verificada correctamente');
  } catch (error) {
    console.error('Error al inicializar la base de datos:', error);
  }
};


// ===============================
// 🧩 MODELOS Y OPERACIONES CRUD
// ===============================
export type TareaDB = {
  id: number;
  titulo: string;
  descripcion: string | null;
  prioridad: 'alta' | 'media' | 'baja';
  fechavencimiento: string | null;
  fechainicio: string | null;
  terminada: number;
};

// Crear una nueva tarea
export const crearTarea = (
  titulo: string,
  descripcion: string,
  prioridad: 'alta' | 'media' | 'baja',
  fechavencimiento: string,
  fechainicio: string = new Date().toISOString().split('T')[0]
): TareaDB | null => {
  if (!db) {
    console.error('❌ La base de datos no está inicializada');
    return null;
  }

  try {
    const result = db.runSync(
      `INSERT INTO tareas (titulo, descripcion, prioridad, fechavencimiento, fechainicio, terminada)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [titulo, descripcion, prioridad, fechavencimiento, fechainicio]
    );
    console.log('🆕 Tarea creada con ID:', result.lastInsertRowId);
    return obtenerTareaPorId(result.lastInsertRowId);
  } catch (error) {
    console.error('Error al crear tarea:', error);
    return null;
  }
};

// Obtener tarea por ID
export const obtenerTareaPorId = (id: number): TareaDB | null => {
  if (!db) return null;
  try {
    const result = db.getFirstSync<TareaDB>('SELECT * FROM tareas WHERE id = ?', [id]);
    return result || null;
  } catch (error) {
    console.error('Error al obtener tarea por ID:', error);
    return null;
  }
};

// Obtener todas las tareas
export const obtenerTodasLasTareas = (): TareaDB[] => {
  if (!db) return [];
  try {
    const tareas = db.getAllSync<TareaDB>('SELECT * FROM tareas ORDER BY fechavencimiento ASC');
    return tareas;
  } catch (error) {
    console.error('Error al obtener todas las tareas:', error);
    return [];
  }
};

// Obtener tareas por prioridad
export const obtenerTareasPorPrioridad = (prioridad: 'alta' | 'media' | 'baja'): TareaDB[] => {
  if (!db) return [];
  try {
    return db.getAllSync<TareaDB>(
      'SELECT * FROM tareas WHERE prioridad = ? ORDER BY fechavencimiento ASC',
      [prioridad]
    );
  } catch (error) {
    console.error('Error al obtener tareas por prioridad:', error);
    return [];
  }
};

// Obtener tareas por estado
export const obtenerTareasPorEstado = (terminada: boolean): TareaDB[] => {
  if (!db) return [];
  try {
    return db.getAllSync<TareaDB>(
      'SELECT * FROM tareas WHERE terminada = ? ORDER BY fechavencimiento ASC',
      [terminada ? 1 : 0]
    );
  } catch (error) {
    console.error('Error al obtener tareas por estado:', error);
    return [];
  }
};

// Actualizar tarea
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
  if (!db) return false;
  try {
    const campos: string[] = [];
    const valores: any[] = [];

    if (datos.titulo) { campos.push('titulo = ?'); valores.push(datos.titulo); }
    if (datos.descripcion) { campos.push('descripcion = ?'); valores.push(datos.descripcion); }
    if (datos.prioridad) { campos.push('prioridad = ?'); valores.push(datos.prioridad); }
    if (datos.fechavencimiento) { campos.push('fechavencimiento = ?'); valores.push(datos.fechavencimiento); }
    if (datos.terminada !== undefined) { campos.push('terminada = ?'); valores.push(datos.terminada ? 1 : 0); }

    if (!campos.length) return false;

    valores.push(id);
    db.runSync(`UPDATE tareas SET ${campos.join(', ')} WHERE id = ?`, valores);
    console.log('✏️ Tarea actualizada:', id);
    return true;
  } catch (error) {
    console.error('Error al actualizar tarea:', error);
    return false;
  }
};

// Alternar estado de tarea
export const toggleTareaTerminada = (id: number, terminada: boolean): boolean => {
  if (!db) return false;
  try {
    db.runSync('UPDATE tareas SET terminada = ? WHERE id = ?', [terminada ? 1 : 0, id]);
    console.log('🔁 Estado actualizado:', id);
    return true;
  } catch (error) {
    console.error('Error al actualizar estado:', error);
    return false;
  }
};

// Eliminar tarea
export const eliminarTarea = (id: number): boolean => {
  if (!db) return false;
  try {
    db.runSync('DELETE FROM tareas WHERE id = ?', [id]);
    console.log('🗑️ Tarea eliminada:', id);
    return true;
  } catch (error) {
    console.error('Error al eliminar tarea:', error);
    return false;
  }
};

// Eliminar todas
export const eliminarTodasLasTareas = (): boolean => {
  if (!db) return false;
  try {
    db.runSync('DELETE FROM tareas');
    console.log('🗑️ Todas las tareas eliminadas');
    return true;
  } catch (error) {
    console.error('Error al eliminar todas las tareas:', error);
    return false;
  }
};

// Contar tareas por estado
export const contarTareasPorEstado = (): { porHacer: number; enCurso: number; finalizadas: number } => {
  if (!db) return { porHacer: 0, enCurso: 0, finalizadas: 0 };
  try {
    const total = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM tareas WHERE terminada = 0');
    const finalizadas = db.getFirstSync<{ count: number }>('SELECT COUNT(*) as count FROM tareas WHERE terminada = 1');
    return { porHacer: total?.count || 0, enCurso: 0, finalizadas: finalizadas?.count || 0 };
  } catch (error) {
    console.error('Error al contar tareas:', error);
    return { porHacer: 0, enCurso: 0, finalizadas: 0 };
  }
};

// ===============================
// 🔄 UTILIDADES
// ===============================
export const convertirTareaDBaTask = (tareaDB: TareaDB) => ({
  id: tareaDB.id.toString(),
  title: tareaDB.titulo,
  description: tareaDB.descripcion || undefined,
  priority: tareaDB.prioridad,
  dueDate: tareaDB.fechavencimiento ? formatearFecha(tareaDB.fechavencimiento) : undefined,
  completed: tareaDB.terminada === 1,
});

const formatearFecha = (fecha: string): string => {
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const [year, month, day] = fecha.split('-');
  return `${parseInt(day)} ${meses[parseInt(month) - 1]}`;
};

export const convertirFechaADB = (fechaStr: string): string => {
  const meses: Record<string, string> = {
    Ene: '01', Feb: '02', Mar: '03', Abr: '04',
    May: '05', Jun: '06', Jul: '07', Ago: '08',
    Sep: '09', Oct: '10', Nov: '11', Dic: '12'
  };
  const partes = fechaStr.trim().split(' ');
  if (partes.length === 2) {
    const dia = partes[0].padStart(2, '0');
    const mes = meses[partes[1]] || '01';
    const año = new Date().getFullYear();
    return `${año}-${mes}-${dia}`;
  }
  return new Date().toISOString().split('T')[0];
};
