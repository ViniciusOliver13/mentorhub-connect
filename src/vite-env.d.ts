/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USER_POOL_ID: string;
  readonly VITE_USER_POOL_CLIENT_ID: string;
  readonly VITE_COGNITO_DOMAIN: string;
  readonly VITE_GEMINI_WEBSOCKET_URL?: string;
  readonly VITE_PROFILE_API_URL?: string;
  readonly VITE_HUB_API_URL?: string;
}
