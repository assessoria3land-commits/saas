import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check, Loader2, Zap, Shield, Crown, PlusSquare, Ticket } from 'lucide-react';
import { createCheckoutSession, createCreditPurchaseSession } from '@/lib/stripe';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { supabase } from '@/lib/customSupabaseClient';

const CREDIT_PACKAGES = [
  { id: 'credits_1000', count: 1000, price: 1645.99, originalPrice: 2799.00, discount: '41%' },
  { id: 'credits_500', count: 500, price: 932.99, originalPrice: 1399.50, discount: '33%' },
  { id: 'credits_100', count: 100, price: 197.99, originalPrice: 279.90, discount: '29%' },
  { id: 'credits_50', count: 50, price: 109.99, originalPrice: 139.95, discount: '21%' },
  { id: 'credits_20', count: 20, price: 49.99, originalPrice: 55.98, discount: '11%' },
  { id: 'credits_10', count: 10, price: 27.99, originalPrice: null, discount: null },
];

// Correct Base Price for calculation
// For testing purposes, this is 0. If it were a real price, e.g., 29.90, the discount logic would apply normally.
const PRO_PLAN_PRICE = 0;

const Pricing = () => {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  // Credits Modal State
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(CREDIT_PACKAGES[3].id); 
  const [buyingCredits, setBuyingCredits] = useState(false);

  // Coupon State
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');

  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) return;

    setIsValidatingCoupon(true);
    setCouponError('');
    
    try {
      const { data, error } = await supabase.rpc('validate_coupon', {
        code_input: couponCode.trim(),
        plan_input: 'pro' // We are validating for the Pro plan
      });

      if (error) throw error;

      if (data.valid) {
        setAppliedCoupon(data.coupon);
        toast({
          title: "Cupom Aplicado!",
          description: data.message,
          className: "bg-green-600 border-green-500 text-white"
        });
      } else {
        setAppliedCoupon(null);
        setCouponError(data.message);
      }
    } catch (err) {
      console.error(err);
      setCouponError("Erro ao validar cupom. Tente novamente.");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
  };

  const handleUpgrade = async () => {
    if (!user) {
      navigate('/signup');
      return;
    }

    setLoading(true);
    try {
      // Pass null to use the default price ID configured in the backend/stripe.js
      // We explicitly rely on the updated constant in stripe.js which now points to price_1SevGO3Lc9fjxbrit6flTxz0
      await createCheckoutSession(null, appliedCoupon?.code);
    } catch (error) {
      console.error(error);
      toast({
        title: "Erro ao iniciar pagamento",
        description: "Tente novamente mais tarde.",
        variant: "destructive"
      });
      setLoading(false);
    }
  };

  const handleBuyCredits = async () => {
    if (!user) {
      navigate('/signup');
      return;
    }

    setBuyingCredits(true);
    try {
      await createCreditPurchaseSession(selectedPackage);
    } catch (error) {
      console.error(error);
      toast({
        title: "Erro ao iniciar compra de créditos",
        description: "Tente novamente mais tarde.",
        variant: "destructive"
      });
      setBuyingCredits(false);
    }
  };

  const calculateDiscountedPrice = (originalPrice) => {
    // If the original price is 0 (test mode), it should stay 0 regardless of discount
    if (originalPrice === 0) return 0;
    
    if (!appliedCoupon) return originalPrice;
    
    if (appliedCoupon.discount_type === 'percent') {
      return originalPrice * (1 - appliedCoupon.discount_value / 100);
    } else {
      return Math.max(0, originalPrice - appliedCoupon.discount_value);
    }
  };

  return (
    <>
      <Header activeTab="pricing" />
      <div className="min-h-screen bg-[#111828] text-white py-20 px-4">
        <div className="max-w-5xl mx-auto space-y-12">
          
          {/* Main Plans Section */}
          <div>
            <div className="text-center mb-16">
              <h1 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Escolha seu plano
              </h1>
              <p className="text-xl text-gray-400 max-w-2xl mx-auto">
                Desbloqueie todo o potencial do MedContent Pro e transforme sua presença digital.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Free Plan */}
              <div className="bg-[#1f2937] border border-gray-800 rounded-2xl p-8 flex flex-col relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Shield className="w-24 h-24" />
                </div>
                <h3 className="text-xl font-semibold text-gray-300 mb-2">Gratuito</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-bold">R$0</span>
                  <span className="text-gray-500">/mês</span>
                </div>
                <p className="text-gray-400 mb-8">Para médicos que estão começando a criar conteúdo.</p>
                
                <ul className="space-y-4 mb-8 flex-1">
                  {[
                    "3 créditos iniciais",
                    "Geração de posts básicos",
                    "Acesso ao calendário (limitado)",
                    "Suporte da comunidade"
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-3 text-gray-300">
                      <Check className="w-5 h-5 text-blue-500 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button variant="outline" className="w-full border-gray-700 text-gray-300 hover:bg-gray-800" disabled>
                  Plano Atual
                </Button>
              </div>

              {/* Pro Plan */}
              <div className="bg-gradient-to-b from-blue-900/20 to-[#1f2937] border border-blue-500/50 rounded-2xl p-8 flex flex-col relative shadow-2xl shadow-blue-900/20">
                <div className="absolute top-0 right-0 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                  RECOMENDADO
                </div>
                <div className="absolute top-0 right-0 p-4 opacity-10 translate-y-8">
                    <Crown className="w-24 h-24 text-blue-400" />
                </div>
                
                <h3 className="text-xl font-semibold text-blue-400 mb-2 flex items-center gap-2">
                  Pro <Zap className="w-4 h-4" />
                </h3>
                
                <div className="flex items-baseline gap-2 mb-6">
                   {appliedCoupon ? (
                      <div className="flex flex-col items-start">
                         {/* Only show original crossed-out price if it's not 0, otherwise it looks weird to cross out R$0 to show R$0 */}
                         {PRO_PLAN_PRICE > 0 && (
                           <span className="text-gray-500 text-lg line-through">R${PRO_PLAN_PRICE.toFixed(2).replace('.', ',')}/mês</span>
                         )}
                         <div className="flex items-baseline gap-1">
                           <span className="text-4xl font-bold text-green-400">
                             R${calculateDiscountedPrice(PRO_PLAN_PRICE).toFixed(2).replace('.', ',')}
                           </span>
                           <span className="text-gray-500">/mês</span>
                         </div>
                         <div className="text-xs text-green-400 mt-1 font-medium bg-green-900/30 px-2 py-0.5 rounded-md">
                           {appliedCoupon.applies_to === 'first_month' ? 'Desconto na 1ª mensalidade' : 'Desconto recorrente'}
                         </div>
                      </div>
                   ) : (
                      <>
                        <span className="text-4xl font-bold">R${PRO_PLAN_PRICE.toFixed(2).replace('.', ',')}</span>
                        <span className="text-gray-500">/mês</span>
                      </>
                   )}
                </div>

                <p className="text-gray-300 mb-6">Acesso ilimitado e recursos avançados para crescer rápido.</p>
                
                {/* Coupon Input Section */}
                <div className="mb-6 pt-4 border-t border-gray-700/50">
                  {!appliedCoupon ? (
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Possui um cupom?" 
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        className="bg-[#111828] border-gray-600 h-9 text-sm"
                      />
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleValidateCoupon}
                        disabled={isValidatingCoupon || !couponCode}
                        className="border-blue-500 text-blue-400 hover:bg-blue-900/20"
                      >
                        {isValidatingCoupon ? <Loader2 className="w-3 h-3 animate-spin"/> : "Aplicar"}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-green-900/20 border border-green-800 rounded-lg p-2 px-3">
                       <div className="flex items-center gap-2">
                          <Ticket className="w-4 h-4 text-green-400" />
                          <span className="text-sm text-green-300 font-medium">Cupom <strong>{appliedCoupon.code}</strong> aplicado</span>
                       </div>
                       <Button variant="ghost" size="sm" onClick={removeCoupon} className="h-6 w-6 p-0 text-gray-400 hover:text-white">
                          ×
                       </Button>
                    </div>
                  )}
                  {couponError && <p className="text-xs text-red-400 mt-1 ml-1">{couponError}</p>}
                </div>

                <ul className="space-y-4 mb-8 flex-1">
                  {[
                    "30 créditos mensais",
                    "Todos os formatos (Reels, Carrossel, Stories)",
                    "Calendário Editorial Completo",
                    "Prioridade no suporte",
                    "Acesso antecipado a novos recursos"
                  ].map((feature, i) => (
                    <li key={i} className="flex items-center gap-3 text-white">
                      <div className="bg-blue-500/20 p-1 rounded-full">
                        <Check className="w-4 h-4 text-blue-400 flex-shrink-0" />
                      </div>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button 
                  onClick={handleUpgrade}
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-6 shadow-lg shadow-blue-900/50 transition-all hover:scale-[1.02]"
                >
                  {loading ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processando...</>
                  ) : (
                    appliedCoupon ? "Assinar com Desconto" : "Desbloquear Acesso Pro"
                  )}
                </Button>
                <p className="text-center text-xs text-gray-500 mt-4">
                  Cancelamento disponível a qualquer momento.
                </p>
              </div>
            </div>
          </div>

          {/* Credit Purchase Banner */}
          <div className="max-w-4xl mx-auto">
            <div className="bg-[#1f2937] border border-gray-800 rounded-xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg relative overflow-hidden group">
              {/* Background accent */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
              
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-12 h-12 rounded-lg bg-gray-800 flex items-center justify-center shrink-0 border border-gray-700">
                  <PlusSquare className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white mb-1">
                    Compre mais créditos de IA sem precisar fazer upgrade do plano
                  </h3>
                  <p className="text-sm text-gray-400">
                    Recarregue a qualquer momento — perfeito para dar aquele impulso extra na criação.
                  </p>
                </div>
              </div>

              <Button 
                variant="outline"
                className="whitespace-nowrap border-gray-600 text-white hover:bg-gray-700 hover:text-white shrink-0 relative z-10"
                onClick={() => setShowCreditModal(true)}
              >
                Comprar mais créditos
              </Button>
            </div>
          </div>

        </div>
      </div>

      {/* Credit Purchase Modal */}
      <Dialog open={showCreditModal} onOpenChange={setShowCreditModal}>
        <DialogContent className="bg-white text-gray-900 sm:max-w-lg p-0 overflow-hidden border-0">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle className="text-xl font-bold">Comprar mais créditos de IA</DialogTitle>
          </DialogHeader>
          
          <div className="px-6 py-2">
            <RadioGroup value={selectedPackage} onValueChange={setSelectedPackage} className="gap-3">
              {CREDIT_PACKAGES.map((pkg) => (
                <div key={pkg.id}>
                  <RadioGroupItem value={pkg.id} id={pkg.id} className="peer sr-only" />
                  <Label
                    htmlFor={pkg.id}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-lg border-2 cursor-pointer transition-all",
                      selectedPackage === pkg.id 
                        ? "border-purple-600 bg-purple-50" 
                        : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-5 h-5 rounded-full border border-gray-300 flex items-center justify-center",
                        selectedPackage === pkg.id ? "border-purple-600" : ""
                      )}>
                        {selectedPackage === pkg.id && <div className="w-2.5 h-2.5 rounded-full bg-purple-600" />}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{pkg.count} créditos de IA</div>
                        {pkg.discount && (
                          <span className="text-xs font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded">
                            ECONOMIZE {pkg.discount}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      {pkg.originalPrice && (
                        <div className="text-xs text-gray-500 line-through">
                          R${pkg.originalPrice.toFixed(2)}
                        </div>
                      )}
                      <div className="font-bold text-gray-900">
                        R${pkg.price.toFixed(2)}
                      </div>
                    </div>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="px-6 py-4 bg-gray-50 mt-4">
             <p className="text-xs text-gray-500 mb-4 text-center">
               Este é um pagamento único e não reembolsável. Estes créditos de IA expiram 3 meses após a compra.
             </p>
             <div className="flex gap-3 justify-end">
               <Button 
                  variant="ghost" 
                  onClick={() => setShowCreditModal(false)}
                  className="text-gray-500 hover:text-gray-900"
               >
                 Cancelar
               </Button>
               <Button 
                  onClick={handleBuyCredits} 
                  disabled={buyingCredits}
                  className="bg-gray-900 hover:bg-black text-white px-8 min-w-[140px]"
               >
                 {buyingCredits ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmar"}
               </Button>
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Pricing;