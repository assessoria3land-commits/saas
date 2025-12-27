
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Film, LayoutGrid, Image, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import ContentDetailsDialog from '@/components/ContentDetailsDialog';

const KanbanView = ({ contents, onUpdateContent }) => {
  const { toast } = useToast();
  const [selectedContent, setSelectedContent] = useState(null);

  const columns = [
    { id: 'rascunho', title: 'Rascunho', color: 'gray' },
    { id: 'agendado', title: 'Agendado', color: 'blue' },
    { id: 'publicado', title: 'Publicado', color: 'green' },
  ];

  const getContentsByStatus = (status) => {
    return contents.filter(content => content.status === status);
  };

  const moveContent = (contentId, newStatus) => {
    onUpdateContent(contentId, { status: newStatus });
    toast({
      title: "Status Atualizado",
      description: `Conteúdo movido para ${newStatus}.`,
    });
  };

  const deleteContent = (contentId) => {
    onUpdateContent(contentId, { status: 'deleted' });
    toast({
      title: "Conteúdo Excluído",
      description: "O conteúdo foi removido.",
    });
  };

  const getFormatIcon = (format) => {
    switch (format) {
      case 'Reels':
        return <Film className="w-4 h-4" />;
      case 'Carrossel':
        return <LayoutGrid className="w-4 h-4" />;
      case 'Stories':
        return <Image className="w-4 h-4" />;
      default:
        return null;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {columns.map((column) => {
        const columnContents = getContentsByStatus(column.id);
        return (
          <div key={column.id} className="bg-[#111828] rounded-lg p-4 border border-gray-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-200">{column.title}</h3>
              <span className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded-full border border-gray-700">
                {columnContents.length}
              </span>
            </div>
            
            <div className="space-y-3">
              {columnContents.map((content) => (
                <motion.div
                  key={content.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#1f2937] rounded-lg p-4 border border-gray-700 shadow-sm hover:border-blue-500/50 transition-all cursor-pointer group"
                  onClick={() => setSelectedContent(content)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="text-blue-400">
                        {getFormatIcon(content.format)}
                      </div>
                      <span className="font-semibold text-gray-200 text-sm">
                        {content.specialty}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteContent(content.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="text-xs text-gray-400 mb-3">
                    {content.format} • Funil: {content.funnel}
                  </div>
                  
                  <div className="text-xs text-gray-600 mb-3">
                    {new Date(content.scheduledDate).toLocaleDateString('pt-BR')}
                  </div>

                  <div className="flex gap-1 pt-2 border-t border-gray-700">
                    {columns.filter(col => col.id !== column.id).map((targetCol) => (
                      <button
                        key={targetCol.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveContent(content.id, targetCol.id);
                        }}
                        className="text-[10px] px-2 py-1 bg-gray-800 text-gray-400 rounded hover:bg-gray-700 hover:text-white transition-colors border border-gray-700"
                      >
                        → {targetCol.title}
                      </button>
                    ))}
                  </div>
                </motion.div>
              ))}
              
              {columnContents.length === 0 && (
                <div className="text-center text-gray-600 py-8 text-sm border-2 border-dashed border-gray-800 rounded-lg">
                  Sem conteúdo
                </div>
              )}
            </div>
          </div>
        );
      })}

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

export default KanbanView;
