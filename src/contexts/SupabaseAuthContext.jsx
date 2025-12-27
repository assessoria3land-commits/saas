
import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { isAdmin as checkIsAdmin } from '@/lib/admin';

const AuthContext = createContext(undefined);

const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes in milliseconds

export const AuthProvider = ({ children }) => {
  const { toast } = useToast();
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  // Helper to safely update local state
  const updateLocalState = useCallback((session) => {
    setSession(session);
    setUser(session?.user ?? null);
  }, []);

  // AGGRESSIVE CLEANUP: Manually removes tokens to break "refresh_token_not_found" loops
  const clearSessionData = useCallback(async (reason = 'logout') => {
    console.log(`Clearing session data (${reason})...`);
    
    // 1. Clear Context State
    updateLocalState(null);
    
    // 2. Clear App-Specific Storage
    localStorage.removeItem('medcontent_anon_credits');
    localStorage.removeItem('medcontent_pending_sub_verification');

    // 3. CRITICAL: Manually clear Supabase tokens from localStorage
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
        localStorage.removeItem(key);
      }
    });

    // 4. Ensure Supabase client knows we are signed out
    try {
        await supabase.auth.signOut();
    } catch (error) {
        console.warn("Error during forced signout:", error);
    }
  }, [updateLocalState]);

  // --- Session Expiration Logic ---
  useEffect(() => {
    if (!user) return;

    let timeoutId;
    
    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleInactivity();
      }, INACTIVITY_TIMEOUT);
    };

    const handleInactivity = async () => {
      await clearSessionData('inactivity');
      toast({
        title: "Sessão Expirada",
        description: "Você foi desconectado devido à inatividade.",
        variant: "destructive"
      });
    };

    // Events to monitor
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'mousemove'];
    
    // Throttle the event listener to avoid performance issues
    let lastActivity = Date.now();
    const handleActivity = () => {
        const now = Date.now();
        if (now - lastActivity > 1000) { // Only reset once per second max
            resetTimer();
            lastActivity = now;
        }
    };

    events.forEach(event => document.addEventListener(event, handleActivity));
    resetTimer(); // Start timer

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      events.forEach(event => document.removeEventListener(event, handleActivity));
    };
  }, [user, clearSessionData, toast]);
  // -------------------------------

  // Helper to trigger credit expiration check
  const checkCreditsExpiration = async (userId) => {
    if (!userId) return;
    try {
      await supabase.rpc('check_and_cleanup_user_credits', { user_id_input: userId });
    } catch (err) {
      console.error("Failed to check credit expiration:", err);
    }
  };

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        // Attempt to get the session from local storage (auto-refreshes if needed)
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.warn("Error getting initial session:", error.message);
          
          // Identify fatal token errors that require a full reset
          const isRefreshTokenError = 
             error.message && (
             error.message.includes('refresh_token_not_found') || 
             error.message.includes('Invalid Refresh Token') ||
             error.message.includes('not found') ||
             error.message.includes('JWT expired')
          );

          if (isRefreshTokenError) {
             console.warn("Stale or invalid refresh token detected. Clearing session.");
             await clearSessionData('init_error');
          }
          
          if (mounted) {
            updateLocalState(null);
            setLoading(false);
          }
          return;
        }

        if (mounted) {
          if (initialSession) {
             updateLocalState(initialSession);
             if (initialSession.user?.id) {
               checkCreditsExpiration(initialSession.user.id);
             }
          } else {
             updateLocalState(null);
          }
          setLoading(false);
        }
      } catch (err) {
        console.error("Unexpected error during auth initialization:", err);
        if (mounted) {
          await clearSessionData('init_exception');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        if (event === 'SIGNED_OUT') {
          if (mounted) {
            updateLocalState(null);
            setLoading(false);
            Object.keys(localStorage).forEach((key) => {
                if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
                    localStorage.removeItem(key);
                }
            });
          }
        } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
           if (mounted) {
            updateLocalState(currentSession);
            setLoading(false);
            if (currentSession?.user?.id) {
              checkCreditsExpiration(currentSession.user.id);
            }
          }
        } else if (event === 'USER_UPDATED') {
          if (mounted) {
             updateLocalState(currentSession);
          }
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [updateLocalState, clearSessionData]);

  const signUp = useCallback(async (email, password, options) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options,
      });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error("Sign up error:", error);
      return { data: null, error };
    }
  }, []);

  const signIn = useCallback(async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      if (error.message !== 'Invalid login credentials') {
         console.warn("Sign in failed:", error.message);
      }
      return { data: null, error };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await clearSessionData('user_logout');
      setLoading(false);
    } catch (err) {
      console.warn("Logout exception:", err);
    }
    return { error: null };
  }, [clearSessionData]);

  const value = useMemo(() => ({
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    isAdmin: checkIsAdmin(user)
  }), [user, session, loading, signUp, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
