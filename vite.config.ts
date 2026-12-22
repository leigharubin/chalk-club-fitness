import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { env: Record<string, string | undefined> };

/** Build id: UTC time, so newer builds always sort higher. */
const build = process.env.GYM_BUILD ?? new Date().toISOString().replace(/\D/g, '').slice(0, 14);

/** Publishes the build id where running phones can find it. */
function version(): Plugin {
  return {
    name: 'gym-club-version',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('</head>', `    <meta name="build" content="${build}" />\n  </head>`),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ build })}\n` });
    },
  };
}

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [react(), version()],
  define: { __BUILD__: JSON.stringify(command === 'build' ? build : 'dev') },
  server: { host: true, port: 5173 },
  build: { chunkSizeWarningLimit: 700 },
}));
