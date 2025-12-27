
import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import ContentGenerator from '@/components/ContentGenerator';
import Calendar from '@/components/Calendar';
import PromptGenerator from '@/components/PromptGenerator';
import ImageGenerator from '@/components/ImageGenerator';
import Login from '@/components/Login';
import AdminLogin from '@/components/AdminLogin';
import SignUp from '@/components/SignUp';
import ForgotPassword from '@/components/ForgotPassword'; 
import ResetPassword from '@/components/ResetPassword';
import AdminDashboard from '@/components/AdminDashboard';
import PartnerDashboard from '@/components/PartnerDashboard';
import Pricing from '@/components/Pricing';
import AccountSettings from '@/components/AccountSettings';
import MagicLinkSent from '@/components/MagicLinkSent'; 
import VerifyEmail from '@/components/VerifyEmail'; 
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider, useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { isAdmin } from '@/lib/admin';
import { checkIsPartner } from '@/lib/partner';
import { Loader2 } from 'lucide-react';
import UpgradePlanModal from '@/components/UpgradePlanModal';
import WhatsAppButton from '@/components/WhatsAppButton';

const ANONYMOUS_CREDITS_DEFAULT = 3;
const LOCAL_STORAGE_KEY = 'medcontent_anon_credits';
const PENDING_SUB_KEY = 'medcontent_pending_sub_verification';
const REFERRAL_COUPON_KEY = 'medcontent_referral_coupon';

const ADMIN_LOGIN_ROUTE = "/0231eikviht3421e233";

const GlobalReferralHandler = () => {
    const { toast } = useToast();
    const location = useLocation();

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const coupon = params.get('cupom');
        
        if (coupon) {
            console.log("Captured referral coupon:", coupon);
            localStorage.setItem(REFERRAL_COUPON_KEY, coupon);
            
            const newParams = new URLSearchParams(location.search);
            newParams.delete('cupom');
            const newSearch = newParams.toString();
            const newPath = location.pathname + (newSearch ? `?${newSearch}` : '');
            window.history.replaceState({}, document.title, newPath);
            
            toast({
                title: "Cupom Registrado!",
                description: `Código ${coupon} aplicado para sua inscrição.`,
                className: "bg-blue-600 border-blue-500 text-white"
            });
            
            supabase.auth.getUser().then(({ data: { user } }) => {
                if (user) {
                     supabase.rpc('set_pending_coupon_by_code', { coupon_code_input: coupon });
                }
            });
        }
    }, [location, toast]);

    return null;
};

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, loading } = useAuth();
  
  if (loading) return (
      <div className="flex items-center justify-center min-h-screen bg-[#111828]">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
  );

  if (!user) {
     return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin(user)) {
     return <Navigate to="/" replace />;
  }

  return children;
};

const AdminLoginRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <div className="min-h-screen bg-[#0a0f1c]" />; 
    if (user && isAdmin(user)) {
        return <Navigate to="/admin" replace />;
    }
    return children;
};

const PartnerRoute = ({ children }) => {
    const { user, loading } = useAuth();
    const [isPartner, setIsPartner] = useState(null);

    useEffect(() => {
        if (!loading) {
            if (!user) {
                setIsPartner(false);
            } else {
                checkIsPartner().then(res => setIsPartner(res));
            }
        }
    }, [user, loading]);

    if (loading || isPartner === null) {
        return <div className="min-h-screen bg-[#111828] flex items-center justify-center"><Loader2 className="w-8 h-8 text-purple-500 animate-spin"/></div>;
    }

    if (!user) return <Navigate to="/login" replace />;
    if (!isPartner) return <Navigate to="/" replace />; 

    return children;
};

