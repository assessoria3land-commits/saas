import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, LayoutGrid } from 'lucide-react';
import CalendarView from '@/components/CalendarView';
import KanbanView from '@/components/KanbanView';

const Calendar = ({ contents, onUpdateContent }) => {
  const [view, setView] = useState('calendar');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-[#1f2937] rounded-xl shadow-lg p-8 border border-gray-800"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-900/40">
            <CalendarIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Calendário Editorial</h2>
            <p className="text-gray-400">Gerencie e organize seu cronograma</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-[#111828] p-1 rounded-lg border border-gray-700">
          <button
            onClick={() => setView('calendar')}
            className={`px-4 py-2 rounded-md flex items-center gap-2 transition-all text-sm font-medium ${
              view === 'calendar'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            Calendário
          </button>
          <button
            onClick={() => setView('kanban')}
            className={`px-4 py-2 rounded-md flex items-center gap-2 transition-all text-sm font-medium ${
              view === 'kanban'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Kanban
          </button>
        </div>
      </div>

      {view === 'calendar' ? (
        <CalendarView contents={contents} onUpdateContent={onUpdateContent} />
      ) : (
        <KanbanView contents={contents} onUpdateContent={onUpdateContent} />
      )}
    </motion.div>
  );
};

export default Calendar;