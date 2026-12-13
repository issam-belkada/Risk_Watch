
import {
  createContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { authService } from "../services/auth.service";

import type {
  AuthContextType,
  LoginCredentials,
  RegisterData,
  User,
} from "../types/auth.types";

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem("riskwatch-token");
    setUser(null);
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const tokenResponse = await authService.login(credentials);

    localStorage.setItem("riskwatch-token", tokenResponse.access_token);

    try {
      const currentUser = await authService.me();
      setUser(currentUser);
    } catch (error) {
      localStorage.removeItem("riskwatch-token");
      setUser(null);
      throw error;
    }
  };

  const register = async (data: RegisterData) => {
    return await authService.register(data);
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem("riskwatch-token");

      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const currentUser = await authService.me();
        setUser(currentUser);
      } catch {
        localStorage.removeItem("riskwatch-token");
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
