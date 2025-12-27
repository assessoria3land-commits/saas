
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import {
  getAllUsersWithProfiles,
  updateFreeGenerations,
  deleteUserAccount,
  setEmailConfirmation,
  sendPasswordResetEmail,
  completeAdminPasswordReset,
  resendVerificationEmail,
  getUserContentHistory,
  updateUserAdminStatus,
  bulkUpdateWhatsAppStatus,
  getAdminLogs,
  isAdmin as checkIsAdmin,
  getFraudLogs,
  getSuspectedCommissions,
  resolveFraudCommission
} from '@/lib/admin';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Lock,
  Trash2,
  CalendarDays,
  RefreshCcw,
  CheckCircle,
  XCircle,
  Loader2,
  UserCheck,
  UserX,
  UserCog,
  Mail,
  Phone,
  MessageCircle,
  Send,
  CheckSquare,
  Crown,
  User,
  Settings,
  Save,
  Shield,
  AlertTriangle,
  Ticket,
  Plus,
  Edit,
  Power,
  Ban,
  Info,
  History,
  Key,
  Home,
  LogOut,
  FileText,
  BarChart,
  LineChart as LineChartIcon,
  Filter,
  Link as LinkIcon,
  Users,
  ShieldAlert,
  ThumbsUp,
  ThumbsDown,
  Percent
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';

const AdminDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [contentHistory, setContentHistory] = useState([]);
  const [contentHistoryLoading, setContentHistoryLoading] = useState(false);
  const [freeGenerationsChange, setFreeGenerationsChange] = useState(0);
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());

  // Admin Logs State
  const [adminLogs, setAdminLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Anti-Fraud State
  const [fraudLogs, setFraudLogs] = useState([]);
  const [suspectedCommissions, setSuspectedCommissions] = useState([]);
  const [loadingFraud, setLoadingFraud] = useState(false);
  const [fraudReviewNote, setFraudReviewNote] = useState('');

  // Password Reset State
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetStep, setResetStep] = useState('initial'); // initial, verifying
  const [resetTargetUser, setResetTargetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [adminAuthCode, setAdminAuthCode] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Coupon State
  const [coupons, setCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [isCouponDialogOpen, setIsCouponDialogOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discount_type: 'percent', // percent or fixed
    discount_value: 0,
    applies_to: 'first_month', // first_month or all
    usage_limit: '',
    active: true,
    start_date: '',
    end_date: '',
    partner_email: '',
    commission_percent: 0
  });
  const [couponUsages, setCouponUsages] = useState([]);
  const [usagesLoading, setUsagesLoading] = useState(false);

  // Chart State
  const [chartPeriod, setChartPeriod] = useState('1M'); // 1D, 5D, 1M, 6M, YTD, 1A, 5A, MAX
  const [chartData, setChartData] = useState([]);

  // Twilio Config State
  const [twilioConfig, setTwilioConfig] = useState({
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_phone_number: ''
  });

  // SendGrid Config State
  const [sendGridConfig, setSendGridConfig] = useState({
    sendgrid_api_key: '',
    sendgrid_from_email: '',
    sendgrid_from_name: ''
  });

  const [savingConfig, setSavingConfig] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    const { data, error } = await getAllUsersWithProfiles();
    if (error) {
      toast({
        title: 'Erro ao buscar usuários',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      setUsers(data || []);
    }
    setLoading(false);
  };

  const fetchLogs = async () => {
    setLoadingLogs(true);
    const { data, error } = await getAdminLogs();
    if (error) {
        toast({ title: 'Erro ao buscar logs', description: error.message, variant: 'destructive' });
    } else {
        setAdminLogs(data || []);
    }
    setLoadingLogs(false);
  };

  const fetchFraudData = async () => {
      setLoadingFraud(true);
      const { data: logs, error: logError } = await getFraudLogs();
      const { data: sus, error: susError } = await getSuspectedCommissions();
      
      if (logError || susError) {
          toast({ title: 'Erro anti-fraude', description: 'Falha ao buscar dados de segurança.', variant: 'destructive' });
      } else {
          setFraudLogs(logs || []);
          setSuspectedCommissions(sus || []);
      }
      setLoadingFraud(false);
  };

  const fetchCoupons = async () => {
    setCouponsLoading(true);
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast({ title: 'Erro ao buscar cupons', description: error.message, variant: 'destructive' });
      return;
    }
    
    // Enrich with partner emails manually
    const partnerIds = [...new Set(data.filter(c => c.partner_id).map(c => c.partner_id))];
    let partnerMap = {};
    if (partnerIds.length > 0) {
        const { data: partners } = await supabase
            .from('profiles')
            .select('id, email')
            .in('id', partnerIds);
        if (partners) {
            partners.forEach(p => partnerMap[p.id] = p.email);
        }
    }

    const enriched = data.map(c => ({
        ...c,
        partner_email: c.partner_id ? (partnerMap[c.partner_id] || 'ID: ' + c.partner_id.slice(0,8)) : null
    }));

    setCoupons(enriched);
    setCouponsLoading(false);
  };

  const fetchCouponUsages = async () => {
    setUsagesLoading(true);
    const { data, error } = await supabase
      .from('coupon_usages')
      .select(`
        *,
        coupons (code),
        profiles (email)
      `)
      .order('used_at', { ascending: false });

    if (error) {
       console.error("Error fetching usages:", error);
    } else {
       setCouponUsages(data || []);
    }
    setUsagesLoading(false);
  };

  const fetchConfig = async () => {
    try {
      const keysToFetch = [
        'twilio_account_sid', 'twilio_auth_token', 'twilio_phone_number',
        'sendgrid_api_key', 'sendgrid_from_email', 'sendgrid_from_name'
      ];
      
      const { data, error } = await supabase
        .from('system_config')
        .select('key, value')
        .in('key', keysToFetch);

      if (data) {
        const tConfig = { ...twilioConfig };
        const sConfig = { ...sendGridConfig };

        data.forEach(item => {
          if (item.key in tConfig) tConfig[item.key] = item.value;
          if (item.key in sConfig) {
             if (item.key === 'sendgrid_api_key' && item.value) {
                 sConfig[item.key] = '••••••••••••••••'; 
             } else {
                 sConfig[item.key] = item.value;
             }
          }
        });
        setTwilioConfig(tConfig);
        setSendGridConfig(sConfig);
      }
    } catch (err) {
      console.error("Error fetching config", err);
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || !checkIsAdmin(user))) {
      toast({
        title: 'Acesso negado',
        description: 'Você não tem permissão para acessar o painel de administração.',
        variant: 'destructive',
      });
      navigate('/');
    } else if (user && checkIsAdmin(user)) {
      fetchUsers();
      fetchConfig();
      fetchCoupons();
      fetchCouponUsages();
      fetchFraudData();
      if (user.email === 'arthurtkgamers@gmail.com') {
          fetchLogs();
      }
    }
  }, [user, authLoading, navigate]);

  // Chart Data Processing Effect
  useEffect(() => {
    if (couponUsages.length === 0) {
      setChartData([]);
      return;
    }

    const processChartData = () => {
      const now = new Date();
      let startDate = new Date();

      switch (chartPeriod) {
        case '1D':
          startDate.setDate(now.getDate() - 1);
          break;
        case '5D':
          startDate.setDate(now.getDate() - 5);
          break;
        case '1M':
          startDate.setMonth(now.getMonth() - 1);
          break;
        case '6M':
          startDate.setMonth(now.getMonth() - 6);
          break;
        case 'YTD':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        case '1A':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
        case '5A':
          startDate.setFullYear(now.getFullYear() - 5);
          break;
        case 'MAX':
          startDate = new Date(0); // Epoch
          break;
        default:
          startDate.setMonth(now.getMonth() - 1);
      }

      const filteredUsages = couponUsages.filter(usage => {
        const usageDate = new Date(usage.used_at);
        return usageDate >= startDate && usageDate <= now;
      });

      const groupedData = {};
      
      if (chartPeriod !== 'MAX' && chartPeriod !== '5A') {
        let currentIterDate = new Date(startDate);
        if(currentIterDate > now) currentIterDate = new Date(now.setDate(now.getDate() - 30));

        while (currentIterDate <= now) {
            const dateStr = currentIterDate.toISOString().split('T')[0];
            groupedData[dateStr] = 0;
            currentIterDate.setDate(currentIterDate.getDate() + 1);
        }
      }

      filteredUsages.forEach(usage => {
        const dateStr = new Date(usage.used_at).toISOString().split('T')[0];
        if (groupedData[dateStr] !== undefined) {
           groupedData[dateStr] += 1;
        } else if (chartPeriod === 'MAX' || chartPeriod === '5A') {
           groupedData[dateStr] = (groupedData[dateStr] || 0) + 1;
        }
      });

      const finalData = Object.entries(groupedData)
        .map(([date, count]) => ({
          date,
          formattedDate: new Date(date).toLocaleDateString(undefined, { day: '2-digit', month: 'short' }),
          count
        }))
        .sort((a, b) => new Date(a.date) - new Date(b.date));

      setChartData(finalData);
    };

    processChartData();
  }, [couponUsages, chartPeriod]);

  // ... (User Actions) ...
  const handleUpdateFreeGenerations = async (userId) => {
    if (freeGenerationsChange === 0) return;
    const { error } = await updateFreeGenerations(userId, freeGenerationsChange);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Sucesso', description: 'Gerações gratuitas atualizadas.' });
      fetchUsers();
      setFreeGenerationsChange(0);
    }
  };

  const handleDeleteUser = async (userId, userEmail) => {
    if (!window.confirm(`Tem certeza que deseja DELETAR o usuário ${userEmail}? Esta ação é irreversível.`)) return;
    const { error } = await deleteUserAccount(userId);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Sucesso', description: `Usuário ${userEmail} deletado.` });
      setSelectedUserIds(prev => {
          const next = new Set(prev);
          next.delete(userId);
          return next;
      });
      fetchUsers();
    }
  };

  const handleToggleEmailConfirmation = async (userId, isConfirmed) => {
    if (isConfirmed && !window.confirm("Isso removerá o status de verificação do usuário. Continuar?")) {
        return;
    }
    const { error } = await setEmailConfirmation(userId, !isConfirmed);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Sucesso', description: `Status de confirmação de email atualizado.` });
      fetchUsers();
    }
  };

  const handleResendVerification = async (userId, email) => {
    toast({ title: "Enviando...", description: "Solicitando reenvio de email de confirmação." });
    const { error } = await resendVerificationEmail(userId, email);
    if (error) {
        toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
        toast({ title: 'Email Enviado', description: `Novo código de verificação enviado para ${email}.` });
    }
  };
  
  const initiatePasswordReset = async (user) => {
    setResetTargetUser(user);
    setResetStep('initial');
    setNewPassword('');
    setAdminAuthCode('');
    setResetDialogOpen(true);
  };

  const handleSendAdminCode = async () => {
     setResetLoading(true);
     const { success, error } = await sendPasswordResetEmail();
     if (error) {
        toast({ title: "Erro no envio", description: error.message, variant: "destructive" });
        setResetLoading(false);
     } else {
        toast({ title: "Código Enviado", description: "Verifique seu email de administrador." });
        setResetStep('verifying');
        setResetLoading(false);
     }
  };

  const handleCompleteReset = async () => {
     if (!newPassword || newPassword.length < 6) {
        toast({ title: "Senha Inválida", description: "Mínimo 6 caracteres.", variant: "destructive" });
        return;
     }
     if (!adminAuthCode || adminAuthCode.length !== 6) {
        toast({ title: "Código Inválido", description: "Código deve ter 6 dígitos.", variant: "destructive" });
        return;
     }

     setResetLoading(true);
     const { success, error } = await completeAdminPasswordReset(resetTargetUser.id, newPassword, adminAuthCode);

     if (error) {
        toast({ title: "Falha na redefinição", description: error.message || "Erro desconhecido", variant: "destructive" });
     } else {
        toast({ title: "Sucesso!", description: `Senha de ${resetTargetUser.email} atualizada com segurança.`, className: "bg-green-600 border-green-500 text-white" });
        setResetDialogOpen(false);
     }
     setResetLoading(false);
  };
  
  const handleViewContentHistory = async (userId) => {
    setSelectedUser(users.find(u => u.id === userId));
    setContentHistoryLoading(true);
    const { data, error } = await getUserContentHistory(userId);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      setContentHistory([]);
    } else {
      setContentHistory(data);
    }
    setContentHistoryLoading(false);
  };

  const handleToggleAdminStatus = async (userId, currentAdminStatus, userEmail) => {
    if (user.email !== 'arthurtkgamers@gmail.com') {
      toast({ title: 'Acesso Negado', description: 'Apenas arthurtkgamers@gmail.com pode promover usuários a admin.', variant: "destructive" });
      return;
    }
    const action = currentAdminStatus ? 'REMOVER' : 'CONCEDER';
    if (!window.confirm(`Tem certeza que deseja ${action} privilégios de ADMIN para ${userEmail}?`)) return;
    const { error } = await updateUserAdminStatus(userId, !currentAdminStatus);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: "destructive" });
    } else {
      toast({ title: 'Sucesso', description: `Status de administrador de ${userEmail} atualizado.` });
      if (user.email === 'arthurtkgamers@gmail.com') fetchLogs();
      fetchUsers();
    }
  };

  const handleResolveFraud = async (commission, action) => {
      if(!fraudReviewNote && action === 'reject') {
          toast({ title: "Observação Obrigatória", description: "Adicione uma nota ao rejeitar.", variant: "destructive" });
          return;
      }
      
      const { error } = await resolveFraudCommission(commission.id, action, fraudReviewNote);
      if (error) {
          toast({ title: "Erro", description: error.message, variant: "destructive" });
      } else {
          toast({ title: "Resolvido", description: `Comissão ${action === 'approve' ? 'aprovada' : 'rejeitada'} com sucesso.` });
          fetchFraudData();
          setFraudReviewNote('');
      }
  };

  const handleSaveConfig = async (e, type) => {
    e.preventDefault();
    setSavingConfig(true);
    let configToSave = {};
    if (type === 'twilio') {
        if (!twilioConfig.twilio_account_sid || !twilioConfig.twilio_auth_token || !twilioConfig.twilio_phone_number) {
            toast({ title: "Atenção", description: "Campos do Twilio incompletos.", variant: "destructive" });
            setSavingConfig(false);
            return;
        }
        configToSave = twilioConfig;
    } else if (type === 'sendgrid') {
        configToSave = { ...sendGridConfig };
        if (configToSave.sendgrid_api_key === '••••••••••••••••') {
            delete configToSave.sendgrid_api_key;
        }
        if (Object.keys(configToSave).length === 0) {
            setSavingConfig(false);
            return;
        }
    }
    try {
      const upserts = Object.entries(configToSave).map(([key, value]) => ({ key, value, updated_at: new Date() }));
      const { error } = await supabase.from('system_config').upsert(upserts, { onConflict: 'key' });
      if (error) throw error;
      toast({ title: "Configurações salvas!", description: "Dados atualizados com sucesso.", className: "bg-green-600 border-green-500 text-white" });
    } catch (error) {
      console.error("Failed to save config:", error);
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } finally {
      setSavingConfig(false);
    }
  };

  // --- Coupon Logic ---

  const handleCreateCoupon = () => {
    setEditingCoupon(null);
    setCouponForm({
      code: '',
      description: '',
      discount_type: 'percent',
      discount_value: 10,
      applies_to: 'first_month',
      usage_limit: '',
      active: true,
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      partner_email: '',
      commission_percent: 0
    });
    setIsCouponDialogOpen(true);
  };

  const handleEditCoupon = (coupon) => {
    setEditingCoupon(coupon);
    setCouponForm({
      code: coupon.code,
      description: coupon.description || '',
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      applies_to: coupon.applies_to,
      usage_limit: coupon.usage_limit || '',
      active: coupon.active,
      start_date: coupon.start_date ? new Date(coupon.start_date).toISOString().split('T')[0] : '',
      end_date: coupon.end_date ? new Date(coupon.end_date).toISOString().split('T')[0] : '',
      partner_email: coupon.partner_email || '',
      commission_percent: coupon.commission_percent || 0
    });
    setIsCouponDialogOpen(true);
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm.code || !couponForm.discount_value) {
      toast({ title: "Erro", description: "Código e Valor são obrigatórios.", variant: "destructive" });
      return;
    }
    
    let partnerId = null;
    if (couponForm.partner_email && couponForm.partner_email.trim() !== '') {
        const { data: pid, error: pError } = await supabase.rpc('get_user_id_by_email', { email_input: couponForm.partner_email.trim() });
        if (pError || !pid) {
             toast({ title: "Erro", description: "Email do parceiro não encontrado no sistema.", variant: "destructive" });
             return;
        }
        partnerId = pid;
    }

    const payload = {
      code: couponForm.code.toUpperCase().trim(),
      description: couponForm.description,
      discount_type: couponForm.discount_type,
      discount_value: parseFloat(couponForm.discount_value),
      applies_to: couponForm.applies_to,
      usage_limit: couponForm.usage_limit ? parseInt(couponForm.usage_limit) : null,
      active: couponForm.active,
      start_date: couponForm.start_date || null,
      end_date: couponForm.end_date || null,
      partner_id: partnerId,
      commission_percent: parseFloat(couponForm.commission_percent || 0)
    };

    let error;
    if (editingCoupon) {
      const { error: updateError } = await supabase
        .from('coupons')
        .update(payload)
        .eq('id', editingCoupon.id);
      error = updateError;
    } else {
      const { error: insertError } = await supabase
        .from('coupons')
        .insert([payload]);
      error = insertError;
    }

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Sucesso", description: `Cupom ${editingCoupon ? 'atualizado' : 'criado'}!` });
      setIsCouponDialogOpen(false);
      fetchCoupons();
    }
  };

  const toggleCouponStatus = async (coupon) => {
    const { error } = await supabase
      .from('coupons')
      .update({ active: !coupon.active })
      .eq('id', coupon.id);
      
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      fetchCoupons();
    }
  };

  const deleteCoupon = async (coupon) => {
    if (!window.confirm(`Excluir cupom ${coupon.code}? Esta ação não poderá ser desfeita.`)) return;
    
    const { error } = await supabase.from('coupons').delete().eq('id', coupon.id);
    
    if (error) {
      if (error.code === '23503') {
         toast({ 
             title: "Impossível Excluir", 
             description: "Este cupom possui vínculos de integridade restritos.", 
             variant: "destructive" 
         });
      } else {
         toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" });
      }
    } else {
      toast({ title: "Cupom excluído", description: "O registro do cupom foi removido com sucesso." });
      fetchCoupons();
      fetchCouponUsages();
    }
  };

  const getCouponStatusBadge = (coupon) => {
     const now = new Date();
     const isExpired = coupon.end_date && new Date(coupon.end_date) < now;
     const isNotStarted = coupon.start_date && new Date(coupon.start_date) > now;
     const isLimitReached = coupon.usage_limit && (coupon.usage_count || 0) >= coupon.usage_limit;
     if (!coupon.active) return <Badge className="bg-red-900/50 text-red-400 border-red-800">Inativo</Badge>;
     if (isExpired) return <Badge className="bg-orange-900/50 text-orange-400 border-orange-800">Expirado</Badge>;
     if (isNotStarted) return <Badge className="bg-blue-900/50 text-blue-400 border-blue-800">Agendado</Badge>;
     if (isLimitReached) return <Badge className="bg-yellow-900/50 text-yellow-400 border-yellow-800">Esgotado</Badge>;
     return <Badge className="bg-green-900/50 text-green-400 border-green-800">Ativo</Badge>;
  };

  const handleSelectAll = () => {
    if (selectedUserIds.size === users.length) {
        setSelectedUserIds(new Set());
    } else {
        const newSet = new Set();
        users.forEach(u => newSet.add(u.id));
        setSelectedUserIds(newSet);
    }
  };
  const handleSelectUser = (userId) => {
    const newSet = new Set(selectedUserIds);
    if (newSet.has(userId)) newSet.delete(userId);
    else newSet.add(userId);
    setSelectedUserIds(newSet);
  };
  const handleSendWhatsApp = async (userId, phone, isBulk = false) => {
    if (!isBulk && !phone) { toast({ title: "Erro", description: "Sem telefone.", variant: "destructive" }); return; }
    const cleanPhone = phone ? phone.replace(/\D/g, '') : '';
    if (!isBulk && cleanPhone) window.open(`https://wa.me/${cleanPhone}?text=Olá!%20Mensagem%20do%20MedContent%20Pro.`, '_blank');
    const { error } = await bulkUpdateWhatsAppStatus([userId], true);
    if (error) toast({ title: "Erro", description: "Falha ao atualizar status.", variant: "destructive" });
    else { if (!isBulk) { toast({ title: "Sucesso", description: "Marcado como Enviado." }); fetchUsers(); } }
  };
  const handleBulkSendWhatsApp = async () => {
    if (selectedUserIds.size === 0) return;
    if (!window.confirm(`Enviar para ${selectedUserIds.size} usuários?`)) return;
    const { error } = await bulkUpdateWhatsAppStatus(Array.from(selectedUserIds), true);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { 
        toast({ title: "Processo Concluído", description: "Usuários marcados." }); 
        setSelectedUserIds(new Set()); 
        fetchUsers(); 
    }
  };
  const handleManualMarkAsSent = async () => {
    if (selectedUserIds.size === 0) return;
    if (!window.confirm(`Marcar ${selectedUserIds.size} como enviados?`)) return;
    const { error } = await bulkUpdateWhatsAppStatus(Array.from(selectedUserIds), true);
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
    else { 
        toast({ title: "Status Atualizado", description: "Usuários marcados." }); 
        setSelectedUserIds(new Set()); 
        fetchUsers(); 
    }
  };
  const renderPlanBadge = (user) => {
    const status = user.subscription_status;
    if (status === 'active') return <Badge className="bg-purple-600 hover:bg-purple-700 text-white border-none gap-1"><Crown className="h-3 w-3" /> Pro</Badge>;
    if (status === 'canceled') return <div className="flex items-center gap-2"><Badge variant="outline" className="border-red-600 text-red-400 gap-1"><Ban className="h-3 w-3" /> Cancelado</Badge>{user.cancellation_reason && (<Dialog><DialogTrigger asChild><Button variant="ghost" size="icon" className="h-6 w-6 text-gray-400 hover:text-white rounded-full"><Info className="h-4 w-4" /></Button></DialogTrigger><DialogContent className="bg-[#1f2937] border-gray-700 text-white"><DialogHeader><DialogTitle>Motivo</DialogTitle></DialogHeader><div className="bg-[#111828] p-4 rounded-md text-gray-300">{user.cancellation_reason}</div></DialogContent></Dialog>)}</div>;
    if (status === 'past_due' || status === 'unpaid' || status === 'incomplete') return <Badge variant="outline" className="border-yellow-600 text-yellow-400 gap-1"><AlertTriangle className="h-3 w-3" /> Pendente</Badge>;
    return <Badge variant="outline" className="border-gray-600 text-gray-400 gap-1"><User className="h-3 w-3" /> Comum</Badge>;
  };
  const ChartPeriodButton = ({ period, label }) => (
     <Button variant={chartPeriod === period ? "secondary" : "ghost"} size="sm" onClick={() => setChartPeriod(period)} className={cn("text-xs h-7 px-2", chartPeriod === period ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white hover:bg-gray-800")}>{label}</Button>
  );

  if (authLoading || (user && !checkIsAdmin(user))) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#111828] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-3 text-lg">Carregando...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111828] text-white">
      <Helmet>
        <title>Admin Dashboard - MedContent Pro</title>
      </Helmet>

      {/* Header */}
      <header className="py-6 px-4 border-b border-gray-800 bg-[#1f2937]/50 backdrop-blur-sm sticky top-0 z-20">
        <div className="container mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-600/20 rounded-lg border border-blue-500/30">
                  <UserCog className="h-8 w-8 text-blue-500" />
              </div>
              <div>
                  <h1 className="text-2xl font-bold text-white tracking-tight">Painel de Administração</h1>
                  <p className="text-xs text-gray-400">Gerenciamento do Sistema</p>
              </div>
          </div>
          <div className="flex items-center gap-4">
              {/* Removed the admin profile section showing "arthurtkgamers@gmail.com" */}
              <div className="h-8 w-px bg-gray-700 mx-2 hidden md:block"></div>
              <div className="flex gap-2">
                  <Button onClick={() => {fetchUsers(); fetchFraudData();}} variant="outline" size="sm" className="text-gray-300 border-gray-700 hover:bg-gray-700 hover:text-white gap-2"><RefreshCcw className="w-4 h-4" /> <span className="hidden sm:inline">Atualizar</span></Button>
                  <Button onClick={() => navigate('/')} variant="default" size="sm" className="bg-gray-800 hover:bg-gray-700 text-white border border-gray-700"><Home className="w-4 h-4 mr-2" /> Voltar</Button>
              </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-7xl py-8">
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="bg-[#1f2937] border border-gray-800">
             <TabsTrigger value="users">Usuários</TabsTrigger>
             <TabsTrigger value="coupons">Cupons</TabsTrigger>
             <TabsTrigger value="config">Configurações</TabsTrigger>
             {user?.email === 'arthurtkgamers@gmail.com' && (<TabsTrigger value="logs">Logs</TabsTrigger>)}
             <TabsTrigger value="antifraud" className="data-[state=active]:bg-red-900/20 data-[state=active]:text-red-400"><ShieldAlert className="w-4 h-4 mr-2"/> Anti-Fraude</TabsTrigger>
          </TabsList>
          
          <TabsContent value="antifraud" className="space-y-6">
              {/* Suspected Commissions Section */}
              <div className="space-y-4">
                  <div className="flex items-center gap-3">
                      <div className="bg-yellow-900/30 p-2 rounded-lg border border-yellow-700/50"><AlertTriangle className="w-6 h-6 text-yellow-500" /></div>
                      <div>
                          <h2 className="text-xl font-bold text-white">Comissões Suspeitas</h2>
                          <p className="text-gray-400 text-sm">Transações retidas por regras de segurança.</p>
                      </div>
                  </div>
                  <Card className="bg-[#1f2937] border-gray-800">
                      <CardContent className="p-0">
                          <Table>
                              <TableHeader className="bg-[#111828]">
                                  <TableRow className="border-gray-700">
                                      <TableHead className="text-gray-300">Data</TableHead>
                                      <TableHead className="text-gray-300">Parceiro</TableHead>
                                      <TableHead className="text-gray-300">Usuário</TableHead>
                                      <TableHead className="text-gray-300">Cupom</TableHead>
                                      <TableHead className="text-gray-300">Motivo da Suspeita</TableHead>
                                      <TableHead className="text-right text-gray-300">Ação</TableHead>
                                  </TableRow>
                              </TableHeader>
                              <TableBody>
                                  {suspectedCommissions.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">Nenhuma comissão sob suspeita no momento.</TableCell></TableRow> : suspectedCommissions.map(comm => (
                                      <TableRow key={comm.id} className="border-gray-700 bg-red-900/10">
                                          <TableCell>{new Date(comm.created_at).toLocaleDateString()}</TableCell>
                                          <TableCell><Badge variant="outline" className="border-purple-500/50 text-purple-400">{comm.partner?.email}</Badge></TableCell>
                                          <TableCell>{comm.user?.email}</TableCell>
                                          <TableCell><span className="font-mono text-yellow-400">{comm.coupons?.code}</span></TableCell>
                                          <TableCell className="max-w-xs text-sm text-red-300">{comm.suspected_reason}</TableCell>
                                          <TableCell className="text-right">
                                              <Dialog>
                                                  <DialogTrigger asChild><Button size="sm" variant="outline" className="border-gray-600">Revisar</Button></DialogTrigger>
                                                  <DialogContent className="bg-[#1f2937] border-gray-700 text-white">
                                                      <DialogHeader><DialogTitle>Revisão de Fraude</DialogTitle><DialogDescription>Decida sobre a liberação desta comissão.</DialogDescription></DialogHeader>
                                                      <div className="space-y-4 py-4">
                                                          <div className="bg-[#111828] p-4 rounded text-sm text-gray-300 space-y-2">
                                                              <p><strong>Parceiro:</strong> {comm.partner?.email}</p>
                                                              <p><strong>Motivo:</strong> {comm.suspected_reason}</p>
                                                              <p><strong>Valor:</strong> R$ {comm.commission_value}</p>
                                                          </div>
                                                          <div className="space-y-2">
                                                              <Label>Nota de Revisão (Obrigatório para rejeição)</Label>
                                                              <Input value={fraudReviewNote} onChange={e => setFraudReviewNote(e.target.value)} className="bg-[#111828]" placeholder="Ex: Tráfego legítimo validado..." />
                                                          </div>
                                                      </div>
                                                      <DialogFooter className="gap-2 sm:gap-0">
                                                          <Button variant="destructive" onClick={() => handleResolveFraud(comm, 'reject')} className="gap-2"><ThumbsDown className="w-4 h-4"/> Rejeitar</Button>
                                                          <Button className="bg-green-600 hover:bg-green-500 gap-2" onClick={() => handleResolveFraud(comm, 'approve')}><ThumbsUp className="w-4 h-4"/> Aprovar</Button>
                                                      </DialogFooter>
                                                  </DialogContent>
                                              </Dialog>
                                          </TableCell>
                                      </TableRow>
                                  ))}
                              </TableBody>
                          </Table>
                      </CardContent>
                  </Card>
              </div>

              {/* Fraud Logs Section */}
              <div className="space-y-4 pt-6">
                  <div className="flex items-center gap-3">
                      <div className="bg-gray-800 p-2 rounded-lg border border-gray-700"><Shield className="w-6 h-6 text-gray-400" /></div>
                      <div>
                          <h2 className="text-xl font-bold text-white">Log de Atividades Bloqueadas</h2>
                          <p className="text-gray-400 text-sm">Histórico de tentativas de fraude e bloqueios automáticos.</p>
                      </div>
                  </div>
                  <div className="bg-[#1f2937] border border-gray-800 rounded-lg shadow-xl overflow-hidden">
                      <ScrollArea className="h-[400px]">
                      <Table>
                          <TableHeader className="bg-[#111828] sticky top-0 z-10">
                              <TableRow className="border-gray-700">
                                  <TableHead className="text-gray-300">Data/Hora</TableHead>
                                  <TableHead className="text-gray-300">Parceiro</TableHead>
                                  <TableHead className="text-gray-300">Usuário (Alvo)</TableHead>
                                  <TableHead className="text-gray-300">Detecção</TableHead>
                                  <TableHead className="text-gray-300">Ação Automática</TableHead>
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {fraudLogs.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center py-8 text-gray-500">Nenhum evento registrado.</TableCell></TableRow> : fraudLogs.map(log => (
                                  <TableRow key={log.id} className="border-gray-700 hover:bg-gray-800/50">
                                      <TableCell className="text-gray-400 text-xs">{new Date(log.created_at).toLocaleString()}</TableCell>
                                      <TableCell className="text-sm">{log.partner?.email}</TableCell>
                                      <TableCell className="text-sm">{log.profiles?.email}</TableCell>
                                      <TableCell><span className="text-xs font-mono bg-gray-800 px-2 py-1 rounded text-red-300">{log.reason}</span></TableCell>
                                      <TableCell>
                                          {log.action_taken === 'blocked' ? 
                                              <Badge className="bg-red-900/50 text-red-400 border-red-800">Bloqueado</Badge> : 
                                              <Badge className="bg-yellow-900/50 text-yellow-400 border-yellow-800">Sinalizado</Badge>
                                          }
                                      </TableCell>
                                  </TableRow>
                              ))}
                          </TableBody>
                      </Table>
                      </ScrollArea>
                  </div>
              </div>
          </TabsContent>

          {user?.email === 'arthurtkgamers@gmail.com' && (
            <TabsContent value="logs">
                 {/* ... Logs Table ... */}
                 <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-semibold flex items-center gap-2">
                    <FileText className="w-6 h-6 text-gray-400" /> Logs de Criação de Admin
                  </h2>
                   <Button onClick={fetchLogs} variant="outline" size="sm" className="text-gray-300 border-gray-700 hover:bg-gray-700 hover:text-white gap-2">
                      <RefreshCcw className={`w-4 h-4 ${loadingLogs ? 'animate-spin' : ''}`} /> Atualizar
                  </Button>
                </div>
                <div className="bg-[#1f2937] border border-gray-800 rounded-lg shadow-xl overflow-hidden">
                    <Table>
                        <TableHeader className="bg-[#111828]">
                            <TableRow className="border-gray-700"><TableHead className="text-gray-300">Data/Hora</TableHead><TableHead className="text-gray-300">Email do Admin Alvo</TableHead><TableHead className="text-gray-300">Email de Quem Executou</TableHead><TableHead className="text-center text-gray-300">Ação</TableHead></TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingLogs ? <TableRow><TableCell colSpan={4} className="text-center py-8"><Loader2 className="animate-spin w-5 h-5 mx-auto" /></TableCell></TableRow> : adminLogs.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-8 text-gray-500">Nenhum registro.</TableCell></TableRow> : adminLogs.map((log) => (<TableRow key={log.id} className="border-gray-700"><TableCell className="text-gray-300">{new Date(log.created_at).toLocaleDateString()}</TableCell><TableCell className="text-white">{log.target_user_email}</TableCell><TableCell className="text-gray-400">{log.performed_by_email}</TableCell><TableCell className="text-center">{log.action_type}</TableCell></TableRow>))}
                        </TableBody>
                    </Table>
                </div>
            </TabsContent>
          )}

          <TabsContent value="coupons" className="space-y-6">
            {/* Chart Section */}
            <Card className="bg-[#1f2937] border-gray-800 shadow-xl">
               <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-4">
                     <div>
                        <CardTitle className="text-lg font-semibold flex items-center gap-2"><LineChartIcon className="w-5 h-5 text-blue-400" /> Tendência de Uso</CardTitle>
                        <CardDescription className="text-gray-400">Quantidade de cupons utilizados.</CardDescription>
                     </div>
                     <div className="flex items-center gap-1 bg-[#111828] p-1 rounded-lg border border-gray-700">
                        <ChartPeriodButton period="1D" label="1D" /><ChartPeriodButton period="5D" label="5D" /><ChartPeriodButton period="1M" label="1M" /><ChartPeriodButton period="6M" label="6M" /><ChartPeriodButton period="YTD" label="YTD" /><ChartPeriodButton period="1A" label="1A" /><ChartPeriodButton period="5A" label="5A" /><ChartPeriodButton period="MAX" label="Máx" />
                     </div>
                  </div>
               </CardHeader>
               <CardContent>
                  <div className="h-[300px] w-full mt-2">
                     {usagesLoading ? <div className="h-full flex items-center justify-center text-gray-500"><Loader2 className="w-8 h-8 animate-spin" /></div> : chartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                           <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                              <defs><linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient></defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" />
                              <XAxis dataKey="formattedDate" stroke="#9ca3af" tick={{fontSize: 12}} />
                              <YAxis stroke="#9ca3af" tick={{fontSize: 12}} allowDecimals={false} />
                              <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} />
                              <Area type="monotone" dataKey="count" stroke="#3b82f6" fillOpacity={1} fill="url(#colorUsage)" />
                           </AreaChart>
                        </ResponsiveContainer>
                     ) : <div className="h-full flex items-center justify-center text-gray-500 border border-dashed border-gray-700 rounded-lg">Sem dados.</div>}
                  </div>
               </CardContent>
            </Card>

             {/* Coupon Management */}
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-2xl font-semibold flex items-center gap-2"><Ticket className="w-6 h-6 text-yellow-400" /> Gerenciar Cupons</h2>
               <div className="flex gap-2">
                   <Button onClick={fetchCouponUsages} variant="outline" className="text-gray-300 border-gray-700 hover:bg-gray-700"><History className="w-4 h-4 mr-2" /> Atualizar</Button>
                   <Button onClick={handleCreateCoupon} className="bg-blue-600 hover:bg-blue-500"><Plus className="w-4 h-4 mr-2" /> Novo Cupom</Button>
               </div>
             </div>
             
             <div className="grid gap-6">
                 {/* Coupons List */}
                 <div className="bg-[#1f2937] border border-gray-800 rounded-lg shadow-xl overflow-hidden">
                   <Table>
                     <TableHeader className="bg-[#111828]">
                       <TableRow className="border-gray-700">
                         <TableHead className="text-gray-300">Código</TableHead>
                         <TableHead className="text-gray-300">Parceiro</TableHead>
                         <TableHead className="text-gray-300">Desconto</TableHead>
                         <TableHead className="text-gray-300">Validade</TableHead>
                         <TableHead className="text-center text-gray-300">Usos</TableHead>
                         <TableHead className="text-center text-gray-300">Status</TableHead>
                         <TableHead className="text-right text-gray-300">Ações</TableHead>
                       </TableRow>
                     </TableHeader>
                     <TableBody>
                       {coupons.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">Nenhum cupom criado.</TableCell></TableRow> : coupons.map(coupon => (
                           <TableRow key={coupon.id} className="border-gray-700 hover:bg-gray-800/50">
                             <TableCell>
                               <div className="flex flex-col">
                                 <span className="font-bold text-white tracking-wide">{coupon.code}</span>
                                 <span className="text-xs text-gray-400">{coupon.description}</span>
                               </div>
                             </TableCell>
                             <TableCell>
                                 {coupon.partner_email ? (
                                    <div className="flex flex-col">
                                        <Badge variant="outline" className="border-purple-500/50 text-purple-400 mb-1">{coupon.partner_email}</Badge>
                                        {coupon.commission_percent > 0 && (
                                            <span className="text-[10px] text-gray-400">Comissão: {coupon.commission_percent}%</span>
                                        )}
                                    </div>
                                 ) : <span className="text-gray-600">-</span>}
                             </TableCell>
                             <TableCell>
                               <Badge variant="outline" className="border-blue-500 text-blue-400">{coupon.discount_type === 'percent' ? `${coupon.discount_value}%` : `R$ ${coupon.discount_value}`}</Badge>
                             </TableCell>
                             <TableCell><div className="text-sm text-gray-300">{coupon.start_date ? new Date(coupon.start_date).toLocaleDateString() : 'Imediato'} → {coupon.end_date ? new Date(coupon.end_date).toLocaleDateString() : '∞'}</div></TableCell>
                             <TableCell className="text-center"><span className="text-gray-300">{coupon.usage_count || 0} / {coupon.usage_limit || '∞'}</span></TableCell>
                             <TableCell className="text-center">{getCouponStatusBadge(coupon)}</TableCell>
                             <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                   <Button size="icon" variant="ghost" onClick={() => handleEditCoupon(coupon)} title="Editar"><Edit className="w-4 h-4 text-gray-400 hover:text-white" /></Button>
                                   <Button size="icon" variant="ghost" onClick={() => toggleCouponStatus(coupon)}><Power className={cn("w-4 h-4", coupon.active ? "text-green-500" : "text-red-500")} /></Button>
                                   <Button size="icon" variant="ghost" onClick={() => deleteCoupon(coupon)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                                </div>
                             </TableCell>
                           </TableRow>
                       ))}
                     </TableBody>
                   </Table>
                 </div>

                 {/* Coupon Usage History */}
                 <div className="bg-[#1f2937] border border-gray-800 rounded-lg shadow-xl overflow-hidden p-6">
                    <div className="flex items-center justify-between mb-4"><h3 className="text-lg font-semibold text-white">Histórico de Uso Recente</h3></div>
                    <ScrollArea className="h-[300px]">
                        <Table>
                            <TableHeader className="bg-[#111828]">
                                <TableRow className="border-gray-700"><TableHead className="text-gray-300">Data</TableHead><TableHead className="text-gray-300">Cupom</TableHead><TableHead className="text-gray-300">Usuário</TableHead><TableHead className="text-gray-300">Plano</TableHead></TableRow>
                            </TableHeader>
                            <TableBody>
                                {couponUsages.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-6 text-gray-500">Nenhum uso registrado.</TableCell></TableRow> : couponUsages.map(usage => (
                                    <TableRow key={usage.id} className="border-gray-700">
                                        <TableCell className="text-gray-400">{new Date(usage.used_at).toLocaleDateString()} {new Date(usage.used_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</TableCell>
                                        <TableCell className="font-mono text-green-400 font-bold">{usage.coupon_code || usage.coupons?.code || '???'}</TableCell>
                                        <TableCell className="text-white">{usage.profiles?.email || 'Deletado'}</TableCell>
                                        <TableCell><Badge variant="outline" className="text-gray-400 border-gray-600">{usage.subscription_plan}</Badge></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                 </div>
             </div>

             {/* Coupon Dialog */}
             <Dialog open={isCouponDialogOpen} onOpenChange={setIsCouponDialogOpen}>
               <DialogContent className="bg-[#1f2937] border-gray-700 text-white sm:max-w-lg">
                 <DialogHeader>
                   <DialogTitle>{editingCoupon ? 'Editar Cupom' : 'Criar Novo Cupom'}</DialogTitle>
                   <DialogDescription>Configure as regras do desconto.</DialogDescription>
                 </DialogHeader>
                 <form onSubmit={handleSaveCoupon} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Código do Cupom</Label><Input value={couponForm.code} onChange={e => setCouponForm({...couponForm, code: e.target.value.toUpperCase()})} placeholder="EX: PROMO2024" className="bg-[#111828] border-gray-600 font-mono" required /></div>
                        <div className="space-y-2"><Label>Limite de Usos (Opcional)</Label><Input type="number" value={couponForm.usage_limit} onChange={e => setCouponForm({...couponForm, usage_limit: e.target.value})} placeholder="Ex: 100" className="bg-[#111828] border-gray-600" /></div>
                    </div>
                    <div className="space-y-2"><Label>Descrição</Label><Input value={couponForm.description} onChange={e => setCouponForm({...couponForm, description: e.target.value})} className="bg-[#111828] border-gray-600" /></div>

                    {/* Partner Email & Commission Fields */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="flex items-center gap-2 text-purple-400"><Users className="w-3 h-3"/> Email do Parceiro (Opcional)</Label>
                            <Input 
                                value={couponForm.partner_email} 
                                onChange={e => setCouponForm({...couponForm, partner_email: e.target.value})} 
                                placeholder="parceiro@email.com" 
                                className="bg-[#111828] border-purple-500/30 focus:border-purple-500"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="flex items-center gap-2 text-purple-400">Comissão do Parceiro (%)</Label>
                            <div className="relative">
                                <Input 
                                    type="number" 
                                    min="0"
                                    max="100"
                                    value={couponForm.commission_percent} 
                                    onChange={e => setCouponForm({...couponForm, commission_percent: e.target.value})} 
                                    className="bg-[#111828] border-purple-500/30 focus:border-purple-500 pr-8"
                                    placeholder="Ex: 20"
                                />
                                <span className="absolute right-3 top-2.5 text-purple-400 text-sm">%</span>
                            </div>
                        </div>
                    </div>
                    <div className="text-[10px] text-gray-500 -mt-2">Se preenchido, este usuário terá acesso ao painel de parceiros.</div>


                    <div className="grid grid-cols-2 gap-4 bg-[#111828] p-4 rounded-lg border border-gray-700">
                        <div className="space-y-2"><Label>Tipo</Label><select className="w-full bg-[#1f2937] border border-gray-600 rounded-md h-10 px-3 text-sm" value={couponForm.discount_type} onChange={e => setCouponForm({...couponForm, discount_type: e.target.value})}><option value="percent">%</option><option value="fixed">R$</option></select></div>
                        <div className="space-y-2"><Label>Valor</Label><Input type="number" step="0.01" value={couponForm.discount_value} onChange={e => setCouponForm({...couponForm, discount_value: e.target.value})} className="bg-[#1f2937] border-gray-600" required /></div>
                    </div>
                    <div className="space-y-2"><Label>Aplicar em</Label><select className="w-full bg-[#111828] border border-gray-600 rounded-md h-10 px-3 text-sm" value={couponForm.applies_to} onChange={e => setCouponForm({...couponForm, applies_to: e.target.value})}><option value="first_month">1ª Mensalidade</option><option value="all">Recorrente</option></select></div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label>Início</Label><Input type="date" value={couponForm.start_date} onChange={e => setCouponForm({...couponForm, start_date: e.target.value})} className="bg-[#111828] border-gray-600" /></div>
                        <div className="space-y-2"><Label>Fim</Label><Input type="date" value={couponForm.end_date} onChange={e => setCouponForm({...couponForm, end_date: e.target.value})} className="bg-[#111828] border-gray-600" /></div>
                    </div>
                    <div className="flex items-center space-x-2 pt-2"><Checkbox id="active" checked={couponForm.active} onCheckedChange={checked => setCouponForm({...couponForm, active: checked})} className="border-gray-500 data-[state=checked]:bg-blue-600" /><Label htmlFor="active">Ativo</Label></div>
                    <DialogFooter><Button type="button" variant="ghost" onClick={() => setIsCouponDialogOpen(false)}>Cancelar</Button><Button type="submit" className="bg-blue-600 hover:bg-blue-500">Salvar Cupom</Button></DialogFooter>
                 </form>
               </DialogContent>
             </Dialog>
          </TabsContent>

          <TabsContent value="users">
            {/* Users Table */}
            <div className="flex justify-between items-end mb-6">
              <h2 className="text-2xl font-semibold">Todos os Usuários</h2>
              {selectedUserIds.size > 0 && (<div className="flex items-center gap-3 bg-blue-900/30 p-2 rounded-lg border border-blue-800"><span className="text-sm px-2 text-blue-200">{selectedUserIds.size} selecionados</span><Button size="sm" className="bg-blue-600 gap-2" onClick={handleManualMarkAsSent}><CheckSquare className="h-4 w-4" /> Marcar Enviado</Button><Button size="sm" className="bg-green-600 gap-2" onClick={handleBulkSendWhatsApp}><MessageCircle className="h-4 w-4" /> WhatsApp em Massa</Button></div>)}
            </div>
            {loading ? <div className="flex items-center justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div> : (
              <div className="bg-[#1f2937] border border-gray-800 rounded-lg shadow-xl overflow-hidden">
                <ScrollArea className="h-[70vh] w-full">
                  <Table>
                    <TableHeader className="sticky top-0 bg-[#1f2937] z-10">
                      <TableRow className="border-gray-700 hover:bg-transparent">
                        <TableHead className="w-[50px] text-center"><Checkbox checked={users.length > 0 && selectedUserIds.size === users.length} onCheckedChange={handleSelectAll} className="border-gray-600" /></TableHead>
                        <TableHead className="w-[220px] text-gray-300">Email</TableHead><TableHead className="text-gray-300">Plano</TableHead><TableHead className="text-gray-300">Telefone</TableHead><TableHead className="text-gray-300">Especialidade</TableHead><TableHead className="text-center text-gray-300">Gerações</TableHead><TableHead className="text-center text-gray-300">Confirmado</TableHead><TableHead className="text-center text-gray-300">Wpp Enviado</TableHead><TableHead className="text-center text-gray-300">Admin</TableHead><TableHead className="text-center text-gray-300">Criado Em</TableHead><TableHead className="text-right text-gray-300">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.length === 0 ? <TableRow><TableCell colSpan={10} className="text-center py-10 text-gray-500">Nenhum usuário encontrado.</TableCell></TableRow> : users.map((u) => (
                        <TableRow key={u.id} className="border-gray-700 hover:bg-gray-800">
                          <TableCell className="text-center"><Checkbox checked={selectedUserIds.has(u.id)} onCheckedChange={() => handleSelectUser(u.id)} className="border-gray-600" /></TableCell>
                          <TableCell className="font-medium text-white break-all">{u.email}{!u.subscription_status && <div className="text-xs text-yellow-500 flex items-center mt-1"><AlertTriangle className="w-3 h-3 mr-1"/> Perfil incompleto</div>}</TableCell>
                          <TableCell>{renderPlanBadge(u)}</TableCell>
                          <TableCell className="text-gray-300">{u.phone ? <div className="flex flex-col gap-1"><div className="flex items-center gap-1 text-sm"><Phone className="h-3 w-3 text-gray-500" />{u.phone}</div><Button variant="link" size="sm" className="h-auto p-0 text-xs text-blue-400" onClick={() => handleSendWhatsApp(u.id, u.phone)}>Enviar Msg <Send className="h-3 w-3 ml-1" /></Button></div> : <span className="text-gray-600">-</span>}</TableCell>
                          <TableCell className="text-gray-300">{u.specialty || '-'}</TableCell>
                          <TableCell className="text-center"><div className="flex items-center justify-center gap-1"><span className="text-yellow-400 font-bold">{u.free_generations}</span><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400"><CreditCard className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent className="bg-[#1f2937] border-gray-700 text-white"><AlertDialogHeader><AlertDialogTitle>Alterar Gerações</AlertDialogTitle><AlertDialogDescription>Ajustar saldo.</AlertDialogDescription></AlertDialogHeader><div className="flex items-center space-x-2"><Input type="number" value={freeGenerationsChange} onChange={(e) => setFreeGenerationsChange(parseInt(e.target.value) || 0)} className="flex-1 bg-[#111828] border-gray-700" /><Button onClick={() => handleUpdateFreeGenerations(u.id)}>Aplicar</Button></div><AlertDialogFooter><AlertDialogCancel className="bg-gray-600 text-white">Cancelar</AlertDialogCancel></AlertDialogFooter></AlertDialogContent></AlertDialog></div></TableCell>
                          <TableCell className="text-center"><div className="flex items-center justify-center gap-2">{u.email_confirmed_at ? <Badge className="bg-green-900/50 text-green-300 border-green-800"><CheckCircle className="h-3 w-3 mr-1" /> Sim</Badge> : <Badge className="bg-red-900/50 text-red-300 border-red-800"><XCircle className="h-3 w-3 mr-1" /> Não</Badge>}<Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400" onClick={() => handleToggleEmailConfirmation(u.id, !!u.email_confirmed_at)}><RefreshCcw className="h-4 w-4" /></Button>{!u.email_confirmed_at && <Button variant="ghost" size="icon" className="h-7 w-7 text-yellow-500" onClick={() => handleResendVerification(u.id, u.email)}><Mail className="h-4 w-4" /></Button>}</div></TableCell>
                          <TableCell className="text-center"><div className="flex items-center justify-center gap-2">{u.whatsapp_sent ? <Badge className="bg-green-600 text-white"><CheckCircle className="h-3 w-3 mr-1" /> Sim</Badge> : <Badge className="bg-gray-600 text-white"><XCircle className="h-3 w-3 mr-1" /> Não</Badge>}<Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400" onClick={() => bulkUpdateWhatsAppStatus([u.id], !u.whatsapp_sent).then(fetchUsers)}><RefreshCcw className="h-4 w-4" /></Button></div></TableCell>
                          <TableCell className="text-center"><div className="flex items-center justify-center gap-2">{u.is_admin ? <Badge className="bg-purple-900/50 text-purple-300 border-purple-800"><CheckCircle className="h-3 w-3 mr-1" /> Sim</Badge> : <Badge className="bg-gray-700 text-gray-300"><XCircle className="h-3 w-3 mr-1" /> Não</Badge>}<Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400" onClick={() => handleToggleAdminStatus(u.id, u.is_admin, u.email)}><RefreshCcw className="h-4 w-4" /></Button></div></TableCell>
                          <TableCell className="text-center text-gray-400 text-sm">{new Date(u.created_at).toLocaleDateString()}</TableCell>
                          <TableCell className="text-right"><div className="flex justify-end space-x-1"><Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400" onClick={() => initiatePasswordReset(u)}><Lock className="h-4 w-4" /></Button><Dialog onOpenChange={(open) => { if (!open) setSelectedUser(null); }}><DialogTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400" onClick={() => handleViewContentHistory(u.id)}><CalendarDays className="h-4 w-4" /></Button></DialogTrigger><DialogContent className="sm:max-w-[800px] bg-[#1f2937] border-gray-700 text-white"><DialogHeader><DialogTitle>Histórico</DialogTitle></DialogHeader><div className="py-4">{contentHistoryLoading ? <Loader2 className="h-6 w-6 animate-spin mx-auto" /> : <ScrollArea className="h-96 pr-4"><ul className="space-y-4">{contentHistory.map((item) => (<li key={item.id} className="bg-[#111828] p-4 rounded-md border border-gray-800"><p className="text-sm text-gray-300"><span className="font-semibold text-blue-400">Data:</span> {new Date(item.created_at).toLocaleDateString()}</p><p className="text-sm mt-1 text-gray-400 line-clamp-2">{item.content?.title || 'N/A'}</p></li>))}</ul></ScrollArea>}</div></DialogContent></Dialog>{user?.email === 'arthurtkgamers@gmail.com' && (<Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => handleDeleteUser(u.id, u.email)}><Trash2 className="h-4 w-4" /></Button>)}</div></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            )}
            
            {/* Password Reset Dialog reused */}
            <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
               <DialogContent className="bg-[#1f2937] border-gray-700 text-white sm:max-w-md">
                   <DialogHeader><DialogTitle className="flex items-center gap-2"><Shield className="w-5 h-5 text-blue-500" /> Redefinição de Senha</DialogTitle></DialogHeader>
                   <div className="py-4 space-y-4">{resetStep === 'initial' ? <Button onClick={handleSendAdminCode} className="w-full bg-blue-600" disabled={resetLoading}>Enviar Código</Button> : <div className="space-y-4"><Input value={adminAuthCode} onChange={e => setAdminAuthCode(e.target.value)} placeholder="000000" className="bg-[#111828]" /><Input value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Nova Senha" className="bg-[#111828]" /><Button onClick={handleCompleteReset} className="w-full bg-green-600" disabled={resetLoading}>Alterar Senha</Button></div>}</div>
               </DialogContent>
            </Dialog>
          </TabsContent>
          <TabsContent value="config" className="space-y-6">
             {/* Config (Same) */}
              <Card className="bg-[#1f2937] border-gray-800 text-white max-w-2xl">
              <CardHeader><CardTitle className="flex items-center gap-2"><Mail className="w-5 h-5 text-blue-400"/> SendGrid</CardTitle></CardHeader>
              <form onSubmit={(e) => handleSaveConfig(e, 'sendgrid')}><CardContent className="space-y-4"><Input value={sendGridConfig.sendgrid_api_key} onChange={(e) => setSendGridConfig({...sendGridConfig, sendgrid_api_key: e.target.value})} className="bg-[#111828] border-gray-700" placeholder="SG..." /><Input value={sendGridConfig.sendgrid_from_email} onChange={(e) => setSendGridConfig({...sendGridConfig, sendgrid_from_email: e.target.value})} className="bg-[#111828]" placeholder="email..." /><Input value={sendGridConfig.sendgrid_from_name} onChange={(e) => setSendGridConfig({...sendGridConfig, sendgrid_from_name: e.target.value})} className="bg-[#111828]" placeholder="Nome..." /></CardContent><CardFooter><Button type="submit" disabled={savingConfig} className="bg-blue-600">Salvar</Button></CardFooter></form></Card>
              <Card className="bg-[#1f2937] border-gray-800 text-white max-w-2xl">
              <CardHeader><CardTitle className="flex items-center gap-2"><MessageCircle className="w-5 h-5 text-green-400"/> Twilio</CardTitle></CardHeader>
              <form onSubmit={(e) => handleSaveConfig(e, 'twilio')}><CardContent className="space-y-4"><Input value={twilioConfig.twilio_account_sid} onChange={(e) => setTwilioConfig({...twilioConfig, twilio_account_sid: e.target.value})} className="bg-[#111828] border-gray-700" placeholder="AC..." /><Input type="password" value={twilioConfig.twilio_auth_token} onChange={(e) => setTwilioConfig({...twilioConfig, twilio_auth_token: e.target.value})} className="bg-[#111828]" placeholder="Token..." /><Input value={twilioConfig.twilio_phone_number} onChange={(e) => setTwilioConfig({...twilioConfig, twilio_phone_number: e.target.value})} className="bg-[#111828]" placeholder="+1..." /></CardContent><CardFooter><Button type="submit" disabled={savingConfig} className="bg-blue-600">Salvar</Button></CardFooter></form></Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminDashboard;
