
import { supabase } from '@/lib/customSupabaseClient';

// NEW ACTIVE PRO PRICE ID
export const STRIPE_PRICE_ID = 'price_1SevGO3Lc9fjxbrit6flTxz0'; 
export const STRIPE_PUBLISHABLE_KEY = 'pk_live_51Scyqf3Lc9fjxbriQmkdQKNKW9QR2nAEiEsgPQB4yNDAh4bjkrGs6qo4kifEmOAasIEDXxOp770ADahufDVTJYHG00uF5HRsc3';

/**
 * Robust helper to get auth details (token + user info)
 */
async function getAuthContext() {
  const { data: { session }, error } = await supabase.auth.getSession();
  
  // Even if session is missing, we try to get user data if possible, or return nulls
  // But strictly speaking, for checkout, we want them logged in.
  if (error || !session || !session.user) {
    throw new Error("User is not authenticated. Please log in.");
  }
  
  return {
    headers: {
      Authorization: `Bearer ${session.access_token}`
    },
    user: {
      id: session.user.id,
      email: session.user.email
    }
  };
}

/**
 * Initiates the Stripe Checkout flow for a subscription.
 */
export async function createCheckoutSession(priceId = null, couponCode = null) {
  try {
    // 1. Get Auth Context (Token + User Fallback Data)
    let authContext;
    try {
      authContext = await getAuthContext();
    } catch (e) {
      console.warn("Auth check failed, redirecting to login:", e);
      window.location.href = '/login?redirect=pricing';
      return;
    }

    // 2. Coupon Tracking (Pre-Checkout)
    // We save the intent to use this coupon in the DB so the webhook can increment counters correctly
    if (couponCode) {
        try {
            await supabase.rpc('set_pending_coupon_by_code', { 
                coupon_code_input: couponCode 
            });
        } catch (err) {
            console.warn("Failed to set pending coupon tracking:", err);
            // We continue anyway, as blocking payment for this is not critical user exp
        }
    }

    const body = { 
      mode: 'subscription',
      couponCode,
      priceId: priceId || STRIPE_PRICE_ID,
      // Pass User ID and Email explicitly as fallback for robust edge function handling
      userId: authContext.user.id,
      userEmail: authContext.user.email
    };

    // 3. Invoke Function
    const { data, error } = await supabase.functions.invoke('create-checkout-session', {
      body,
      headers: authContext.headers
    });

    if (error) {
      console.error('Edge Function Error:', error);
      // If unauthorized, try to sign out locally to sync state
      if (error.code === 'AUTH_FAILED' || error.status === 401) {
         await supabase.auth.signOut();
         window.location.href = '/login?redirect=pricing';
         throw new Error("Sua sessão expirou. Por favor, faça login novamente.");
      }
      throw new Error(error.message || 'Falha ao iniciar pagamento');
    }
    
    if (data?.url) {
      window.location.href = data.url;
    } else {
      throw new Error('Nenhuma URL de checkout retornada');
    }
  } catch (error) {
    console.error('Error creating checkout session:', error);
    throw error;
  }
}

/**
 * Initiates the Stripe Checkout flow for a one-time credit purchase.
 */
export async function createCreditPurchaseSession(packageId) {
  try {
    let authContext;
    try {
      authContext = await getAuthContext();
    } catch (e) {
      window.location.href = '/login?redirect=pricing';
      return;
    }

    const body = { 
      priceId: packageId, 
      mode: 'payment', 
      isCreditPurchase: true,
      // Pass User ID and Email explicitly as fallback
      userId: authContext.user.id,
      userEmail: authContext.user.email
    };

    const { data, error } = await supabase.functions.invoke('create-checkout-session', {
      body,
      headers: authContext.headers
    });

    if (error) {
       console.error('Edge Function Error:', error);
       if (error.code === 'AUTH_FAILED' || error.status === 401) {
          await supabase.auth.signOut();
          window.location.href = '/login?redirect=pricing';
          throw new Error("Sua sessão expirou. Por favor, faça login novamente.");
       }
       throw error;
    }
    
    if (data?.url) {
      window.location.href = data.url;
    } else {
      throw new Error('Nenhuma URL de checkout retornada');
    }
  } catch (error) {
    console.error('Error creating credit purchase session:', error);
    throw error;
  }
}
