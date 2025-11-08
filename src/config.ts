const env = (import.meta as any).env || {};

export const CONFIG = {
  API_URL: env.VITE_API_URL as string,
  COGNITO_USER_POOL_ID: env.VITE_COGNITO_USER_POOL_ID as string,
  COGNITO_APP_CLIENT_ID: env.VITE_COGNITO_APP_CLIENT_ID as string,
};
