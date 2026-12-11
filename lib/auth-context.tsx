'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { User } from '@supabase/supabase-js';
import type { Database } from './database.types';

type UserProfile = Database['public']['Tables']['users_profile']['Row'];

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, phone?: string, location?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check current session
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        setUser(session.user);
        await fetchProfile(session.user.id);
      }

      setLoading(false);
    };

    checkSession();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        // Keep protected pages waiting until the role profile is loaded.
        setLoading(true);
        setUser(session.user);
        setProfile(null);
        // Defer Supabase queries until after the auth callback releases its lock.
        setTimeout(() => {
          void fetchProfile(session.user.id).finally(() => setLoading(false));
        }, 0);
      } else {
        setUser(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId: string, retries = 0) => {
    try {
      console.log(`📥 Fetching profile for user: ${userId} (attempt ${retries + 1})`);
      
      const { data, error } = await supabase
        .from('users_profile')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        console.error('❌ RLS or fetch error (checking if profile exists):', {
          message: error?.message || 'Empty error object (possible RLS denial)',
          code: error?.code,
          status: (error as any)?.status,
        });
        
        // If profile doesn't exist and we haven't retried, try again after a delay
        if (retries < 3) {
          console.log(`⏳ Retrying profile fetch in 500ms...`);
          await new Promise(resolve => setTimeout(resolve, 500));
          return fetchProfile(userId, retries + 1);
        }
        return;
      }

      if (data) {
        console.log('✅ Profile loaded successfully:', data);
        setProfile(data);
      } else {
        console.log('⚠️ Profile does not exist yet (normal for new users)');
        // Retry if profile hasn't been created yet
        if (retries < 3) {
          console.log(`⏳ Retrying profile fetch in 500ms...`);
          await new Promise(resolve => setTimeout(resolve, 500));
          return fetchProfile(userId, retries + 1);
        }
      }
    } catch (err) {
      console.error('❌ Unexpected error fetching profile:', err);
    }
  };

  const signUp = async (email: string, password: string, fullName: string, phone?: string, location?: string) => {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });

    if (authError) {
      console.error('❌ Auth signup failed:', authError.message);
      throw authError;
    }

    if (authData.user) {
      console.log('✅ Auth user created, now fetching profile (trigger should have created it)...');
      
      // Small delay to ensure trigger has run
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Fetch the profile that was created by the trigger
      const { data: profile, error: profileError } = await supabase
        .from('users_profile')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profileError) {
        console.error('❌ Profile fetch failed:', {
          message: profileError.message,
          code: profileError.code,
          details: profileError.details,
          hint: profileError.hint,
          fullError: profileError
        });
        // Don't throw - profile might still be created
      } else if (profile) {
        console.log('✅ Profile retrieved successfully:', profile);
        // Set the profile in context immediately
        setUser(authData.user);
        setProfile(profile);
      } else {
        console.warn('⚠️ Profile not found, will retry on next auth state change');
        setUser(authData.user);
      }
    }
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      console.error('❌ Sign in failed:', {
        message: error.message,
        code: error.code,
        details: error.details,
        fullError: error
      });
      throw error;
    }
    console.log('✅ Sign in successful');
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('❌ Logout failed:', {
        message: error.message,
        code: error.code,
        fullError: error
      });
      throw error;
    }
    console.log('✅ Successfully signed out from Supabase');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        isAdmin: profile?.is_admin || false,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
