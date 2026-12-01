// main.ts — 窗下农园的交卷程序：把 game/ 与 screenshots/ 复制到输出目录，
// 再用 kit 的 buildDossier 写出 dossier.json。只用 Node 标准库。

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

for (const name of ['game', 'screenshots']) {
  const target = join(outputDir, name);
  rmSync(target, { recursive: true, force: true });
  const source = join(repoRoot, name);
  if (!existsSync(source)) throw new Error(`missing ${name}/ in repository`);
  cpSync(source, target, { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`wrote ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
