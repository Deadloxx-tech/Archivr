import { useState, useEffect, useCallback } from 'react';
import { authService } from '../services/services';
import { AuthContext } from './authContextDef';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [currentWorkspace, setCurrentWorkspace] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Only start in loading state if we have a token to validate
  const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('accessToken');
  const [loading, setLoading] = useState(hasToken);

  // Validate existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    authService
      .getMe()
      .then(({ data }) => {
        setUser(data.data.user);
        setWorkspaces(data.data.workspaces || []);
        setCurrentWorkspace(data.data.workspaces?.[0] || null);
        setIsAuthenticated(true);
      })
      .catch(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authService.login({ email, password });
    const { user: userData, workspaces: ws, accessToken, refreshToken } = data.data;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    setUser(userData);
    setWorkspaces(ws || []);
    setCurrentWorkspace(ws?.[0] || null);
    setIsAuthenticated(true);
    return userData;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const { data } = await authService.register({ name, email, password });
    const { user: userData, workspace, accessToken, refreshToken } = data.data;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    setUser(userData);
    setWorkspaces(workspace ? [workspace] : []);
    setCurrentWorkspace(workspace || null);
    setIsAuthenticated(true);
    return userData;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore logout API errors
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
    setWorkspaces([]);
    setCurrentWorkspace(null);
    setIsAuthenticated(false);
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const { data } = await authService.updateMe(updates);
    setUser(data.data.user);
    return data.data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        workspaces,
        currentWorkspace,
        setCurrentWorkspace,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
);
};
