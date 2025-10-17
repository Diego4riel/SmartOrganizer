import fs from "fs";
import path from "path";

const src = path.resolve("assets/database/smart_organizer.db");
const destDir = path.resolve("android/app/src/main/assets");
const dest = path.join(destDir, "smart_organizer.db");

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

fs.copyFileSync(src, dest);
console.log("📦 Copiado smart_organizer.db a android/app/src/main/assets/");
