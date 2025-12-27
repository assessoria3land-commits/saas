
import React from 'react';
import { Button } from '@/components/ui/button';
import { 
  Sparkles, 
  Scissors, 
  Apple, 
  Flower2, 
  Smile, 
  Bone, 
  Brain, 
  Baby, 
  Heart, 
  Eye, 
  MoreHorizontal, 
  Outdent as Tooth, 
  UserPlus2 as Users 
} from 'lucide-react';

export const specialties = [
  // Row 1
  { id: 'psicologia', name: 'Psicologia', icon: Users }, 
  { id: 'odontologia', name: 'Odontologia', icon: Tooth }, 
  { id: 'dermatologia-estetica', name: 'Dermatologia Estética', icon: Sparkles },
  { id: 'cirurgia-plastica', name: 'Cirurgia Plástica', icon: Scissors },
  { id: 'nutrologia', name: 'Nutrologia/Endocrinologia', icon: Apple },
  
  // Row 2
  { id: 'ginecologia', name: 'Ginecologia Estética & Geral', icon: Flower2 },
  { id: 'ortopedia', name: 'Ortopedia', icon: Bone },
  { id: 'psiquiatria', name: 'Psiquiatria', icon: Brain },
  { id: 'pediatria', name: 'Pediatria', icon: Baby },
  { id: 'cardiologia', name: 'Cardiologia', icon: Heart },
  
  // Row 3
  { id: 'oftalmologia', name: 'Oftalmologia', icon: Eye }, 
  { id: 'outra-especialidade', name: 'Outra Especialidade', icon: MoreHorizontal },
];

const SpecialtySelector = ({ value, onChange }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {specialties.map((specialty) => {
        const Icon = specialty.icon;
        const isSelected = value === specialty.name;
        
        return (
          <Button
            key={specialty.id}
            onClick={() => onChange(specialty.name)}
            variant="ghost"
            className={`flex flex-col items-center justify-center gap-3 h-[100px] py-4 px-2 text-center transition-all border rounded-xl group ${
              isSelected
                ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/40'
                : 'bg-[#0f1623] text-blue-500 border-gray-800 hover:bg-gray-800 hover:text-white hover:border-gray-600'
            }`}
          >
            <Icon className={`w-6 h-6 ${isSelected ? 'text-white' : 'text-blue-500 group-hover:text-white'}`} />
            <span className={`text-xs font-medium leading-tight ${isSelected ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                {specialty.name}
            </span>
          </Button>
        );
      })}
    </div>
  );
};

export default SpecialtySelector;
