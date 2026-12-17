import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: {
    ...cloudflare.env,
    // Vue SFC compiler macros (defineProps, defineEmits, ...).
    vue: true,
  },
  rules: {
    // Browser app: console output is intentional.
    'no-console': 'off',
    // Vue project: Pinia/Vue composables named `use*` trip React's hook heuristic.
    'react-hooks/rules-of-hooks': 'off',
    // structuredClone throws on Vue reactive proxies.
    'unicorn/prefer-structured-clone': 'off',
  },
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    '**/dist/**',
    '**/dist-ssr/**',
    '**/coverage/**',
  ],
});
