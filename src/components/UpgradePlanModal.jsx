import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Zap, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const UpgradePlanModal = ({ isOpen, onClose, onNavigateToPricing }) => {
  const navigate = useNavigate();

  const handleUpgradeClick = () => {
    onClose();
    navigate('/pricing');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-[#1f2937] text-white border border-gray-700 rounded-lg p-6">
        <DialogHeader className="text-center mb-4">
          <Zap className="w-12 h-12 mx-auto text-yellow-400 mb-4" />
          <DialogTitle className="text-2xl font-bold text-white">Créditos Esgotados!</DialogTitle>
          <DialogDescription className="text-gray-400 mt-2">
            Você utilizou todas as suas gerações gratuitas. Faça um upgrade para o MedContent Pro e tenha acesso ilimitado a conteúdos exclusivos para sua especialidade!
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Button onClick={handleUpgradeClick} className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg">
            <Zap className="mr-2 h-4 w-4 fill-yellow-300 text-yellow-300" />
            Quero Fazer Upgrade Agora!
          </Button>
          <Button variant="outline" onClick={onClose} className="w-full text-gray-300 hover:text-white border-gray-700 hover:bg-gray-700">
            <XCircle className="mr-2 h-4 w-4" />
            Talvez Mais Tarde
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UpgradePlanModal;