// src/database/database.ts
// CRUD completo con inicialización perezosa (lazy) y sin errores de "DB no inicializada".
// Compatible con expo-sqlite (API sync). Incluye shim para FileSystem.documentDirectory.

import * as FileSystem from 'expo-file-system';
import * as SQLite from 'expo-sqlite';

// ==================================================
// 🔒 Singleton + Lazy init (a prueba de carreras)
// ==================================================
let db: SQLite.SQLiteDatabase | null = null;
let created = false;

// Abre la DB si no está abierta y asegura el esquema.
// Llamado en CADA operación (barato + seguro).
function getDB(): SQLite.SQLiteDatabase {
  // 1) Abrir (una sola vez)
  if (!db) {
    // openDatabaseSync está disponible en SDK 50+. Si tu proyecto es <50 avísame y te paso la versión por callbacks.
    db = SQLite.openDatabaseSync('smart_organizer.db');
    db.execSync('PRAGMA journal_mode = WAL;');
    db.execSync('PRAGMA foreign_keys = ON;');
  }

  // 2) Crear tablas (idempotente, "IF NOT EXISTS")
  if (!created) {
    db.runSync(
      `CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        priority TEXT NOT NULL CHECK (priority IN ('alta','media','baja')),
        due_date TEXT NULL,
        completed INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','en_curso','finalizado'))
      );`
    );
    
    // Migración: agregar columna status si no existe
    try {
      db.runSync(`ALTER TABLE tasks ADD COLUMN status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente','en_curso','finalizado'));`);
    } catch (e) {
      // Columna ya existe, ignorar
    }
    
    created = true;
  }

  return db!;
}

// ==================================================================
// 🔁 API pública de init (por compatibilidad con tu RootLayout/index)
// ==================================================================
export async function ensureDatabaseLoaded(): Promise<void> {
  // Aunque es "async", inicializamos sincrónicamente para evitar carreras.
  getDB();
}

export async function initDatabase(): Promise<void> {
  // Idempotente: si ya existe la tabla, no hace nada.
  getDB();
}

// ==========================
// 🧩 Tipos + utilidades
// ==========================
export type DBTaskRow = {
  id: number;
  title: string;
  description: string | null;
  priority: 'alta' | 'media' | 'baja';
  due_date: string | null;   // YYYY-MM-DD
  completed: number;         // 0/1
  status: 'pendiente' | 'en_curso' | 'finalizado';
};

export type UITask = {
  id: string;
  title: string;
  description?: string;
  priority: 'alta' | 'media' | 'baja';
  dueDate?: string | null;
  completed?: boolean;
  status?: 'pendiente' | 'en_curso' | 'finalizado';
};

export function convertirTareaDBaTask(row: DBTaskRow): UITask {
  return {
    id: String(row.id),
    title: row.title,
    description: row.description ?? undefined,
    priority: row.priority,
    dueDate: row.due_date,
    completed: row.completed === 1,
    status: row.status,
  };
}

// "15 Oct" → "YYYY-10-15" (usa año actual)
export function convertirFechaADB(input: string): string | null {
  if (!input) return null;

  const meses: Record<string, string> = {
    ene: '01', enero: '01',
    feb: '02', febrero: '02',
    mar: '03', marzo: '03',
    abr: '04', abril: '04',
    may: '05', mayo: '05',
    jun: '06', junio: '06',
    jul: '07', julio: '07',
    ago: '08', agosto: '08',
    sep: '09', septiembre: '09', set: '09',
    oct: '10', octubre: '10',
    nov: '11', noviembre: '11',
    dic: '12', diciembre: '12',
  };

  const clean = input.trim().toLowerCase().replace(/\s+/g, ' ');
  const match = clean.match(/^(\d{1,2})[ \-\/]([a-záéíóúñ\.]+)$/i);
  if (!match) return null;

  const day = match[1].padStart(2, '0');
  const raw = match[2].replace(/\./g, '');
  const month = meses[raw as keyof typeof meses] ?? meses[raw.slice(0, 3) as keyof typeof meses];
  if (!month) return null;

  const year = new Date().getFullYear();
  return `${year}-${month}-${day}`;
}

// ==========================
// 🗄️ CRUD (siempre usan getDB)
// ==========================
export function crearTarea(
  title: string,
  description: string,
  priority: 'alta' | 'media' | 'baja',
  dueDate: string | null
): boolean {
  const d = getDB();
  d.runSync(
    `INSERT INTO tasks (title, description, priority, due_date, completed)
     VALUES (?, ?, ?, ?, 0);`,
    [title, description, priority, dueDate]
  );
  return true;
}

export function obtenerTodasLasTareas(): DBTaskRow[] {
  const d = getDB();
  return d.getAllSync<DBTaskRow>(
    `SELECT id, title, description, priority, due_date, completed, status
     FROM tasks
     ORDER BY id DESC;`
  );
}

export function actualizarTarea(
  id: number,
  title: string,
  description: string,
  priority: 'alta' | 'media' | 'baja',
  dueDate: string | null
): boolean {
  const d = getDB();
  d.runSync(
    `UPDATE tasks
     SET title = ?, description = ?, priority = ?, due_date = ?
     WHERE id = ?;`,
    [title, description, priority, dueDate, id]
  );
  return true;
}

export function eliminarTarea(id: number): boolean {
  const d = getDB();
  d.runSync(`DELETE FROM tasks WHERE id = ?;`, [id]);
  return true;
}

export function setCompletada(id: number, completed: boolean): boolean {
  const d = getDB();
  d.runSync(`UPDATE tasks SET completed = ? WHERE id = ?;`, [completed ? 1 : 0, id]);
  return true;
}

export function cambiarEstadoTarea(id: number, status: 'pendiente' | 'en_curso' | 'finalizado'): boolean {
  const d = getDB();
  const completed = status === 'finalizado' ? 1 : 0;
  d.runSync(`UPDATE tasks SET status = ?, completed = ? WHERE id = ?;`, [status, completed, id]);
  return true;
}

// ========================================
// 🔢 Conteos para las burbujas de la Home
// ========================================
export function contarTareasPorEstado(): { porHacer: number; enCurso: number; finalizadas: number } {
  const d = getDB();

  const totalFinalizadas = d.getFirstSync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tasks WHERE status = 'finalizado';`
  )!.c;

  const totalEnCurso = d.getFirstSync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tasks WHERE status = 'en_curso';`
  )!.c;

  const totalPorHacer = d.getFirstSync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tasks WHERE status = 'pendiente';`
  )!.c;

  return { porHacer: totalPorHacer, enCurso: totalEnCurso, finalizadas: totalFinalizadas };
}

// =======================================================
// 📤 Exportar DB (con shim para documentDirectory/cache)
// =======================================================
export async function exportarBaseDeDatos(): Promise<string> {
  // Algunos tipos de TS no traen estas constantes. Cast suave para evitar errores.
  const FS: any = FileSystem;

  const baseDir: string = FS.documentDirectory ?? FS.cacheDirectory ?? '';
  if (!baseDir) return '';

  const sqliteDir = `${baseDir}SQLite/`;
  const srcPath = `${sqliteDir}smart_organizer.db`;

  const exportDir = `${baseDir}exported_db/`;
  const targetPath = `${exportDir}smart_organizer.db`;

  const dirInfo = await FS.getInfoAsync(exportDir);
  if (!dirInfo.exists) {
    await FS.makeDirectoryAsync(exportDir, { intermediates: true });
  }
  await FS.copyAsync({ from: srcPath, to: targetPath });
  return targetPath;
}