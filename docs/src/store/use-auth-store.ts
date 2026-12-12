/** Ghi chú tệp: mã nguồn cho src/store/use-auth-store.ts; mô tả trách nhiệm chính của module. */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const SERVER_API_KEY_CONFIGURED =
  process.env.NEXT_PUBLIC_SERVER_API_KEY_CONFIGURED === "true";

interface AuthState {
  apiKey: string;
  theme: "dark" | "light";
  setApiKey: (key: string) => void;
  clearApiKey: () => void;
  setTheme: (theme: "dark" | "light") => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      apiKey: "",
      theme: "light",
      setApiKey: (apiKey) => set({ apiKey: apiKey.trim() }),
      clearApiKey: () => set({ apiKey: "" }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "locket-gold-auth",
      version: 1,
      migrate: (persistedState) => ({
        ...(persistedState as AuthState),
        theme: "light",
      }),
    }
  )
);
