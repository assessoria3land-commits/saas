import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RefreshCcw, Search, Trash2, Download, ExternalLink, Loader2, Wand2, Zap, AlertTriangle, HardDrive, Instagram, Smartphone, Camera, Lightbulb, Bot, CheckCircle2, UserCheck, LayoutGrid, Palette, Focus as focus, Crop, Aperture } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { useSessionStorageState } from '@/hooks/useSessionStorageState';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ImageGenerator = ({ freeGenerations, decrementFreeGenerations, isPro }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Storage & Inputs
  const [prompt, setPrompt] = useSessionStorageState('img-gen-prompt', '');
  const [searchTerm, setSearchTerm] = useSessionStorageState('img-gen-search', '');
  const [selectedFormat, setSelectedFormat] = useSessionStorageState('img-gen-format', 'feed'); 
  
  // FLUX Specific Settings
  const [lensType, setLensType] = useSessionStorageState('img-gen-lens', 'default'); 
  const [lightingStyle, setLightingStyle] = useSessionStorageState('img-gen-lighting', 'default');
  
  // Model Selection
  const [selectedModel, setSelectedModel] = useSessionStorageState('img-gen-model', 'flux'); // 'flux' | 'dalle'

  // DALL-E Specific Settings (Expanded)
  const [dalleQuality, setDalleQuality] = useSessionStorageState('img-gen-dalle-quality', 'Standard');
  const [dalleStyle, setDalleStyle] = useSessionStorageState('img-gen-dalle-style', 'Natural');
  const [dalleColor, setDalleColor] = useSessionStorageState('img-gen-dalle-color', 'Cores Naturais');
  const [dalleShot, setDalleShot] = useSessionStorageState('img-gen-dalle-shot', 'Foto Profissional');
  const [dalleCreative, setDalleCreative] = useSessionStorageState('img-gen-dalle-creative', 'Conceitual');

  // UI States
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [useCreativeDirector, setUseCreativeDirector] = useState(true); 
  const [images, setImages] = useState([]);
  const [isLoadingImages, setIsLoadingImages] = useState(true);
  
  // Modals
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);

  const STORAGE_LIMIT = 50;
  const imageCount = images.length;
  const isStorageFull = imageCount >= STORAGE_LIMIT;

  const getActiveDimensions = () => {
      if (selectedFormat === 'stories') return { width: 800, height: 1440 }; 
      return { width: 1088, height: 1344 }; 
  };

  const getDalleDimensions = () => {
      // DALL-E 3 supports specific sizes. 
      // 1024x1024 is standard square.
      // 1024x1792 is vertical (Stories-like).
      // 1792x1024 is horizontal (Landscape).
      // We will map 'stories' to vertical and 'feed' to square (or horizontal if requested later, but typically feed is square/portrait).
      if (selectedFormat === 'stories') return "1024x1792";
      return "1024x1024"; 
  };

  useEffect(() => {
    if (user) fetchImages();
  }, [user]);

  const fetchImages = async () => {
    try {
      const { data, error } = await supabase
        .from('generated_images')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setImages(data || []);
    } catch (error) {
      console.error('Error fetching images:', error);
    } finally {
      setIsLoadingImages(false);
    }
  };

  const sanitizePrompt = (input) => {
    if (!input) return "";
    // Remove common triggers for safety systems locally to save API calls
    let clean = input
       .replace(/['";\\]/g, "")
       .replace(/(\r\n|\n|\r)/gm, " ")
       .trim();
       
    // Basic local filtering for obvious NSFW/Violence keywords that trigger strict blocks
    // This is a basic client-side filter to improve UX, not a security barrier.
    const blocklist = ['nude', 'naked', 'sex', 'blood', 'gore', 'kill', 'suicide', 'dead body', 'child abuse'];
    blocklist.forEach(word => {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        clean = clean.replace(regex, "");
    });
    
    return clean;
  };

  const handleDownloadImage = async (url, filename) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Falha ao baixar imagem');
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast({ title: "Download iniciado", className: "bg-green-600 border-green-500 text-white" });
    } catch (error) {
      toast({ title: "Erro no download", description: "Tente abrir o link externo.", variant: "destructive" });
    }
  };

  const handleDeleteImage = async (imageId) => {
      try {
          const { error } = await supabase.from('generated_images').delete().eq('id', imageId).eq('user_id', user.id);
          if (error) throw error;
          setImages(prev => prev.filter(img => img.id !== imageId));
          toast({ title: "Imagem removida" });
      } catch (error) {
          toast({ title: "Erro ao excluir", variant: "destructive" });
      }
  };

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) {
      toast({ title: "Campo vazio", description: "Digite uma ideia primeiro.", variant: "destructive" });
      return;
    }
    setIsEnhancing(true);
    try {
      const { data, error } = await supabase.functions.invoke('enhance-prompt', { body: { prompt: prompt } });
      if (error) throw error;
      if (data && data.enhancedPrompt) {
        setPrompt(data.enhancedPrompt);
        toast({ title: "Prompt Otimizado!", className: "bg-purple-600 border-purple-500 text-white" });
      }
    } catch (error) {
      toast({ title: "Erro na otimização", variant: "destructive" });
    } finally {
      setIsEnhancing(false);
    }
  };

  const buildTechnicalSuffix = () => {
      if (selectedModel === 'flux') {
        const premiumDetails = "8k ultra high resolution, Ultra realistic/hyperrealism, Photorealistic texture, Global illumination, HDR, high dynamic range, Sharp focus, high detail";
        let lensDetail = lensType !== 'default' ? `${lensType} lens` : "50mm lens";
        let lightingDetail = lightingStyle !== 'default' ? `${lightingStyle} lighting` : "Cinematic lighting";
        return `, ${premiumDetails}, ${lensDetail}, ${lightingDetail}`;
      }
      
      // Build DALL-E suffix based on new expanded controls
      const parts = [
        `Quality: ${dalleQuality || 'Standard'}`,
        `Style: ${dalleStyle || 'Natural'}`,
        `Color/Mood: ${dalleColor || 'Cores Naturais'}`,
        `Shot Type: ${dalleShot || 'Foto Profissional'}`,
        `Creative Style: ${dalleCreative || 'Conceitual'}`
      ];
      return `. Specifications: ${parts.join(', ')}.`;
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({ title: "Campo obrigatório", description: "Descreva a imagem.", variant: "destructive" });
      return;
    }
    if (isStorageFull) {
        setShowLimitModal(true);
        return;
    }
    if (freeGenerations <= 0 && !isPro) {
      toast({ title: "Créditos insuficientes", description: "Faça um upgrade.", variant: "destructive" });
      return;
    }

    setIsGenerating(true);
    
    let finalPromptToUse = prompt;

    // Director Logic
    if (useCreativeDirector) {
       setIsEnhancing(true);
       try {
          const { data, error } = await supabase.functions.invoke('generate-image-prompts', {
            body: { 
                prompt: prompt, 
                lens: selectedModel === 'flux' ? lensType : 'default',
                lightingStyle,
                numPrompts: 1 
            } 
          });
          if (error) throw error;
          if (data?.prompts?.[0]) {
             finalPromptToUse = data.prompts[0];
             // DALL-E: Append our custom settings to the director's optimized prompt
             if (selectedModel === 'dalle') {
                 finalPromptToUse += buildTechnicalSuffix();
             }
             setPrompt(finalPromptToUse);
          } else {
             finalPromptToUse = sanitizePrompt(prompt) + buildTechnicalSuffix();
          }
       } catch (error) {
          finalPromptToUse = sanitizePrompt(prompt) + buildTechnicalSuffix(); 
       } finally {
          setIsEnhancing(false);
       }
    } else {
        finalPromptToUse = sanitizePrompt(prompt) + buildTechnicalSuffix();
    }
    
    try {
      let resultData;
      
      if (selectedModel === 'flux') {
         const { width, height } = getActiveDimensions();
         const { data, error } = await supabase.functions.invoke('generate-flux-image', {
            body: { prompt: finalPromptToUse, userId: user.id, width, height }
         });
         if (error) throw error;
         resultData = data;
      } else {
         // DALL-E 3 Generation - Map our extensive quality options to standard API param if needed
         // Note: DALL-E 3 API officially supports "standard" or "hd" for quality param.
         // We will pass "hd" if user selects high tier options to ensure API quality matches user intent,
         // but the specific style strings are embedded in the prompt.
         
         const isHighQuality = ['Alta Definição', 'Ultra HD', '4K Cinemático', '8K Profissional', 'Máxima Qualidade', 'Qualidade Premium', 'Qualidade Estúdio'].includes(dalleQuality);
         const apiQuality = isHighQuality ? 'hd' : 'standard';
         
         const dalleSize = getDalleDimensions();

         // Pass cleaned prompt to avoid immediate rejection if user typed banned words
         const safePrompt = finalPromptToUse.replace(/nudity|naked|explicit|gore/gi, "");

         const { data, error } = await supabase.functions.invoke('generate-dalle-image', {
             body: { 
                 prompt: safePrompt, 
                 userId: user.id, 
                 size: dalleSize, 
                 quality: apiQuality, 
                 style: dalleStyle.includes('Natural') || dalleStyle.includes('Realista') ? 'natural' : 'vivid'
             }
         });
         
         if (error) {
             let errorMsg = error.message || "Erro desconhecido na API";
             // Parse JSON error from edge function if stringified
             try {
                if (typeof errorMsg === 'string' && errorMsg.startsWith('{')) {
                    const parsed = JSON.parse(errorMsg);
                    if (parsed.error) errorMsg = parsed.error;
                }
             } catch(e) {}
             
             throw new Error(errorMsg);
         }
         
         resultData = data;
      }

      if (resultData && resultData.error) throw new Error(resultData.error);

      await decrementFreeGenerations();
      
      if (resultData && resultData.data) {
        setImages([resultData.data, ...images]);
      }

      toast({
        title: "Imagem Criada! 🎨",
        description: `Gerada com ${selectedModel === 'flux' ? 'FLUX Pro' : 'DALL-E 3'}.`,
        className: "bg-green-600 border-green-500 text-white"
      });
      
    } catch (error) {
      console.error('Generation error:', error);
      let msg = error.message || "Falha ao gerar imagem.";
      
      // User-friendly safety error translation
      if (msg.includes('content_policy_violation') || msg.includes('safety system')) {
          msg = "⚠️ O prompt foi bloqueado pelo filtro de segurança. Tente remover palavras sensíveis ou usar termos mais leves.";
      }
      
      toast({ title: "Erro na geração", description: msg, variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearImages = async () => {
    try {
      const { error } = await supabase.from('generated_images').delete().eq('user_id', user.id);
      if (error) throw error;
      setImages([]);
      setShowClearConfirm(false);
      toast({ title: "Coleção limpa" });
    } catch (error) {
      toast({ title: "Erro", variant: "destructive" });
    }
  };

  const filteredImages = images.filter(img => 
    img.prompt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-[1400px] mx-auto p-4 lg:p-6 min-h-[calc(100vh-8rem)]">
      
      {/* PROMO BANNER FOR CHATGPT */}
      <Card className="mb-8 bg-gradient-to-r from-purple-900/40 to-blue-900/40 border-purple-500/30 p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Bot className="w-48 h-48 text-white" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-yellow-400" />
              Recomendação: Use o ChatGPT Oficial
            </h3>
            <p className="text-gray-300 text-sm leading-relaxed">
              O <strong>GPT Image (ChatGPT)</strong> é superior ao DALL-E 3 e FLUX padrão porque possui melhor compreensão de contexto, permite editar imagens conversando (chat) e mantém maior coerência visual. Para resultados de ponta, recomendamos usar a plataforma oficial.
            </p>
          </div>
          <div className="flex-shrink-0 w-full md:w-auto">
            <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" className="w-full">
              <Button className="w-full md:w-auto bg-white text-black hover:bg-gray-200 font-bold px-6 py-6 h-auto shadow-xl transition-all hover:scale-105">
                Acessar ChatGPT.com <ExternalLink className="w-4 h-4 ml-2" />
              </Button>
            </a>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Generation Form */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          
          {/* Header & Model Selector */}
          <div className="space-y-4">
             <div className="space-y-1">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  Gerar Imagem
                  <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wider ${selectedModel === 'flux' ? 'bg-blue-600' : 'bg-green-600'}`}>
                     {selectedModel === 'flux' ? 'Pro 1.1' : 'DALL-E 3'}
                  </span>
                </h2>
                <p className="text-gray-400 text-sm">
                   {selectedModel === 'flux' ? 'Ultra-realismo e controle técnico preciso.' : 'Criatividade e interpretação avançada de prompts.'}
                </p>
             </div>

             {/* Model Tabs */}
             <div className="bg-[#111828] p-1 rounded-lg border border-gray-700 flex">
                <button
                   onClick={() => setSelectedModel('flux')}
                   className={cn(
                      "flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all",
                      selectedModel === 'flux' ? "bg-blue-600 text-white shadow-lg" : "text-gray-400 hover:text-white"
                   )}
                >
                   <Zap className="w-4 h-4" /> FLUX
                </button>
                <button
                   onClick={() => setSelectedModel('dalle')}
                   className={cn(
                      "flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all",
                      selectedModel === 'dalle' ? "bg-green-600 text-white shadow-lg" : "text-gray-400 hover:text-white"
                   )}
                >
                   <Bot className="w-4 h-4" /> ChatGPT
                </button>
             </div>
          </div>

          <Card className="bg-[#1f2937] border-gray-700 p-6 shadow-xl rounded-xl relative overflow-hidden transition-all duration-300">
             
             {/* Background Decoration */}
             {useCreativeDirector && (
                <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                    <Wand2 className={`w-32 h-32 ${selectedModel === 'flux' ? 'text-purple-500' : 'text-green-500'}`} />
                </div>
             )}

             {/* MAIN FORM CONTENT - NO AUTH GATE */}
             <div className="space-y-6 relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  
                  {/* Creative Director Switch */}
                  <div className="flex items-center justify-between bg-[#111828] p-3 rounded-lg border border-gray-700">
                      <div className="flex items-center gap-2">
                          <div className={`p-2 rounded-full ${useCreativeDirector ? 'bg-purple-900/30 text-purple-400' : 'bg-gray-800 text-gray-400'}`}>
                              <Wand2 className="w-4 h-4" />
                          </div>
                          <div>
                              <Label htmlFor="creative-director" className="text-white font-medium cursor-pointer">Diretor Criativo AI</Label>
                              <p className="text-xs text-gray-500">Otimiza prompts automaticamente</p>
                          </div>
                      </div>
                      <Switch id="creative-director" checked={useCreativeDirector} onCheckedChange={setUseCreativeDirector} />
                  </div>

                  {/* SETTINGS AREA */}
                  {selectedModel === 'flux' ? (
                     /* FLUX SETTINGS */
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                <Camera className="w-3 h-3 text-blue-400" /> Lente
                            </div>
                            <Select value={lensType} onValueChange={setLensType}>
                              <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200">
                                <SelectItem value="default">Automático</SelectItem>
                                <SelectItem value="35mm">35mm</SelectItem>
                                <SelectItem value="50mm">50mm</SelectItem>
                                <SelectItem value="85mm">85mm</SelectItem>
                              </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                <Lightbulb className="w-3 h-3 text-yellow-400" /> Iluminação
                            </div>
                            <Select value={lightingStyle} onValueChange={setLightingStyle}>
                              <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200">
                                <SelectItem value="default">Automático</SelectItem>
                                <SelectItem value="cinematic">Cinematic</SelectItem>
                                <SelectItem value="studio">Studio</SelectItem>
                                <SelectItem value="natural">Natural</SelectItem>
                              </SelectContent>
                            </Select>
                        </div>
                     </div>
                  ) : (
                     /* EXPANDED DALL-E SETTINGS */
                     <div className="space-y-4">
                        {/* Row 1: Quality & Style */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                    <Sparkles className="w-3 h-3 text-green-400" /> Qualidade
                                </div>
                                <Select value={dalleQuality} onValueChange={setDalleQuality}>
                                  <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200 max-h-[200px]">
                                    <SelectItem value="Básica">Básica</SelectItem>
                                    <SelectItem value="Standard">Standard</SelectItem>
                                    <SelectItem value="Alta Definição">Alta Definição</SelectItem>
                                    <SelectItem value="Ultra HD">Ultra HD</SelectItem>
                                    <SelectItem value="4K Cinemático">4K Cinemático</SelectItem>
                                    <SelectItem value="8K Profissional">8K Profissional</SelectItem>
                                    <SelectItem value="Máxima Qualidade">Máxima Qualidade</SelectItem>
                                    <SelectItem value="Qualidade Premium">Qualidade Premium</SelectItem>
                                    <SelectItem value="Qualidade Estúdio">Qualidade Estúdio</SelectItem>
                                  </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                    <LayoutGrid className="w-3 h-3 text-indigo-400" /> Estilo
                                </div>
                                <Select value={dalleStyle} onValueChange={setDalleStyle}>
                                  <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200 max-h-[200px]">
                                    <SelectItem value="Natural">Natural</SelectItem>
                                    <SelectItem value="Realista">Realista</SelectItem>
                                    <SelectItem value="Ultra Realista">Ultra Realista</SelectItem>
                                    <SelectItem value="Hiper-realista">Hiper-realista</SelectItem>
                                    <SelectItem value="Vivid">Vivid</SelectItem>
                                    <SelectItem value="Vivid Hiper-real">Vivid Hiper-real</SelectItem>
                                    <SelectItem value="Suave">Suave</SelectItem>
                                    <SelectItem value="Dramático">Dramático</SelectItem>
                                    <SelectItem value="Cinematográfico">Cinematográfico</SelectItem>
                                    <SelectItem value="Artístico">Artístico</SelectItem>
                                    <SelectItem value="Minimalista">Minimalista</SelectItem>
                                    <SelectItem value="Ilustrado">Ilustrado</SelectItem>
                                    <SelectItem value="Pintura Digital">Pintura Digital</SelectItem>
                                    <SelectItem value="Estilo Fotográfico">Estilo Fotográfico</SelectItem>
                                    <SelectItem value="Editorial">Editorial</SelectItem>
                                  </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Row 2: Color/Mood & Shot Type */}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                    <Palette className="w-3 h-3 text-pink-400" /> Cores/Clima
                                </div>
                                <Select value={dalleColor} onValueChange={setDalleColor}>
                                  <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200 max-h-[200px]">
                                    <SelectItem value="Cores Naturais">Cores Naturais</SelectItem>
                                    <SelectItem value="Cores Vibrantes">Cores Vibrantes</SelectItem>
                                    <SelectItem value="Cores Suaves">Cores Suaves</SelectItem>
                                    <SelectItem value="Alto Contraste">Alto Contraste</SelectItem>
                                    <SelectItem value="Baixo Contraste">Baixo Contraste</SelectItem>
                                    <SelectItem value="Tons Quentes">Tons Quentes</SelectItem>
                                    <SelectItem value="Tons Frios">Tons Frios</SelectItem>
                                    <SelectItem value="Preto e Branco">Preto e Branco</SelectItem>
                                    <SelectItem value="Vintage">Vintage</SelectItem>
                                    <SelectItem value="Retrô">Retrô</SelectItem>
                                    <SelectItem value="Pastel">Pastel</SelectItem>
                                    <SelectItem value="Neon">Neon</SelectItem>
                                  </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                    <Aperture className="w-3 h-3 text-orange-400" /> Captura
                                </div>
                                <Select value={dalleShot} onValueChange={setDalleShot}>
                                  <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200 max-h-[200px]">
                                    <SelectItem value="Foto Profissional">Foto Profissional</SelectItem>
                                    <SelectItem value="Estilo Smartphone">Estilo Smartphone</SelectItem>
                                    <SelectItem value="Close-up">Close-up</SelectItem>
                                    <SelectItem value="Plano Médio">Plano Médio</SelectItem>
                                    <SelectItem value="Plano Aberto">Plano Aberto</SelectItem>
                                    <SelectItem value="Retrato">Retrato</SelectItem>
                                    <SelectItem value="Paisagem">Paisagem</SelectItem>
                                    <SelectItem value="Macro">Macro</SelectItem>
                                    <SelectItem value="Vista Aérea">Vista Aérea</SelectItem>
                                    <SelectItem value="Estilo Estúdio">Estilo Estúdio</SelectItem>
                                    <SelectItem value="Luz Natural">Luz Natural</SelectItem>
                                    <SelectItem value="Luz de Estúdio">Luz de Estúdio</SelectItem>
                                  </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Row 3: Advanced/Creative */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-1.5 text-gray-300 text-xs font-medium mb-1">
                                <Wand2 className="w-3 h-3 text-purple-400" /> Estilo Criativo (Avançado)
                            </div>
                            <Select value={dalleCreative} onValueChange={setDalleCreative}>
                              <SelectTrigger className="w-full bg-[#111828] border-gray-700 text-gray-200 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-[#1f2937] border-gray-700 text-gray-200 max-h-[200px]">
                                <SelectItem value="Conceitual">Conceitual</SelectItem>
                                <SelectItem value="Futurista">Futurista</SelectItem>
                                <SelectItem value="Cyberpunk">Cyberpunk</SelectItem>
                                <SelectItem value="Surreal">Surreal</SelectItem>
                                <SelectItem value="Sci-Fi">Sci-Fi</SelectItem>
                                <SelectItem value="Dark">Dark</SelectItem>
                                <SelectItem value="Clean">Clean</SelectItem>
                                <SelectItem value="Luxury">Luxury</SelectItem>
                                <SelectItem value="Premium Editorial">Premium Editorial</SelectItem>
                                <SelectItem value="Arquitetônico">Arquitetônico</SelectItem>
                              </SelectContent>
                            </Select>
                        </div>
                     </div>
                  )}

                  {/* PROMPT INPUT */}
                  <div className="space-y-3">
                    <Textarea 
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder={useCreativeDirector 
                          ? "Descreva sua ideia..." 
                          : `Digite o prompt para ${selectedModel === 'flux' ? 'FLUX' : 'DALL-E'}...`}
                      className={`min-h-[160px] bg-[#111828] border-gray-700 text-gray-200 resize-none rounded-lg p-4 transition-all focus:ring-1 ${useCreativeDirector ? 'border-purple-500/30 focus:border-purple-500 focus:ring-purple-500' : 'focus:border-blue-500 focus:ring-blue-500'}`}
                      maxLength={1300}
                    />
                    <div className="flex justify-between items-center text-xs">
                      {!useCreativeDirector && (
                        <Button variant="ghost" size="sm" onClick={handleEnhancePrompt} disabled={isEnhancing || !prompt.trim()} className="text-purple-400 hover:text-purple-300 px-2 h-7">
                            <Wand2 className="w-3 h-3 mr-1" /> Otimizar
                        </Button>
                      )}
                      <span className="text-gray-500 ml-auto">{prompt.length}/1300</span>
                    </div>
                  </div>

                  {/* FORMAT SELECTOR - Shared between Flux and DALL-E */}
                  <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => setSelectedFormat('feed')} className={cn("flex flex-col items-center gap-2 p-3 rounded-xl border transition-all", selectedFormat === 'feed' ? "bg-blue-600/20 border-blue-500 text-blue-400" : "bg-[#111828] border-gray-700 text-gray-400 hover:bg-gray-800")}>
                          <Instagram className="w-5 h-5" />
                          <div className="text-center"><span className="text-xs font-semibold block">Feed</span></div>
                      </button>
                      <button onClick={() => setSelectedFormat('stories')} className={cn("flex flex-col items-center gap-2 p-3 rounded-xl border transition-all", selectedFormat === 'stories' ? "bg-purple-600/20 border-purple-500 text-purple-400" : "bg-[#111828] border-gray-700 text-gray-400 hover:bg-gray-800")}>
                          <Smartphone className="w-5 h-5" />
                          <div className="text-center"><span className="text-xs font-semibold block">Stories</span></div>
                      </button>
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="flex gap-3">
                    <Button onClick={() => setPrompt('')} variant="outline" className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700" disabled={isGenerating}>
                      <RefreshCcw className="w-4 h-4 mr-2" /> Reset
                    </Button>
                    <Button 
                      onClick={handleGenerate}
                      className={`flex-[2] text-white font-semibold shadow-lg ${selectedModel === 'flux' ? 'bg-blue-600 hover:bg-blue-500' : 'bg-[#10a37f] hover:bg-[#0e906f]'}`}
                      disabled={isGenerating || !prompt.trim() || isStorageFull}
                    >
                      {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (selectedModel === 'flux' ? <Zap className="w-4 h-4 mr-2" /> : <Bot className="w-4 h-4 mr-2" />)}
                      {isGenerating ? 'Gerando...' : 'Gerar Imagem'}
                    </Button>
                  </div>
                </div>
          </Card>

          {/* EXTRA: DALL-E PROMO CARD (If Flux selected) */}
          {selectedModel === 'flux' && (
            <div className="bg-gradient-to-r from-green-900/20 to-emerald-900/20 border border-green-500/20 rounded-xl p-4 flex items-center justify-between cursor-pointer hover:border-green-500/40 transition-all" onClick={() => setSelectedModel('dalle')}>
               <div className="flex items-center gap-3">
                  <div className="bg-green-500/20 p-2 rounded-lg"><Bot className="w-5 h-5 text-green-500" /></div>
                  <div>
                     <h4 className="text-sm font-semibold text-white">Prefere o ChatGPT?</h4>
                     <p className="text-xs text-green-400/80">Mude para DALL-E 3</p>
                  </div>
               </div>
               <Badge className="bg-green-600 text-[10px]">NOVO</Badge>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: Gallery */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold text-white">Sua Galeria</h2>
              <p className="text-gray-400 text-sm">Imagens geradas com IA</p>
            </div>
            
            <div className="bg-[#1f2937] px-4 py-2 rounded-lg border border-gray-700 flex items-center gap-3 w-full md:w-auto min-w-[200px]">
                <div className={`p-2 rounded-lg ${isStorageFull ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'}`}>
                    <HardDrive className="w-4 h-4" />
                </div>
                <div className="flex-1 space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                        <span className="text-gray-300">Armazenamento</span>
                        <span className={isStorageFull ? 'text-red-400' : 'text-blue-400'}>{imageCount}/{STORAGE_LIMIT}</span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-full transition-all duration-500 ${isStorageFull ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${Math.min((imageCount / STORAGE_LIMIT) * 100, 100)}%` }}></div>
                    </div>
                </div>
            </div>
          </div>

          <Card className="bg-[#1f2937] border-gray-700 p-6 shadow-xl rounded-xl h-[800px] flex flex-col">
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar em prompts..." 
                className="pl-10 bg-[#111828] border-gray-700 text-white placeholder:text-gray-500 h-11"
              />
            </div>

            <div className="flex-1 overflow-hidden">
              {isLoadingImages ? (
                <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 text-blue-500 animate-spin" /></div>
              ) : filteredImages.length > 0 ? (
                <ScrollArea className="h-[650px] pr-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                    <AnimatePresence>
                      {filteredImages.map((img) => (
                        <motion.div
                          key={img.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          layout
                          className="group relative rounded-xl overflow-hidden border border-gray-700 bg-[#111828] aspect-square"
                        >
                          <img src={img.image_url} alt={img.prompt} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                          
                          {/* Model Badge */}
                          <div className="absolute top-2 left-2 z-10">
                              {img.settings?.model === 'dall-e-3' ? (
                                  <Badge className="bg-green-600/90 hover:bg-green-600 text-[10px] gap-1"><Bot className="w-3 h-3"/> DALL-E</Badge>
                              ) : (
                                  <Badge className="bg-blue-600/90 hover:bg-blue-600 text-[10px] gap-1"><Zap className="w-3 h-3"/> FLUX</Badge>
                              )}
                          </div>

                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-4 flex flex-col justify-end">
                            <div className="absolute top-2 right-2">
                                <Button size="icon" variant="destructive" className="h-8 w-8 rounded-full bg-red-600/80 hover:bg-red-600" onClick={(e) => { e.stopPropagation(); handleDeleteImage(img.id); }}>
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                            <p className="text-white text-xs line-clamp-2 mb-4 font-medium">{img.prompt}</p>
                            <div className="flex gap-2">
                              <a href={img.image_url} target="_blank" rel="noopener noreferrer" className="flex-1">
                                  <Button size="sm" variant="secondary" className="w-full bg-white/10 h-8 text-xs"><ExternalLink className="w-3 h-3 mr-2" /> Abrir</Button>
                              </a>
                              <Button size="sm" onClick={() => handleDownloadImage(img.image_url, `ai-gen-${img.id}.png`)} className="flex-1 bg-blue-600 h-8 text-xs"><Download className="w-3 h-3 mr-2" /> Baixar</Button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 border-2 border-dashed border-gray-700 rounded-xl bg-[#111828]/50">
                   <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mb-4"><Zap className="w-8 h-8 text-gray-600" /></div>
                   <h3 className="text-lg font-medium text-gray-300">Nenhuma imagem</h3>
                   <p className="text-sm text-gray-500">Crie sua primeira imagem com IA.</p>
                </div>
              )}
            </div>

            {images.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-700 flex justify-end">
                <Button onClick={() => setShowClearConfirm(true)} variant="ghost" className="text-gray-400 hover:text-red-400">
                  <Trash2 className="w-4 h-4 mr-2" /> Limpar Galeria
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <AlertDialogContent className="bg-[#1f2937] border-gray-700 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar tudo?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-gray-600 text-white">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleClearImages} className="bg-red-600 border-none">Sim, limpar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showLimitModal} onOpenChange={setShowLimitModal}>
        <AlertDialogContent className="bg-[#1f2937] border-gray-700 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><HardDrive className="w-5 h-5 text-red-500"/> Limite Atingido</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">Você atingiu 50 imagens. Exclua algumas para continuar.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction className="bg-blue-600" onClick={() => setShowLimitModal(false)}>Entendi</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
};

export default ImageGenerator;