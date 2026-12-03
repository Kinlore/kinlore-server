import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { imagetools } from 'vite-imagetools';

export default defineConfig({
    plugins: [
        // Not in Vitest: the Laravel plugin refuses a dev server when CI is set, and the tests do not need it
        ...(process.env.VITEST ? [] : [laravel({
            input: ['resources/web/main.tsx'],
            refresh: true,
        })]),
        react(),
        tailwindcss(),
        // Milestone art: resources/web/lib/milestones.ts asks for 480 px WebP files (the PNG sources are 50 MB).
        imagetools(),
    ],
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
    test: {
        include: ['resources/web/**/*.test.{ts,tsx}'],
        environment: 'node',
    },
});
