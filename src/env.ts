declare global {
  interface Window {
    __ENV__?: {
      API_BASE_URL?: string;
    };
  }
}

// En dev (Vite) : lit VITE_API_BASE_URL depuis import.meta.env
// En prod (Docker) : lit window.__ENV__ injecté par entrypoint.sh
export const API_BASE_URL =
  window.__ENV__?.API_BASE_URL ?? import.meta.env.VITE_API_BASE_URL ?? '/api';
