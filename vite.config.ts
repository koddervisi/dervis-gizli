import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE || '/dervis-gizli/',
  server: {
    port: 5116,
    strictPort: true,
  },
  preview: {
    port: 5116,
    strictPort: true,
  },
  plugins: [react(), tailwindcss()],
});
