import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const requestedBasePath = process.env.BASE_PATH || '/';
const basePath = requestedBasePath === 'relative' ? './' : normalizeBasePath(requestedBasePath);
const port = Number(process.env.PORT || 5173);

export default defineConfig({
  base: basePath,
  plugins: [react()],
  build: {
    outDir: 'dist/public',
    emptyOutDir: true,
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});

function normalizeBasePath(value: string) {
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}
