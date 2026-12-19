'use client';

import { createContext, useContext, useState, useCallback } from 'react';

export interface AuthUser {
  id: string;
  name?: string;
  email?: string;
  image?: string;
}

/** Mutable profile fields that can be updated at runtime. */
export interface ProfileUpdate {
  name?: string;
  image?: string;
}

interface ProfileContextValue {
  /** Current profile overrides (name/image updated from profile page). */
  profile: ProfileUpdate;
  /** Push profile changes so sidebar + other consumers update instantly. */
  updateProfile: (patch: ProfileUpdate) => void;
}

const AuthContext = createContext<AuthUser | null>(null);
const ProfileContext = createContext<ProfileContextValue>({
  profile: {},
  updateProfile: () => {},
});

export function AuthProvider({
  user,
  children,
}: {
  user: AuthUser | null;
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<ProfileUpdate>({});

  const updateProfile = useCallback((patch: ProfileUpdate) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <AuthContext.Provider value={user}>
      <ProfileContext.Provider value={{ profile, updateProfile }}>
        {children}
      </ProfileContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthUser | null {
  return useContext(AuthContext);
}

/** Returns merged auth + profile overrides, plus updateProfile. */
export function useProfile() {
  const user = useContext(AuthContext);
  const { profile, updateProfile } = useContext(ProfileContext);

  const merged: AuthUser | null = user
    ? {
        ...user,
        name: profile.name ?? user.name,
        image: profile.image ?? user.image,
      }
    : null;

  return { user: merged, updateProfile };
}
