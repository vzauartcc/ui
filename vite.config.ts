import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env: Record<string, string | undefined> = loadEnv(
    mode,
    process.cwd(),
    '',
  );

  return {
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
      'process.env.VITE_ORIGIN_ENDPOINT': JSON.stringify(
        process.env.VITE_ORIGIN_ENDPOINT,
      ),
      'process.env.VITE_NODE_ENV': JSON.stringify(process.env.VITE_NODE_ENV),
    },
    plugins: [
      vue(),
      vueDevTools(),
      tailwindcss(),
      {
        name: 'index-html-env',
        apply: 'serve',
        transformIndexHtml: (html) =>
          html.replaceAll(
            /\$(VITE_ORIGIN_ENDPOINT|NODE_ENV|OTEL_ENABLED)/g,
            (_, key) => env[String(key)] || '',
          ),
      },
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 8080,
      proxy: {
        '^/devapi': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/devapi/, ''),
        },
      },
    },
  };
});
