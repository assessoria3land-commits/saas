import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Film, LayoutGrid, Image, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import ContentDetailsDialog from '@/components/ContentDetailsDialog';

const CalendarView = ({ contents, onUpdateContent }) => {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedContent, setSelectedContent] = useState(null);
  const [draggedContentId, setDraggedContentId] = useState(null);
  const [dragOverDate, setDragOverDate] = useState(null);

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    return days;
  };

  const getContentForDate = (day) => {
    if (!day) return [];
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const dateStr = `${year}-${month}-${dayStr}`;
    
    // Sort contents by time
    return contents
      .filter(content => content.scheduledDate === dateStr)
      .sort((a, b) => (a.scheduledTime || '00:00').localeCompare(b.scheduledTime || '00:00'));
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const getFormatIcon = (format) => {
    switch (format) {
      case 'Reels':
        return <Film className="w-3 h-3" />;
      case 'Carrossel':
        return <LayoutGrid className="w-3 h-3" />;
      case 'Stories':
        return <Image className="w-3 h-3" />;
      default:
        return null;
    }
  };

  const deleteContent = (contentId) => {
    // In a real app we would call onUpdateContent to delete from DB or set status to 'deleted'
    // For now, assuming onUpdateContent handles basic updates, but we need a delete handler.
    // We'll mimic deletion by calling update with a 'deleted' status or similar if supported, 
    // or we'd need a separate delete prop. 
    // Given the constraints, let's just 'hide' it via status update for now.
    onUpdateContent(contentId, { status: 'deleted' });
    toast({
      title: "Conteúdo Excluído",
      description: "O conteúdo foi movido para a lixeira.",
    });
  };

  const handleDragStart = (e, contentId) => {
    setDraggedContentId(contentId);
    e.dataTransfer.setData('text/plain', contentId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, day) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (day) setDragOverDate(day);
  };

  const handleDrop = (e, day) => {
    e.preventDefault();
    setDragOverDate(null);
    const contentId = e.dataTransfer.getData('text/plain');
    
    if (contentId && day) {
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0');
      const dayStr = String(day).padStart(2, '0');
      const newDateStr = `${year}-${month}-${dayStr}`;

      onUpdateContent(contentId, { scheduledDate: newDateStr });
      toast({
        title: "Conteúdo Reagendado",
        description: `Movido para ${day} de ${monthNames[currentDate.getMonth()]}.`,
      });
    }
    setDraggedContentId(null);
  };

  const days = getDaysInMonth(currentDate);
  const today = new Date();
  const isToday = (day) => {
    return day &&
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear();
  };

  // Filter out deleted items for display
  const activeContents = contents.filter(c => c.status !== 'deleted');

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <Button
          onClick={previousMonth}
          variant="outline"
          className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <h3 className="text-xl font-bold text-white">
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </h3>
        <Button
          onClick={nextMonth}
          variant="outline"
          className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
          <div key={day} className="text-center font-semibold text-gray-400 py-2 text-sm">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day, index) => {
          const dayContents = getContentForDate(day).filter(c => c.status !== 'deleted');
          const isDragOver = dragOverDate === day;

          return (
            <motion.div
              key={index}
              onDragOver={(e) => day && handleDragOver(e, day)}
              onDragLeave={() => setDragOverDate(null)}
              onDrop={(e) => day && handleDrop(e, day)}
              className={`min-h-[140px] p-2 rounded-lg border transition-all ${
                day
                  ? isDragOver 
                    ? 'border-blue-400 bg-blue-900/30 ring-2 ring-blue-500/50' 
                    : isToday(day)
                      ? 'border-blue-500 bg-blue-900/10'
                      : 'border-gray-800 bg-[#111828] hover:border-gray-600'
                  : 'border-transparent bg-transparent'
              }`}
            >
              {day && (
                <>
                  <div className={`text-sm font-semibold mb-2 flex justify-between items-center ${
                    isToday(day) ? 'text-blue-400' : 'text-gray-500'
                  }`}>
                    <span>{day}</span>
                  </div>
                  <div className="space-y-1.5">
                    {dayContents.map((content) => (
                      <div
                        key={content.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, content.id)}
                        onClick={() => setSelectedContent(content)}
                        className={`text-xs p-2 rounded border cursor-grab active:cursor-grabbing transition-all group relative hover:shadow-md
                          ${content.status === 'publicado' 
                            ? 'bg-green-900/30 border-green-800 text-green-100 hover:bg-green-900/50' 
                            : 'bg-blue-900/50 border-blue-800/50 text-blue-100 hover:bg-blue-800'
                          }
                        `}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1">
                             <Clock className="w-3 h-3 opacity-70" />
                             <span className="font-mono text-[10px]">{content.scheduledTime}</span>
                          </div>
                          <div className="opacity-70">{getFormatIcon(content.format)}</div>
                        </div>
                        
                        <div className="font-semibold truncate mb-0.5">{content.specialty}</div>
                        <div className="text-[10px] opacity-70 truncate">{content.funnel}</div>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteContent(content.id);
                          }}
                          className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white p-0.5 rounded-full shadow-sm"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          );
        })}
      </div>

      {selectedContent && (
        <ContentDetailsDialog
          content={selectedContent}
          onClose={() => setSelectedContent(null)}
          onUpdateContent={onUpdateContent}
        />
      )}
    </div>
  );
};

export default CalendarView;