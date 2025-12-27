
import { supabase } from '@/lib/customSupabaseClient';

/**
 * Generates a random 6-digit code.
 * @returns {string} The generated code.
 */
export const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Simple in-memory cache to prevent duplicate requests (Client-side throttling)
// Key: "email:type", Value: Timestamp
const requestCache = new Map();
const THROTTLE_DURATION = 30000; // 30 seconds

/**
 * Starts the email verification process:
 * 1. Checks client-side throttle to prevent double-sends.
 * 2. Checks DB rate limit.
 * 3. Generates code.
 * 4. Saves to DB.
 * 5. Calls Edge Function to send email.
 * 
 * @param {string} email - Destination email.
 * @param {string} userId - Current user ID (optional).
 * @param {string} type - verification type (e.g. 'email_change').
 * @returns {Promise<{success: boolean, message?: string, error?: string}>}
 */
export const startEmailVerification = async (email, userId, type) => {
  try {
    const cleanEmail = email.trim();
    const cacheKey = `${cleanEmail}:${type}`;
    const now = Date.now();

    // 1. Client-Side Throttling
    if (requestCache.has(cacheKey)) {
      const lastRequest = requestCache.get(cacheKey);
      if (now - lastRequest < THROTTLE_DURATION) {
        console.log("Throttled verification request");
        // We return success to the UI to avoid erroring out if this was an accidental double-call
        // but we DO NOT send another email or invalidate the previous code.
        return { success: true, message: "Código já enviado recentemente." };
      }
    }

    // 2. DB Rate Limit Check
    const { data: limitCheck, error: limitError } = await supabase.rpc('check_verification_rate_limit', {
      target_contact: cleanEmail
    });

    if (limitError) throw limitError;
    if (!limitCheck) {
      return { success: false, error: "Muitas tentativas recentes. Aguarde uma hora antes de tentar novamente." };
    }

    // 3. Generate Code
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

    // 4. Save to Database
    let safeUserId = userId && userId.trim() !== '' ? userId : null;
    let finalUserId = safeUserId;

    // Attempt insert
    const { error: dbError } = await supabase
      .from('verification_codes')
      .insert({
        user_id: safeUserId,
        contact_info: cleanEmail,
        code: code,
        type: type,
        expires_at: expiresAt
      });

    if (dbError) {
      // Handle Foreign Key Violation (User deleted, invalid ID, or race condition)
      if (dbError.code === '23503') {
         console.warn("User ID not found in database, retrying verification with email only.", safeUserId);
         finalUserId = null;
         const { error: retryError } = await supabase
          .from('verification_codes')
          .insert({
            user_id: null,
            contact_info: cleanEmail,
            code: code,
            type: type,
            expires_at: expiresAt
          });
          
         if (retryError) throw retryError;
      } else {
         throw dbError;
      }
    }

    // 5. Call Edge Function
    const { data: funcData, error: funcError } = await supabase.functions.invoke('send-verification-email', {
      body: {
        user_id: finalUserId,
        email_destino: cleanEmail,
        codigo_verificacao: code,
        tipo: type
      }
    });

    if (funcError) {
        console.error("Edge Function Error:", funcError);
        throw new Error("Falha no envio do email.");
    }
    
    if (funcData && funcData.error) throw new Error(funcData.error);

    // Update Cache on Success
    requestCache.set(cacheKey, now);

    return { success: true, message: "Código enviado com sucesso!" };

  } catch (error) {
    console.error("Verification Start Error:", error);
    return { success: false, error: error.message || "Falha ao iniciar verificação." };
  }
};

/**
 * Validates the verification code entered by the user AND marks it as used.
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const completeEmailVerification = async (email, code, type) => {
  try {
    const { data, error } = await supabase.rpc('verify_code', {
      contact_info_input: email.trim(),
      code_input: code.trim(),
      type_input: type
    });

    if (error) throw error;
    
    // If successful, clear the throttle cache so they can start fresh if needed later
    if (data && data.success) {
        const cacheKey = `${email.trim()}:${type}`;
        requestCache.delete(cacheKey);
    }
    
    return data;
  } catch (error) {
    console.error("Verification Check Error:", error);
    return { success: false, message: error.message || "Erro ao validar código." };
  }
};

/**
 * Checks if the verification code is valid WITHOUT marking it as used.
 * @returns {Promise<{success: boolean, message: string}>}
 */
export const checkVerificationCode = async (email, code, type) => {
  try {
    const { data, error } = await supabase.rpc('check_code', {
      contact_info_input: email.trim(),
      code_input: code.trim(),
      type_input: type
    });

    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error("Verification Check Error:", error);
    return { success: false, message: error.message || "Erro ao validar código." };
  }
};
