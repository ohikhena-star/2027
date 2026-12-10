import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { dataClient, type SignInInput, type SignUpInput, type UpdateProfileInput } from '@/services/dataClient';
import type { UserProfile, UserSession } from '@/types/domain';

interface AuthContextValue {
  session: UserSession | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (input: SignInInput) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<UserProfile>;
  applyStarterTemplate: () => Promise<UserProfile>;
  startBlankWorkspace: () => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Manages authentication session and user profile lifecycle across local and Supabase adapters.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<UserSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    setLoading(true);
    try {
      const currentSession = await dataClient.getSession();
      setSession(currentSession);
      if (currentSession) {
        const userProfile = await dataClient.getProfile(currentSession.id);
        setProfile(userProfile);
      } else {
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const signIn = useCallback(
    async (input: SignInInput) => {
      const nextSession = await dataClient.signIn(input);
      const userProfile = await dataClient.getProfile(nextSession.id);
      queryClient.clear();
      setSession(nextSession);
      setProfile(userProfile);
    },
    [queryClient],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const nextSession = await dataClient.signUp(input);
      const userProfile = await dataClient.getProfile(nextSession.id);
      queryClient.clear();
      setSession(nextSession);
      setProfile(userProfile);
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await dataClient.signOut();
    queryClient.clear();
    setSession(null);
    setProfile(null);
  }, [queryClient]);

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!session) throw new Error('Not authenticated.');
      const updated = await dataClient.updateProfile(session.id, input);
      setProfile(updated);
      if (input.displayName) {
        setSession((prev) => (prev ? { ...prev, displayName: input.displayName! } : prev));
      }
      return updated;
    },
    [session],
  );

  const applyStarterTemplate = useCallback(async () => {
    if (!session) throw new Error('Not authenticated.');
    const updated = await dataClient.applyStarterTemplate(session.id);
    setProfile(updated);
    await queryClient.invalidateQueries();
    return updated;
  }, [session, queryClient]);

  const startBlankWorkspace = useCallback(async () => {
    if (!session) throw new Error('Not authenticated.');
    const updated = await dataClient.startBlankWorkspace(session.id);
    setProfile(updated);
    await queryClient.invalidateQueries();
    return updated;
  }, [session, queryClient]);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
        updateProfile,
        applyStarterTemplate,
        startBlankWorkspace,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
