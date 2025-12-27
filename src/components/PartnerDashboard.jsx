import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { getPartnerMetrics } from '@/lib/partner';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Loader2,
  TrendingUp,
  Users,
  Copy,
  Ticket,
  BarChart,
  DollarSign,
  CheckCircle,
  CalendarDays
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import Header from '@/components/Header';

const PartnerDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  
  const [metrics, setMetrics] = useState({
      total_coupons: 0,
      total_uses: 0,
      total_conversions: 0,
      total_commission: 0
  });
  const [coupons, setCoupons] = useState([]);
  const [usages, setUsages] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [period, setPeriod] = useState('30d');

  useEffect(() => {
    if (!authLoading && !user) {
        navigate('/login');
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      setLoading(true);
      
      const { metrics, coupons, usages, error, isPartner } = await getPartnerMetrics(period);
      
      if (error) {
        toast({ title: "Erro", description: "Falha ao carregar dados.", variant: "destructive" });
      } else if (!isPartner) {
        // Redirect if not partner
        toast({ title: "Acesso Negado", description: "Você não tem permissão de parceiro.", variant: "destructive" });
        navigate('/');
        return;
      } else {
        setMetrics(metrics);
        setCoupons(coupons);
        setUsages(usages);
        processChartData(usages, period);
      }
      setLoading(false);
    };

    loadData();
  }, [user, period, toast, navigate]);

  const processChartData = (usageData, selectedPeriod) => {
    const now = new Date();
    const startDate = new Date();
    let days = 30;
    let isMax = false;

    // Determine day range based on selection
    switch(selectedPeriod) {
        case '7d': days = 7; break;
        case '30d': days = 30; break;
        case '90d': days = 90; break;      // 3 Meses
        case '12m': days = 365; break;     // 12 Meses
        case '5y': days = 365 * 5; break;  // 5 Anos
        case 'max': isMax = true; break;   // Máx
        default: days = 30;
    }
    
    if (isMax) {
        if (usageData.length > 0) {
            // Find earliest date in data
            const earliest = new Date(Math.min(...usageData.map(u => new Date(u.used_at))));
            startDate.setTime(earliest.getTime());
        } else {
             startDate.setDate(now.getDate() - 30); // Default fallback
        }
    } else {
        startDate.setDate(now.getDate() - days);
    }

    // Set start date to beginning of day to include full day
    startDate.setHours(0, 0, 0, 0);
    
    // Initialize map with 0s for every day in the range until now
    const grouped = {};
    for (let d = new Date(startDate); d <= now; d.setDate(d.getDate() + 1)) {
        grouped[d.toISOString().split('T')[0]] = 0;
    }

    // Populate with actual data
    usageData.forEach(u => {
        const uDate = new Date(u.used_at);
        if (uDate >= startDate) {
             const dateStr = uDate.toISOString().split('T')[0];
             if (grouped[dateStr] !== undefined) {
                 grouped[dateStr]++;
             } else {
                 // Handle slight edge cases (e.g. timezone diffs pushing to next day if loop didn't cover)
                 grouped[dateStr] = (grouped[dateStr] || 0) + 1;
             }
        }
    });

    const data = Object.entries(grouped)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({
            date: new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
            count
        }));
    
    setChartData(data);
  };

  const copyLink = (code) => {
    const url = `${window.location.origin}/?cupom=${code}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link copiado!", description: `Link para cupom ${code} copiado.` });
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#111828] text-white">
        <div className="flex flex-col items-center gap-4">
             <Loader2 className="h-10 w-10 animate-spin text-purple-500" />
             <p className="text-gray-400">Carregando painel do parceiro...</p>
        </div>
      </div>
    );
  }

  const periods = [
    { label: '7 Dias', value: '7d' },
    { label: '30 Dias', value: '30d' },
    { label: '3 Meses', value: '90d' },
    { label: '12 Meses', value: '12m' },
    { label: '5 Anos', value: '5y' },
    { label: 'Máx', value: 'max' }
  ];

  return (
    <div className="min-h-screen bg-[#111828] text-white pb-12">
      <Helmet>
        <title>Painel do Parceiro | MedContent Pro</title>
      </Helmet>

      {/* Reuse Main Header but force no active tab since we are on partner page */}
      <Header activeTab={null} setActiveTab={() => {}} freeGenerations={0} user={user} />

      <main className="container mx-auto max-w-7xl px-4 py-8 space-y-8">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white">Painel do Parceiro</h1>
                <p className="text-gray-400 mt-1">Acompanhe suas indicações e comissões em tempo real.</p>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
                 {periods.map((p) => (
                     <Button 
                        key={p.value}
                        variant={period === p.value ? 'secondary' : 'outline'} 
                        size="sm" 
                        onClick={() => setPeriod(p.value)}
                        className="text-xs"
                     >
                        {p.label}
                     </Button>
                 ))}
            </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-[#1f2937] border-gray-800 shadow-lg relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Ticket className="w-16 h-16 text-blue-500" />
                </div>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-400">Total de Cupons</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-3xl font-bold text-white">{metrics.total_coupons}</div>
                    <p className="text-xs text-gray-500 mt-1">Cupons ativos atribuídos</p>
                </CardContent>
            </Card>

            <Card className="bg-[#1f2937] border-gray-800 shadow-lg relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Users className="w-16 h-16 text-purple-500" />
                </div>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-400">Total de Usos</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-3xl font-bold text-white">{metrics.total_uses}</div>
                    <p className="text-xs text-gray-500 mt-1">Inscrições com seus links</p>
                </CardContent>
            </Card>

            <Card className="bg-[#1f2937] border-gray-800 shadow-lg relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                    <TrendingUp className="w-16 h-16 text-green-500" />
                </div>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-400">Conversões Pro</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-3xl font-bold text-green-400">{metrics.total_conversions}</div>
                    <p className="text-xs text-gray-500 mt-1">Assinantes pagantes</p>
                </CardContent>
            </Card>

            <Card className="bg-[#1f2937] border-gray-800 shadow-lg relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                    <DollarSign className="w-16 h-16 text-yellow-500" />
                </div>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-400">Comissão Gerada</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-3xl font-bold text-yellow-400">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(metrics.total_commission)}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Estimativa de ganhos</p>
                </CardContent>
            </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Chart Section */}
            <Card className="bg-[#1f2937] border-gray-800 lg:col-span-2 shadow-lg">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BarChart className="w-5 h-5 text-purple-500" /> 
                        Evolução de Indicações
                    </CardTitle>
                    <CardDescription>
                        Visualização gráfica do uso dos seus cupons no período.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[350px] w-full mt-4">
                        <ResponsiveContainer width="100%" height="100%">
                           <AreaChart data={chartData}>
                              <defs>
                                 <linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                                 </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" />
                              <XAxis 
                                dataKey="date" 
                                stroke="#9ca3af" 
                                tick={{fontSize: 12}} 
                                tickMargin={10}
                                axisLine={false}
                                tickLine={false}
                              />
                              <YAxis 
                                stroke="#9ca3af" 
                                tick={{fontSize: 12}} 
                                allowDecimals={false} 
                                axisLine={false}
                                tickLine={false}
                                tickMargin={10}
                              />
                              <Tooltip 
                                contentStyle={{ backgroundColor: '#111828', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                                itemStyle={{ color: '#a78bfa' }}
                              />
                              <Area 
                                type="monotone" 
                                dataKey="count" 
                                stroke="#8b5cf6" 
                                strokeWidth={3}
                                fillOpacity={1} 
                                fill="url(#colorUsage)" 
                                activeDot={{ r: 6, strokeWidth: 0, fill: '#fff' }}
                              />
                           </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Coupons List Side Panel */}
            <Card className="bg-[#1f2937] border-gray-800 shadow-lg flex flex-col h-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Ticket className="w-5 h-5 text-blue-500" /> 
                        Seus Cupons
                    </CardTitle>
                    <CardDescription>
                        Gerencie e compartilhe seus códigos.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                    <ScrollArea className="h-[400px] w-full px-6 pb-6">
                        <div className="space-y-4">
                            {coupons.length === 0 ? (
                                <div className="text-center py-10 px-4 bg-[#111828] rounded-lg border border-gray-800 border-dashed">
                                    <Ticket className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                                    <p className="text-gray-500 text-sm">Nenhum cupom ativo encontrado.</p>
                                </div>
                            ) : (
                                coupons.map((coupon, index) => (
                                    <div key={coupon.id} className="p-4 bg-[#111828] rounded-xl border border-gray-700 hover:border-gray-600 transition-colors group">
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-xl font-bold text-white tracking-wider">{coupon.code}</span>
                                                    {coupon.active ? (
                                                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                                                    ) : (
                                                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                                    )}
                                                </div>
                                                <div className="text-xs text-gray-400 mt-1">
                                                    {coupon.discount_type === 'percent' ? `${coupon.discount_value}% Desconto` : `R$ ${coupon.discount_value} Desconto`}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                 <span className="text-xs font-medium text-gray-500 uppercase">Usos</span>
                                                 <div className="text-lg font-bold text-blue-400">{coupon.usage_count || 0}</div>
                                            </div>
                                        </div>
                                        
                                        <Button 
                                            size="sm" 
                                            className="w-full bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700 group-hover:border-gray-600"
                                            onClick={() => copyLink(coupon.code)}
                                        >
                                            <Copy className="w-3 h-3 mr-2" /> 
                                            Copiar Link de Indicação
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>

        {/* Recent History Table */}
        <Card className="bg-[#1f2937] border-gray-800 shadow-lg">
            <CardHeader className="border-b border-gray-800">
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <CalendarDays className="w-5 h-5 text-gray-400" />
                            Histórico de Conversões Recentes
                        </CardTitle>
                    </div>
                    {/* Placeholder for future export button */}
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <Table>
                    <TableHeader className="bg-[#111828]">
                        <TableRow className="border-gray-800 hover:bg-[#111828]">
                            <TableHead className="text-gray-400 font-medium">Data</TableHead>
                            <TableHead className="text-gray-400 font-medium">Cupom</TableHead>
                            <TableHead className="text-gray-400 font-medium">Plano</TableHead>
                            <TableHead className="text-gray-400 font-medium text-right">Valor Aprox.</TableHead>
                            <TableHead className="text-gray-400 font-medium text-right">Comissão</TableHead>
                            <TableHead className="text-gray-400 font-medium text-center">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {usages.length === 0 ? (
                            <TableRow className="hover:bg-transparent">
                                <TableCell colSpan={6} className="text-center py-12 text-gray-500">
                                    Nenhuma indicação registrada no período.
                                </TableCell>
                            </TableRow>
                        ) : (
                            usages.map((usage) => {
                                // Mock values for display if not in DB
                                const value = usage.subscription_plan === 'Pro' ? 97.00 : 0;
                                const comm = usage.subscription_plan === 'Pro' ? 20.00 : 0;

                                return (
                                    <TableRow key={usage.id} className="border-gray-800 hover:bg-[#111828]/50 transition-colors">
                                        <TableCell className="text-gray-300">
                                            <div className="flex flex-col">
                                                <span>{new Date(usage.used_at).toLocaleDateString('pt-BR')}</span>
                                                <span className="text-xs text-gray-500">{new Date(usage.used_at).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="border-gray-700 text-gray-300 font-mono bg-[#111828]">
                                                {usage.coupon_code}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge 
                                                className={usage.subscription_plan === 'Pro' 
                                                    ? "bg-purple-900/30 text-purple-400 hover:bg-purple-900/40 border-purple-500/30" 
                                                    : "bg-gray-800 text-gray-400 border-gray-700"}
                                            >
                                                {usage.subscription_plan || 'Free'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right text-gray-400 font-mono text-sm">
                                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                                        </TableCell>
                                        <TableCell className="text-right font-medium text-green-400 font-mono text-sm">
                                            + {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(comm)}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex justify-center">
                                                <CheckCircle className="w-4 h-4 text-green-500" />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>

      </main>
    </div>
  );
};

export default PartnerDashboard;