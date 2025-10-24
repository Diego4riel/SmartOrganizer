// src/database/database.ts (ACTUALIZADO con Notificaciones)
// Versión mejorada que integra el sistema de notificaciones
// ✅ Al crear una tarea → programa notificación
// ✅ Al actualizar una tarea → actualiza notificación
// ✅ Al eliminar una tarea → cancela notificación
// ✅ Al cambiar estado a finalizado → cancela notificación
// ✅ Función auxiliar para sincronizar todas las notificaciones

import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system';
import * as SQLite from 'expo-sqlite';

// ===============================
// 🔧 Config
// ===============================
const DB_NAME = 'smart_organizer.db';
let db: SQLite.SQLiteDatabase | null = null;
let schemaReady = false;
let openingPromise: Promise<void> | null = null;

// ===============================
// 🔒 Abrir DB (Sync) + PRAGMAs
// ===============================
function openDbSync(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync(DB_NAME);
    try { db.execSync('PRAGMA journal_mode = WAL;'); } catch {}
    try { db.execSync('PRAGMA foreign_keys = ON;'); } catch {}
  }
  return db!;
}

// ===============================
// 🧱 Esquema + Migraciones (idempotente)
// ===============================
function ensureSchemaAndMigrations() {
  const d = openDbSync();
  if (schemaReady) return;

  d.runSync(`CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT NOT NULL CHECK (priority IN ('alta','media','baja')),
    start_date TEXT NULL,
    due_date TEXT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','en_curso','finalizado')),
    estimated_time INTEGER NULL,
    effort TEXT NULL CHECK (effort IN ('bajo','medio','alto'))
  );`);

  try {
    d.runSync(`ALTER TABLE tasks ADD COLUMN status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','en_curso','finalizado'));`);
  } catch {}

  try {
    d.runSync(`ALTER TABLE tasks ADD COLUMN start_date TEXT NULL;`);
  } catch {}
  try {
    d.runSync(`ALTER TABLE tasks ADD COLUMN estimated_time INTEGER NULL;`);
  } catch {}
  try {
    d.runSync(`ALTER TABLE tasks ADD COLUMN effort TEXT NULL CHECK (effort IN ('bajo','medio','alto'));`);
  } catch {}

  // Migración de valores antiguos
  try {
    d.runSync(`UPDATE tasks SET effort = 'bajo' WHERE effort = 'rapida';`);
    d.runSync(`UPDATE tasks SET effort = 'medio' WHERE effort = 'media';`);
    d.runSync(`UPDATE tasks SET effort = 'alto' WHERE effort = 'larga';`);
  } catch {}

  // Migración desde tabla antigua `tareas`
  try {
    const hasTareas = d.getFirstSync<{ c: number }>(
      `SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name='tareas';`
    )?.c === 1;
    const hasTasks = d.getFirstSync<{ c: number }>(
      `SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name='tasks';`
    )?.c === 1;

    if (hasTareas && hasTasks) {
      const tasksCount = d.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks;`)?.c ?? 0;
      if (tasksCount === 0) {
        try {
          d.runSync(`INSERT INTO tasks (title, description, priority, due_date, completed, status, start_date)
            SELECT 
              COALESCE(titulo, ''),
              COALESCE(descripcion, ''),
              CASE LOWER(prioridad)
                WHEN 'alta' THEN 'alta' WHEN 'media' THEN 'media' ELSE 'baja' END,
              fechavencimiento,
              CASE WHEN terminada = 1 THEN 1 ELSE 0 END,
              CASE WHEN terminada = 1 THEN 'finalizado' ELSE 'pendiente' END,
              NULL
            FROM tareas;`);
        } catch {}
      }
    }
  } catch {}

  schemaReady = true;
}

// ===============================
// 🚀 Carga/seed perezoso
// ===============================
export async function ensureDatabaseLoaded(): Promise<void> {
  if (db && schemaReady) return;
  if (openingPromise) return openingPromise;

  openingPromise = (async () => {
    const baseDir: string = (FileSystem as any).documentDirectory ?? (FileSystem as any).cacheDirectory ?? '';
    if (!baseDir) { openDbSync(); ensureSchemaAndMigrations(); return; }

    const sqliteDir = `${baseDir}SQLite/`;
    const dbPath = `${sqliteDir}${DB_NAME}`;

    const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });
    }

    const fileInfo = await FileSystem.getInfoAsync(dbPath);
    if (!fileInfo.exists) {
      try {
        const asset = Asset.fromModule(require('../../assets/database/smart_organizer.db'));
        await asset.downloadAsync();
        if (asset.localUri) {
          await FileSystem.copyAsync({ from: asset.localUri, to: dbPath });
        }
      } catch {}
    }

    openDbSync();
    ensureSchemaAndMigrations();
  })();

  try {
    await openingPromise;
  } finally {
    openingPromise = null;
  }
}

export async function initDatabase(): Promise<void> {
  await ensureDatabaseLoaded();
}

// ===============================
// 🧩 Tipos
// ===============================
export type DBTaskRow = {
  id: number;
  title: string;
  description: string | null;
  priority: 'alta' | 'media' | 'baja';
  start_date: string | null;
  due_date: string | null;
  completed: number;
  status: 'pendiente' | 'en_curso' | 'finalizado';
  estimated_time: number | null;
  effort: 'bajo' | 'medio' | 'alto' | null;
};

export type UITask = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  startDate?: string | null;
  dueDate?: string | null;
  completed?: boolean;
  status?: 'pendiente' | 'en_curso' | 'finalizado';
  estimatedTime?: number;
  effort?: 'bajo' | 'medio' | 'alto';
};

export function convertirTareaDBaTask(row: DBTaskRow): UITask {
  return {
    id: String(row.id),
    title: row.title,
    description: row.description ?? undefined,
    priority: row.priority,
    startDate: row.start_date,
    dueDate: row.due_date,
    completed: row.completed === 1,
    status: row.status,
    estimatedTime: row.estimated_time ?? undefined,
    effort: row.effort ?? undefined
  };
}

// ===============================
// 📅 Fechas
// ===============================
export function convertirFechaADB(input: string): string | null {
  if (!input) return null;
  const meses: Record<string, string> = {
    'ene': '01', 'enero': '01', 'ene.': '01',
    'feb': '02', 'febrero': '02', 'feb.': '02',
    'mar': '03', 'marzo': '03', 'mar.': '03',
    'abr': '04', 'abril': '04', 'abr.': '04',
    'may': '05', 'mayo': '05', 'may.': '05',
    'jun': '06', 'junio': '06', 'jun.': '06',
    'jul': '07', 'julio': '07', 'jul.': '07',
    'ago': '08', 'agosto': '08', 'ago.': '08',
    'sep': '09', 'set': '09', 'sept': '09', 'septiembre': '09', 'sep.': '09', 'set.': '09',
    'oct': '10', 'octubre': '10', 'oct.': '10',
    'nov': '11', 'noviembre': '11', 'nov.': '11',
    'dic': '12', 'diciembre': '12', 'dic.': '12'
  } as const;

  const clean = input.trim().toLowerCase().replace(/\s+/g, ' ');
  const match = clean.match(/^(\d{1,2})[ \-\/](.+)$/i);
  if (!match) return null;

  const day = match[1].padStart(2, '0');
  const raw = match[2].replace(/\./g, '').trim();
  const key = (raw.split(' ')[0] ?? '').toLowerCase();
  const month = (meses as any)[key];
  if (!month) return null;

  const yearToken = raw.split(' ')[1];
  const year = yearToken ? Number(yearToken) : new Date().getFullYear();
  if (!Number.isFinite(year)) return null;

  return `${year}-${month}-${day}`;
}

export function formatearFechaCorta(yyyy_mm_dd: string): string {
  if (!yyyy_mm_dd) return '';
  const meses = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const [y, m, d] = yyyy_mm_dd.split('-');
  const mes = meses[Math.max(0, Math.min(11, parseInt(m) - 1))];
  return `${parseInt(d)} ${mes}`;
}

/** * Función auxiliar para obtener la fecha de hoy en formato YYYY-MM-DD
 * (Similar a formatDateForDatabase en index.tsx)
 */
function getTodayDateString(): string {
  const date = new Date();
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// ===============================
// 🗄️ CRUD + 🔔 Notificaciones
// ===============================
function getDB(): SQLite.SQLiteDatabase {
  if (!db) openDbSync();
  if (!schemaReady) ensureSchemaAndMigrations();
  return db!;
}

// Callback para sincronizar notificaciones (será configurado externamente)
let notificationSyncCallback: ((task: DBTaskRow) => Promise<void>) | null = null;

export function setNotificationSyncCallback(callback: (task: DBTaskRow) => Promise<void>) {
  notificationSyncCallback = callback;
}

// ✅ Crear tarea + programar notificación
export function crearTarea(
  title: string,
  description: string,
  priority: 'alta' | 'media' | 'baja',
  startDate: string | null,
  dueDate: string | null,
  estimatedTime: number | null, 
  effort: 'bajo' | 'medio' | 'alto' | null
): number {
  const d = getDB();
  const result = d.runSync(
    `INSERT INTO tasks (title, description, priority, start_date, due_date, completed, status, estimated_time, effort)
      VALUES (?, ?, ?, ?, ?, 0, 'pendiente', ?, ?);`,
    [String(title ?? '').trim(), String(description ?? ''), priority, startDate, dueDate, estimatedTime, effort]
  );
  
  const taskId = result.lastInsertRowId;
  
  // Programar notificación en background
  if (notificationSyncCallback && taskId) {
    const newTask = obtenerTareaPorId(taskId);
    if (newTask) {
      notificationSyncCallback(newTask).catch(err => 
        console.error('Error al programar notificación:', err)
      );
    }
  }
  
  return taskId;
}

// Nueva función para obtener una tarea por ID
export function obtenerTareaPorId(id: number): DBTaskRow | null {
  const d = getDB();
  return d.getFirstSync<DBTaskRow>(
    `SELECT id, title, description, priority, start_date, due_date, completed, status, estimated_time, effort
     FROM tasks WHERE id = ?;`,
    [id]
  ) ?? null;
}

export function obtenerTodasLasTareas(): DBTaskRow[] {
  const d = getDB();
  return d.getAllSync<DBTaskRow>(
    `SELECT id, title, description, priority, start_date, due_date, completed, status, estimated_time, effort
      FROM tasks
      ORDER BY id DESC;`
  );
}

// ✅ Actualizar tarea + actualizar notificación
export function actualizarTarea(
  id: number,
  title: string,
  description: string,
  priority: 'alta' | 'media' | 'baja',
  startDate: string | null,
  dueDate: string | null,
  estimatedTime: number | null,
  effort: 'bajo' | 'medio' | 'alto' | null
): boolean {
  const d = getDB();
  d.runSync(
    `UPDATE tasks SET title = ?, description = ?, priority = ?, start_date = ?, due_date = ?, estimated_time = ?, effort = ? WHERE id = ?;`,
    [String(title ?? '').trim(), String(description ?? ''), priority, startDate, dueDate, estimatedTime, effort, id]
  );
  
  // Actualizar notificación
  if (notificationSyncCallback) {
    const updatedTask = obtenerTareaPorId(id);
    if (updatedTask) {
      notificationSyncCallback(updatedTask).catch(err => 
        console.error('Error al actualizar notificación:', err)
      );
    }
  }
  
  return true;
}

// ✅ Eliminar tarea + cancelar notificación
export function eliminarTarea(id: number): boolean {
  const d = getDB();
  d.runSync(`DELETE FROM tasks WHERE id = ?;`, [id]);
  
  // Cancelar notificación (importamos dinámicamente para evitar ciclos)
  import('../services/notificationService').then(service => {
    service.cancelTaskNotification(id).catch(err =>
      console.error('Error al cancelar notificación:', err)
    );
  });
  
  return true;
}

export function eliminarTodasLasTareas(): boolean {
  const d = getDB();
  d.runSync(`DELETE FROM tasks;`);
  
  // Cancelar todas las notificaciones
  import('../services/notificationService').then(service => {
    service.cancelAllNotifications().catch(err =>
      console.error('Error al cancelar notificaciones:', err)
    );
  });
  
  return true;
}

// ✅ Marcar completada + cancelar notificación si está finalizada
export function setCompletada(id: number, completed: boolean): boolean {
  const d = getDB();
  const status = completed ? 'finalizado' : 'pendiente';
  d.runSync(`UPDATE tasks SET completed = ?, status = ? WHERE id = ?;`, [completed ? 1 : 0, status, id]);
  
  // Si se completa, cancelar notificación
  if (completed) {
    import('../services/notificationService').then(service => {
      service.cancelTaskNotification(id).catch(err =>
        console.error('Error al cancelar notificación:', err)
      );
    });
  } else {
    // Si se desmarca, reprogramar notificación
    if (notificationSyncCallback) {
      const task = obtenerTareaPorId(id);
      if (task) {
        notificationSyncCallback(task).catch(err =>
          console.error('Error al reprogramar notificación:', err)
        );
      }
    }
  }
  
  return true;
}

// ✅ Cambiar estado + gestionar notificación
export function cambiarEstadoTarea(
  id: number,
  status: 'pendiente' | 'en_curso' | 'finalizado'
): boolean {
  const d = getDB();
  const completed = status === 'finalizado' ? 1 : 0; 
  d.runSync(`UPDATE tasks SET status = ?, completed = ? WHERE id = ?;`, [status, completed, id]);
  
  // Si finaliza, cancelar notificación
  if (status === 'finalizado') {
    import('../services/notificationService').then(service => {
      service.cancelTaskNotification(id).catch(err =>
        console.error('Error al cancelar notificación:', err)
      );
    });
  } else {
    // Si cambia a pendiente o en_curso, asegurar que hay notificación
    if (notificationSyncCallback) {
      const task = obtenerTareaPorId(id);
      if (task) {
        notificationSyncCallback(task).catch(err =>
          console.error('Error al actualizar notificación:', err)
        );
      }
    }
  }
  
  return true;
}

export function obtenerTareasPorPrioridad(priority: 'alta' | 'media' | 'baja'): DBTaskRow[] {
  const d = getDB();
  return d.getAllSync<DBTaskRow>(
    `SELECT id, title, description, priority, start_date, due_date, completed, status, estimated_time, effort
     FROM tasks WHERE priority = ?
     ORDER BY due_date IS NULL, due_date ASC, id DESC;`,
    [priority]
  );
}

export function obtenerTareasPorFecha(dia: number, mesCeroBased: number, año: number): DBTaskRow[] {
  const d = getDB();
  const fechaSeleccionada = `${año}-${String(mesCeroBased + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  
  return d.getAllSync<DBTaskRow>(
    `SELECT id, title, description, priority, start_date, due_date, completed, status, estimated_time, effort
     FROM tasks 
     WHERE 
       (start_date IS NULL AND due_date IS NULL) OR
       (start_date IS NOT NULL AND start_date <= ? AND (due_date IS NULL OR due_date >= ?)) OR
       (start_date IS NULL AND due_date = ?)
     ORDER BY priority DESC, id DESC;`,
    [fechaSeleccionada, fechaSeleccionada, fechaSeleccionada]
  );
}

// ========================================================
// ✅ NUEVA FUNCIÓN: Obtener conteo de tareas vencidas para notificación
// ========================================================
export function getDailySummaryForNotifications(): { pendientesHoy: number; vencidas: number; enCurso: number } {
  const d = getDB();
  const today = getTodayDateString();
  
  const pendientesHoy = d.getFirstSync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tasks 
     WHERE 
       (status = 'pendiente' OR status = 'en_curso') AND 
       (start_date = ? OR due_date = ?)`,
    [today, today]
  )?.c ?? 0;
  
  const enCursoTotal = d.getFirstSync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tasks 
     WHERE 
       status = 'en_curso';`
  )?.c ?? 0;
  
  const vencidas = d.getFirstSync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tasks 
     WHERE 
       (status = 'pendiente' OR status = 'en_curso') AND 
       due_date < ?;`,
    [today]
  )?.c ?? 0;
  
  return { pendientesHoy: pendientesHoy, enCurso: enCursoTotal, vencidas: vencidas };
}


export function contarTareasPorEstado(): { porHacer: number; enCurso: number; finalizadas: number } {
  const d = getDB();
  const totalFinalizadas = d.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks WHERE status = 'finalizado';`)!.c;
  const totalEnCurso = d.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks WHERE status = 'en_curso';`)!.c;
  const totalPorHacer = d.getFirstSync<{ c: number }>(`SELECT COUNT(*) as c FROM tasks WHERE status = 'pendiente';`)!.c;
  return { porHacer: totalPorHacer, enCurso: totalEnCurso, finalizadas: totalFinalizadas };
}

export async function exportarBaseDeDatos(): Promise<string> {
  const FS: any = FileSystem as any;
  const baseDir: string = FS.documentDirectory ?? FS.cacheDirectory ?? '';
  if (!baseDir) return '';

  const sqliteDir = `${baseDir}SQLite/`;
  const srcPath = `${sqliteDir}${DB_NAME}`;

  const exportDir = `${baseDir}exported_db/`;
  const targetPath = `${exportDir}${DB_NAME}`;

  const dirInfo = await FS.getInfoAsync(exportDir);
  if (!dirInfo.exists) {
    await FS.makeDirectoryAsync(exportDir, { intermediates: true });
  }
  await FS.copyAsync({ from: srcPath, to: targetPath });
  return targetPath;
}