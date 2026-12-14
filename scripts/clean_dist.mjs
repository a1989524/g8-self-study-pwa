import { existsSync, readdirSync, rmdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

function cleanTree(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      cleanTree(full);
      rmdirSync(full);
    } else {
      unlinkSync(full);
    }
  }
}

const distDir = join(process.cwd(), 'dist');
if (existsSync(distDir)) {
  cleanTree(distDir);
  rmdirSync(distDir);
}
