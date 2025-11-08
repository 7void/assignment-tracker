interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_COGNITO_USER_POOL_ID: string;
  readonly VITE_COGNITO_APP_CLIENT_ID: string;
  // more env vars...
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
