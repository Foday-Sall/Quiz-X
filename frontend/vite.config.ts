import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [react(), tailwindcss()],
    // CSS Modules: `.answer-btn` in a .module.css file is used as styles.answerBtn.
    css: { modules: { localsConvention: 'camelCaseOnly' } },
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
});
