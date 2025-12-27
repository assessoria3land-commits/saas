
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Lock, Mail, Loader2, Home, AlertCircle, ShieldAlert } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { isAdmin as checkIsAdmin } from '@/lib/admin';

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
const SUPER_ADMIN_EMAIL = 'arthurtkgamers@gmail.com';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signIn, signOut, user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loginError, setLoginError] = useState(null);
  
  // Rate Limiting State
  const [failedAttempts, setFailedAttempts] = useState(() => {
    return parseInt(localStorage.getItem('login_attempts') || '0');
  });
  const [lockoutUntil, setLockoutUntil] = useState(() => {
    return localStorage.getItem('login_lockout_until');
  });
  const [timeLeft, setTimeLeft] = useState(0);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      if (checkIsAdmin(user)) {
         // If it's the super admin, send to admin dashboard
         // If it's a regular admin who somehow got here while logged in, also send to admin dashboard
         navigate('/admin');
      } else {
         // Regular users go to user dashboard
         navigate('/');
      }
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    // Check lockout on mount and interval
    const checkLockout = () => {
      if (lockoutUntil) {
        const remaining = parseInt(lockoutUntil) - Date.now();
        if (remaining > 0) {
          setTimeLeft(Math.ceil(remaining / 1000));
        } else {
          // Lockout expired
          localStorage.removeItem('login_lockout_until');
          localStorage.setItem('login_attempts', '0');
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

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (lockoutUntil) return;

    setIsSubmitting(true);
    setLoginError(null);

    try {
      // 1. Attempt Sign In
      const { data, error } = await signIn(email, password);

      if (error) throw error;
      if (!data.user) throw new Error("Erro desconhecido ao autenticar.");

      const isUserAdmin = checkIsAdmin(data.user);
      const isSuperAdmin = data.user.email === SUPER_ADMIN_EMAIL;

      // 2. ACCESS CONTROL LOGIC
      // Goal: 
      // - Regular Users: ALLOWED -> Redirect to /
      // - Super Admin (arthurtkgamers@gmail.com): ALLOWED -> Redirect to /admin
      // - Other Admins: BLOCKED -> Sign out & Error
      
      if (isUserAdmin && !isSuperAdmin) {
          // It is an admin, but NOT the super admin. Block them from this public login.
          await signOut();
          throw new Error("Acesso restrito. Administradores devem usar o portal exclusivo.");
      }

      // 3. Success - Reset attempts
      localStorage.setItem('login_attempts', '0');
      setFailedAttempts(0);

      // 4. Check email verification
      const { data: profile } = await supabase
        .from('profiles')
        .select('email_confirmed')
        .eq('id', data.user.id)
        .single();

      if (profile && profile.email_confirmed === false) {
          navigate('/verify-email', { state: { email: email, userId: data.user.id } });
          toast({
            title: "Email não verificado",
            description: "Por favor, verifique seu email para continuar.",
            variant: "destructive"
          });
          return;
      }

      toast({
        title: "Bem-vindo de volta! 👋",
        description: "Login realizado com sucesso.",
        className: "bg-green-600 border-green-500 text-white"
      });
      
      // Navigation is handled by the useEffect above or we can force it here
      if (isSuperAdmin) {
        navigate('/admin');
      } else {
        navigate('/');
      }

    } catch (error) {
      console.error("Login error:", error);
      
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      localStorage.setItem('login_attempts', newAttempts.toString());

      if (newAttempts >= MAX_ATTEMPTS) {
        const lockoutTime = Date.now() + LOCKOUT_DURATION;
        localStorage.setItem('login_lockout_until', lockoutTime.toString());
        setLockoutUntil(lockoutTime.toString());
        setLoginError(`Muitas tentativas falhas. Conta bloqueada por 15 minutos.`);
      } else {
        let errorMsg = "Email ou senha incorretos.";
        
        // Use the specific restriction message if that was the error
        if (error.message && (error.message.includes("Acesso restrito") || error.message.includes("portal exclusivo"))) {
             errorMsg = error.message;
        } else if (error.message?.includes("Email not confirmed")) {
           errorMsg = "Email não confirmado pelo sistema. Verifique sua caixa de entrada.";
        }
        
        setLoginError(`${errorMsg}`);
        
        toast({
          variant: "destructive",
          title: "Acesso Negado",
          description: errorMsg,
        });
      }
      
      // Force signOut to be safe if a session was created but rejected by logic
      if (error.message && error.message.includes("Acesso restrito")) {
          await signOut();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLocked = !!lockoutUntil && timeLeft > 0;

  if (loading) {
    return <div className="min-h-screen bg-[#111828] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
    </div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111828] px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/50 mx-auto mb-6">
            <img src="https://horizons-cdn.hostinger.com/7a82fea1-1611-461c-8c06-3a7a7298a593/f8a707aac52e51243b6be5ea07b0a2c1.png" alt="GPT Logo" className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Bem-vindo de volta</h2>
          <p className="mt-2 text-sm text-gray-400">
            Acesse sua conta para continuar criando
          </p>
        </div>

        <div className="bg-[#1f2937] p-8 rounded-xl border border-gray-800 shadow-xl">
          
          {isLocked ? (
             <Alert variant="destructive" className="mb-6 bg-red-900/20 border-red-900 text-red-200 animate-in fade-in zoom-in duration-300">
               <ShieldAlert className="h-4 w-4" />
               <AlertTitle>Bloqueio de Segurança</AlertTitle>
               <AlertDescription>
                 Muitas tentativas de login falhas. Por segurança, aguarde <strong>{Math.floor(timeLeft / 60)}m {timeLeft % 60}s</strong> para tentar novamente.
               </AlertDescription>
             </Alert>
          ) : loginError && (
             <Alert variant="destructive" className="mb-6 bg-red-900/20 border-red-900 text-red-200">
               <AlertCircle className="h-4 w-4" />
               <AlertTitle>Erro</AlertTitle>
               <AlertDescription>{loginError}</AlertDescription>
             </Alert>
          )}

          <form className="space-y-6" onSubmit={handleLogin}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  disabled={isLocked || isSubmitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="seu@email.com"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" class="block text-sm font-medium text-gray-300">
                  Senha
                </label>
                <Link to="/forgot-password" class="text-sm font-medium text-blue-500 hover:text-blue-400">
                  Esqueceu a senha?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  disabled={isLocked || isSubmitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || isLocked}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-6 shadow-lg shadow-blue-900/20 disabled:bg-gray-600"
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : isLocked ? (
                "Bloqueado Temporariamente"
              ) : (
                "Entrar"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-gray-400">Não tem uma conta? </span>
            <Link to="/signup" className="font-medium text-blue-500 hover:text-blue-400">
              Cadastre-se grátis
            </Link>
          </div>
          <div className="mt-6 text-center">
            <Button
              variant="outline"
              onClick={() => navigate('/')}
              className="text-gray-300 hover:text-white border-gray-700 hover:bg-gray-700"
            >
              <Home className="mr-2 h-4 w-4" />
              Voltar para Página Inicial
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
