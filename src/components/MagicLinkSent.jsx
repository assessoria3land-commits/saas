import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MailCheck, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Helmet } from 'react-helmet';

const MagicLinkSent = () => {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>Link Mágico Enviado - MedContent Pro</title>
        <meta name="description" content="Verifique seu email para o link mágico de acesso ao MedContent Pro." />
      </Helmet>
      <div className="min-h-screen flex items-center justify-center bg-[#111828] px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-blue-600/20 rounded-xl flex items-center justify-center mx-auto mb-4 border border-blue-500/30">
              <MailCheck className="w-8 h-8 text-blue-500" />
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Verifique seu Email</h2>
          </div>

          <Card className="bg-[#1f2937] border-gray-800 text-white shadow-xl">
            <CardHeader className="text-center">
              <CardTitle>Link Mágico Enviado!</CardTitle>
              <CardDescription className="text-gray-400">
                Um link de acesso foi enviado para o seu endereço de email.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 text-center">
              <p className="text-lg text-gray-300">
                Por favor, verifique sua caixa de entrada (e a pasta de spam/lixo eletrônico) e clique no link para fazer login automaticamente.
              </p>
              <p className="text-sm text-gray-500">
                O link expira em alguns minutos por segurança.
              </p>
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate('/forgot-password')}
                className="w-full text-gray-400 hover:text-white hover:bg-white/5 mt-4"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Voltar para Recuperação
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
};

export default MagicLinkSent;