
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Lock, Mail, Phone, Loader2, ShieldAlert, Crown, CheckCircle, RefreshCw, Smartphone, Key, ShieldCheck, ArrowRight } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import Header from '@/components/Header';
import { isAdmin } from '@/lib/admin';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { startEmailVerification, completeEmailVerification } from '@/lib/verification';

const CANCELLATION_REASONS = [
  "Preço muito alto",
  "Não estou usando o suficiente",
  "Falta de recursos que preciso",
  "Encontrei outra ferramenta",
  "Dificuldade em usar a plataforma",
  "Apenas testando o serviço"
];

// Reusable Security Section Component for Password and Phone
const SecuritySection = ({ 
  id,
  title, 
  description, 
  icon: Icon,
  user, 
  type, 
  children 
}) => {
  const { toast } = useToast();
  const [status, setStatus] = useState('locked'); // locked, verifying, unlocked
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendCode = async () => {
    setLoading(true);
    const { success, error } = await startEmailVerification(user.email, user.id, type);
    setLoading(false);
    
    if (success) {
      setStatus('verifying');
      toast({ 
        title: "Código Enviado! 📧", 
        description: `Enviamos um código de 6 dígitos para ${user.email}.`,
        className: "bg-blue-900 border-blue-700 text-white"
      });
    } else {
      toast({ 
        variant: "destructive", 
        title: "Erro ao enviar", 
        description: error 
      });
    }
  };

  const handleVerify = async () => {
    if (!code || code.length < 6) {
        toast({ variant: "destructive", title: "Código inválido", description: "O código deve ter 6 dígitos." });
        return;
    }

    setLoading(true);
    const { success, message } = await completeEmailVerification(user.email, code, type);
    setLoading(false);
    
    if (success) {
      setStatus('unlocked');
      setCode('');
      toast({ 
        title: "Verificado com Sucesso! 🔓", 
        description: "Você agora pode editar esta informação.",
        className: "bg-green-900 border-green-700 text-white"
      });
    } else {
      toast({ variant: "destructive", title: "Falha na verificação", description: message });
    }
  };

  const handleCancel = () => {
    setStatus('locked');
    setCode('');
  };

  return (
    <Card className="bg-[#1f2937] border-gray-800 text-white transition-all duration-300">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {Icon && <Icon className="w-5 h-5 text-blue-400" />}
          {title}
        </CardTitle>
        <CardDescription className="text-gray-400">{description}</CardDescription>
      </CardHeader>
      
      <CardContent>
        {status === 'locked' && (
           <div className="bg-[#111828] p-4 rounded-lg border border-gray-700 flex flex-col items-center justify-center text-center space-y-3">
              <ShieldCheck className="w-10 h-10 text-gray-500" />
              <p className="text-sm text-gray-400 max-w-xs">
                Para sua segurança, exigimos uma verificação por email antes de permitir alterações neste campo.
              </p>
              <Button onClick={handleSendCode} disabled={loading} className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500">
                 {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Mail className="w-4 h-4 mr-2" />}
                 Enviar Código de Verificação
              </Button>
           </div>
        )}

        {status === 'verifying' && (
          <div className="space-y-4 bg-[#111828] p-6 rounded-lg border border-blue-900/50 animate-in fade-in zoom-in-95">
             <div className="text-center space-y-2">
                <h4 className="text-lg font-semibold text-white">Verifique seu Email</h4>
                <p className="text-sm text-gray-400">
                  Insira o código de 6 dígitos enviado para <span className="text-blue-400">{user.email}</span>
                </p>
             </div>
             
             <div className="flex justify-center">
                <Input 
                  value={code} 
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0,6))} 
                  placeholder="000000" 
                  className="bg-[#1f2937] border-gray-600 text-center text-2xl tracking-[0.5em] font-mono h-14 w-48"
                  autoFocus
                />
             </div>

             <div className="flex gap-3 justify-center pt-2">
                <Button variant="ghost" onClick={handleCancel} className="text-gray-400 hover:text-white">Cancel</Button>
                <Button onClick={handleVerify} disabled={loading} className="bg-green-600 hover:bg-green-500 min-w-[120px]">
                   {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Verificar <ArrowRight className="w-4 h-4 ml-2"/></>}
                </Button>
             </div>
             <p className="text-xs text-center text-gray-500">O código expira em 10 minutos.</p>
          </div>
        )}

        {status === 'unlocked' && (
          <div className="animate-in slide-in-from-bottom-2 fade-in duration-300">
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  );
};


