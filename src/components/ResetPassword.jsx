
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, Loader2, CheckCircle, ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/SupabaseAuthContext';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth(); // If came from SMS or Magic Link, user is populated

  // State from manual email verification flow
  const { email, code, verified } = location.state || {};

  const handleReset = async (e) => {
    e.preventDefault();

    if (password.length < 6) {
      toast({ variant: "destructive", description: "A senha deve ter pelo menos 6 caracteres." });
      return;
    }

    if (password !== confirmPassword) {
      toast({ variant: "destructive", description: "As senhas não coincidem." });
      return;
    }

    setLoading(true);

    try {
      if (user) {
        // SCENARIO 1: Authenticated User (e.g. via SMS OTP or Magic Link)
        const { error } = await supabase.auth.updateUser({ password: password });
        if (error) throw error;
        
      } else if (email && code && verified) {
        // SCENARIO 2: Unauthenticated but Verified via Custom Flow
        // Normalize email to ensure it matches Auth record exactly
        const normalizedEmail = email.trim().toLowerCase();

        const { data, error } = await supabase.functions.invoke('reset-password', {
          body: {
            email: normalizedEmail,
            code,
            new_password: password,
            type: 'password_reset' // Explicitly send type
          }
        });

        if (error) throw error;
        if (data && !data.success) throw new Error(data.message || "Erro ao redefinir senha.");

      } else {
         throw new Error("Sessão inválida. Por favor, solicite o código novamente.");
      }

      toast({
        title: "Senha alterada! 🎉",
        description: "Você já pode fazer login com sua nova senha.",
        className: "bg-green-600 border-green-500 text-white"
      });

      // Clear any session if needed and go to login
      await supabase.auth.signOut();
      navigate('/login');

    } catch (error) {
      console.error("Reset password error:", error);
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Falha ao redefinir a senha."
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111828] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-600/20 rounded-xl flex items-center justify-center mx-auto mb-4 border border-blue-500/30">
            <Lock className="w-8 h-8 text-blue-500" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Nova Senha</h2>
          <p className="mt-2 text-sm text-gray-400">
            Crie uma senha forte para sua conta.
          </p>
        </div>

        <Card className="bg-[#1f2937] border-gray-800 text-white shadow-xl">
          <CardHeader>
            <CardTitle>Redefinir Senha</CardTitle>
            <CardDescription className="text-gray-400">
              Digite sua nova senha abaixo.
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleReset} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Nova Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 bg-[#111828] border-gray-700 text-white"
                    placeholder="******"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Senha</Label>
                <div className="relative">
                  <CheckCircle className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-9 bg-[#111828] border-gray-700 text-white"
                    placeholder="******"
                    required
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                disabled={loading} 
                className="w-full py-6 bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-900/20 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Alterar Senha"
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/login')}
                className="w-full text-gray-400 hover:text-white hover:bg-white/5"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Cancelar
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ResetPassword;
