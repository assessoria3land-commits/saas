
import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Copy, RotateCcw, Layers, Smartphone, Square, Image as ImageIcon, Play, Share2, Heart, MessageCircle, Bookmark } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const GeneratedContent = ({ content, format, onApprove, onRegenerate }) => {
  const { toast } = useToast();

  const copyToClipboard = (text) => {
    if (!text) return;
    const textToCopy = typeof text === 'string' ? text : JSON.stringify(text);
    navigator.clipboard.writeText(textToCopy);
    toast({
      title: "Copiado!",
      description: "Conteúdo copiado para a área de transferência.",
    });
  };

  const handleRegenerate = () => {
    if (onRegenerate) {
        onRegenerate();
    } else {
        window.location.reload();
    }
  };

  const FormattedText = ({ text, className = "" }) => {
    if (!text) return null;
    
    // Ensure text is a string to prevent crashes
    const safeText = typeof text === 'string' 
      ? text 
      : (Array.isArray(text) ? text.join('\n') : (typeof text === 'object' ? JSON.stringify(text) : String(text)));
    
    // Helper to process bold text marked with **text**
    const renderTextWithBold = (txt) => {
      const parts = txt.split(/(\*\*.*?\*\*)/g);
      return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={idx} className="text-white font-bold">{part.slice(2, -2)}</strong>;
        }
        return part;
      });
    };
    
    // Split by newlines to handle formatting
    const lines = safeText.split('\n');
    
    return (
      <div className={`space-y-2 ${className}`}>
        {lines.map((line, i) => {
          const trimmed = line.trim();
          if (!trimmed) return null; // Skip empty lines
          
          // Check for bullet points or list markers
          const isBullet = trimmed.startsWith('-') || trimmed.startsWith('•') || trimmed.startsWith('*');
          const isNumbered = /^\d+[\.)]/.test(trimmed);
          
          if (isBullet) {
             return (
               <div key={i} className="flex items-start gap-2.5 pl-1">
                 <span className="text-blue-500 mt-2 text-[6px] shrink-0">●</span>
                 <span className="text-gray-300 text-sm leading-relaxed flex-1">{renderTextWithBold(trimmed.replace(/^[-•*]\s*/, ''))}</span>
               </div>
             );
          }
          
          if (isNumbered) {
             const number = trimmed.match(/^\d+/)[0];
             const contentStr = trimmed.replace(/^\d+[\.)]\s*/, '');
             return (
               <div key={i} className="flex items-start gap-2 pl-1">
                 <span className="text-blue-400 font-bold text-xs mt-0.5 min-w-[1.2rem] shrink-0">{number}.</span>
                 <span className="text-gray-300 text-sm leading-relaxed flex-1">{renderTextWithBold(contentStr)}</span>
               </div>
             );
          }

          // Special handling for "Title:" or similar headers inside the text
          const isHeader = /^(Title|Título|Headline|Slide \d+):/i.test(trimmed);
          if (isHeader) {
            return <h4 key={i} className="text-blue-200 font-bold text-sm mt-3 mb-1 block border-b border-gray-700/50 pb-1">{renderTextWithBold(trimmed)}</h4>;
          }

          // Regular paragraph - try to treat as bullet if short enough to look like one in a list
          return <p key={i} className="text-gray-200 text-sm leading-relaxed">{renderTextWithBold(line)}</p>;
        })}
      </div>
    );
  };

  const CopyButton = ({ text }) => (
    <Button
      onClick={() => copyToClipboard(text)}
      variant="ghost"
      size="sm"
      className="text-gray-400 hover:text-white hover:bg-white/10 h-8 w-8 p-0 rounded-full"
      title="Copiar texto"
    >
      <Copy className="w-4 h-4" />
    </Button>
  );

  // Advanced logic to force content into 6 slides if it's currently unstructured
  const getNormalizedSlides = () => {
    if (!content) return [];
    
    let slides = [];

    // Case 1: Standard Array provided by backend (Preferred)
    if (content.slides && Array.isArray(content.slides) && content.slides.length > 0) {
      slides = content.slides;
    }
    // Case 2: Content string contains "Slide X" markers
    else if (typeof content.content === 'string' && /Slide \d+/i.test(content.content)) {
       const slideRegex = /(Slide \d+[:]?\s*)/i;
       const parts = content.content.split(slideRegex).filter(Boolean);
       
       let currentSlide = '';
       
       for (let i = 0; i < parts.length; i++) {
           const part = parts[i].trim();
           if (part.match(/Slide \d+[:]?/i)) { 
               if (currentSlide !== '') {
                   slides.push(currentSlide.trim());
                   currentSlide = '';
               }
           } else {
               currentSlide += part + '\n';
           }
       }
       if (currentSlide !== '') slides.push(currentSlide.trim());
    }
    // Case 3: Single block of text (Fallback logic to split into 6 slides)
    else if (typeof content.content === 'string') {
        const fullText = content.content;
        const sentences = fullText.split(/(?<=[.!?])\s+/);
        const targetSlides = 6;
        const sentencesPerSlide = Math.ceil(sentences.length / targetSlides);
        
        for (let i = 0; i < sentences.length; i += sentencesPerSlide) {
            const chunk = sentences.slice(i, i + sentencesPerSlide).join(' ');
            const bulletedChunk = chunk.split(/(?<=[.!?])\s+/).map(s => `- ${s}`).join('\n');
            slides.push(bulletedChunk);
        }
    }
    // Case 4: Object format (Hook/Content/CTA) -> Map to slides
    else if (content.hook || (content.content && !Array.isArray(content.content)) || content.callToAction) {
       if (content.hook) slides.push(`**Introdução:**\n${content.hook}`);
       if (content.content) {
          const paragraphs = typeof content.content === 'string' 
            ? content.content.split(/\n\s*\n/).filter(p => p.trim().length > 0)
            : [String(content.content)]; // Fallback if content is not string

          if (paragraphs.length === 1 && paragraphs[0].length > 200) {
              const sentences = paragraphs[0].split(/(?<=[.!?])\s+/);
              const chunkSize = Math.ceil(sentences.length / 4);
              for(let i=0; i<sentences.length; i+=chunkSize) {
                  slides.push(sentences.slice(i, i+chunkSize).join(' '));
              }
          } else {
              paragraphs.forEach(p => slides.push(p));
          }
       }
       if (content.callToAction) slides.push(`**Conclusão:**\n${content.callToAction}`);
    }

    // --- Final Standardization Step ---
    // Ensure we preserve titles if they exist in the object
    return slides.map((s, i) => {
        // FIX: Ensure rawText is always a string to prevent .split() errors
        let rawText = '';
        
        if (typeof s === 'string') {
            rawText = s;
        } else if (s && typeof s === 'object') {
             if (typeof s.content === 'string') {
                 rawText = s.content;
             } else if (Array.isArray(s.content)) {
                 rawText = s.content.join('\n');
             } else {
                 // If s.content exists but isn't string/array, or doesn't exist, stringify the whole thing or use empty string
                 rawText = s.content ? String(s.content) : JSON.stringify(s);
             }
        } else {
            rawText = String(s || '');
        }

        const rawTitle = (typeof s === 'object' && s.title) ? s.title : `Slide ${i + 1}`;
        const slideTitle = typeof rawTitle === 'object' ? JSON.stringify(rawTitle) : String(rawTitle);
        
        // Add bullet points if missing to ensure list format
        const formattedText = rawText.includes('- ') || rawText.includes('• ') 
            ? rawText 
            : rawText.split('. ').map(sent => sent.trim() ? `- ${sent.replace(/\.$/, '')}.` : '').join('\n');
            
        return {
            id: i + 1,
            title: slideTitle,
            isGenericTitle: slideTitle === `Slide ${i + 1}`,
            content: formattedText
        };
    });
  };

  // Helper icon for stories/feed
  const SendIcon = ({ className }) => (
     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
  );

  const renderContent = () => {
    if (!content) return <div className="text-gray-500 text-center py-8">Nenhum conteúdo gerado para exibir.</div>;

    // Normalize format check to handle potential casing issues
    const fmt = (format || 'reels').toLowerCase();

    // --- REELS FORMAT ---
    if (fmt.includes('reel')) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
          {/* Script View */}
          <div className="space-y-4">
             <div className="bg-[#111828] p-5 rounded-lg border border-gray-700">
                <div className="flex justify-between items-center mb-3">
                   <h4 className="text-sm font-semibold text-blue-400 uppercase tracking-wide flex items-center gap-2">
                     <Play className="w-4 h-4" /> Hook / Gancho (0-3s)
                   </h4>
                   <CopyButton text={content.hook} />
                </div>
                <p className="text-white text-lg font-medium leading-relaxed">{content.hook}</p>
             </div>

             <div className="bg-[#111828] p-5 rounded-lg border border-gray-700 flex-1">
                <div className="flex justify-between items-center mb-3">
                   <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Roteiro Principal</h4>
                   <CopyButton text={content.content} />
                </div>
                <FormattedText text={content.content} />
             </div>

             <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-800/50">
                <div className="flex justify-between items-center mb-2">
                   <h4 className="text-sm font-semibold text-blue-300 uppercase tracking-wide">Call to Action (CTA)</h4>
                   <CopyButton text={content.callToAction} />
                </div>
                <p className="text-white font-medium">{content.callToAction}</p>
             </div>
          </div>

          {/* Preview Mockup */}
          <div className="hidden md:flex justify-center items-start pt-4">
            <div className="w-[280px] h-[500px] bg-black rounded-[2rem] border-4 border-gray-800 relative overflow-hidden shadow-2xl flex flex-col">
               {/* Reels UI Mockup */}
               <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/50 px-3 py-1 rounded-full text-[10px] text-white backdrop-blur-md z-20">Reels</div>
               <div className="flex-1 bg-gradient-to-b from-gray-800 to-gray-900 flex items-center justify-center relative">
                  <Play className="w-16 h-16 text-white/80 fill-white/20" />
                  <div className="absolute bottom-20 left-4 right-16 text-left z-10">
                     <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-gray-300"></div>
                        <span className="text-white text-xs font-semibold">Dr. MedContent</span>
                     </div>
                     <p className="text-white text-xs line-clamp-3 leading-snug shadow-black drop-shadow-md">{content.hook}</p>
                  </div>
                  {/* Sidebar Actions */}
                  <div className="absolute bottom-20 right-2 flex flex-col gap-4 items-center z-10">
                     <div className="flex flex-col items-center gap-1">
                        <Heart className="w-6 h-6 text-white" />
                        <span className="text-white text-[10px]">1.2k</span>
                     </div>
                     <div className="flex flex-col items-center gap-1">
                        <MessageCircle className="w-6 h-6 text-white" />
                        <span className="text-white text-[10px]">45</span>
                     </div>
                     <div className="flex flex-col items-center gap-1">
                        <Share2 className="w-6 h-6 text-white" />
                     </div>
                  </div>
               </div>
               
               {/* Caption Preview Area */}
               <div className="bg-[#111828] p-3 border-t border-gray-800">
                  <p className="text-[10px] text-gray-400 line-clamp-2">{content.caption || (typeof content.content === 'string' ? content.content.slice(0, 100) : '')}...</p>
                  <p className="text-[10px] text-blue-400 mt-1 line-clamp-1">{content.hashtags}</p>
               </div>
            </div>
          </div>
        </div>
      );
    }

    // --- CAROUSEL FORMAT ---
    if (fmt.includes('carousel') || fmt.includes('carrossel')) {
      const slides = getNormalizedSlides();

      return (
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-2 px-2 border-b border-gray-800 pb-2">
            <Layers className="w-5 h-5 text-blue-400" />
            <span className="font-bold text-white text-lg">Estrutura do Carrossel</span>
            <span className="ml-auto text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-full">
               {slides.length} Slides
            </span>
          </div>
          
          <div className="flex flex-col gap-5">
            {slides.length > 0 ? (
              slides.map((slide, index) => (
                <div key={index} className="bg-[#111828] border border-gray-700 rounded-xl flex flex-col h-full group hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-900/10 transition-all duration-300">
                   {/* Header */}
                   <div className="bg-gray-800/30 px-5 py-3 border-b border-gray-700/50 flex justify-between items-center rounded-t-xl group-hover:bg-blue-900/10 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="bg-blue-600/20 text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-blue-500/20">
                          Slide {index + 1}
                        </span>
                        {!slide.isGenericTitle && (
                           <span className="text-gray-300 font-semibold text-xs ml-2 border-l border-gray-600 pl-2 opacity-80">
                             {slide.title}
                           </span>
                        )}
                      </div>
                      <CopyButton text={slide.content} />
                   </div>
                   
                   {/* Content */}
                   <div className="p-5 flex-1 relative">
                      <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-blue-500/0 via-blue-500/10 to-blue-500/0 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <FormattedText text={slide.content} className="text-sm text-gray-300" />
                   </div>
                </div>
              ))
            ) : (
               <div className="bg-[#111828] p-8 rounded-lg border border-gray-700 text-center">
                  <p className="text-gray-400">Não foi possível formatar os slides automaticamente.</p>
                  <div className="mt-4 text-left bg-black/30 p-4 rounded text-xs font-mono overflow-auto max-h-40">
                    {JSON.stringify(content, null, 2)}
                  </div>
               </div>
            )}
          </div>
          
          {/* Caption Section */}
          <div className="bg-[#111828] p-6 rounded-xl border border-gray-700 mt-8 shadow-sm">
            <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-700/50">
               <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                 <MessageCircle className="w-4 h-4" /> Legenda do Post
               </h4>
               <CopyButton text={content.caption} />
            </div>
            <FormattedText text={content.caption} className="text-gray-300 text-sm leading-relaxed" />
            {content.hashtags && (
              <div className="mt-6 pt-4 border-t border-gray-700/30">
                 <p className="text-blue-400 text-sm font-medium break-words font-mono opacity-90">{content.hashtags}</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    // --- STORIES FORMAT ---
    if (fmt.includes('stor')) {
      return (
        <div className="flex flex-col md:flex-row gap-8 justify-center items-start">
           <div className="flex-1 space-y-4 max-w-lg">
              <div className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 p-6 rounded-xl border border-blue-800/50">
                 <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-widest bg-blue-900/30 px-3 py-1 rounded-full border border-blue-500/20">Story Sequence</span>
                    <CopyButton text={content.content} />
                 </div>
                 <FormattedText text={content.content} className="text-lg" />
              </div>

              {content.interactive && (
                <div className="bg-[#111828] p-4 rounded-lg border border-gray-700 flex items-center gap-4">
                   <div className="bg-gradient-to-r from-orange-500 to-pink-500 p-2 rounded-lg">
                      <Smartphone className="w-5 h-5 text-white" />
                   </div>
                   <div>
                      <h4 className="text-xs text-gray-400 font-bold uppercase mb-1">Elemento Interativo</h4>
                      <p className="text-white text-sm font-medium">{content.interactive}</p>
                   </div>
                </div>
              )}
           </div>

           {/* Mobile Preview for Story */}
           <div className="w-[300px] h-[530px] bg-black rounded-[2.5rem] border-[6px] border-gray-800 relative overflow-hidden shadow-2xl flex flex-col shrink-0">
               <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-black/60 to-transparent z-10 p-4">
                  <div className="flex gap-1 mb-2">
                     <div className="h-1 bg-white/90 rounded-full flex-1"></div>
                     <div className="h-1 bg-white/30 rounded-full flex-1"></div>
                     <div className="h-1 bg-white/30 rounded-full flex-1"></div>
                  </div>
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-gray-200 border-2 border-white"></div>
                     <span className="text-white font-semibold text-sm">Seu Consultório</span>
                     <span className="text-gray-300 text-xs">12h</span>
                  </div>
               </div>
               
               <div className="flex-1 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col items-center justify-center p-6 text-center">
                  <p className="text-white text-xl font-bold font-serif leading-tight drop-shadow-lg mb-8">
                     {typeof content.content === 'string' ? content.content.slice(0, 150) : ''}{content.content?.length > 150 ? '...' : ''}
                  </p>
                  
                  {content.interactive && (
                     <div className="bg-white text-black px-6 py-3 rounded-xl font-semibold text-sm shadow-xl transform -rotate-2">
                        {content.interactive}
                     </div>
                  )}
               </div>

               <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/80 to-transparent z-10 flex items-center justify-between px-4 pb-4">
                  <div className="h-10 border border-white/30 rounded-full px-4 flex items-center text-white/70 text-sm flex-1 mr-4">Enviar mensagem...</div>
                  <Heart className="w-6 h-6 text-white" />
                  <SendIcon className="w-6 h-6 text-white ml-3" />
               </div>
           </div>
        </div>
      );
    }

    // --- FEED / STATIC POST FORMAT ---
    if (fmt.includes('feed') || fmt.includes('post')) {
        // We use selectedTitle (from user choice) as fallback for image title if generated postTitle is missing
        const imageTitle = content.postTitle || content.selectedTitle || "Título na Imagem";
        const imageBody = content.postBody; // Text that goes on the image, beneath the title
        
        // FIX: Fallback to content.content or content.legenda if caption is missing
        const postCaption = content.caption || content.content || content.legenda; 
        
        // Ensure "Título do Post" section displays the selected title primarily
        const postTitleForDisplay = content.selectedTitle || content.postTitle; 

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Post Preview */}
                <div className="flex justify-center">
                   <div className="w-full max-w-[350px] bg-white rounded-lg overflow-hidden shadow-2xl border border-gray-200">
                      {/* Instagram Header */}
                      <div className="flex items-center justify-between p-3 border-b border-gray-100">
                         <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 to-purple-600 p-[2px]">
                               <div className="w-full h-full rounded-full bg-white border-2 border-white"></div>
                            </div>
                            <div>
                               <p className="text-xs font-bold text-black">dr.medcontent</p>
                               <p className="text-[10px] text-gray-500">Localização do Consultório</p>
                            </div>
                         </div>
                         <div className="text-black font-bold">...</div>
                      </div>
                      
                      {/* Image Placeholder */}
                      <div className="aspect-square bg-gray-100 flex items-center justify-center p-6 text-center relative overflow-hidden group">
                         <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-indigo-50"></div>
                         <div className="relative z-10 w-full px-4">
                            <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-3 font-serif leading-tight break-words">
                               {imageTitle}
                            </h3>
                            {imageBody && (
                                <p className="text-sm text-slate-700 mt-2 line-clamp-3">{imageBody}</p>
                            )}
                            <div className="w-16 h-1 bg-slate-900 mx-auto my-4 opacity-10"></div>
                            <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                               Conceito Visual
                            </p>
                         </div>
                      </div>

                      {/* Actions */}
                      <div className="p-3 pb-1">
                         <div className="flex justify-between mb-2">
                            <div className="flex gap-3">
                               <Heart className="w-6 h-6 text-black hover:text-red-500 cursor-pointer transition-colors" />
                               <MessageCircle className="w-6 h-6 text-black rotate-[-90deg]" />
                               <SendIcon className="w-6 h-6 text-black" />
                            </div>
                            <Bookmark className="w-6 h-6 text-black" />
                         </div>
                         <p className="text-xs font-bold text-black mb-1">1,234 curtidas</p>
                         <div className="text-xs text-black">
                            <span className="font-bold mr-1">dr.medcontent</span>
                            <span className="text-gray-800 line-clamp-3">{postCaption}</span>
                         </div>
                      </div>
                   </div>
                </div>

                {/* Content Details */}
                <div className="space-y-4">
                    {/* Removed "Título (Na Imagem)" details block as requested */}

                    {imageBody && (
                        <div className="bg-[#111828] p-5 rounded-lg border border-gray-700">
                            <div className="flex justify-between items-center mb-3">
                               <h4 className="text-sm font-semibold text-gray-400 uppercase">Texto na Imagem</h4>
                               <CopyButton text={imageBody} />
                            </div>
                            <FormattedText text={imageBody} />
                        </div>
                    )}

                    <div className="bg-[#111828] p-5 rounded-lg border border-gray-700">
                        <div className="flex justify-between items-center mb-3">
                           <h4 className="text-sm font-semibold text-gray-400 uppercase">Título do Post</h4>
                           <CopyButton text={postTitleForDisplay} />
                        </div>
                        <p className="text-white text-lg font-medium leading-relaxed">{postTitleForDisplay}</p>
                    </div>
                    
                    <div className="bg-[#111828] p-5 rounded-lg border border-gray-700">
                        <div className="flex justify-between items-center mb-3">
                           <h4 className="text-sm font-semibold text-gray-400 uppercase">Legenda do Post</h4>
                           <CopyButton text={postCaption} />
                        </div>
                        <FormattedText text={postCaption} />
                    </div>
                    
                    {content.callToAction && (
                      <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-800/50">
                         <div className="flex justify-between items-center mb-2">
                            <h4 className="text-sm font-semibold text-blue-300 uppercase tracking-wide">CTA</h4>
                            <CopyButton text={content.callToAction} />
                         </div>
                         <p className="text-white font-medium">{content.callToAction}</p>
                      </div>
                    )}
                    
                    {content.hashtags && (
                      <div className="bg-[#111828] p-4 rounded-lg border border-gray-700 bg-gradient-to-r from-blue-900/10 to-purple-900/10">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-sm font-semibold text-blue-400">Hashtags</span>
                          <CopyButton text={content.hashtags} />
                        </div>
                        <p className="text-blue-300 text-sm font-mono leading-relaxed">{content.hashtags}</p>
                      </div>
                    )}
                </div>
            </div>
        );
    }

    // Default Fallback
    return (
      <div className="space-y-4">
        {content.hook && (
            <div className="bg-[#111828] p-4 rounded-lg border border-gray-700">
                <h4 className="text-sm text-gray-400 mb-2 font-bold uppercase">Hook</h4>
                <p className="text-white">{content.hook}</p>
            </div>
        )}
        <div className="bg-[#111828] p-4 rounded-lg border border-gray-700">
            <h4 className="text-sm text-gray-400 mb-2 font-bold uppercase">Conteúdo</h4>
            <FormattedText text={content.content} />
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-[#1f2937] rounded-xl shadow-xl p-6 border border-gray-700 h-full flex flex-col"
    >
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-800">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          {format === 'Reels' && <Play className="w-5 h-5 text-pink-500 fill-pink-500" />}
          {format === 'Carrossel' && <Layers className="w-5 h-5 text-blue-500" />}
          {format === 'Stories' && <ImageIcon className="w-5 h-5 text-purple-500" />}
          {format === 'Feed' && <Square className="w-5 h-5 text-yellow-500" />}
          <span className="capitalize">{format} Gerado</span>
        </h3>
        <div className="flex gap-2">
           <Button
             onClick={handleRegenerate}
             variant="ghost"
             size="sm"
             className="text-gray-400 hover:text-white"
             title={`Gerar Novamente para ${format}`}
           >
             <RotateCcw className="w-4 h-4 mr-2" /> Tentar Novamente
           </Button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar">
         {renderContent()}
      </div>

      <div className="flex gap-3 mt-8 pt-4 border-t border-gray-700">
        <Button
          onClick={onApprove}
          className="flex-1 bg-green-600 hover:bg-green-500 text-white font-semibold shadow-lg shadow-green-900/20 h-12 text-lg"
        >
          <CheckCircle2 className="w-6 h-6 mr-2" />
          Aprovar Conteúdo
        </Button>
      </div>
    </motion.div>
  );
};

export default GeneratedContent;
