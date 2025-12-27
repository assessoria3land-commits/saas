
import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Mail, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { completeEmailVerification, startEmailVerification } from '@/lib/verification';
import { supabase } from '@/lib/customSupabaseClient';

const VerifyEmail = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // State from navigation or empty defaults
  const [email, setEmail] = useState(state?.email || '');
  const [userId, setUserId] = useState(state?.userId || '');
  const [codeSent, setCodeSent] = useState(state?.codeSent || false);
  
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60); 
  const [error, setError] = useState('');

  // Use a ref to prevent double sending in React Strict Mode or re-renders
  const hasSentInitialCode = useRef(false);

  // Redirect if accessed directly without state
  useEffect(() => {
    if (!state?.email) {
      navigate('/login');
    }
  }, [state, navigate]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  // Initial code handling (Auto-send vs Sent by SignUp)
  useEffect(() => {
    const handleInitialState = async () => {
      if (!email || !userId || hasSentInitialCode.current) return;
      hasSentInitialCode.current = true;

      // If code was already sent by SignUp page (state.codeSent is true), 
      // we DO NOT send another one. We just ensure the timer is running.
      if (codeSent) {
        console.log("Code already sent by previous screen. Skipping auto-send.");
        setTimeLeft(60);
        return;
      }

      // If code was NOT sent (e.g. came from Login page), we auto-send here.
      setResending(true);
      
      try {
        console.log("Auto-sending code to:", email);
        const result = await startEmailVerification(email, userId, 'signup_verification');
        
        if (result.success) {
          setTimeLeft(60);
          toast({
            title: "Código enviado",
            description: `Um código de verificação foi enviado para ${email}`,
            className: "bg-blue-600 border-blue-500 text-white"
          });
        } else {
          // If already sent recently (throttled), just show the timer
          if (result.message?.includes('já enviado')) {
             setTimeLeft(60);
          } else if (result.error && !result.error.includes('Muitas tentativas')) {
             setError(result.error);
          }
        }
      } catch (err) {
        console.error("Failed to auto-send code:", err);
      } finally {
        setResending(false);
      }
    };

    handleInitialState();
  }, [email, userId, codeSent, toast]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    
    const cleanCode = code.trim();

    if (cleanCode.length < 6) {
      setError('O código deve ter 6 dígitos.');
      return;
    }

    setLoading(true);
    try {
      console.log("Verifying code for:", email, "Code:", cleanCode);
      // 1. Verify code against our custom DB table
      const result = await completeEmailVerification(email, cleanCode, 'signup_verification');

      if (!result.success) {
        console.error("Verification failed:", result.message);
        setError(result.message);
        setLoading(false);
        return;
      }

      console.log("Verification success. Updating profile...");

      // 2. Direct Update to Public Profile
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ email_confirmed: true })
        .eq('id', userId);

      if (updateError) {
        console.error("Profile update error:", updateError);
        throw new Error("Erro ao atualizar status do perfil. Tente novamente.");
      }

      // 3. Success! Redirect to dashboard
      toast({
        title: "Email Verificado! 🎉",
        description: "Sua conta foi ativada com sucesso.",
        className: "bg-green-600 border-green-500 text-white"
      });
      
      navigate('/');
      
    } catch (err) {
      console.error("Verification error:", err);
      setError(err.message || "Ocorreu um erro inesperado. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    setError('');
    
    // Force a new send even if codeSent was true initially
    const result = await startEmailVerification(email, userId, 'signup_verification');
    setResending(false);

    if (result.success) {
      setTimeLeft(60);
      toast({
        title: "Código reenviado",
        description: `Um novo código foi enviado para ${email}`,
      });
    } else {
      setError(result.error || "Erro ao reenviar código. Aguarde alguns segundos.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111828] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-500/30">
            <Mail className="w-8 h-8 text-blue-400" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Verifique seu email</h2>
          <p className="mt-2 text-gray-400">
            Enviamos um código de 6 dígitos para <br/>
            <span className="text-white font-medium">{email}</span>
          </p>
        </div>

        <Card className="bg-[#1f2937] border-gray-800 text-white shadow-xl">
          <CardHeader>
            <CardTitle className="text-lg">Código de Verificação</CardTitle>
            <CardDescription className="text-gray-400">
              O código expira em 10 minutos.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleVerify}>
            <CardContent className="space-y-4">
              {error && (
                <Alert variant="destructive" className="bg-red-900/20 border-red-900 text-red-200">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Erro</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="code" className="sr-only">Código</Label>
                <Input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="bg-[#111828] border-gray-700 text-white text-center text-3xl tracking-[1rem] h-16"
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                />
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-400">
                  Não recebeu?{' '}
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resending || timeLeft > 0}
                    className="text-blue-400 hover:text-blue-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {timeLeft > 0 ? `Aguarde ${timeLeft}s` : 'Reenviar código'}
                  </button>
                </p>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button 
                type="submit" 
                disabled={loading || code.length < 6} 
                className="w-full bg-blue-600 hover:bg-blue-500 text-white h-12 text-lg"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verificar e Entrar'}
              </Button>
              
              <Button 
                type="button"
                variant="ghost" 
                onClick={() => navigate('/login')}
                className="w-full text-gray-400 hover:text-white"
              >
                Voltar para Login
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default VerifyEmail;
