import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { supabase } from '@/utils/supabase';
import { Session, User } from '@supabase/supabase-js';

export interface UserProfileData {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profileData, setProfileData] = useState<UserProfileData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);

  useEffect(() => {
    console.log('[Auth] Initializing auth state...');
    void supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      console.log('[Auth] Got session:', currentSession ? 'yes' : 'no');
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setIsLoading(false);
      setIsInitialized(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      console.log('[Auth] Auth state changed:', _event);
      setSession(newSession);
      setUser(newSession?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      console.log('[Auth] Fetching profile for user:', user.id);
      supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
        .then(({ data, error }) => {
          if (error) {
            console.log('[Auth] Profile fetch error:', error.message);
          } else {
            console.log('[Auth] Profile loaded:', data?.username);
            setProfileData(data as UserProfileData);
          }
        });
    } else {
      setProfileData(null);
    }
  }, [user]);

  const signUpMutation = useMutation({
    mutationFn: async (params: {
      email: string;
      password: string;
      username: string;
      firstName: string;
      lastName: string;
    }) => {
      console.log('[Auth] Signing up:', params.email);

      const { data: existingUser } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', params.username)
        .maybeSingle();

      if (existingUser) {
        throw new Error('Gebruikersnaam is al in gebruik');
      }

      const { data, error } = await supabase.auth.signUp({
        email: params.email,
        password: params.password,
        options: {
          data: {
            username: params.username,
            first_name: params.firstName,
            last_name: params.lastName,
          },
        },
      });

      if (error) throw error;
      if (!data.user) throw new Error('Registratie mislukt');

      console.log('[Auth] Sign up successful, creating profile...');

      const { error: profileError } = await supabase.from('profiles').upsert({
        id: data.user.id,
        username: params.username,
        first_name: params.firstName,
        last_name: params.lastName,
        email: params.email,
      });

      if (profileError) {
        console.log('[Auth] Profile creation error:', profileError.message);
        throw profileError;
      }

      return data;
    },
  });

  const signInMutation = useMutation({
    mutationFn: async (params: { email: string; password: string }) => {
      console.log('[Auth] Signing in:', params.email);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: params.email,
        password: params.password,
      });
      if (error) throw error;
      return data;
    },
  });

  const signOutMutation = useMutation({
    mutationFn: async () => {
      console.log('[Auth] Signing out...');
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setProfileData(null);
      queryClient.clear();
    },
  });

  const signUp = useCallback(
    (email: string, password: string, username: string, firstName: string, lastName: string) => {
      return signUpMutation.mutateAsync({ email, password, username, firstName, lastName });
    },
    [signUpMutation]
  );

  const signIn = useCallback(
    (email: string, password: string) => {
      return signInMutation.mutateAsync({ email, password });
    },
    [signInMutation]
  );

  const signOut = useCallback(() => {
    return signOutMutation.mutateAsync();
  }, [signOutMutation]);

  return useMemo(
    () => ({
      session,
      user,
      profileData,
      isLoading,
      isInitialized,
      isAuthenticated: !!session,
      signUp,
      signIn,
      signOut,
      signUpLoading: signUpMutation.isPending,
      signInLoading: signInMutation.isPending,
      signOutLoading: signOutMutation.isPending,
    }),
    [
      session, user, profileData, isLoading, isInitialized,
      signUp, signIn, signOut,
      signUpMutation.isPending, signInMutation.isPending, signOutMutation.isPending,
    ]
  );
});
