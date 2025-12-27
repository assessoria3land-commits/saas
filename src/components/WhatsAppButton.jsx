import React from 'react';
import { Button } from '@/components/ui/button';
import { MessageSquare as MessageSquareText } from 'lucide-react';
import { motion } from 'framer-motion';

const WhatsAppButton = () => {
  const whatsappNumber = '27996080086';
  const prefilledMessage = 'Med Content, estou com dúvidas, consegue me ajudar?';
  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(prefilledMessage)}`;

  return (
    <motion.a
      href={whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50"
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 1 }}
    >
      <Button className="bg-green-500 hover:bg-green-600 text-white rounded-full p-4 h-auto shadow-lg flex items-center gap-2 pr-6">
        <MessageSquareText className="w-6 h-6" />
        <span className="font-semibold text-base">Suporte</span>
      </Button>
    </motion.a>
  );
};

export default WhatsAppButton;