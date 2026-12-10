interface Window {
  env?: {
    VITE_ORIGIN_ENDPOINT?: string;
    NODE_ENV?: string;
  };
}

interface ImportMetaEnv {
  readonly VITE_ORIGIN_ENDPOINT?: string;
  readonly VITE_NODE_ENV?: 'development' | 'staging' | 'production';
}
