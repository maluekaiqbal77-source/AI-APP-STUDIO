/// <reference types="vite/client" />
interface Window {
  desktop?: {
    readConfig: () => Promise<{supabaseUrl: string; publishableKey: string}>;
    saveConfig: (config: {supabaseUrl: string; publishableKey: string}) => Promise<{ok: boolean}>;
  }
}