const AccountSettings = () => {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Profile State
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [phone, setPhone] = useState(''); // Read-only display state
  const [freeGenerations, setFreeGenerations] = useState(0);
  const [subscriptionStatus, setSubscriptionStatus] = useState('inactive');
  const [stripeCustomerId, setStripeCustomerId] = useState(null);

  // Phone Edit State (Security Tab)
  const [editPhone, setEditPhone] = useState('');
  const [updatingPhone, setUpdatingPhone] = useState(false);

  // Email State
  const [newEmail, setNewEmail] = useState('');
  const [emailStep, setEmailStep] = useState('idle'); // idle, verifying
  const [emailCode, setEmailCode] = useState('');
  const [loadingEmail, setLoadingEmail] = useState(false);

  // Password State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState('profile');

  // Cancellation Survey State
  const [showCancelSurvey, setShowCancelSurvey] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  
  // Refresh State
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchProfile = async () => {
    if (!user) return;
    try {
      setProfileLoading(true);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('phone, free_generations, subscription_status, stripe_customer_id')
        .eq('id', user.id)
        .single();

      if (data) {
        setPhone(data.phone || '');
        setEditPhone(data.phone || ''); 
        setFreeGenerations(data.free_generations || 0);
        setSubscriptionStatus(data.subscription_status?.toLowerCase() || 'inactive');
        setStripeCustomerId(data.stripe_customer_id);
      } else {
          const metaPhone = user.user_metadata?.phone || '';
          setPhone(metaPhone);
          setEditPhone(metaPhone);
      }
    } catch (err) {
      console.error("Unexpected error:", err);
    } finally {
      setProfileLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('refresh') === 'true' || params.get('payment') === 'success') {
       window.history.replaceState({}, document.title, window.location.pathname);
       setIsRefreshing(true);
       setTimeout(() => fetchProfile(), 2000);
    }
  }, [location]);

  useEffect(() => {
    if (!user) return;
    
    const channel = supabase
      .channel('account-profile-updates')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        (payload) => {
          if (payload.new) {
             setSubscriptionStatus(payload.new.subscription_status?.toLowerCase() || 'inactive');
             setFreeGenerations(payload.new.free_generations);
             if (payload.new.phone !== undefined) {
                 setPhone(payload.new.phone || '');
             }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    fetchProfile();
    toast({
      title: "Atualizando dados...",
      description: "Sincronizando suas informações com o servidor.",
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);

    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ 
            id: user.id, 
            phone: phone,
            email: user.email 
        });

      if (profileError) throw profileError;

      toast({
        title: "Perfil atualizado",
        description: "Suas informações foram salvas com sucesso.",
        className: "bg-green-900 border-green-700 text-white"
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar",
        description: error.message || "Tente novamente mais tarde."
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePhone = async (e) => {
    e.preventDefault();
    
    const cleanPhone = editPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
        toast({
            variant: "destructive",
            title: "Número inválido",
            description: "Por favor, insira um número de telefone válido com DDD."
        });
        return;
    }

    setUpdatingPhone(true);
    try {
        const { error: profileError } = await supabase
            .from('profiles')
            .update({ phone: editPhone })
            .eq('id', user.id);

        if (profileError) throw profileError;

        const { error: authError } = await supabase.auth.updateUser({
            data: { phone: editPhone }
        });

        if (authError) throw authError;

        setPhone(editPhone);

        toast({
            title: "Telefone atualizado!",
            description: "Seu número de WhatsApp foi alterado com sucesso.",
            className: "bg-green-900 border-green-700 text-white"
        });

    } catch (error) {
        toast({ variant: "destructive", title: "Erro", description: error.message });
    } finally {
        setUpdatingPhone(false);
    }
  };

  // NEW: Email Update Flow (SendGrid Code -> Direct Update)
  const handleStartEmailUpdate = async () => {
    if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        toast({ variant: "destructive", title: "Email inválido", description: "Insira um endereço de email válido." });
        return;
    }
    if (newEmail === user.email) {
        toast({ variant: "destructive", title: "Mesmo email", description: "O novo email deve ser diferente do atual." });
        return;
    }

    setLoadingEmail(true);
    // Send code to CURRENT email to verify identity
    const { success, error } = await startEmailVerification(user.email, user.id, 'email_change');
    setLoadingEmail(false);

    if (success) {
        setEmailStep('verifying');
        toast({ 
            title: "Código enviado! 📧", 
            description: `Um código de verificação foi enviado para seu email ATUAL (${user.email}).`,
            className: "bg-blue-900 border-blue-700 text-white"
        });
    } else {
        toast({ variant: "destructive", title: "Erro ao enviar código", description: error });
    }
  };

  const handleConfirmEmailUpdate = async () => {
      if (!emailCode || emailCode.length < 6) {
          toast({ variant: "destructive", title: "Código inválido", description: "O código deve ter 6 dígitos." });
          return;
      }
      
      setLoadingEmail(true);
      
      // 1. Verify Code
      const { success, message } = await completeEmailVerification(user.email, emailCode, 'email_change');
      
      if (!success) {
          setLoadingEmail(false);
          toast({ variant: "destructive", title: "Falha na verificação", description: message });
          return;
      }

      // 2. Direct Update (Bypass Confirmation)
      try {
          // Use RPC to update email directly in auth.users and profiles
          const { error } = await supabase.rpc('update_email_bypassing_verification', { new_email: newEmail });
          
          if (error) throw error;

          toast({ 
              title: "Email Atualizado! 🚀", 
              description: "Seu endereço de email foi alterado com sucesso.", 
              className: "bg-green-600 border-green-500 text-white" 
          });
          
          setEmailStep('idle');
          setNewEmail('');
          setEmailCode('');
          
          // Refresh session to update JWT claims
          await supabase.auth.refreshSession();
          fetchProfile();
          
      } catch (err) {
          console.error("Email update error:", err);
          toast({ variant: "destructive", title: "Erro ao atualizar email", description: err.message });
      } finally {
          setLoadingEmail(false);
      }
  };

  const handleCancelEmail = () => {
      setEmailStep('idle');
      setEmailCode('');
      setNewEmail('');
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: "Senhas não conferem", description: "A nova senha e a confirmação devem ser iguais." });
      return;
    }
    
    if (newPassword.length < 6) {
        toast({ variant: "destructive", title: "Senha muito curta", description: "A senha deve ter pelo menos 6 caracteres." });
          return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      toast({
        title: "Senha atualizada!",
        description: "Sua senha foi alterada com sucesso.",
        className: "bg-green-900 border-green-700 text-white"
      });
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
       toast({ variant: "destructive", title: "Erro", description: error.message });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!selectedReason && selectedReason !== 'Outro motivo') {
      toast({
        variant: "destructive",
        title: "Selecione um motivo",
        description: "Por favor, nos diga o motivo do cancelamento para continuarmos."
      });
      return;
    }

    setIsCancelling(true);
    try {
      const finalReason = selectedReason === 'Outro motivo' 
        ? `Outro: ${customReason}` 
        : selectedReason;

      const { error: reasonError } = await supabase
        .from('profiles')
        .update({ cancellation_reason: finalReason })
        .eq('id', user.id);

      if (reasonError) throw reasonError;

      const { error: functionError } = await supabase.functions.invoke('cancel-stripe-subscription', {
        body: {}
      });

      if (functionError) throw functionError;

      setSubscriptionStatus('canceled');
      setShowCancelSurvey(false);
      
      toast({
        title: "Assinatura Cancelada",
        description: "Seu plano foi alterado para Comum com sucesso.",
        className: "bg-green-900 border-green-700 text-white"
      });

    } catch (error) {
      toast({ variant: "destructive", title: "Erro ao cancelar", description: error.message });
    } finally {
      setIsCancelling(false);
    }
  };

  if (authLoading || (profileLoading && !user)) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#111828]">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }
  
  const isAdminUser = user && !authLoading && isAdmin(user);
  const isPro = subscriptionStatus === 'active' || subscriptionStatus === 'pro';

  return (
    <>
      <Header 
        activeTab={null} 
        setActiveTab={() => {}} 
        freeGenerations={freeGenerations}
        user={user}
      />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Configurações da Conta</h1>
              <p className="text-gray-400">Gerencie seus dados pessoais e preferências de segurança.</p>
            </div>
            {isPro && (
               <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-3 py-1 text-sm border-0 shadow-lg shadow-blue-900/50">
                  <Crown className="w-4 h-4 mr-1.5 fill-yellow-400 text-yellow-400" />
                  Membro Pro
               </Badge>
            )}
        </div>

        <Tabs defaultValue="profile" className="w-full space-y-6" onValueChange={setActiveTab}>
          <TabsList className="bg-[#1f2937] border border-gray-800 p-1 w-full sm:w-auto grid grid-cols-3 sm:inline-flex">
            <TabsTrigger value="profile" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400">
                <User className="w-4 h-4 mr-2" />
                Perfil
            </TabsTrigger>
            <TabsTrigger value="security" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400">
                <Lock className="w-4 h-4 mr-2" />
                Segurança
            </TabsTrigger>
            <TabsTrigger value="billing" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400">
                <ShieldAlert className="w-4 h-4 mr-2" />
                Assinatura
            </TabsTrigger>
          </TabsList>

          {/* PROFILE TAB */}
          <TabsContent value="profile">
            <Card className="bg-[#1f2937] border-gray-800 text-white">
              <CardHeader>
                <CardTitle>Informações Pessoais</CardTitle>
                <CardDescription className="text-gray-400">
                  Visualize suas informações de contato.
                </CardDescription>
              </CardHeader>
              <form onSubmit={handleUpdateProfile}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-display" className="text-gray-300">Email (Login)</Label>
                    <Input 
                      id="email-display" 
                      value={user?.email || ''} 
                      disabled 
                      className="bg-[#111828] border-gray-700 text-gray-500 cursor-not-allowed" 
                    />
                    <p className="text-xs text-gray-500">Para alterar seu email, vá para a aba Segurança.</p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone-display" className="text-gray-300">Telefone / WhatsApp</Label>
                    <div className="relative">
                        <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                        <Input 
                            id="phone-display" 
                            value={phone} 
                            disabled
                            placeholder="(00) 00000-0000"
                            className="bg-[#111828] border-gray-700 text-gray-500 pl-9 cursor-not-allowed" 
                        />
                    </div>
                    <p className="text-xs text-gray-500">Para alterar seu telefone, vá para a aba Segurança.</p>
                  </div>

                  {isAdminUser && (
                     <Alert className="bg-blue-900/20 border-blue-800 text-blue-200 mt-4">
                        <AlertTitle>Conta de Administrador</AlertTitle>
                        <AlertDescription>
                            Você possui privilégios de administrador nesta plataforma.
                        </AlertDescription>
                     </Alert>
                  )}
                </CardContent>
              </form>
            </Card>
          </TabsContent>

          {/* SECURITY TAB */}
          <TabsContent value="security" className="space-y-6">
            
            {/* Change Password */}
            <SecuritySection 
              title="Alterar Senha" 
              description="Defina uma nova senha para sua conta."
              icon={Key}
              user={user}
              type="password_change"
            >
              <form onSubmit={handleUpdatePassword} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">Nova Senha</Label>
                    <Input 
                      id="new-password" 
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="bg-[#111828] border-gray-700 text-white" 
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                    <Input 
                      id="confirm-password" 
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="bg-[#111828] border-gray-700 text-white" 
                      placeholder="••••••••"
                    />
                  </div>
                  <Button type="submit" disabled={updatingPassword} className="bg-blue-600 hover:bg-blue-500 text-white w-full sm:w-auto">
                    {updatingPassword ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Atualizar Senha'}
                  </Button>
              </form>
            </SecuritySection>

            {/* Change Phone */}
            <SecuritySection 
              title="Alterar Telefone" 
              description="Atualize seu número de WhatsApp para contato."
              icon={Smartphone}
              user={user}
              type="phone_change"
            >
              <form onSubmit={handleUpdatePhone} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit-phone">Novo Telefone / WhatsApp</Label>
                    <div className="relative">
                        <Smartphone className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                        <Input 
                            id="edit-phone" 
                            type="text"
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="bg-[#111828] border-gray-700 text-white pl-9" 
                            placeholder="(00) 90000-0000"
                        />
                    </div>
                  </div>
                  <Button type="submit" disabled={updatingPhone} className="bg-blue-600 hover:bg-blue-500 text-white w-full sm:w-auto">
                    {updatingPhone ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Salvar Telefone'}
                  </Button>
              </form>
            </SecuritySection>

            {/* Change Email - Custom Flow */}
            <Card className="bg-[#1f2937] border-gray-800 text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-400" />
                  Alterar Email
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Atualize o endereço de email associado à sua conta.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {emailStep === 'idle' ? (
                    <div className="space-y-4">
                        {/* Removed the 'Como funciona' alert as per request */}
                        <div className="space-y-2">
                            <Label htmlFor="new-email">Novo Email</Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                                <Input 
                                    id="new-email" 
                                    type="email"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    className="bg-[#111828] border-gray-700 text-white pl-9" 
                                    placeholder="novo@email.com"
                                />
                            </div>
                        </div>
                        <Button 
                            onClick={handleStartEmailUpdate} 
                            disabled={loadingEmail} 
                            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500"
                        >
                            {loadingEmail ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}
                            Enviar Código de Verificação
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4 animate-in fade-in zoom-in-95 bg-[#111828] p-6 rounded-lg border border-blue-900/50">
                        <div className="text-center space-y-2">
                        <h4 className="text-lg font-semibold text-white">Confirme sua Identidade</h4>
                        <p className="text-sm text-gray-400">
                            Insira o código de 6 dígitos enviado para <span className="text-blue-400">{user.email}</span> para autorizar a troca para <span className="text-green-400 font-medium">{newEmail}</span>.
                        </p>
                        </div>
                        
                        <div className="flex justify-center">
                            <Input 
                                value={emailCode} 
                                onChange={e => setEmailCode(e.target.value.replace(/\D/g, '').slice(0,6))} 
                                placeholder="000000" 
                                className="bg-[#1f2937] border-gray-600 text-center text-2xl tracking-[0.5em] font-mono h-14 w-48"
                                autoFocus
                            />
                        </div>

                        <div className="flex gap-3 justify-center pt-2">
                            <Button variant="ghost" onClick={handleCancelEmail} className="text-gray-400 hover:text-white">Cancelar</Button>
                            <Button 
                                onClick={handleConfirmEmailUpdate} 
                                disabled={loadingEmail} 
                                className="bg-green-600 hover:bg-green-500 min-w-[140px]"
                            >
                                {loadingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : "Alterar agora"}
                            </Button>
                        </div>
                        <p className="text-xs text-center text-gray-500">O código expira em 10 minutos.</p>
                    </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
           {/* BILLING TAB */}
           <TabsContent value="billing">
            <Card className="bg-[#1f2937] border-gray-800 text-white">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Gerenciar Assinatura</CardTitle>
                    <CardDescription className="text-gray-400">
                    Seu plano atual e status de pagamento.
                    </CardDescription>
                </div>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleManualRefresh}
                    className="text-gray-400 hover:text-white"
                >
                    <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                    Atualizar Status
                </Button>
              </CardHeader>
              <CardContent className="space-y-6">
                 
                 <div className={`p-4 rounded-lg border flex items-center justify-between ${isPro ? 'bg-blue-900/20 border-blue-800' : 'bg-gray-800/50 border-gray-700'}`}>
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${isPro ? 'bg-blue-600' : 'bg-gray-700'}`}>
                            {isPro ? <Crown className="w-6 h-6 text-white" /> : <User className="w-6 h-6 text-gray-400" />}
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Plano Atual</p>
                            <h3 className="text-xl font-bold text-white">{isPro ? 'MedContent Pro' : 'Plano Comum'}</h3>
                        </div>
                    </div>
                    <div>
                        <Badge variant={isPro ? "default" : "secondary"} className={isPro ? "bg-green-600 hover:bg-green-700" : ""}>
                            {isPro ? 'Ativo' : subscriptionStatus === 'canceled' ? 'Cancelado' : 'Gratuito'}
                        </Badge>
                    </div>
                 </div>

                 <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-700 rounded-lg bg-[#111828]/50">
                    <p className="text-center text-gray-400 mb-4 text-sm">
                        Todas as transações são processadas de forma segura pela Stripe.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto items-center">
                        {isPro ? (
                            <div className="flex flex-col gap-3 w-full sm:w-auto">
                                <div className="flex items-center gap-2 text-green-400 bg-green-900/20 px-3 py-2 rounded border border-green-800 text-sm">
                                    <CheckCircle className="w-4 h-4" />
                                    <span>Você tem acesso a todos os recursos premium!</span>
                                </div>
                                <Button 
                                    variant="destructive"
                                    onClick={() => setShowCancelSurvey(true)}
                                    className="w-full bg-red-900/20 text-red-400 hover:bg-red-900/40 border border-red-900"
                                >
                                    Cancelar Assinatura
                                </Button>
                            </div>
                        ) : (
                           <div className="text-center w-full">
                              <p className="text-gray-300 mb-4 max-w-sm mx-auto">
                                  Faça o upgrade para o plano Pro e desbloqueie gerações ilimitadas, calendário completo e suporte prioritário.
                              </p>
                              <Button 
                                onClick={() => navigate('/pricing')}
                                className="bg-blue-600 hover:bg-blue-500 text-white w-full sm:w-auto px-8"
                              >
                                Fazer Upgrade Agora
                              </Button>
                           </div>
                        )}
                    </div>
                 </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Cancellation Survey Modal */}
      <Dialog open={showCancelSurvey} onOpenChange={setShowCancelSurvey}>
        <DialogContent className="bg-[#1f2937] border-gray-700 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              Antes de cancelar - Queremos melhorar 💙
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Sua opinião é muito importante para nós. Por favor, nos conte o motivo do cancelamento.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            <RadioGroup value={selectedReason} onValueChange={setSelectedReason} className="space-y-2">
              {CANCELLATION_REASONS.map((reason) => (
                <div key={reason} className="flex items-center space-x-2">
                  <RadioGroupItem value={reason} id={reason} className="border-gray-500 text-blue-500" />
                  <Label htmlFor={reason} className="text-gray-300 cursor-pointer">{reason}</Label>
                </div>
              ))}
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="Outro motivo" id="other" className="border-gray-500 text-blue-500" />
                <Label htmlFor="other" className="text-gray-300 cursor-pointer">Outro motivo</Label>
              </div>
            </RadioGroup>

            {selectedReason === 'Outro motivo' && (
              <div className="pt-2 animate-in fade-in slide-in-from-top-2">
                <Label htmlFor="custom-reason" className="text-sm text-gray-400 mb-2 block">
                  Pode nos contar mais detalhes? (Opcional)
                </Label>
                <Textarea
                  id="custom-reason"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Digite aqui seu motivo..."
                  className="bg-[#111828] border-gray-600 text-white min-h-[80px]"
                />
              </div>
            )}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button 
              variant="ghost" 
              onClick={() => setShowCancelSurvey(false)}
              className="text-gray-400 hover:text-white hover:bg-gray-800"
            >
              Voltar
            </Button>
            <Button 
              onClick={handleCancelSubscription}
              disabled={isCancelling || !selectedReason}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isCancelling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processando...
                </>
              ) : (
                'Confirmar e Cancelar'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AccountSettings;
