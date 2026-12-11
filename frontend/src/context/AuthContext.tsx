import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';
import { Branch, User, UserVoucher } from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  referralCode?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  welcomeVoucher: UserVoucher | null;
  selectedBranch: Branch | null;
  setSelectedBranch: (branch: Branch) => void;
  clearWelcomeVoucher: () => void;
  login: (identifier: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [welcomeVoucher, setWelcomeVoucher] = useState<UserVoucher | null>(null);
  const [selectedBranch, setSelectedBranchState] = useState<Branch | null>(null);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<User>('/auth/me');
      setUser(me);
      if (me.preferredBranch) {
        setSelectedBranchState((prev) => prev ?? me.preferredBranch!);
      }
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Ensure a default branch is loaded even before choosing one
  useEffect(() => {
    if (!selectedBranch) {
      apiFetch<Branch[]>('/branches')
        .then((branches) => {
          if (branches[0]) {
            setSelectedBranchState((prev) => prev ?? branches[0]);
          }
        })
        .catch(() => {});
    }
  }, [selectedBranch]);

  const login = async (identifier: string, password: string) => {
    const data = await apiFetch<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { identifier, password },
      token: null,
    });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user.preferredBranch) {
      setSelectedBranchState(data.user.preferredBranch);
    }
    return data.user;
  };

  const register = async (payload: RegisterPayload) => {
    const data = await apiFetch<{
      token: string;
      user: User;
      welcomeVoucher?: UserVoucher | null;
    }>('/auth/register', {
      method: 'POST',
      body: payload,
      token: null,
    });
    setStoredToken(data.token);
    setUser(data.user);
    if (data.user.preferredBranch) {
      setSelectedBranchState(data.user.preferredBranch);
    }
    setWelcomeVoucher(data.welcomeVoucher ?? null);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setWelcomeVoucher(null);
  };

  const setSelectedBranch = (branch: Branch) => {
    setSelectedBranchState(branch);
    if (getStoredToken()) {
      apiFetch('/profile', {
        method: 'PATCH',
        body: { preferredBranchId: branch.id },
      }).catch(() => {});
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        welcomeVoucher,
        selectedBranch,
        setSelectedBranch,
        clearWelcomeVoucher: () => setWelcomeVoucher(null),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
