import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios.js';
import { getMe, login as loginRequest, signup as signupRequest } from '../hooks/userapihooks.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  // A 401 while holding a token means the session expired: log the user out.
  useEffect(() => {
    const interceptorId = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && localStorage.getItem('token')) logout();
        return Promise.reject(error);
      }
    );
    return () => api.interceptors.response.eject(interceptorId);
  }, []);

  // Restore the session on refresh.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const restoreSession = async () => {
      try {
        setUser(await getMe());
      } catch {
        // A 401 logs out above. A network error keeps the token for the next load.
      }
      setLoading(false);
    };
    restoreSession();
  }, []);

  // Login and signup both answer { token, user }: save the token, remember the user.
  const authenticate = async (request, payload) => {
    const { token, user: nextUser } = await request(payload);
    localStorage.setItem('token', token);
    setUser(nextUser);
    return nextUser;
  };

  const value = {
    user,
    loading,
    isAdmin: user?.role === 'admin',
    login: (payload) => authenticate(loginRequest, payload),
    signup: (payload) => authenticate(signupRequest, payload),
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
