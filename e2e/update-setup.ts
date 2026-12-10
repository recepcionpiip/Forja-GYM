import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { readFileSync } from 'node:fs';

// A second real bundle, not an intercepted response, exercises a complete SW upgrade.
export default function setup() {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  execFileSync(
    process.execPath,
    [path.resolve('node_modules/vite/bin/vite.js'), 'build', '--outDir', 'artifacts/update-next'],
    {
      stdio: 'pipe',
      env: {
        ...process.env,
        VITE_BASE_PATH: '/',
        FORJA_RELEASE_VERSION: `${pkg.version}-update-test`,
      },
    },
  );
  execFileSync(process.execPath, ['scripts/build-sw.mjs', 'artifacts/update-next'], {
    stdio: 'pipe',
  });
}
