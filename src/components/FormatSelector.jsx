
import React from 'react';
import { Button } from '@/components/ui/button';
import { Film, LayoutGrid, Image, Square } from 'lucide-react';

const formats = [
  { id: 'feed', name: 'Feed', icon: Square },
  { id: 'stories', name: 'Stories', icon: Image },
  { id: 'carousel', name: 'Carrossel', icon: LayoutGrid },
  { id: 'reels', name: 'Reels', icon: Film },
];

const FormatSelector = ({ value, onChange, disabled = false }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {formats.map((format) => {
        const Icon = format.icon;
        const isSelected = value === format.name;
        // Disable interactions if the parent component says so (disabled=true) AND this item is not the selected one.
        const isItemDisabled = disabled && !isSelected;

        return (
          <Button
            key={format.id}
            onClick={() => !isItemDisabled && onChange(format.name)}
            disabled={isItemDisabled}
            variant="ghost"
            className={`flex flex-col items-center justify-center gap-2 py-6 h-auto transition-all border rounded-xl ${
              isSelected
                ? 'bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-900/20 opacity-100'
                : isItemDisabled
                  ? 'bg-[#111828] text-gray-600 border-gray-800 opacity-40 cursor-not-allowed hover:bg-[#111828]'
                  : 'bg-[#111828] text-gray-400 border-gray-700 hover:bg-gray-800 hover:border-gray-600 hover:text-white'
            }`}
          >
            <Icon className={`w-6 h-6 ${isSelected ? 'text-white' : isItemDisabled ? 'text-gray-600' : 'text-blue-500'}`} />
            <span className="text-xs font-semibold uppercase tracking-wider">{format.name}</span>
          </Button>
        );
      })}
    </div>
  );
};

export default FormatSelector;
