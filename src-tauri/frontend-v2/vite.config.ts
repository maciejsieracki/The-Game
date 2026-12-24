import { defineConfig } from 'vite';

// `base: './'` keeps generated bundle URLs valid in the packaged Tauri webview.
export default defineConfig({
  base: './',
  clearScreen: false,
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: {
      // The game and the panels over the 3D battle (src-tauri/src/gpu3d/panel_window.rs, PAGE).
      input: ['index.html', 'battle-panels.html'],
    },
  },
});
