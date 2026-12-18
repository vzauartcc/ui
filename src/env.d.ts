interface OtelRuntimeConfig {
  enabled?: string | boolean;
  tracesEndpoint?: string;
  logsEndpoint?: string;
}

interface Window {
  env?: {
    VITE_ORIGIN_ENDPOINT?: string;
    NODE_ENV?: string;
  };
  __OTEL_CONFIG__?: OtelRuntimeConfig;
}

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  readonly VITE_ORIGIN_ENDPOINT?: string;
  readonly VITE_NODE_ENV?: 'development' | 'staging' | 'production';
}