function Dashboard() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('creation');
  const [freeGenerations, setFreeGenerations] = useState(null); 
  const [subscriptionStatus, setSubscriptionStatus] = useState('inactive');
  const [calendarContents, setCalendarContents] = useState([]);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isVerifyingSubscription, setIsVerifyingSubscription] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const checkPendingSubscription = () => {
    const pendingTime = localStorage.getItem(PENDING_SUB_KEY);
    if (pendingTime) {
      const now = Date.now();
      if (now - parseInt(pendingTime) < 120000) {
        return true;
      } else {
        localStorage.removeItem(PENDING_SUB_KEY);
        return false;
      }
    }
    return false;
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const payment = params.get('payment');
    const isReactivation = params.get('reactivation') === 'true';
    
    if (payment === 'success') {
      localStorage.setItem(PENDING_SUB_KEY, Date.now().toString());
      setIsVerifyingSubscription(true);
      
      const handleSuccess = async () => {
         toast({
            title: "Pagamento Confirmado! 🚀",
            description: "Estamos finalizando a ativação da sua conta Pro...",
            duration: 5000,
            className: "bg-green-600 border-green-500 text-white"
         });
         
         if (isReactivation && user) {
            await supabase.rpc('ensure_pro_status_after_payment', { user_id_input: user.id });
         }

         setFreeGenerations(30);
         setSubscriptionStatus('active');
         window.history.replaceState({}, document.title, window.location.pathname);
      };

      if (user) handleSuccess();
      
    } else if (payment === 'cancelled') {
      localStorage.removeItem(PENDING_SUB_KEY);
      toast({
        title: "Pagamento Cancelado",
        description: "O processo de assinatura não foi concluído.",
        variant: "destructive"
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      if (checkPendingSubscription()) {
        setIsVerifyingSubscription(true);
        setFreeGenerations(30);
        setSubscriptionStatus('active');
      }
    }
  }, [location, toast, user]);

  useEffect(() => {
    if (!isVerifyingSubscription || !user) return;

    let attempts = 0;
    const maxAttempts = 30;

    const verifyInterval = setInterval(async () => {
      attempts++;
      console.log(`Verifying subscription... Attempt ${attempts}`);

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('subscription_status, free_generations')
          .eq('id', user.id)
          .single();

        if (data && data.subscription_status === 'active') {
          setSubscriptionStatus('active');
          setFreeGenerations(data.free_generations);
          setIsVerifyingSubscription(false);
          localStorage.removeItem(PENDING_SUB_KEY);
          clearInterval(verifyInterval);
          
          toast({
            title: "Conta Pro Ativada!",
            description: "Todos os recursos premium foram desbloqueados.",
            className: "bg-green-600 border-green-500 text-white"
          });
        } else if (attempts >= maxAttempts) {
          setIsVerifyingSubscription(false);
          localStorage.removeItem(PENDING_SUB_KEY);
          clearInterval(verifyInterval);
        }
      } catch (err) {
        console.error("Verification poll error:", err);
      }
    }, 2000);

    return () => clearInterval(verifyInterval);
  }, [isVerifyingSubscription, user, toast]);

  useEffect(() => {
    if (authLoading) return;

    const initializeDashboardData = async () => {
      if (!isVerifyingSubscription) {
        setIsDataLoading(true);
      }
      
      if (user) {
          const localCoupon = localStorage.getItem(REFERRAL_COUPON_KEY);
          if (localCoupon) {
              await supabase.rpc('set_pending_coupon_by_code', { coupon_code_input: localCoupon });
              localStorage.removeItem(REFERRAL_COUPON_KEY);
          }
      }
      
      if (!user) {
        const storedCredits = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedCredits !== null) {
          const parsed = parseInt(storedCredits, 10);
          setFreeGenerations(!isNaN(parsed) ? parsed : ANONYMOUS_CREDITS_DEFAULT);
        } else {
          setFreeGenerations(ANONYMOUS_CREDITS_DEFAULT);
          localStorage.setItem(LOCAL_STORAGE_KEY, ANONYMOUS_CREDITS_DEFAULT.toString());
        }
        setCalendarContents([]);
        setIsDataLoading(false);
        return;
      }

      try {
        let { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('free_generations, subscription_status, email_confirmed')
          .eq('id', user.id)
          .maybeSingle(); 

        if (profileError && (
            profileError.code === 'PGRST301' || 
            profileError.message?.includes('JWT') || 
            profileError.message?.includes('refresh_token_not_found')
        )) {
             await signOut();
             return;
        }

        if (!profileData && !profileError) {
            const { data: newProfile, error: createError } = await supabase
              .from('profiles')
              .upsert([{ 
                id: user.id, 
                email: user.email, 
                free_generations: 2, 
                created_at: new Date().toISOString(),
                email_confirmed: true 
              }], { onConflict: 'id' })
              .select()
              .single();
              
            if (newProfile) {
              profileData = newProfile;
            } else if (createError) {
              if (createError.code === '23503' || createError.message?.includes('JWT')) {
                await signOut();
                return;
              }
            }
        }

        if (profileData) {
          if (profileData.email_confirmed === false) {
             navigate('/verify-email', { state: { email: user.email, userId: user.id } });
             return;
          }

          const isDbActive = profileData.subscription_status === 'active';
          
          if (!isVerifyingSubscription || isDbActive) {
            setFreeGenerations(profileData.free_generations);
            setSubscriptionStatus(profileData.subscription_status || 'inactive');
          }
          
          if (isVerifyingSubscription && isDbActive) {
            setIsVerifyingSubscription(false);
            localStorage.removeItem(PENDING_SUB_KEY);
          }
          
          localStorage.removeItem(LOCAL_STORAGE_KEY);
        } else {
          if (!isVerifyingSubscription) {
             setFreeGenerations(0);
          }
        }

        const { data: contentData } = await supabase
          .from('generated_content')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (contentData) {
          const formatted = contentData.map(item => ({
            ...item.content,
            id: item.id,
            scheduledDate: item.scheduled_date || item.content.scheduledDate,
            scheduledTime: item.scheduled_time || '09:00',
            status: item.status || 'draft'
          }));
          setCalendarContents(formatted);
        }

      } catch (error) {
        console.error("Unexpected error initializing dashboard:", error);
        if (!isVerifyingSubscription) setFreeGenerations(0);
      } finally {
        setIsDataLoading(false);
      }
    };

    initializeDashboardData();
  }, [user, authLoading, signOut, isVerifyingSubscription, navigate]); 

  useEffect(() => {
    if (user && freeGenerations !== null && freeGenerations <= 0 && subscriptionStatus !== 'active' && !isVerifyingSubscription) {
      setShowUpgradeModal(true);
    } else {
      setShowUpgradeModal(false);
    }
  }, [freeGenerations, user, subscriptionStatus, isVerifyingSubscription]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel('profile-updates')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` }, (payload) => {
          if (payload.new) {
             if (typeof payload.new.free_generations === 'number') {
               setFreeGenerations(payload.new.free_generations);
             }
             if (payload.new.subscription_status) {
               setSubscriptionStatus(payload.new.subscription_status);
               if (payload.new.subscription_status === 'active' && isVerifyingSubscription) {
                 setIsVerifyingSubscription(false);
                 localStorage.removeItem(PENDING_SUB_KEY);
                 toast({
                   title: "Sincronização concluída",
                   description: "Sua conta está atualizada.",
                   className: "bg-green-600 border-green-500 text-white"
                 });
               }
             }
          }
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, isVerifyingSubscription]);

  const decrementFreeGenerations = async () => {
    if (user) {
      const previousBalance = freeGenerations;
      setFreeGenerations(prev => Math.max(0, (typeof prev === 'number' ? prev : 0) - 1));
      try {
        const { data: newBalance, error } = await supabase.rpc('decrement_credits');
        if (error) {
          if (error.code === 'PGRST301') await signOut(); 
          setFreeGenerations(previousBalance);
          return false;
        } 
        if (newBalance === -1) {
             setFreeGenerations(0);
             return false;
        } else {
          setFreeGenerations(newBalance);
          return true;
        }
      } catch (err) {
          setFreeGenerations(previousBalance);
          return false;
      }
    } else {
      if (freeGenerations === null || freeGenerations <= 0) return false;
      const newVal = Math.max(0, freeGenerations - 1);
      setFreeGenerations(newVal);
      localStorage.setItem(LOCAL_STORAGE_KEY, newVal.toString());
      return true;
    }
  };
  
  const addToCalendar = async (content) => {
    if (!user) { toast({ title: "Faça login para salvar", variant: "destructive" }); return; }
    const { data, error } = await supabase
      .from('generated_content')
      .insert({ user_id: user.id, content: content, scheduled_date: content.scheduledDate, scheduled_time: '09:00', status: content.status || 'draft' })
      .select().single();

    if (error) toast({ title: "Erro ao salvar", variant: "destructive" });
    else {
      setCalendarContents(prev => [...prev, { ...data.content, id: data.id, scheduledDate: data.scheduled_date, scheduledTime: data.scheduled_time || '09:00', status: data.status }]);
      toast({ title: "Salvo no calendário!" });
    }
  };

  const updateContent = async (id, updates) => {
    setCalendarContents(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    if (user) {
      const dbUpdates = {};
      if (updates.scheduledDate) dbUpdates.scheduled_date = updates.scheduledDate;
      if (updates.scheduledTime) dbUpdates.scheduled_time = updates.scheduledTime;
      if (updates.status) dbUpdates.status = updates.status;
      const { error } = await supabase.from('generated_content').update(dbUpdates).eq('id', id).eq('user_id', user.id);
      if (error) toast({ title: "Erro ao salvar", variant: "destructive" });
      else toast({ description: "Alterações salvas." });
    }
  };

  if (authLoading || isDataLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#111828]">
        <div className="text-center space-y-4">
           <Loader2 className="w-10 h-10 text-blue-500 animate-spin mx-auto" />
           <p className="text-gray-400 text-sm">Carregando...</p>
        </div>
      </div>
    );
  }

  const isPro = subscriptionStatus === 'active';

  return (
    <div className="min-h-screen bg-[#111828] text-white">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} freeGenerations={freeGenerations} user={user} />
      <main className="container mx-auto px-4 py-8">
        {activeTab === 'creation' && (<ContentGenerator freeGenerations={freeGenerations} decrementFreeGenerations={decrementFreeGenerations} onAddToCalendar={addToCalendar} isPro={isPro} />)}
        {activeTab === 'prompt' && (<PromptGenerator freeGenerations={freeGenerations} decrementFreeGenerations={decrementFreeGenerations} isPro={isPro} />)}
        {activeTab === 'image' && (<ImageGenerator freeGenerations={freeGenerations} decrementFreeGenerations={decrementFreeGenerations} isPro={isPro} />)}
        {activeTab === 'calendar' && (<Calendar contents={calendarContents} onUpdateContent={updateContent} />)}
      </main>
      <UpgradePlanModal open={showUpgradeModal} onOpenChange={setShowUpgradeModal} />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <GlobalReferralHandler />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path={ADMIN_LOGIN_ROUTE} element={<AdminLoginRoute><AdminLogin /></AdminLoginRoute>} />
          <Route path="/admin" element={<ProtectedRoute requireAdmin={true}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/partner" element={<PartnerRoute><PartnerDashboard /></PartnerRoute>} />
          <Route path="/account" element={<ProtectedRoute><AccountSettings /></ProtectedRoute>} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/magic-link-sent" element={<MagicLinkSent />} />
          <Route path="/" element={<Dashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster />
        <WhatsAppButton />
      </AuthProvider>
    </Router>
  );
}

export default App;
