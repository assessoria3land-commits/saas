import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Sparkles, Send, Lightbulb, X, Loader2, List, ChevronLeft, ChevronRight, Zap, RefreshCw, Crown } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useNavigate } from 'react-router-dom';
import SpecialtySelector from '@/components/SpecialtySelector';
import FunnelSelector from '@/components/FunnelSelector';
import FormatSelector from '@/components/FormatSelector';
import GeneratedContent from '@/components/GeneratedContent';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/lib/customSupabaseClient';
import { useSessionStorageState } from '@/hooks/useSessionStorageState';

// 1) VIRAL & HIGH ENGAGEMENT DATABASE
const viralSuggestionDatabase = {
  'Psicologia': [
    "Sinais ocultos de depressão", "Como lidar com narcisistas", "A verdade sobre ansiedade funcional", "Por que você se sabota?", "Dependência emocional: Teste rápido", 
    "Luto: O que ninguém fala", "TDAH em mulheres adultas", "Burnout ou Cansaço?", "Como criar filhos emocionalmente fortes", "O impacto do trauma na infância", 
    "Ciúmes x Cuidado: A linha tênue", "Sinais de um relacionamento abusivo", "Medo de rejeição e suas raízes", "A arte de impor limites", "Síndrome da Impostora: Você tem?", 
    "Terapia é para louco?", "Como acalmar a mente em 1 min", "Compulsão alimentar e emoções", "Insônia e ansiedade: O ciclo", "Perfeccionismo tóxico",
    "Você é esponja emocional?", "Pessoas que sugam sua energia", "Como terminar sem traumas", "Vício em validação externa", "Criança interior ferida"
  ],
  'Odontologia': [
    "Lentes de contato: A verdade nua e crua", "Dentes amarelos envelhecem?", "O erro nº 1 ao escovar os dentes", "Invisalign funciona mesmo?", "Harmonização que deu errado (e como evitar)", 
    "Mau hálito: 3 causas estomacais", "Dor de dente misteriosa", "Gengiva sangrando não é normal", "Implante dói? A verdade", "Clareamento caseiro destrói o esmalte?", 
    "Bichectomia envelhece o rosto?", "Bruxismo e dor de cabeça", "Siso: Tirar ou não?", "Aparelho depois dos 30 anos", "Sorriso gengival tem cura", 
    "Flacidez facial e os dentes", "Preenchimento labial natural", "Sensibilidade dental: O que fazer", "Fio dental: Antes ou depois?", "Mitos sobre pasta de dente",
    "Facetas de resina ou porcelana?", "Ronco e apneia: Solução no dentista", "Língua branca: O que é?", "Dente quebrado tem salvação?", "Carga imediata em implantes"
  ],
  'Dermatologia Estética': [
    "Botox preventivo: Vale a pena?", "Skincare barato que funciona", "O maior inimigo do colágeno", "Melasma tem cura definitiva?", "Acne na fase adulta: Causas", 
    "Poros dilatados: A verdade", "Protetor solar com cor x sem cor", "Queda de cabelo pós-covid", "Olheiras: Genética ou Cansaço?", "Bioestimuladores: O que são?", 
    "Fios de sustentação funcionam?", "Pele oleosa precisa de hidratante?", "Envelhecimento do pescoço (Tech Neck)", "Manchas de sol nas mãos", "Estrias vermelhas x brancas", 
    "Celulite e alimentação", "Radiesse ou Sculptra?", "Microagulhamento dói?", "Lavando o rosto errado", "Ordem correta dos produtos",
    "Roacutan: Mitos e Verdades", "Excesso de açúcar e a pele", "Dormir de maquiagem: O dano real", "Flacidez pós-emagrecimento", "Skinbooster: Hidratação profunda"
  ],
  'Cirurgia Plástica': [
    "Silicone vitalício existe?", "Lipo LAD x Lipo Tradicional", "Cicatriz de abdominoplastia some?", "Rinoplastia sem cirurgia?", "O que é 'Mommy Makeover'?", 
    "Pós-operatório dói muito?", "Prótese por cima ou por baixo do músculo?", "Mini-Lifting facial: O que é?", "Orelha de abano em adultos", "Lipoenxertia glútea é segura?", 
    "Riscos reais da cirurgia plástica", "Como escolher seu cirurgião", "Mitos sobre a anestesia geral", "Umbigo triste tem jeito", "Papada: Lipo ou Enzyme?", 
    "Explante de silicone: Por que fazer?", "Recuperação rápida (R24R)", "Blefaroplastia rejuvenesce o olhar?", "Mastopexia com prótese", "Lipo de alta definição",
    "Fibrose: O pesadelo do pós", "Drenagem linfática é obrigatória?", "Quelóide x Cicatriz hipertrófica", "Cirurgia íntima: Tabu?", "Homens fazem plástica?"
  ],
  'Nutrologia/Endocrinologia': [
    "Jejum intermitente emagrece mesmo?", "Sinais de tireoide lenta", "Por que não consigo emagrecer?", "Vitamina D baixa: Sintomas ocultos", "Ozempic: Milagre ou Perigo?", 
    "Cortisol alto e estresse", "Testosterona baixa em homens", "Sinais de pré-diabetes na pele", "Whey Protein engorda?", "Açúcar ou Adoçante: Qual o pior?", 
    "Shot matinal funciona?", "Intestino preso e mau humor", "Gordura no fígado (Esteatose)", "Menopausa sem sofrer", "Chip da beleza existe?", 
    "Suplementos essenciais para mulher", "Fome emocional: Como parar", "Metabolismo lento é mito?", "Ganhar massa após os 40", "Dieta cetogênica é segura?",
    "Compulsão por doces", "Magnésio: Para que serve?", "Glúten e inflamação", "Leite inflama?", "Como desinflamar o corpo"
  ],
  'Ginecologia Estética & Geral': [
    "Corrimento: O que a cor diz?", "DIU hormonal engorda?", "Candidíase de repetição: O fim", "Sinais de Endometriose que ignoramos", "SOP e dificuldade de engravidar", 
    "Libido baixa: O que fazer?", "Coletor menstrual é seguro?", "Primeira vez no ginecologista", "Pílula causa trombose?", "Laser íntimo funciona mesmo?", 
    "Menopausa precoce", "Dor na relação sexual não é normal", "Exames de rotina obrigatórios", "Vacina HPV em adultos", "Sangramento fora de época", 
    "Ninfoplastia: O que é?", "Vaginismo tem cura", "Lubrificação natural", "Implantes hormonais", "Cisto no ovário é grave?",
    "Cheiro forte: É normal?", "Depilação total faz mal?", "Lavagem vaginal: Erro fatal", "Foliculite na virilha", "Terapia de reposição hormonal"
  ],
  'Ortopedia': [
    "Dor nas costas ao acordar", "Estalar os dedos faz mal?", "Joelho estalando é perigoso?", "Hérnia de disco sem cirurgia", "Tendinite que não sara", 
    "Postura correta no celular", "Dor no ombro ao dormir", "Pé chato precisa de palmilha?", "Joanete: Operar ou não?", "Osteoporose é silenciosa", 
    "Lesões de corrida mais comuns", "Dor no ciático: O que fazer?", "Crossfit lesiona muito?", "Melhor colchão para a coluna", "Artrose tem cura?", 
    "Menisco rompido: Opera?", "Dor no calcanhar (esporão)", "Fortalecer o joelho em casa", "Tunel do carpo e celular", "Fratura por estresse",
    "Bursite no quadril", "Condromalácia patelar", "Mochila pesada e escoliose", "Dor na lombar no treino", "Gelo ou Água quente?"
  ],
  'Psiquiatria': [
    "Diferença entre Tristeza e Depressão", "Ataque de Pânico: O que fazer na hora", "TDAH: Remédio vicia?", "Bipolaridade: Sinais claros", "Esquizofrenia: Mitos e Verdades", 
    "Ansiedade generalizada (TAG)", "Burnout no trabalho", "Borderline: Entendendo a dor", "Insônia crônica e remédios", "Antidepressivo engorda?", 
    "Parar remédio por conta própria", "TOC: Muito além de limpeza", "Fobia social e isolamento", "Vício em jogos e telas", "Depressão pós-parto", 
    "Alcoolismo funcional", "Compulsão por compras", "Luto patológico", "Psicose: O que é?", "Saúde mental do idoso",
    "Sintomas físicos da ansiedade", "Névoa mental", "Risco de suicídio: Sinais", "Remédio para dormir vicia?", "Psiquiatra ou Psicólogo?"
  ],
  'Pediatria': [
    "Febre: Quando correr pro PS?", "Bebê que não dorme a noite toda", "Introdução alimentar BLW x Tradicional", "Vacinas atrasadas: E agora?", "Birra ou crise emocional?", 
    "Desfralde sem trauma", "Tosse que não passa", "Sinais de autismo em bebês", "Uso de telas na infância", "Engasgo: Manobra de Heimlich", 
    "Dermatite atópica em crianças", "Colica do recém-nascido: Dicas", "Orelha furada em bebê", "Amamentação dói? A pega correta", "Ganho de peso do bebê", 
    "Primeiros dentes nascendo", "Viroses de creche: Como blindar", "Vitamina D para crianças", "Constipação infantil", "Terror noturno: O que fazer",
    "Seletividade alimentar", "Chupeta: Vilã ou aliada?", "Andador faz mal?", "Queda da cama: Sinais de alerta", "Refluxo em bebês"
  ],
  'Cardiologia': [
    "Sintomas de infarto em mulheres", "Pressão alta silenciosa", "Arritmia é perigoso?", "Colesterol alto em magros", "Vinho faz bem pro coração?", 
    "Palpitações: Quando preocupar", "Pré-treino e o coração", "Sopro cardíaco em adultos", "Check-up esportivo obrigatório", "Estresse causa infarto?", 
    "Aspirina previne infarto?", "Pernas inchadas e coração", "Falta de ar ao deitar", "Morte súbita em jovens", "Coração acelerado do nada", 
    "Sal e hipertensão: A relação", "Diabetes e o coração", "Apneia do sono e coração", "Exercício físico seguro", "Gordura visceral e riscos",
    "Ecocardiograma: Para que serve?", "Holter 24h: Como é?", "Riscos do energético", "Coração de atleta", "Infarto fulminante"
  ],
  'Oftalmologia': [
    "Olho tremendo: É estresse?", "Coçar os olhos descola retina?", "Luz azul do celular faz mal?", "Moscas volantes na visão", "Glaucoma não dói (O perigo)", 
    "Catarata: Quando operar?", "Miopia crescendo em adultos", "Lente de contato pode cegar?", "Colírio clareador faz mal?", "Vista cansada depois dos 40", 
    "Olho seco crônico", "Conjuntivite viral x bacteriana", "Óculos de sol falsificado", "Diabetes cega?", "Daltonismo tem cura?", 
    "Teste de visão infantil", "Maquiagem e saúde ocular", "Cirurgia refrativa vale a pena?", "Ceratocone: O que é?", "Mancha vermelha no olho",
    "Terçol: Como tratar", "Olho preguiçoso", "Retinopatia diabética", "Descolamento de retina: Sinais", "Exame de fundo de olho"
  ],
  'Outra Especialidade': [
    "O que meu médico não conta", "Bastidores da profissão", "Erro comum dos pacientes", "História de superação real", "Como funciona o tratamento X", 
    "Mitos da minha área", "Tecnologia revolucionária", "Dica de ouro para sua saúde", "Por que escolhi essa área?", "Pergunta que mais recebo", 
    "Isso não é normal (sinais de alerta)", "Prevenção é o melhor remédio", "Custo-benefício do tratamento", "Antes e depois (casos reais)", "Rotina de um especialista", 
    "Livros que recomendo", "Estudos recentes", "Polêmica da semana", "Reagindo a vídeo viral", "Motivação para se cuidar",
    "Segredos do consultório", "Como agendar consulta", "Telemedicina funciona?", "Dicas rápidas de saúde", "Sua saúde em primeiro lugar"
  ]
};

