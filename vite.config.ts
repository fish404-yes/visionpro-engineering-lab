import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Hash routes and relative assets allow serving the same build under a Pages subdirectory.
  base: './',
  plugins: [react()],
});
