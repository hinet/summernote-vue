import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig({
  publicDir: false,
  plugins: [
    vue(),
    dts({
      include: ['src/index.ts', 'src/types.ts', 'src/defaults.ts', 'src/vue/**/*.vue', 'src/vue/**/*.ts', 'src/i18n/**/*.ts', 'src/utils/**/*.ts', 'src/core/EditorContext.ts', 'src/core/plugins.ts'],
      outDir: 'dist',
      rollupTypes: false,
      insertTypesEntry: true,
      skipDiagnostics: true,
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern',
      },
    },
  },
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'SummernoteVue3',
      fileName: 'summernote-vue3',
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        exports: 'named',
        globals: {
          vue: 'Vue',
        },
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || '';
          if (/\.(woff2?|ttf|eot)$/i.test(name)) {
            return 'font/[name][extname]';
          }
          return 'summernote-vue3.[ext]';
        },
      },
    },
    cssCodeSplit: false,
    sourcemap: true,
  },
});
