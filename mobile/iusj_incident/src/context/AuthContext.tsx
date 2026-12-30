import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { fetchMe, login as apiLogin, logout as apiLogout } from '@/api/auth';
import { getToken, setUnauthorizedHandler } from '@/api/client';
import { fetchMyIncidents } from '@/api/incidents'; // Import de la fonction de chargement
import { User } from '@/types/user';

type AuthState = {
  user: User | null;
  loading: boolean;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // FIX : parenthèse fermante ajoutée ici
    setUnauthorizedHandler(() => setUser(null));
    
    (async () => {
      try {
        if (await getToken()) setUser(await fetchMe());
        
        // Chargement des incidents
        const incidents = await fetchMyIncidents();
        // On étend l'utilisateur avec le champ incidents (cast en User pour éviter les erreurs de type)
        setUser((prev) => ({ ...prev, incidents } as User));
      } catch (e) { // FIX : 'e' défini ici
        setUser(null);
        console.warn('Impossible de charger les incidents au démarrage :', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = async (login: string, password: string) => {
    setUser(await apiLogin(login, password));
  };

  const signOut = async () => {
    await apiLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return ctx;
}