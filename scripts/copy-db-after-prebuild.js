import fs from "fs";
import path from "path";

const src = path.resolve("assets/database/smart_organizer.db");
const destDir = path.resolve("android/app/src/main/assets");
const dest = path.join(destDir, "smart_organizer.db");

try {
  if (!fs.existsSync(src)) {
    console.error("❌ No se encontró el archivo fuente:", src);
    process.exit(1);
  }

  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(src, dest);

  console.log("✅ Copiado smart_organizer.db a android/app/src/main/assets/");
} catch (e) {
  console.error("⚠️ Error al copiar la base de datos:", e);
}
