import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { defineConfig, Plugin } from 'vite';

// Plugin to guarantee Single Source of Truth version synchronization across SW and app
function autoVersionSyncPlugin(): Plugin {
  return {
    name: 'auto-version-sync',
    buildStart() {
      try {
        const versionJsonPath = path.resolve(__dirname, 'version.json');
        let currentVersion = '3.10';
        if (fs.existsSync(versionJsonPath)) {
          const vData = JSON.parse(fs.readFileSync(versionJsonPath, 'utf-8'));
          currentVersion = vData.version || '3.10';
        }

        // Sync Service Worker CACHE_NAME in public/sw.js
        const swPath = path.resolve(__dirname, 'public/sw.js');
        if (fs.existsSync(swPath)) {
          let swContent = fs.readFileSync(swPath, 'utf-8');
          const cacheRegex = /const CACHE_NAME = ['"]ruang-dzikir-cache-v[^'"]+['"];/;
          const expectedLine = `const CACHE_NAME = 'ruang-dzikir-cache-v${currentVersion}';`;
          if (cacheRegex.test(swContent)) {
            const updated = swContent.replace(cacheRegex, expectedLine);
            if (updated !== swContent) {
              fs.writeFileSync(swPath, updated, 'utf-8');
              console.log(`[VersionSync] Synchronized Service Worker cache to ruang-dzikir-cache-v${currentVersion}`);
            }
          }
        }
      } catch (err) {
        console.warn('[VersionSync] Warning during version sync:', err);
      }
    }
  };
}

export default defineConfig(() => {
  const isHmrDisabled = process.env.DISABLE_HMR === 'true';

  return {
    plugins: [react(), tailwindcss(), autoVersionSyncPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Dynamic HMR configuration compatible with AI Studio preview proxy (SSL/WSS)
      hmr: isHmrDisabled ? false : undefined,
      watch: isHmrDisabled ? null : undefined,
    },
  };
});
