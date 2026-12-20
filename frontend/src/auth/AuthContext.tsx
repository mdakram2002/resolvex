import { createContext, useContext } from "react";
import type { User } from "../api";

export const AuthContext = createContext<{ user: User | null; setUser: (user: User | null) => void }>({
  user: null,
  setUser: () => undefined,
});

export function useAuth() {
  return useContext(AuthContext);
}
