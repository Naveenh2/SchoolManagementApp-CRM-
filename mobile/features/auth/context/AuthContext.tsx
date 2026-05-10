import React, { createContext, useEffect, useState, ReactNode } from 'react';
import { login as apiLogin } from '@features/auth/api/auth.api';
import { 
  setToken, 
  getToken, 
  setUser, 
  getUser, 
  clearAuth 
} from '@core/services/storage.service';
import { User, AuthContextType } from '@features/auth/types/auth.types';

interface Props {
  children: ReactNode;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: Props) {
  const [user, setUserState] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    try {
      const savedToken = await getToken();
      const savedUser = await getUser();

      if (savedToken && savedUser) {
        setTokenState(savedToken);
        setUserState(savedUser);
      }
    } catch (_err) {
      console.warn('Session restore failed:', _err);
    } finally {
      setLoading(false);
    }
  };

  const login = async (data: {schoolKeyword: string, username: string, password: string}) => {
    try {
      const response = await apiLogin(data);
      
      if (response.ok && response.user && response.token) {
        // Defensive role handling
        const safeUser = {
          ...response.user,
          role: response.user.role || 'unknown'
        };
        await setToken(response.token);
        await setUser(safeUser);
        setTokenState(response.token);
        setUserState(safeUser);
      } else {
        throw new Error('Login failed');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      throw new Error(message);
    }
  };

  const logout = async () => {
    try {
      await clearAuth();
      setUserState(null);
      setTokenState(null);
    } catch (_err) {
      console.warn('Logout failed:', _err);
    }
  };

  const value: AuthContextType = {
    user,
    token,
    loading,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
