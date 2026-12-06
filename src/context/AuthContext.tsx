import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/quiz';
import { storageService } from '../services/storage';
import { auth, isFirebaseConfigured } from '../services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as fbSignOut, 
  onAuthStateChanged 
} from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loginAsDemo: (role: 'admin' | 'host' | 'player') => void;
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  registerWithEmail: (email: string, pass: string, name: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isFirebaseActive: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => storageService.getCurrentUser());

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          const mappedUser: User = {
            id: fbUser.uid,
            email: fbUser.email || 'user@quizmaster.io',
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Quiz Host',
            role: 'admin',
            photoURL: fbUser.photoURL || undefined,
          };
          setUser(mappedUser);
          storageService.setCurrentUser(mappedUser);
        }
      });
      return () => unsubscribe();
    }
  }, []);

  const loginAsDemo = (role: 'admin' | 'host' | 'player') => {
    const demoUser: User = {
      id: `demo-${role}-${Date.now()}`,
      email: `${role}@quizmaster.io`,
      displayName: role === 'admin' ? 'Admin Alex' : role === 'host' ? 'Host Morgan' : 'Player Riley',
      role,
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${role}`,
    };
    setUser(demoUser);
    storageService.setCurrentUser(demoUser);
  };

  const loginWithEmail = async (email: string, pass: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, pass);
        const mappedUser: User = {
          id: cred.user.uid,
          email: cred.user.email || email,
          displayName: cred.user.displayName || email.split('@')[0],
          role: 'admin',
        };
        setUser(mappedUser);
        storageService.setCurrentUser(mappedUser);
        return { success: true };
      } catch (err: unknown) {
        const error = err as Error;
        return { success: false, error: error.message || 'Login failed' };
      }
    } else {
      // Local demo fallback login
      const localUser: User = {
        id: 'user-' + Date.now(),
        email,
        displayName: email.split('@')[0] || 'Quiz Admin',
        role: 'admin',
      };
      setUser(localUser);
      storageService.setCurrentUser(localUser);
      return { success: true };
    }
  };

  const registerWithEmail = async (email: string, pass: string, name: string) => {
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        const mappedUser: User = {
          id: cred.user.uid,
          email: cred.user.email || email,
          displayName: name || email.split('@')[0],
          role: 'admin',
        };
        setUser(mappedUser);
        storageService.setCurrentUser(mappedUser);
        return { success: true };
      } catch (err: unknown) {
        const error = err as Error;
        return { success: false, error: error.message || 'Registration failed' };
      }
    } else {
      const localUser: User = {
        id: 'user-' + Date.now(),
        email,
        displayName: name || email.split('@')[0],
        role: 'admin',
      };
      setUser(localUser);
      storageService.setCurrentUser(localUser);
      return { success: true };
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await fbSignOut(auth);
      } catch (err) {
        console.error('Firebase sign out error:', err);
      }
    }
    setUser(null);
    storageService.setCurrentUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin' || user?.role === 'host',
        loginAsDemo,
        loginWithEmail,
        registerWithEmail,
        logout,
        isFirebaseActive: isFirebaseConfigured,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
