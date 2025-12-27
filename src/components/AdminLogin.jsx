import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Shield, Lock, Loader2, AlertCircle, ShieldAlert } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { isAdmin as checkIsAdmin } from '@/lib/admin';

const MAX_ATTEMPTS = 3; // Stricter for admins
const LOCKOUT_DURATION = 30 * 60 * 1000; // 30 minutes for admins

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loginError, setLoginError] = useState(null);
  
  // Admin Specific Rate Limiting
  const [failedAttempts, setFailedAttempts] = useState(() => {
    return parseInt(localStorage.getItem('admin_login_attempts') || '0');
  });
  const [lockoutUntil, setLockoutUntil] = useState(() => {
    return localStorage.getItem('admin_login_lockout_until');
  });
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const checkLockout = () => {
      if (lockoutUntil) {
        const remaining = parseInt(lockoutUntil) - Date.now();
        if (remaining > 0) {
          setTimeLeft(Math.ceil(remaining / 1000));
        } else {
          localStorage.removeItem('admin_login_lockout_until');
          localStorage.setItem('admin_login_attempts', '0');
          setLockoutUntil(null);
          setFailedAttempts(0);
          setTimeLeft(0);
        }
      }
    };

    checkLockout();
    const timer = setInterval(checkLockout, 1000);
    return () => clearInterval(timer);
  }, [lockoutUntil]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (lockoutUntil) return;

    setLoading(true);
    setLoginError(null);

    try {
      const { data, error } = await signIn(email, password);

      if (error) throw error;

      // CRITICAL: Check Admin Status IMMEDIATELY
      // We check the user object returned from signIn directly
      const user = data.user;
      const isAdminUser = checkIsAdmin(user);

      if (!isAdminUser) {
        // If not admin, sign them out immediately and throw error
        await signOut();
        throw new Error("Unauthorized: Access denied.");
      }
      
      // Success
      localStorage.setItem('admin_login_attempts', '0');
      setFailedAttempts(0);

      toast({
        title: "Acesso Administrativo Concedido",
        description: "Bem-vindo ao painel de controle.",
        className: "bg-purple-900 border-purple-700 text-white"
      });
      navigate('/admin');

    } catch (error) {
      console.error("Admin Login error:", error);
      
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      localStorage.setItem('admin_login_attempts', newAttempts.toString());

      if (newAttempts >= MAX_ATTEMPTS) {
        const lockoutTime = Date.now() + LOCKOUT_DURATION;
        localStorage.setItem('admin_login_lockout_until', lockoutTime.toString());
        setLockoutUntil(lockoutTime.toString());
        setLoginError(`Muitas tentativas. Acesso bloqueado por 30 minutos.`);
      } else {
        setLoginError(`Credenciais inválidas. (Tentativa ${newAttempts}/${MAX_ATTEMPTS})`);
      }
      
      // Force logout if session was created but invalid
      await signOut();
    } finally {
      setLoading(false);
    }
  };

  const isLocked = !!lockoutUntil && timeLeft > 0;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0f1c] px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center border border-red-900/50 mx-auto mb-6">
            <Shield className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-red-100 tracking-tight uppercase letter-spacing-2">Restricted Area</h2>
          <p className="mt-2 text-sm text-gray-500">
            Authorized Personnel Only
          </p>
        </div>

        <div className="bg-[#111828] p-8 rounded-xl border border-red-900/30 shadow-2xl shadow-red-900/10">
          
          {isLocked ? (
             <Alert variant="destructive" className="mb-6 bg-red-950 border-red-900 text-red-200">
               <ShieldAlert className="h-4 w-4" />
               <AlertTitle>Security Lockout</AlertTitle>
               <AlertDescription>
                 System locked due to suspicious activity. Try again in <strong>{Math.floor(timeLeft / 60)}m {timeLeft % 60}s</strong>.
               </AlertDescription>
             </Alert>
          ) : loginError && (
             <Alert variant="destructive" className="mb-6 bg-red-950 border-red-900 text-red-200">
               <AlertCircle className="h-4 w-4" />
               <AlertTitle>Access Denied</AlertTitle>
               <AlertDescription>{loginError}</AlertDescription>
             </Alert>
          )}

          <form className="space-y-6" onSubmit={handleAdminLogin}>
            <div>
              <label htmlFor="email" className="block text-xs font-mono text-gray-500 mb-2 uppercase">
                Administrator ID
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  disabled={isLocked || loading}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-3 border border-gray-800 rounded-md bg-[#0a0f1c] text-gray-300 placeholder-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 transition-all sm:text-sm font-mono"
                  placeholder="admin@system.internal"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" class="block text-xs font-mono text-gray-500 mb-2 uppercase">
                Secure Key
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-gray-700" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  disabled={isLocked || loading}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full px-3 py-3 border border-gray-800 rounded-md bg-[#0a0f1c] text-gray-300 placeholder-gray-700 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 transition-all sm:text-sm font-mono"
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || isLocked}
              className="w-full bg-red-900/80 hover:bg-red-900 text-white border border-red-800 py-6 font-mono tracking-widest uppercase text-xs"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                "Authenticate"
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;