import { execFileSync } from 'node:child_process';
import path from 'node:path';

// A second real bundle, not an intercepted response, exercises a complete SW upgrade.
export default function setup() {
  execFileSync(
    process.execPath,
    [path.resolve('node_modules/vite/bin/vite.js'), 'build', '--outDir', 'artifacts/update-next'],
    { stdio: 'pipe', env: { ...process.env, VITE_BASE_PATH: '/' } },
  );
  execFileSync(process.execPath, ['scripts/build-sw.mjs', 'artifacts/update-next'], {
    stdio: 'pipe',
  });
}
