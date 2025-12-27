import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Copy, Film, LayoutGrid, Image, Clock, Calendar as CalendarIcon, Save, Square } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const ContentDetailsDialog = ({ content, onClose, onUpdateContent }) => {
  const { toast } = useToast();
  const [scheduledDate, setScheduledDate] = useState(content.scheduledDate || '');
  const [scheduledTime, setScheduledTime] = useState(content.scheduledTime || '09:00');
  const [isEditing, setIsEditing] = useState(false);

  const copyToClipboard = (text) => {
    const textToCopy = typeof text === 'object' ? JSON.stringify(text) : text;
    navigator.clipboard.writeText(textToCopy || '');
    toast({
      title: "Copiado!",
      description: "Conteúdo copiado para a área de transferência.",
    });
  };

  const handleSave = () => {
    onUpdateContent(content.id, {
      scheduledDate,
      scheduledTime
    });
    setIsEditing(false);
  };

  const getFormatIcon = (format) => {
    switch (format) {
      case 'Reels':
        return <Film className="w-5 h-5" />;
      case 'Carrossel':
        return <LayoutGrid className="w-5 h-5" />;
      case 'Stories':
        return <Image className="w-5 h-5" />;
      case 'Feed':
        return <Square className="w-5 h-5" />;
      default:
        return null;
    }
  };

  const safeRender = (value) => {
    if (typeof value === 'object' && value !== null) {
      // If it's an object, try to find a content field or stringify
      return value.content || JSON.stringify(value);
    }
    return value;
  };

  const renderContent = () => {
    if (content.format === 'Carrossel' && content.slides) {
      return (
        <div className="space-y-4">
          <div className="font-semibold text-blue-900 mb-2">Slides do Carrossel:</div>
          {content.slides.map((slide, index) => {
            // Handle both string and object formats for slides
            const slideContent = typeof slide === 'object' ? (slide.content || JSON.stringify(slide)) : slide;
            const slideTitle = (typeof slide === 'object' && slide.title) ? slide.title : `Slide ${index + 1}`;
            
            // Ensure title is a string
            const displayTitle = typeof slideTitle === 'object' ? JSON.stringify(slideTitle) : slideTitle;
            const displayContent = typeof slideContent === 'object' ? JSON.stringify(slideContent) : slideContent;

            return (
              <div key={index} className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-semibold text-blue-700">{displayTitle}</span>
                  <Button
                    onClick={() => copyToClipboard(slideContent)}
                    variant="ghost"
                    size="sm"
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-blue-900 whitespace-pre-wrap text-sm">{displayContent}</p>
              </div>
            );
          })}
          {content.caption && (
             <div className="bg-white p-4 rounded-lg border border-blue-200">
              <div className="flex justify-between items-start mb-2">
                <span className="text-sm font-semibold text-blue-700">Legenda</span>
                <Button
                  onClick={() => copyToClipboard(content.caption)}
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-blue-900 whitespace-pre-wrap text-sm">{safeRender(content.caption)}</p>
            </div>
          )}
        </div>
      );
    }

    if (content.format === 'Stories') {
      return (
        <div className="space-y-4">
           <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-lg border border-blue-200">
            <div className="flex justify-between items-start mb-3">
              <span className="text-sm font-semibold text-blue-700">Conteúdo do Story</span>
              <Button
                onClick={() => copyToClipboard(content.content)}
                variant="ghost"
                size="sm"
                className="text-blue-600 hover:text-blue-700"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-blue-900 whitespace-pre-wrap text-sm mb-4">{safeRender(content.content)}</p>
            {content.interactive && (
              <div className="flex items-center gap-2 text-sm text-blue-600">
                <span className="font-semibold">Interativo:</span>
                <span>{safeRender(content.interactive)}</span>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (content.format === 'Feed') {
      return (
        <div className="space-y-4">
          {content.postTitle && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex justify-between items-start mb-2">
                <span className="text-sm font-semibold text-blue-700">Título do Post</span>
                <Button
                  onClick={() => copyToClipboard(content.postTitle)}
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-blue-900 font-semibold text-sm">{safeRender(content.postTitle)}</p>
            </div>
          )}
          {content.postBody && (
            <div className="bg-white p-4 rounded-lg border border-blue-200">
              <div className="flex justify-between items-start mb-2">
                <span className="text-sm font-semibold text-blue-700">Corpo do Post</span>
                <Button
                  onClick={() => copyToClipboard(content.postBody)}
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-blue-900 whitespace-pre-wrap text-sm">{safeRender(content.postBody)}</p>
            </div>
          )}
           {content.hashtags && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-200">
              <div className="flex justify-between items-start mb-2">
                <span className="text-sm font-semibold text-blue-700">Hashtags</span>
                <Button
                  onClick={() => copyToClipboard(content.hashtags)}
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-blue-600 text-sm">{safeRender(content.hashtags)}</p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {content.hook && (
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm font-semibold text-blue-700">Gancho (Hook)</span>
              <Button
                onClick={() => copyToClipboard(content.hook)}
                variant="ghost"
                size="sm"
                className="text-blue-600 hover:text-blue-700"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-blue-900 font-semibold text-sm">{safeRender(content.hook)}</p>
          </div>
        )}
        
        {content.content && (
          <div className="bg-white p-4 rounded-lg border border-blue-200">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm font-semibold text-blue-700">Conteúdo Principal</span>
              <Button
                onClick={() => copyToClipboard(content.content)}
                variant="ghost"
                size="sm"
                className="text-blue-600 hover:text-blue-700"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-blue-900 whitespace-pre-wrap text-sm">{safeRender(content.content)}</p>
          </div>
        )}

        {content.callToAction && (
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm font-semibold text-blue-700">Chamada para Ação (CTA)</span>
              <Button
                onClick={() => copyToClipboard(content.callToAction)}
                variant="ghost"
                size="sm"
                className="text-blue-600 hover:text-blue-700"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-blue-900 text-sm">{safeRender(content.callToAction)}</p>
          </div>
        )}

        {content.hashtags && (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border border-blue-200">
            <div className="flex justify-between items-start mb-2">
              <span className="text-sm font-semibold text-blue-700">Hashtags</span>
              <Button
                onClick={() => copyToClipboard(content.hashtags)}
                variant="ghost"
                size="sm"
                className="text-blue-600 hover:text-blue-700"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-blue-600 text-sm">{safeRender(content.hashtags)}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog open={!!content} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center gap-3 text-blue-900">
            {getFormatIcon(content.format)}
            <div className="flex-1">
              <div className="text-xl flex items-center justify-between">
                <span>{content.specialty} - {content.format}</span>
              </div>
              <div className="text-sm font-normal text-blue-600 flex items-center gap-2 mt-1">
                Funil: {safeRender(content.funnel)}
              </div>
            </div>
          </DialogTitle>
          
          {/* Scheduling Controls */}
          <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-100 flex flex-wrap gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="date" className="text-xs font-medium text-gray-500 flex items-center gap-1">
                <CalendarIcon className="w-3 h-3" /> Data
              </Label>
              <Input 
                id="date" 
                type="date" 
                value={scheduledDate}
                onChange={(e) => {
                  setScheduledDate(e.target.value);
                  setIsEditing(true);
                }}
                className="h-8 w-[140px] text-sm bg-white" 
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="time" className="text-xs font-medium text-gray-500 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Horário
              </Label>
              <Input 
                id="time" 
                type="time" 
                value={scheduledTime}
                onChange={(e) => {
                  setScheduledTime(e.target.value);
                  setIsEditing(true);
                }}
                className="h-8 w-[110px] text-sm bg-white" 
              />
            </div>
            {isEditing && (
              <Button size="sm" onClick={handleSave} className="h-8 ml-auto bg-blue-600 hover:bg-blue-700 text-white gap-2">
                <Save className="w-3.5 h-3.5" /> Salvar Alterações
              </Button>
            )}
          </div>
        </DialogHeader>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {renderContent()}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ContentDetailsDialog;