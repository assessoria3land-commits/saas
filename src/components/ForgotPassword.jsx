
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { KeyRound, Loader2, ArrowLeft, Smartphone, Mail, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { startEmailVerification, checkVerificationCode } from '@/lib/verification';

const ForgotPassword = () => {
  const [method, setMethod] = useState('email'); // 'email' or 'sms'
  const [step, setStep] = useState('request'); // 'request' or 'verify'
  
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Handle cooldown timer
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    
    // Validation
    if (method === 'email' && !email) {
      toast({ variant: "destructive", title: "Email inválido", description: "Por favor, digite seu email." });
      return;
    }

    const cleanPhone = phone.trim().replace(/\s/g, '');
    if (method === 'sms' && !cleanPhone) {
      toast({ variant: "destructive", title: "Telefone inválido", description: "Por favor, digite seu telefone." });
      return;
    }

    if (cooldown > 0) {
      toast({
        title: "Aguarde um momento",
        description: `Você poderá solicitar um novo código em ${cooldown} segundos.`,
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      if (method === 'email') {
        // Custom SendGrid Email Flow
        const result = await startEmailVerification(email.trim(), null, 'password_reset');
        
        if (!result.success) {
           throw new Error(result.error || result.message || "Falha ao enviar email.");
        }

        toast({
          title: "Código enviado! 📧",
          description: "Verifique seu email para o código de 6 dígitos.",
          className: "bg-blue-600 border-blue-500 text-white"
        });
        
        setStep('verify');

      } else {
        // SMS Flow (Supabase OTP)
        let formattedPhone = cleanPhone;
        if (!formattedPhone.startsWith('+')) {
            if (formattedPhone.length > 11 && formattedPhone.startsWith('55')) {
               formattedPhone = '+' + formattedPhone;
            } else {
               formattedPhone = '+55' + formattedPhone;
            }
        }

        const { error } = await supabase.auth.signInWithOtp({
          phone: formattedPhone,
          options: { shouldCreateUser: false }
        });

        if (error) {
           if (error.status === 429) setCooldown(60);
           throw error;
        }

        toast({
          title: "Código enviado! 📱",
          description: "Verifique seu celular para o código de acesso.",
          className: "bg-green-600 border-green-500 text-white"
        });
        
        setPhone(formattedPhone); // Ensure formatted phone is stored
        setStep('verify');
      }

      setCooldown(30); 

    } catch (error) {
      console.error("Request code error:", error);
      toast({
        variant: "destructive",
        title: "Erro ao enviar",
        description: error.message || "Erro de conexão."
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    if (!code || code.length < 6) {
      toast({ variant: "destructive", description: "Digite o código de 6 dígitos." });
      return;
    }

    setLoading(true);

    try {
      if (method === 'email') {
        // Verify Custom Code WITHOUT consuming it
        // We use checkVerificationCode instead of completeEmailVerification
        // This ensures the code is still valid when the ResetPassword page sends it to the backend
        const result = await checkVerificationCode(email.trim(), code, 'password_reset');
        
        if (!result.success) {
          throw new Error(result.message || "Código inválido.");
        }

        toast({
          title: "Código Verificado!",
          description: "Redirecionando para redefinição de senha...",
          className: "bg-green-600 border-green-500 text-white"
        });

        // Navigate to Reset Password with Verified State
        navigate('/reset-password', { 
          state: { 
            email: email.trim(), 
            code: code,
            method: 'email',
            verified: true
          } 
        });

      } else {
        // Verify SMS OTP (Logs user in)
        const { data, error } = await supabase.auth.verifyOtp({
          phone: phone,
          token: code,
          type: 'sms'
        });

        if (error) throw error;

        toast({
          title: "Verificado com sucesso!",
          description: "Redirecionando...",
          className: "bg-green-600 border-green-500 text-white"
        });

        // Session is active, just navigate
        navigate('/reset-password');
      }
    } catch (error) {
      console.error("Verification error:", error);
      toast({
        variant: "destructive",
        title: "Falha na verificação",
        description: error.message || "Código incorreto ou expirado."
      });
    } finally {
      setLoading(false);
    }
  };

  const switchMethod = (val) => {
    setMethod(val);
    setStep('request');
    setCode('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111828] px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-blue-600/20 rounded-xl flex items-center justify-center mx-auto mb-4 border border-blue-500/30">
            <KeyRound className="w-8 h-8 text-blue-500" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Recuperar Senha</h2>
          <p className="mt-2 text-sm text-gray-400">
            {step === 'request' 
              ? "Escolha como deseja receber o código de recuperação."
              : "Digite o código recebido para continuar."}
          </p>
        </div>

        <Card className="bg-[#1f2937] border-gray-800 text-white shadow-xl">
          <CardHeader className="pb-4">
            <CardTitle>{step === 'request' ? "Método de Recuperação" : "Verificar Código"}</CardTitle>
            <CardDescription className="text-gray-400">
              {step === 'request' 
                ? "Selecione email ou SMS para continuar." 
                : `Enviado para ${method === 'email' ? email : phone}`}
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            {step === 'request' ? (
              <Tabs defaultValue="email" onValueChange={switchMethod} className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-[#111828] mb-6">
                  <TabsTrigger value="email" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400">
                     <Mail className="w-4 h-4 mr-2" />
                     Email
                  </TabsTrigger>
                  <TabsTrigger value="sms" className="data-[state=active]:bg-green-600 data-[state=active]:text-white text-gray-400">
                     <Smartphone className="w-4 h-4 mr-2" />
                     SMS
                  </TabsTrigger>
                </TabsList>

                <form onSubmit={handleRequestCode} className="space-y-4">
                  <TabsContent value="email" className="mt-0 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-gray-300">Email Cadastrado</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                          <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="pl-9 bg-[#111828] border-gray-700 text-white"
                            placeholder="seu@email.com"
                          />
                        </div>
                      </div>
                  </TabsContent>

                  <TabsContent value="sms" className="mt-0 space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone" className="text-gray-300">Celular (com DDD)</Label>
                        <div className="relative">
                          <Smartphone className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                          <Input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="pl-9 bg-[#111828] border-gray-700 text-white"
                            placeholder="11 99999-9999"
                          />
                        </div>
                      </div>
                  </TabsContent>

                  <Button 
                      type="submit" 
                      disabled={loading || cooldown > 0} 
                      className={`w-full py-6 shadow-lg transition-all ${
                        method === 'email' 
                          ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/20' 
                          : 'bg-green-600 hover:bg-green-500 shadow-green-900/20'
                      }`}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Enviando...
                        </>
                      ) : cooldown > 0 ? (
                        `Aguarde ${cooldown}s`
                      ) : (
                        `Enviar Código via ${method === 'email' ? 'Email' : 'SMS'}`
                      )}
                    </Button>
                </form>
              </Tabs>
            ) : (
              <form onSubmit={handleVerifyCode} className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="code" className="text-gray-300">Código de Verificação</Label>
                    <div className="relative">
                      <CheckCircle2 className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                      <Input
                        id="code"
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="pl-9 bg-[#111828] border-gray-700 text-white text-lg tracking-widest"
                        placeholder="000000"
                        autoFocus
                      />
                    </div>
                    <p className="text-xs text-gray-500">Insira o código de 6 dígitos recebido.</p>
                  </div>

                  <Button 
                    type="submit" 
                    disabled={loading} 
                    className="w-full py-6 bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-900/20 transition-all"
                  >
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Verificar e Continuar
                  </Button>
                  
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setStep('request')}
                    className="w-full text-gray-400 hover:text-white"
                  >
                    Alterar {method === 'email' ? 'Email' : 'Número'}
                  </Button>
              </form>
            )}

            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/login')}
              className="w-full text-gray-400 hover:text-white hover:bg-white/5 mt-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar para o Login
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPassword;
