import React from 'react';
import { Button } from '@/components/ui/button';
import { Users, Target, TrendingUp } from 'lucide-react';

const funnelStages = [
  { id: 'top', name: 'Conquistar novos pacientes', description: 'Consciência', icon: Users },
  { id: 'middle', name: 'Manter e aquecer pacientes já seguidores', description: 'Consideração', icon: Target },
  { id: 'bottom', name: 'Fechar consultas ou procedimentos', description: 'Conversão', icon: TrendingUp },
];

const FunnelSelector = ({ value, onChange }) => {
  return (
    <div className="space-y-2">
      {funnelStages.map((stage) => {
        const Icon = stage.icon;
        const isSelected = value === stage.name;
        return (
          <Button
            key={stage.id}
            onClick={() => onChange(stage.name)}
            variant="ghost"
            className={`w-full flex items-center gap-3 justify-start transition-all border p-3 h-auto ${
              isSelected
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-[#111828] text-gray-300 border-gray-700 hover:bg-gray-800 hover:border-gray-600'
            }`}
          >
            <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-blue-500'}`} />
            <div className="text-left">
              <div className="font-semibold text-sm">{stage.name}</div>
              <div className={`text-xs ${isSelected ? 'text-blue-100' : 'text-gray-500'}`}>
                {stage.description}
              </div>
            </div>
          </Button>
        );
      })}
    </div>
  );
};

export default FunnelSelector;