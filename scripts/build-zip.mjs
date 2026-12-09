import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const rootDir = path.resolve(import.meta.dirname, "..");
const extDir = path.join(rootDir, "extension");
const distDir = path.join(rootDir, "dist");
const manifest = JSON.parse(fs.readFileSync(path.join(extDir, "manifest.json"), "utf8"));
const zipPath = path.join(distDir, `chatvault-v${manifest.version}.zip`);

fs.mkdirSync(distDir, { recursive: true });
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

execFileSync("zip", ["-r", zipPath, ".", "-x", "*.DS_Store", "-x", "__MACOSX/*"], {
  cwd: extDir,
  stdio: "inherit"
});

console.log(`Packaged: ${zipPath}`);
