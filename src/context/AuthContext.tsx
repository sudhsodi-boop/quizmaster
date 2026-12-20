import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '../types/quiz';
import { storageService } from '../services/storage';
import { auth, isFirebaseConfigured } from '../services/firebase';
import { accountService, ServerAccount, AuthSessionInfo } from '../services/accountService';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loginAsDemo: (role: 'admin' | 'host' | 'player') => void;
  loginWithEmail: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  registerWithEmail: (
    email: string,
    pass: string,
    name: string,
    invitationToken?: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isFirebaseActive: boolean;
  /** True when the QuizMaster API (accounts/drafts/reports) is reachable. */
  serverAuthAvailable: boolean;
  /** True when at least one server account exists (registration becomes invite-only). */
  hasServerAccounts: boolean;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  listSessions: () => Promise<AuthSessionInfo[]>;
  revokeSession: (id: string) => Promise<void>;
  createRecoveryCode: () => Promise<string | null>;
  refreshServerStatus: () => Promise<void>;
  /** Remember me token expiration (days). Default 30. */
  rememberMeDays: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapAccount(account: ServerAccount): User {
  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    role: account.role,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => storageService.getCurrentUser());
  const [serverAuthAvailable, setServerAuthAvailable] = useState(false);
  const [hasServerAccounts, setHasServerAccounts] = useState(false);

  const refreshServerStatus = useCallback(async () => {
    const status = await accountService.status();
    setServerAuthAvailable(!status.offline);
    setHasServerAccounts(status.hasAccounts);
  }, []);

  useEffect(() => {
    refreshServerStatus();
    // Restore a cookie-backed server session if one exists.
    accountService.me().then((me) => {
      if (me?.account) {
        const mapped = mapAccount(me.account);
        setUser(mapped);
        storageService.setCurrentUser(mapped);
      }
    });
  }, [refreshServerStatus]);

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
    }

    // Server-backed accounts
    const result = await accountService.login(email, pass);
    if (result.success && result.account) {
      const mapped = mapAccount(result.account);
      setUser(mapped);
      storageService.setCurrentUser(mapped);
      setHasServerAccounts(true);
      setServerAuthAvailable(true);
      return { success: true };
    }
    if (result.offline || !hasServerAccounts) {
      // Local demo fallback (static hosting, or no accounts created yet)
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
    return { success: false, error: result.error || 'Sign-in failed' };
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured || !auth) {
      const result = await accountService.login('', '');
      if (result.success && result.account) {
        const mapped = mapAccount(result.account);
        setUser(mapped);
        storageService.setCurrentUser(mapped);
        setHasServerAccounts(true);
        setServerAuthAvailable(true);
        return { success: true };
      }
      return { success: false, error: 'Google sign-in requires Firebase configuration or server auth.' };
    }

    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const cred = result.user;
      const mappedUser: User = {
        id: cred.uid,
        email: cred.email || 'user@quizmaster.io',
        displayName: cred.displayName || cred.email?.split('@')[0] || 'Quiz Host',
        role: 'admin',
        photoURL: cred.photoURL || undefined,
      };
      setUser(mappedUser);
      storageService.setCurrentUser(mappedUser);
      setHasServerAccounts(true);
      setServerAuthAvailable(true);
      return { success: true };
    } catch (err: unknown) {
      const error = err as Error;
      return { success: false, error: error.message || 'Google sign-in failed' };
    }
  };

  const registerWithEmail = async (email: string, pass: string, name: string, invitationToken?: string) => {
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
    }

    const result = await accountService.register(email, pass, name, invitationToken);
    if (result.success && result.account) {
      const mapped = mapAccount(result.account);
      setUser(mapped);
      storageService.setCurrentUser(mapped);
      setHasServerAccounts(true);
      setServerAuthAvailable(true);
      return { success: true };
    }
    if (result.offline) {
      // No API available: keep the old local-only behaviour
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
    return { success: false, error: result.error || 'Registration failed' };
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await fbSignOut(auth);
      } catch (err) {
        console.error('Firebase sign out error:', err);
      }
    }
    await accountService.logout();
    setUser(null);
    storageService.setCurrentUser(null);
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const result = await accountService.changePassword(currentPassword, newPassword);
    return { success: result.success, error: result.error };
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
        loginWithGoogle,
        logout,
        isFirebaseActive: isFirebaseConfigured,
        serverAuthAvailable,
        hasServerAccounts,
        changePassword,
        listSessions: () => accountService.listSessions(),
        revokeSession: (id: string) => accountService.revokeSession(id),
        createRecoveryCode: () => accountService.createRecoveryCode(),
        refreshServerStatus,
        rememberMeDays: 30,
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
