import fs from 'fs';
import path from 'path';
import url from 'url';

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

const origen = path.join(
  process.env.LOCALAPPDATA || 'C:/Users/diego/AppData/Local',
  'Packages',
  'host.exp.exponent_*/LocalCache/SQLite/smart_organizer.db'
);

const destino = path.join(__dirname, '../exported_db/smart_organizer_export.db');

// Crea la carpeta destino si no existe
fs.mkdirSync(path.join(__dirname, '../exported_db'), { recursive: true });

// Copia el archivo de la app si existe
try {
  // Nota: si estás en emulador, necesitás copiar manualmente desde Device File Explorer
  console.log('🚀 Intentando exportar base de datos local...');
  if (fs.existsSync(origen)) {
    fs.copyFileSync(origen, destino);
    console.log(`✅ Base exportada a: ${destino}`);
  } else {
    console.log('⚠️ No se encontró el archivo original. Debe copiarse desde el emulador.');
  }
} catch (err) {
  console.error('❌ Error al exportar BD:', err);
}
