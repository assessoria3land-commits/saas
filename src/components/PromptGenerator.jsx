
import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Send, Copy, Sparkles, Bot, User, Loader2, 
  Image as ImageIcon, Check, Pencil, Save, X, Undo 
} from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';

const PromptCard = ({ promptData, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(promptData.text);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(promptData.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ description: "Prompt copiado!" });
  };

  const handleSave = (e) => {
    e.stopPropagation();
    if (editText.trim() !== promptData.text) {
      onUpdate({
        ...promptData,
        text: editText,
        isEdited: editText !== promptData.original
      });
    }
    setIsEditing(false);
    toast({ description: "Alterações salvas!" });
  };

  const handleRevert = (e) => {
    e.stopPropagation();
    setEditText(promptData.original);
    onUpdate({
      ...promptData,
      text: promptData.original,
      isEdited: false
    });
    setIsEditing(false);
    toast({ description: "Revertido para o original." });
  };

  const handleCancel = (e) => {
    e.stopPropagation();
    setEditText(promptData.text);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="bg-[#1f2937] border border-purple-500/50 rounded-xl p-3 space-y-3 animate-in fade-in zoom-in-95 duration-200">
        <Textarea 
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          className="min-h-[100px] bg-[#111828] border-gray-700 text-gray-200 focus-visible:ring-purple-500"
        />
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={handleCancel} className="h-8 text-gray-400 hover:text-white">
            <X className="w-4 h-4 mr-1" /> Cancelar
          </Button>
          <Button size="sm" variant="secondary" onClick={handleRevert} className="h-8 bg-gray-700 hover:bg-gray-600 text-white">
            <Undo className="w-4 h-4 mr-1" /> Reverter
          </Button>
          <Button size="sm" onClick={handleSave} className="h-8 bg-purple-600 hover:bg-purple-500 text-white">
            <Save className="w-4 h-4 mr-1" /> Salvar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div 
      onClick={() => setIsEditing(true)}
      className="bg-[#111828] border border-gray-700 rounded-xl p-4 group hover:border-purple-500/50 transition-all cursor-pointer relative"
    >
      <div className="flex justify-between items-start gap-3">
        <div className="space-y-2 w-full">
          <p className="text-sm text-gray-300 leading-relaxed font-mono">
            {promptData.text}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {promptData.isEdited && (
              <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 text-[10px] px-2 py-0 h-5 border-yellow-500/20">
                Editado
              </Badge>
            )}
            <span className="text-xs text-gray-600 group-hover:text-purple-400 transition-colors flex items-center gap-1">
              <Pencil className="w-3 h-3" /> Clique para editar
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-gray-400 hover:text-white shrink-0"
          onClick={handleCopy}
        >
          {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
};

const PromptGenerator = ({ freeGenerations, decrementFreeGenerations, isPro }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef(null);
  const { toast } = useToast();

  // Initialize state from sessionStorage or default
  const [messages, setMessages] = useState(() => {
    const saved = sessionStorage.getItem('prompt_generator_history');
    return saved ? JSON.parse(saved) : [{
      role: 'assistant',
      content: 'Olá! Sou seu assistente criativo. Descreva sua ideia e eu criarei 5 variações cinematográficas exclusivas para você.',
      type: 'text'
    }];
  });

  // Persist messages to sessionStorage whenever they change
  useEffect(() => {
    sessionStorage.setItem('prompt_generator_history', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    if (freeGenerations <= 0) {
      toast({
        title: "Sem créditos",
        description: "Você precisa de créditos para gerar prompts.",
        variant: "destructive"
      });
      return;
    }

    const userMessage = input.trim();
    setInput('');
    
    // Add user message
    setMessages(prev => [...prev, { 
      role: 'user', 
      content: userMessage, 
      type: 'text'
    }]);
    
    setIsLoading(true);

    try {
      const success = await decrementFreeGenerations();
      if (!success) throw new Error("Falha ao processar créditos.");

      // Explicitly requesting 5 variations with NO LENS info
      const { data, error } = await supabase.functions.invoke('generate-image-prompts', {
        body: { prompt: userMessage, lens: 'none', numPrompts: 5 }
      });

      if (error) throw error;

      if (data && data.prompts) {
        // Transform simple strings into editable objects
        const promptObjects = data.prompts.map(text => ({
          id: crypto.randomUUID(),
          text: text,
          original: text,
          isEdited: false
        }));

        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: promptObjects, 
          type: 'prompts'
        }]);
      }
    } catch (error) {
      console.error('Error generating prompts:', error);
      toast({
        title: "Erro ao gerar",
        description: "Ocorreu um erro ao criar seus prompts. Tente novamente.",
        variant: "destructive"
      });
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Desculpe, tive um problema ao processar seu pedido. Por favor, tente novamente.", 
        type: 'text' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdatePrompt = (messageIndex, promptIndex, updatedPrompt) => {
    setMessages(prev => {
      const newMessages = [...prev];
      const msg = { ...newMessages[messageIndex] };
      const newContent = [...msg.content];
      newContent[promptIndex] = updatedPrompt;
      msg.content = newContent;
      newMessages[messageIndex] = msg;
      return newMessages;
    });
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col gap-4">
      <Card className="flex-1 bg-[#1f2937] border-gray-800 flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="p-4 border-b border-gray-800 bg-[#1f2937] flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg">
            <ImageIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-white">Gerador de Prompts</h2>
            <p className="text-xs text-gray-400">Engenharia de prompt com IA (5 Variações)</p>
          </div>
          <div className="ml-auto flex items-center gap-2 bg-[#111828] px-3 py-1.5 rounded-full border border-gray-700">
             <Sparkles className="w-3 h-3 text-yellow-400" />
             <span className="text-xs text-gray-300 font-medium">{freeGenerations} créditos</span>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth" ref={scrollRef}>
          {messages.map((msg, msgIdx) => (
            <div
              key={msgIdx}
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <Avatar className="h-8 w-8 shrink-0">
                {msg.role === 'assistant' ? (
                  <>
                    <AvatarImage src="https://horizons-cdn.hostinger.com/7a82fea1-1611-461c-8c06-3a7a7298a593/f8a707aac52e51243b6be5ea07b0a2c1.png" />
                    <AvatarFallback className="bg-purple-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
                  </>
                ) : (
                  <AvatarFallback className="bg-blue-600 text-white"><User className="w-4 h-4" /></AvatarFallback>
                )}
              </Avatar>

              <div className={`flex flex-col gap-2 max-w-[85%]`}>
                {msg.type === 'text' ? (
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-none'
                        : 'bg-[#111828] text-gray-200 border border-gray-700 rounded-tl-none'
                    }`}
                  >
                    {msg.content}
                  </div>
                ) : (
                  <div className="space-y-3 w-full">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="w-3 h-3 text-purple-400" />
                      <span className="text-xs text-gray-500">{msg.content.length} variações geradas pelo Diretor Criativo</span>
                    </div>
                    {msg.content.map((promptObj, pIdx) => (
                      <PromptCard 
                        key={promptObj.id || pIdx} 
                        promptData={promptObj}
                        onUpdate={(updated) => handleUpdatePrompt(msgIdx, pIdx, updated)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-4">
              <Avatar className="h-8 w-8">
                 <AvatarFallback className="bg-purple-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
              </Avatar>
              <div className="bg-[#111828] rounded-2xl rounded-tl-none px-4 py-3 border border-gray-700 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-purple-500" />
                <span className="text-sm text-gray-400">O Diretor Criativo está elaborando 5 conceitos...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-[#111828] border-t border-gray-800 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Descreva sua ideia para ver variações..."
              className="bg-[#1f2937] border-gray-700 text-white focus-visible:ring-purple-500 h-12"
              disabled={isLoading}
            />
            <Button 
              type="submit" 
              disabled={isLoading || !input.trim()}
              className="bg-purple-600 hover:bg-purple-500 text-white h-12 w-12 p-0"
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default PromptGenerator;