const defaultSuggestions = [
  'Dicas de Saúde', 'Mitos e Verdades', 'Bastidores do Consultório', 'Depoimentos de Pacientes', 'Novidades Tecnológicas',
  'Curiosidades da Área', 'Prevenção de Doenças', 'Qualidade de Vida', 'Bem-estar Mental', 'Exames de Rotina'
];

const ContentGenerator = ({ onAddToCalendar, freeGenerations, decrementFreeGenerations, isPro }) => { 
  const { toast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [specialty, setSpecialty] = useSessionStorageState('mc_specialty', '');
  const [customTopic, setCustomTopic] = useSessionStorageState('mc_customTopic', '');
  const [query, setQuery] = useSessionStorageState('mc_query', ''); 
  
  const [funnel, setFunnel] = useSessionStorageState('mc_funnel', 'Conquistar novos pacientes');
  const [format, setFormat] = useSessionStorageState('mc_format', 'Feed');
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Robust Suggestion State
  const [visibleSuggestions, setVisibleSuggestions] = useState([]);
  const [isRefreshingSuggestions, setIsRefreshingSuggestions] = useState(false);

  const [step, setStep] = useSessionStorageState('mc_step', 'config'); 
  const [generatedTitles, setGeneratedTitles] = useSessionStorageState('mc_generatedTitles', []);
  const [selectedTitle, setSelectedTitle] = useSessionStorageState('mc_selectedTitle', '');
  const [generatedContent, setGeneratedContent] = useSessionStorageState('mc_generatedContent', null);

  // Helper: Shuffle Array
  const shuffleArray = (array) => {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
  };

  // Helper: Get Seen Suggestions from LocalStorage
  const getSeenSuggestions = (spec) => {
    if (!spec) return [];
    try {
      // Create a unique key per specialty to track history
      const key = `mc_seen_suggestions_${spec.toLowerCase().replace(/\s+/g, '-')}`;
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Error reading from localStorage", e);
      return [];
    }
  };

  // Helper: Save Seen Suggestions to LocalStorage
  const updateSeenSuggestions = (spec, newItems) => {
    if (!spec) return;
    try {
      const key = `mc_seen_suggestions_${spec.toLowerCase().replace(/\s+/g, '-')}`;
      const currentSeen = getSeenSuggestions(spec);
      // Use Set to ensure uniqueness, then back to array
      const updatedSeen = [...new Set([...currentSeen, ...newItems])];
      localStorage.setItem(key, JSON.stringify(updatedSeen));
    } catch (e) {
      console.error("Error saving to localStorage", e);
    }
  };
  
  // Helper: Clear Seen History (Reset Cycle)
  const clearSeenHistory = (spec) => {
      if (!spec) return;
      const key = `mc_seen_suggestions_${spec.toLowerCase().replace(/\s+/g, '-')}`;
      localStorage.removeItem(key);
  }

  // Core Logic: Load Fresh Suggestions
  const loadFreshSuggestions = (targetSpecialty, isManualRefresh = false) => {
      if (!targetSpecialty) return;
      
      if (isManualRefresh) setIsRefreshingSuggestions(true);

      // Add small delay for manual refresh to show animation/feedback
      const delay = isManualRefresh ? 500 : 0;

      setTimeout(() => {
          const allSuggestions = viralSuggestionDatabase[targetSpecialty] || defaultSuggestions;
          const seenSuggestions = getSeenSuggestions(targetSpecialty);
          
          // 1. Filter out items that have already been seen
          let available = allSuggestions.filter(item => !seenSuggestions.includes(item));
          
          // 2. Check if we have enough items left
          if (available.length < 5) {
             // If exhausted, reset the history to start over
             // We clear history, so 'available' becomes 'allSuggestions'
             clearSeenHistory(targetSpecialty);
             available = [...allSuggestions];
             
             // If manual refresh, let the user know we cycled through everything
             if (isManualRefresh) {
                 // Optional: toast({ title: "Ciclo Reiniciado", description: "Você viu todas as sugestões! Começando novamente." });
             }
          }

          // 3. Shuffle the available items to ensure randomness even after reset
          const shuffled = shuffleArray(available);
          
          // 4. Pick the top 5
          const selected = shuffled.slice(0, 5);

          // 5. Update state and persistence
          setVisibleSuggestions(selected);
          updateSeenSuggestions(targetSpecialty, selected);
          
          if (isManualRefresh) setIsRefreshingSuggestions(false);
      }, delay);
  };

  // Effect: Load suggestions on Mount or Specialty Change
  useEffect(() => {
     if (specialty) {
         // Load fresh ones automatically when entering app or changing specialty
         // passing false for isManualRefresh keeps it instant
         loadFreshSuggestions(specialty, false);
     }
  }, [specialty]);

  const handleSpecialtyChange = (newSpecialty) => {
    setSpecialty(newSpecialty);
    resetFlow();
    setCustomTopic('');
    setQuery('');
    // The useEffect will trigger loadFreshSuggestions(newSpecialty)
  };

  const handleRefreshSuggestions = () => {
    loadFreshSuggestions(specialty, true);
  };

  const resetFlow = () => {
    setStep('config');
    setGeneratedTitles([]);
    setSelectedTitle('');
    setGeneratedContent(null);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      setCustomTopic(query);
      setQuery(''); 
      setGeneratedTitles([]);
      setSelectedTitle('');
      setGeneratedContent(null);
      generateTitles(query);
    }
  };

  const handleUseTopic = (topic) => {
    setCustomTopic(topic);
    generateTitles(topic);
  };

  const checkCredits = () => {
    if (freeGenerations <= 0) {
      toast({
        title: "Limite de Créditos Atingido 🔒",
        description: user 
          ? "Você utilizou todas as suas gerações disponíveis." 
          : "Faça login para continuar gerando conteúdo ou desbloquear mais créditos.",
        variant: "destructive",
        action: !user ? <Button size="sm" variant="outline" onClick={() => navigate('/login')}>Login</Button> : null
      });
      return false;
    }
    return true;
  };

  const generateTitles = async (topicOverride = null, funnelOverride = null) => {
    if (!checkCredits()) return;
    if (!specialty) {
      toast({ title: "Selecione uma especialidade", variant: "destructive" });
      return;
    }

    const activeTopic = topicOverride !== null ? topicOverride : (customTopic || '');
    const activeFunnel = funnelOverride || funnel || 'Conquistar novos pacientes';
    
    if (activeTopic === '' && topicOverride !== null) {
        setCustomTopic('');
    }

    setIsGenerating(true);
    setGeneratedTitles([]); 
    
    try {
      const { data, error } = await supabase.functions.invoke('generate-content', {
        body: { 
          action: 'generate_titles',
          specialty, 
          topic: activeTopic, 
          funnel: activeFunnel,
          format: format || 'Feed'
        }
      });

      if (error) throw error;
      
      if (data && data.titles) {
        setGeneratedTitles(data.titles);
        setStep('titles');
        if (activeTopic) {
          toast({
            title: "Ideias Geradas!",
            description: "Escolha o melhor título para criar seu conteúdo.",
          });
        }
      }
    } catch (error) {
      console.error('Error generating titles:', error);
      toast({
        title: "Erro na Geração",
        description: "Não foi possível gerar as ideias. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateFinalContent = async (title) => {
    if (!checkCredits()) return;

    setSelectedTitle(title);
    setIsGenerating(true);
    setGeneratedContent(null);

    try {
      const { data, error } = await supabase.functions.invoke('generate-content', {
        body: { 
          action: 'generate_content',
          specialty, 
          topic: customTopic, 
          funnel: funnel || 'Conquistar novos pacientes', 
          format: format || 'Feed',
          selectedTitle: title
        }
      });

      if (error) throw error;
      
      await decrementFreeGenerations();

      setGeneratedContent({ ...data, selectedTitle: title });
      setStep('result');
      
      toast({
        title: "Conteúdo Gerado com IA!",
        description: `Seu conteúdo exclusivo para ${format} foi criado.`,
      });

    } catch (error) {
      console.error('Error generating content:', error);
      toast({
        title: "Erro na Geração",
        description: "Não foi possível gerar o conteúdo completo. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = () => {
    if (selectedTitle) {
      generateFinalContent(selectedTitle);
    }
  };

  const handleApprove = () => {
    if (generatedContent) {
      const contentWithMetadata = {
        ...generatedContent,
        specialty,
        funnel: customTopic ? 'Tópico Personalizado' : 'Viral', 
        format: format, 
        id: Date.now(),
        status: 'agendado',
        scheduledDate: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString()
      };
      
      onAddToCalendar(contentWithMetadata);
      toast({ title: "Conteúdo Aprovado! ✓", description: "O conteúdo foi adicionado ao seu calendário editorial." });
      
      resetFlow();
      setCustomTopic('');
    }
  };

  const handleFunnelChange = (newFunnel) => {
    setFunnel(newFunnel);
    if (step === 'titles') {
      generateTitles(customTopic || '', newFunnel); 
    }
  };

  const renderLeftColumn = () => (
    <div className="bg-[#1f2937] border border-gray-800 rounded-xl p-6 shadow-lg">
      <div className="flex items-center gap-2 mb-6">
        <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-blue-400" />
        </div>
        <h3 className="font-semibold text-white">Configuração</h3>
      </div>

      {customTopic && (
        <div className="mb-6 bg-blue-900/20 border border-blue-800/50 rounded-lg p-4 relative group">
          <div className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">Tópico Ativo</div>
          <p className="text-white font-medium">{customTopic}</p>
          <button 
            onClick={() => { setCustomTopic(''); resetFlow(); }}
            className="absolute top-2 right-2 text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="mb-6">
        <Label className="text-gray-300 font-medium mb-3 block">Nível de consciência do paciente</Label>
        <FunnelSelector value={funnel} onChange={handleFunnelChange} />
      </div>

      <div className="space-y-3">
        {step !== 'config' && (
           <Button
             variant="outline"
             onClick={() => setStep('config')}
             className="w-full border-gray-600 text-gray-300 hover:text-white hover:bg-gray-700"
           >
             <ChevronLeft className="w-4 h-4 mr-2" />
             Voltar para Configuração
           </Button>
        )}
      </div>
      
      {freeGenerations <= 0 && ( 
        <p className="text-xs text-center text-red-400 mt-4">
          {user 
            ? "Você atingiu seu limite de gerações." 
            : <>Você atingiu o limite gratuito. <button onClick={() => navigate('/login')} className="underline hover:text-red-300">Faça login</button> para continuar.</>
          }
        </p>
      )}
    </div>
  );

  const renderTitleSelection = () => (
    <div className="h-full flex flex-col">
       <div className="mb-4">
         <div className="flex items-center justify-between mb-2">
           <div>
             <h3 className="text-xl font-bold text-white">Escolha um Título</h3>
             <p className="text-sm text-gray-400">
               Gerando ideias para: <span className="text-blue-400 font-semibold">{format}</span>
             </p>
           </div>
           <div className="bg-blue-900/30 text-blue-300 px-3 py-1 rounded-full text-xs font-medium border border-blue-800/50">
              {generatedTitles.length > 0 ? generatedTitles.length : 0} opções
           </div>
         </div>
         
         <Tabs 
           value={funnel} 
           onValueChange={(value) => handleFunnelChange(value)}
           className="w-full mt-4"
         >
           <TabsList className="w-full bg-gray-800/50 border border-gray-700/50 p-1 h-auto grid grid-cols-2 md:grid-cols-4 gap-1">
             <TabsTrigger 
               value="Conquistar novos pacientes"
               className="text-xs md:text-sm py-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
             >
               Novos Pacientes
             </TabsTrigger>
             <TabsTrigger 
               value="Manter e aquecer pacientes já seguidores"
               className="text-xs md:text-sm py-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
             >
               Aquecer/Manter
             </TabsTrigger>
             <TabsTrigger 
               value="Fechar consultas ou procedimentos"
               className="text-xs md:text-sm py-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
             >
               Fechar/Venda
             </TabsTrigger>
             <TabsTrigger 
               value="Outro"
               className="text-xs md:text-sm py-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all"
             >
               Outro
             </TabsTrigger>
           </TabsList>
         </Tabs>
       </div>
       
       <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar min-h-[300px]">
          {isGenerating && generatedTitles.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-full text-gray-400 py-12">
                <Loader2 className="w-8 h-8 animate-spin mb-3 text-blue-500" />
                <p>Gerando títulos para "{funnel}"...</p>
             </div>
          ) : (
            generatedTitles.map((title, index) => (
             <motion.button
               key={index}
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ delay: index * 0.05 }}
               onClick={() => generateFinalContent(title)}
               disabled={isGenerating}
               className="w-full text-left p-4 rounded-xl bg-[#111828] border border-gray-700 hover:border-blue-500 hover:bg-blue-900/10 transition-all group relative"
             >
               <div className="flex items-start gap-3">
                 <div className="w-6 h-6 rounded-full bg-gray-800 text-gray-400 flex items-center justify-center text-xs font-mono group-hover:bg-blue-600 group-hover:text-white transition-colors mt-0.5">
                   {index + 1}
                 </div>
                 <span className="flex-1 text-gray-200 group-hover:text-white font-medium text-base leading-relaxed">
                   {title}
                 </span>
                 <ChevronRight className="w-5 h-5 text-gray-600 group-hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all" />
               </div>
               
               {isGenerating && selectedTitle === title && (
                 <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-xl flex items-center justify-center z-10">
                    <div className="flex items-center gap-2 text-blue-400 font-semibold">
                      <Loader2 className="w-5 h-5 animate-spin" /> Escrevendo Conteúdo...
                    </div>
                 </div>
               )}
             </motion.button>
            ))
          )}
          {!isGenerating && generatedTitles.length === 0 && (
            <div className="text-center text-gray-500 py-12">
              <p>Nenhum título gerado. Tente mudar o tema ou a etapa do funil.</p>
            </div>
          )}
       </div>
    </div>
  );

  const renderResult = () => (
    <GeneratedContent 
      content={generatedContent} 
      format={format}
      onApprove={handleApprove}
      onRegenerate={handleRegenerate}
    />
  );

  const renderEmptyState = () => (
    <div className="h-full min-h-[400px] bg-[#1f2937] border border-gray-800 border-dashed rounded-xl flex flex-col items-center justify-center text-gray-500 p-8">
      {isGenerating && step === 'config' ? (
         <div className="flex flex-col items-center animate-pulse">
            <Sparkles className="w-16 h-16 mb-4 text-blue-500 animate-spin" />
            <p className="text-lg font-medium text-white">Criando opções de títulos...</p>
            <p className="text-sm opacity-60 mt-2">Analisando tendências para sua especialidade.</p>
         </div>
      ) : (
        <>
          <List className="w-12 h-12 mb-4 opacity-20" />
          <p className="text-lg font-medium">Fluxo de Criação</p>
          <p className="text-sm opacity-60 max-w-xs text-center mt-2">
            1. Selecione a especialidade e o tema.<br/>
            2. Receba 10 ideias de títulos.<br/>
            3. Escolha o melhor para criar o conteúdo.
          </p>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="relative bg-[#1f2937] rounded-2xl p-8 md:p-12 overflow-hidden border border-gray-800 shadow-xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -ml-16 -mb-16"></div>
        
        <div className="relative z-10 max-w-4xl mx-auto text-center">
           {!user && (
             <button 
                onClick={() => navigate('/pricing')}
                className="mb-6 mx-auto flex md:hidden items-center justify-center gap-2 px-6 py-2.5 border border-yellow-500 rounded-lg text-yellow-400 font-bold bg-[#111828] hover:bg-black/50 transition-all shadow-lg shadow-black/20 w-fit"
             >
                <Crown className="w-5 h-5 text-yellow-500" />
                Fazer Upgrade
             </button>
           )}

           <div className="inline-flex items-center gap-2 bg-blue-900/30 text-blue-300 px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-blue-800/50">
            <Sparkles className="w-4 h-4" />
            Gerador de Narrativas Magnéticas
          </div>
          
          <h2 className="text-xl md:text-3xl font-bold text-white mb-8 leading-tight">
            {specialty ? `Criando para ${specialty}` : 'Primeiro, selecione sua especialidade abaixo'}
          </h2>

          <div className="mb-8">
             <SpecialtySelector value={specialty} onChange={handleSpecialtyChange} />
          </div>

          <AnimatePresence mode="wait">
            {specialty && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-3xl mx-auto"
              >
                <form onSubmit={handleSearch} className="relative w-full mb-6 group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl blur opacity-30 group-hover:opacity-60 transition duration-500"></div>
                  <textarea
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Escreva qualquer tema..."
                    className="relative w-full bg-[#111828] text-white placeholder-gray-500 border border-gray-700 rounded-xl px-6 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-none min-h-[80px] text-lg shadow-inner"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSearch(e);
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={!query.trim() || isGenerating}
                    className="absolute right-3 bottom-3 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isGenerating ? <Loader2 className="w-5 h-5 animate-spin"/> : <Send className="w-5 h-5" />}
                  </button>
                </form>

                <div className="flex flex-col items-center gap-4">
                  <div className="flex flex-wrap justify-center gap-2">
                    {visibleSuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        onClick={() => handleUseTopic(suggestion)}
                        disabled={isGenerating}
                        className="flex items-center gap-2 bg-[#374151] hover:bg-gray-600 text-gray-300 hover:text-white px-4 py-2 rounded-full border border-gray-700 hover:border-blue-500/50 transition-all text-sm animate-in fade-in zoom-in duration-300"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <Lightbulb className="w-3 h-3 text-yellow-500" />
                        {suggestion}
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRefreshSuggestions}
                    disabled={isRefreshingSuggestions}
                    className="text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-full h-8 px-3 text-xs flex items-center gap-1.5 -my-1"
                    title="Novas sugestões"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingSuggestions ? 'animate-spin' : ''}`} />
                    <span className="sr-only sm:not-sr-only">Novas Sugestões</span>
                  </Button>

                  <Button
                     onClick={() => generateTitles('')} 
                     disabled={isGenerating || freeGenerations <= 0} 
                     className="mt-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg shadow-purple-900/30 border-0"
                  >
                    {isGenerating ? (
                       <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Buscando Tendências...</>
                    ) : (
                       <><Zap className="w-4 h-4 mr-2 fill-yellow-300 text-yellow-300" /> Gerar Temas Virais & Tendências</>
                    )}
                  </Button>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {(step !== 'config' || isGenerating) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="lg:col-span-1 space-y-6">
               {renderLeftColumn()}
            </div>

            <div className="lg:col-span-2">
              <div className="bg-[#1f2937] rounded-xl shadow-xl p-6 border border-gray-700 h-full flex flex-col min-h-[500px]">
                <div className="mb-6">
                  <Label className="text-gray-300 font-medium mb-3 block">Formato</Label>
                  <p className="text-xs text-gray-500 mb-2">Selecione o formato para gerar conteúdo específico.</p>
                  <FormatSelector 
                    value={format} 
                    onChange={(v) => { setFormat(v); }} 
                    disabled={step === 'result'}
                  />
                </div>

                {step === 'config' && renderEmptyState()}
                {step === 'titles' && renderTitleSelection()}
                {step === 'result' && renderResult()}
              </div>
              
              {step === 'result' && (
                <div className="mt-4 flex justify-end">
                   <Button 
                      variant="ghost" 
                      onClick={() => setStep('titles')}
                      className="text-gray-400 hover:text-white"
                   >
                     <ChevronLeft className="w-4 h-4 mr-2" /> Voltar para lista de títulos
                   </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ContentGenerator;