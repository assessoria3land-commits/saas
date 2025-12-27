
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, Mail, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { startEmailVerification, completeEmailVerification } from '@/lib/verification';

const EmailVerificationForm = ({ 
  email, 
  userId, 
  type = 'verification', 
  onSuccess, 
  onCancel,
  autoStart = false
}) => {
  const [step, setStep] = useState(autoStart ? 'verify' : 'start');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    if (autoStart) {
      handleStartVerification();
    }
  }, [autoStart]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [timeLeft]);

  const handleStartVerification = async () => {
    setLoading(true);
    const result = await startEmailVerification(email, userId, type);
    setLoading(false);

    if (result.success) {
      setStep('verify');
      setTimeLeft(60); // 60s cooldown for resend
      toast({
        title: "Email Enviado",
        description: `Verifique sua caixa de entrada em ${email}.`,
        className: "bg-green-600 border-green-500 text-white"
      });
    } else {
      toast({
        variant: "destructive",
        title: "Erro ao enviar",
        description: result.error
      });
      if (autoStart && onCancel) onCancel();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (code.length < 6) return;

    setLoading(true);
    const result = await completeEmailVerification(email, code, type);
    setLoading(false);

    if (result.success) {
      toast({
        title: "Verificado!",
        description: "Email confirmado com sucesso.",
        className: "bg-green-600 border-green-500 text-white"
      });
      if (onSuccess) onSuccess();
    } else {
      toast({
        variant: "destructive",
        title: "Falha na verificação",
        description: result.message
      });
    }
  };

  if (step === 'start') {
    return (
      <Card className="bg-[#1f2937] border-gray-800 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-400" /> Verificação de Email
          </CardTitle>
          <CardDescription className="text-gray-400">
            Precisamos verificar seu email <strong>{email}</strong> para continuar.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex justify-between">
          <Button variant="ghost" onClick={onCancel} className="text-gray-400 hover:text-white">
            Cancelar
          </Button>
          <Button onClick={handleStartVerification} disabled={loading} className="bg-blue-600 hover:bg-blue-500 text-white">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Enviar Código
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="bg-[#1f2937] border-gray-800 text-white">
      <CardHeader>
        <CardTitle>Digite o Código</CardTitle>
        <CardDescription className="text-gray-400">
          Enviamos um código de 6 dígitos para <strong>{email}</strong>. Válido por 10 minutos.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleVerify}>
        <CardContent className="space-y-4">
          <Alert className="bg-blue-900/20 border-blue-800 text-blue-200">
             <AlertTitle>Verifique sua caixa de entrada</AlertTitle>
             <AlertDescription>Se não encontrar, verifique a pasta de Spam.</AlertDescription>
          </Alert>
          <div className="space-y-2">
            <Label htmlFor="code">Código de Verificação</Label>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="bg-[#111828] border-gray-700 text-white tracking-[0.5em] text-center text-xl"
              placeholder="000000"
              maxLength={6}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <div className="flex gap-2 w-full sm:w-auto">
             <Button type="button" variant="ghost" onClick={onCancel} className="text-gray-400 hover:text-white">
               Voltar
             </Button>
             <Button 
                type="button" 
                variant="outline" 
                onClick={handleStartVerification} 
                disabled={loading || timeLeft > 0}
                className="text-gray-300 border-gray-700 hover:bg-gray-800"
             >
                {timeLeft > 0 ? `Reenviar (${timeLeft}s)` : 'Reenviar Código'}
             </Button>
          </div>
          <Button type="submit" disabled={loading || code.length < 6} className="bg-green-600 hover:bg-green-500 text-white w-full sm:w-auto">
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
            Confirmar
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};

export default EmailVerificationForm;
