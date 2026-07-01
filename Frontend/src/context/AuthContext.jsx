import { createContext, useContext, useMemo, useState } from 'react';

const AUTH_STORAGE_KEY = 'futurekawa_auth';
const TEST_USER = {
  email: 'admin@futurekawa.com',
  password: 'admin123',
  name: 'Admin'
};

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const storedValue = localStorage.getItem(AUTH_STORAGE_KEY);
    return storedValue ? JSON.parse(storedValue) : null;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const login = ({ email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail !== TEST_USER.email || password !== TEST_USER.password) {
      return { success: false, message: 'Email ou mot de passe incorrect.' };
    }

    const authenticatedUser = { email: TEST_USER.email, name: TEST_USER.name };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
    return { success: true };
  };

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      logout
    }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth doit être utilisé dans AuthProvider.');
  }

  return context;
}
