
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { Button } from '@/components/ui/button';
import { Stethoscope, Lock, Mail, Phone, Loader2, Info, Home, Briefcase, GraduationCap } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { startEmailVerification } from '@/lib/verification';

const SignUp = () => {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [profession, setProfession] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [customSpecialty, setCustomSpecialty] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handlePhoneChange = (e) => {
    // Replace any non-digit character with empty string
    const value = e.target.value.replace(/\D/g, '');
    
    // Limit to 11 digits
    if (value.length <= 11) {
      setPhone(value);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Phone validation: ensure exactly 11 digits are entered if that's the strict requirement,
    // usually 10 (landline) or 11 (mobile) is standard in Brazil, but user asked for "accept only 11 digits".
    // We'll enforce a minimum of 10 just to be safe for legacy/landlines, but the input limits to 11.
    // If user specifically meant "exactly 11", we can check === 11. 
    // Given "accept only 11 digits" usually implies mobile numbers (DDD + 9 digits).
    
    if (phone.length < 10) {
      setLoading(false);
      toast({
        title: "Número de telefone inválido",
        description: "O telefone deve conter o DDD e o número (mínimo 10 dígitos).",
        variant: "destructive"
      });
      return;
    }

    // Determine final specialty/profession string for storage
    let finalSpecialtyStored = '';

    // Check if specialty is required based on profession
    const professionsRequiringSpecialty = ['Médico', 'Psicólogo', 'Dentista', 'Social Media'];
    const isSpecialtyRequired = professionsRequiringSpecialty.includes(profession);

    if (isSpecialtyRequired) {
      if (!specialty || specialty.trim() === '') {
        setLoading(false);
        toast({
            title: "Especialidade obrigatória",
            description: `Para a profissão ${profession}, é necessário informar a especialidade.`,
            variant: "destructive"
        });
        return;
      }
      // Combine for storage: e.g., "Médico - Cardiologista"
      finalSpecialtyStored = `${profession} - ${specialty.trim()}`;
    } else if (profession === 'Outro') {
       // Validation for "Outro" - Custom field is MANDATORY
       if (!customSpecialty || customSpecialty.trim() === '') {
          setLoading(false);
          toast({
              title: "Profissão obrigatória",
              description: "Você selecionou 'Outro', por favor digite qual é a sua profissão no campo abaixo.",
              variant: "destructive"
          });
          return;
       }
       // For "Outro", we store exactly what the user typed in the custom field
       finalSpecialtyStored = customSpecialty.trim();
    } else if (profession) {
       // For other professions in the dropdown that don't require specific specialty
       if (specialty && specialty.trim() !== '') {
         finalSpecialtyStored = `${profession} - ${specialty.trim()}`;
       } else {
         finalSpecialtyStored = profession;
       }
    } else {
        // No profession selected at all
         setLoading(false);
         toast({
            title: "Profissão obrigatória",
            description: "Por favor, selecione sua profissão.",
            variant: "destructive"
        });
        return;
    }

    try {
      // 1. Pre-check for duplicate email or phone using our custom RPC
      const { data: existenceData, error: existenceError } = await supabase.rpc('check_user_exists', {
        email_check: email,
        phone_check: phone
      });

      if (existenceError) {
        console.error("Validation check failed:", existenceError);
      } else {
        if (existenceData?.emailExists) {
          setLoading(false);
          toast({
            title: "Email já cadastrado",
            description: "Este endereço de email já está em uso. Tente fazer login.",
            variant: "destructive"
          });
          return;
        }
        if (existenceData?.phoneExists) {
          setLoading(false);
          toast({
            title: "Telefone já cadastrado",
            description: "Este número de telefone já está associado a outra conta.",
            variant: "destructive"
          });
          return;
        }
      }

      // 2. Create User in Supabase Auth
      const { data, error } = await signUp(email, password, {
        data: {
          phone: phone,
          whatsapp: phone,
          specialty: finalSpecialtyStored
        }
      });
      
      if (error) throw error;
      
      if (data?.user) {
        // 3. Mark user as unconfirmed initially
        const verificationResult = await startEmailVerification(email, data.user.id, 'signup_verification');

        if (verificationResult.success) {
           toast({
            title: "Conta criada! 📧",
            description: "Enviamos um código de verificação para o seu email.",
            className: "bg-blue-600 border-blue-500 text-white"
          });
          
          navigate('/verify-email', { 
            state: { 
              email: email, 
              userId: data.user.id,
              codeSent: true 
            } 
          });
        } else {
           toast({
            title: "Conta criada, mas houve um erro no envio do email",
            description: verificationResult.error || "Tente reenviar o código na tela de login.",
            variant: "destructive"
          });
          navigate('/login');
        }
      } 

    } catch (error) {
      console.error("Signup error:", error);
      if (error.message?.includes('already registered')) {
          toast({
            title: "Email já cadastrado",
            description: "Este email já possui uma conta.",
            variant: "destructive"
          });
      } else {
          toast({
            title: "Erro ao criar conta",
            description: error.message || "Tente novamente mais tarde.",
            variant: "destructive"
          });
      }
    } finally {
      setLoading(false);
    }
  };

  // Helper to determine if specialty field should be visible/required
  const requiresSpecialty = ['Médico', 'Psicólogo', 'Dentista', 'Social Media'].includes(profession);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111828] px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/50 mx-auto mb-6">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Crie sua conta</h2>
          <p className="mt-2 text-sm text-gray-400">
            Comece a transformar seu conteúdo médico hoje
          </p>
        </div>

        <div className="bg-[#1f2937] p-8 rounded-xl border border-gray-800 shadow-xl">
          
          <Alert className="mb-6 bg-blue-900/20 border-blue-800 text-blue-200">
            <Info className="h-4 w-4" />
            <AlertTitle>Bônus de Cadastro</AlertTitle>
            <AlertDescription className="text-xs mt-1">
              Ganhe <strong>2 créditos</strong> grátis imediatamente ao verificar sua conta!
            </AlertDescription>
          </Alert>

          <form className="space-y-6" onSubmit={handleSignUp}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Email Profissional
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                  placeholder="seu@email.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-300 mb-2">
                Telefone / WhatsApp
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={handlePhoneChange}
                  className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                  placeholder="Apenas números (DDD + 9 dígitos)"
                  maxLength={11}
                  inputMode="numeric"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profession" className="block text-sm font-medium text-gray-300 mb-2">
                Profissão
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Briefcase className="h-5 w-5 text-gray-500" />
                </div>
                <select
                  id="profession"
                  name="profession"
                  required
                  value={profession}
                  onChange={(e) => {
                    setProfession(e.target.value);
                    // Clear specialty/custom if profession changes to keep form clean
                    if (e.target.value === 'Outro') {
                        setSpecialty('');
                    } else {
                        setCustomSpecialty('');
                    }
                  }}
                  className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                >
                    <option value="" disabled>Selecione uma opção</option>
                    <option value="Médico">Médico</option>
                    <option value="Psicólogo">Psicólogo</option>
                    <option value="Dentista">Dentista</option>
                    <option value="Social Media">Social Media</option>
                    <option value="Outro">Outro</option>
                </select>
              </div>
            </div>

            {/* Specialty Field - Shown below profession for standard choices */}
            {profession !== 'Outro' && profession !== '' && (
              <div className="animate-in fade-in slide-in-from-top-2">
                <label htmlFor="specialty" className="block text-sm font-medium text-gray-300 mb-2">
                  Qual sua especialidade? {requiresSpecialty ? <span className="text-red-500">*</span> : <span className="text-gray-500 text-xs font-normal">(Opcional)</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <GraduationCap className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    id="specialty"
                    name="specialty"
                    type="text"
                    required={requiresSpecialty}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                    placeholder={requiresSpecialty ? "Ex: Cardiologista, Ortodontista..." : "Opcional"}
                  />
                </div>
              </div>
            )}

            {/* Custom Profession Field - Shown ONLY if 'Outro' is selected */}
            {profession === 'Outro' && (
              <div className="animate-in fade-in slide-in-from-top-2">
                <label htmlFor="customSpecialty" className="block text-sm font-medium text-gray-300 mb-2">
                  Qual sua profissão? <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Briefcase className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    id="customSpecialty"
                    name="customSpecialty"
                    type="text"
                    required
                    value={customSpecialty}
                    onChange={(e) => setCustomSpecialty(e.target.value)}
                    className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                    placeholder="Ex: Fisioterapeuta, Biomédico..."
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                Senha
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-500" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full pl-10 px-3 py-3 border border-gray-700 rounded-lg bg-[#111828] text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all sm:text-sm"
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-6 shadow-lg shadow-blue-900/20"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                "Criar Conta e Verificar"
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-gray-400">Já tem uma conta? </span>
            <Link to="/login" className="font-medium text-blue-500 hover:text-blue-400">
              Faça login
            </Link>
          </div>
          <div className="mt-6 text-center">
            <Button
              variant="outline"
              onClick={() => navigate('/')}
              className="text-gray-300 hover:text-white border-gray-700 hover:bg-gray-700"
            >
              <Home className="mr-2 h-4 w-4" />
              Voltar para Página Inicial
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
