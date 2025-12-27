
import { supabase } from '@/lib/customSupabaseClient';

/**
 * Checks if a user is an admin
 * @param {object} user - The user object from Supabase Auth
 * @returns {boolean}
 */
export const isAdmin = (user) => {
  if (!user) return false;
  return user.app_metadata?.is_admin === true || user.user_metadata?.is_admin === true;
};

/**
 * Fetches all users with their profile data (Admin only)
 */
export const getAllUsersWithProfiles = async () => {
  const { data, error } = await supabase.rpc('get_admin_users_list');
  return { data, error };
};

/**
 * Updates a user's free generations count (Admin only)
 */
export const updateFreeGenerations = async (userId, amount) => {
  const { error } = await supabase.rpc('update_user_free_generations', {
    user_id_input: userId,
    generations_change: amount
  });
  return { error };
};

/**
 * Deletes a user account and associated data (Admin only)
 */
export const deleteUserAccount = async (userId) => {
  const { error } = await supabase.rpc('admin_delete_user', {
    user_id_input: userId
  });
  return { error };
};

/**
 * Sets email confirmation status manually (Admin only)
 */
export const setEmailConfirmation = async (userId, isConfirmed) => {
  const { error } = await supabase.rpc('admin_set_email_confirmation', {
    user_id_input: userId,
    is_confirmed: isConfirmed
  });
  return { error };
};

/**
 * Sends a password reset email using SendGrid integration via Edge Function
 */
export const sendPasswordResetEmail = async (email, userId) => {
  try {
     const { data: { user } } = await supabase.auth.getUser();
     if (!user) throw new Error("No active admin session.");
     
     const adminEmail = user.email;
     const code = Math.floor(100000 + Math.random() * 900000).toString();
     const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); 

     const { error: dbError } = await supabase
      .from('verification_codes')
      .insert({
        user_id: user.id,
        contact_info: adminEmail,
        code: code,
        type: 'admin_reset_action', 
        expires_at: expiresAt
      });
      
     if (dbError) throw dbError;

     const { data: funcData, error: funcError } = await supabase.functions.invoke('send-verification-email', {
      body: {
        user_id: user.id,
        email_destino: adminEmail,
        codigo_verificacao: code,
        tipo: 'admin_security_code' 
      }
     });
     
     if (funcError) throw funcError;
     if (funcData && funcData.error) throw new Error(funcData.error);
     
     return { success: true };

  } catch (error) {
    console.error("Admin Reset Flow Error:", error);
    return { error };
  }
};

/**
 * Completes the Admin Password Reset flow
 */
export const completeAdminPasswordReset = async (targetUserId, newPassword, adminCode) => {
    try {
        const { data: { user: adminUser } } = await supabase.auth.getUser();
        if (!adminUser) throw new Error("Unauthorized");

        const { data: verifyData, error: verifyError } = await supabase.rpc('verify_code', {
            contact_info_input: adminUser.email,
            code_input: adminCode,
            type_input: 'admin_reset_action'
        });

        if (verifyError) throw verifyError;
        if (!verifyData.success) throw new Error(verifyData.message || "Código inválido.");

        const { data: resetData, error: resetError } = await supabase.functions.invoke('reset-password', {
             body: {
                 target_user_id: targetUserId, 
                 new_password: newPassword,
                 admin_verification: true 
             }
        });

        if (resetError) throw resetError;
        if (resetData && !resetData.success) throw new Error(resetData.message);

        return { success: true };

    } catch (error) {
        return { error };
    }
};

/**
 * Resends verification email to a user (Admin only)
 */
export const resendVerificationEmail = async (userId, email) => {
   const { error } = await supabase.auth.resend({
     type: 'signup',
     email: email
   });
   return { error };
};

/**
 * Fetches content history for a specific user
 */
export const getUserContentHistory = async (userId) => {
  const { data, error } = await supabase
    .from('generated_content')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
    
  return { data, error };
};

/**
 * Updates a user's admin status
 */
export const updateUserAdminStatus = async (userId, isAdminStatus) => {
  const { error } = await supabase.rpc('update_user_app_metadata', {
    user_id_input: userId,
    is_admin_status: isAdminStatus
  });
  return { error };
};

/**
 * Updates WhatsApp sent status for multiple users
 */
export const bulkUpdateWhatsAppStatus = async (userIds, status) => {
  const { error } = await supabase.rpc('bulk_update_whatsapp_status', {
    user_ids: userIds,
    status: status
  });
  return { error };
};

/**
 * Fetches admin logs (Admin only)
 */
export const getAdminLogs = async () => {
  const { data, error } = await supabase
    .from('admin_logs')
    .select('*')
    .order('created_at', { ascending: false });
  return { data, error };
};

// --- Anti-Fraud Functions ---

/**
 * Fetches the global fraud logs
 */
export const getFraudLogs = async () => {
    const { data, error } = await supabase
      .from('fraud_logs')
      .select(`
        *,
        profiles:user_id (email),
        partner:partner_id (email),
        coupons (code)
      `)
      .order('created_at', { ascending: false });
    return { data, error };
};

/**
 * Fetches pending suspected commissions for review
 */
export const getSuspectedCommissions = async () => {
   // The database migration has ensured that 'partner_id' and 'user_id' 
   // correctly reference 'public.profiles', allowing this join to work.
   const { data, error } = await supabase
    .from('commissions')
    .select(`
        *,
        partner:partner_id (email),
        user:user_id (email),
        coupons (code)
    `)
    .eq('status', 'suspected')
    .order('created_at', { ascending: false });
   return { data, error };
};

/**
 * Approves or Rejects a suspected commission
 */
export const resolveFraudCommission = async (commissionId, action, notes) => {
    const { error } = await supabase.rpc('resolve_fraud_commission', {
        commission_id: commissionId,
        action_type: action,
        notes: notes
    });
    return { error };
};
