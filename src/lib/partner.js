
import { supabase } from '@/lib/customSupabaseClient';

export const checkIsPartner = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // A user is a partner if they have at least one coupon associated with them
    const { count, error } = await supabase
        .from('coupons')
        .select('*', { count: 'exact', head: true })
        .eq('partner_id', user.id);

    if (error) throw error;
    return count > 0;
  } catch (error) {
    console.error("Error checking partner status:", error);
    return false;
  }
};

export const getPartnerMetrics = async (period = '30d') => {
  try {
    const { data, error } = await supabase.rpc('get_partner_detailed_metrics');
    
    if (error) {
       console.error("RPC Error:", error);
       throw error;
    }
    
    // Transform RPC result
    if (!data || !data.is_partner) {
        return { isPartner: false, error: "User is not a partner" };
    }

    return {
        metrics: data.metrics,
        coupons: data.coupons,
        usages: data.usage_history,
        isPartner: true,
        error: null
    };
  } catch (error) {
    console.error("Error fetching partner metrics:", error);
    // Fallback if RPC fails (e.g., function not created yet) - we manually fetch
    return getPartnerMetricsFallback(period);
  }
};

// Fallback manual fetch for robustness
const getPartnerMetricsFallback = async (period) => {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("No user");

        // 1. Get Coupons
        const { data: coupons } = await supabase
            .from('coupons')
            .select('*')
            .eq('partner_id', user.id);

        if (!coupons || coupons.length === 0) {
             return { isPartner: false, error: null };
        }

        // 2. Get Usages
        const { data: usages } = await supabase
            .from('coupon_usages')
            .select('*')
            .eq('partner_id', user.id)
            .order('used_at', { ascending: false });
        
        const safeUsages = usages || [];
        const proConversions = safeUsages.filter(u => u.subscription_plan === 'Pro').length;
        const totalCommission = proConversions * 20; // R$ 20 placeholder

        return {
            metrics: {
                total_coupons: coupons.length,
                total_uses: safeUsages.length,
                total_conversions: proConversions,
                total_commission: totalCommission
            },
            coupons: coupons,
            usages: safeUsages,
            isPartner: true,
            error: null
        };
    } catch (e) {
        return { error: e.message };
    }
};
