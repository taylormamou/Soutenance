import { createContext, useContext, useState, useEffect } from 'react';
import { User } from './types';

const AuthContext = createContext<any>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Charger l'utilisateur depuis AsyncStorage ou Supabase
    const loadUser = async () => {
      // ... logique
      setLoading(false);
    };
    loadUser();
  }, []);

  const login = async (data: any) => { /* ... */ };
  const logout = async () => { /* ... */ };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);