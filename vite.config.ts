import { fileURLToPath } from 'node:url';
import { isAbsolute, relative } from 'node:path';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import { scanToys } from './scripts/toy-index.ts';

function toyIndex(): Plugin {
  const name = 'virtual:toys';
  const resolved = `\0${name}`;
  const root = fileURLToPath(new URL('./public/toys/', import.meta.url));
  let building = false;

  return {
    name: 'orbit-toy-index',
    configResolved(config) { building = config.command === 'build'; },
    resolveId(id) { return id === name ? resolved : undefined; },
    load(id) {
      if (id !== resolved) return;
      const { toys, errors } = scanToys(root);
      if (errors.length) {
        const message = errors.join('\n');
        if (building) this.error(message);
        this.warn(message);
      }
      return `export default ${JSON.stringify(toys)}`;
    },
    configureServer(server) {
      let pending: ReturnType<typeof setTimeout> | undefined;
      server.watcher.on('all', (_event, filename) => {
        const path = relative(root, filename);
        if (!path || isAbsolute(path) || path.startsWith('..')) return;
        if (pending) clearTimeout(pending);
        pending = setTimeout(() => {
          const module = server.moduleGraph.getModuleById(resolved);
          if (module) server.moduleGraph.invalidateModule(module);
          server.ws.send({ type: 'full-reload' });
        }, 150);
      });
      server.httpServer?.once('close', () => clearTimeout(pending));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [toyIndex()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core';
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer';
        },
      },
    },
  },
});
