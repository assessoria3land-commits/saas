import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Send, Sparkles, Lightbulb, ArrowRight, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { specialties } from './SpecialtySelector';

const ContentSearch = ({ specialty, onUseTopic }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);

  // Mock database of suggestions per specialty
  const suggestionDatabase = {
    'Dermatologia Estética': ['Toxina Botulínica Preventiva', 'Skincare Anti-idade', 'Bioestimuladores de Colágeno', 'Preenchimento Labial Natural', 'Manchas e Melasma'],
    'Cirurgia Plástica': ['Mitos sobre Silicone', 'Lipoaspiração vs Lipo LAD', 'Recuperação Pós-operatória', 'Rinoplastia Estruturada', 'Mommy Makeover'],
    'Nutrologia/Endocrinologia': ['Sinais de Disfunção Hormonal', 'Jejum Intermitente', 'Suplementação Esportiva', 'Emagrecimento Saudável', 'Diabetes e Alimentação'],
    'Ginecologia Estética & Geral': ['Rejuvenescimento Íntimo', 'Laser Íntimo', 'Saúde Menstrual', 'DIU e Contraceptivos', 'Menopausa sem Tabus'],
    'Odontologia Estética': ['Lentes de Contato Dental', 'Harmonização Facial', 'Clareamento Dental Seguro', 'Invisalign vs Aparelho', 'Gengivoplastia'],
    'Ortopedia': ['Dor Lombar no Home Office', 'Prevenção de Lesões no Esporte', 'Artrose de Joelho', 'Hérnia de Disco', 'Postura Correta'],
    'Psiquiatria': ['Ansiedade vs Estresse', 'Sinais de Depressão', 'Burnout Profissional', 'Higiene do Sono', 'TDAH em Adultos'],
    'Pediatria': ['Introdução Alimentar', 'Vacinação Infantil', 'Saltos de Desenvolvimento', 'Febre: Quando preocupar?', 'Sono do Bebê'],
    'Cardiologia': ['Sinais Silenciosos do Infarto', 'Hipertensão Arterial', 'Colesterol Alto', 'Arritmia Cardíaca', 'Check-up Cardiológico'],
    'Oftalmologia': ['Cirurgia Refrativa', 'Cuidado com Telas', 'Catarata em Idosos', 'Olho Seco', 'Glaucoma: O ladrão da visão'],
  };

  const defaultSuggestions = ['Dicas de Saúde', 'Mitos e Verdades', 'Bastidores do Consultório', 'Depoimentos de Pacientes', 'Novidades Tecnológicas'];

  useEffect(() => {
    if (specialty && suggestionDatabase[specialty]) {
      setSuggestions(suggestionDatabase[specialty]);
    } else {
      setSuggestions(defaultSuggestions);
    }
  }, [specialty]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onUseTopic(query);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-4xl mx-auto"
    >
      <div className="bg-gray-900 rounded-2xl shadow-xl p-8 md:p-12 text-center relative overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-10 left-10 w-32 h-32 bg-blue-500 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-40 h-40 bg-purple-500 rounded-full blur-3xl"></div>
        </div>

        <div className="relative z-10">
          <motion.div 
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-200 px-4 py-1.5 rounded-full text-sm font-medium mb-6 backdrop-blur-sm border border-blue-500/30"
          >
            <Sparkles className="w-4 h-4" />
            Gerador de Narrativas Magnéticas
          </motion.div>

          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Jogue um tema. Deixe o resto com a gente.
          </h2>
          <p className="text-gray-400 mb-8 max-w-lg mx-auto">
            {specialty 
              ? `Explorando tópicos para: ${specialty}` 
              : "Selecione uma especialidade na aba de criação ou digite qualquer tema abaixo."}
          </p>

          <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto mb-10">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Escreva qualquer coisa..."
                className="relative w-full bg-gray-800 text-white placeholder-gray-500 border border-gray-700 rounded-xl px-6 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 resize-none min-h-[100px] text-lg shadow-xl"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSearch(e);
                  }
                }}
              />
              <button
                type="submit"
                className="absolute right-3 bottom-3 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors shadow-lg"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>

          <div className="flex flex-wrap justify-center gap-3 max-w-3xl mx-auto">
            {suggestions.map((suggestion, index) => (
              <motion.button
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => onUseTopic(suggestion)}
                className="group flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white px-4 py-2 rounded-full border border-gray-700 hover:border-blue-500/50 transition-all text-sm font-medium"
              >
                <Lightbulb className="w-3 h-3 text-yellow-500 group-hover:text-yellow-400" />
                {suggestion}
                <ArrowRight className="w-3 h-3 opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all" />
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-center text-gray-600">
        <div className="p-4 bg-white rounded-xl border border-blue-50 shadow-sm">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Search className="w-5 h-5 text-blue-600" />
          </div>
          <h3 className="font-semibold text-blue-900 mb-1">Pesquise Tópicos</h3>
          <p className="text-sm">Encontre inspiração relevante para sua especialidade</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-blue-50 shadow-sm">
          <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="font-semibold text-blue-900 mb-1">Gere com IA</h3>
          <p className="text-sm">Transforme ideias em posts prontos em segundos</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-blue-50 shadow-sm">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Calendar className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="font-semibold text-blue-900 mb-1">Planeje</h3>
          <p className="text-sm">Organize seu calendário editorial facilmente</p>
        </div>
      </div>
    </motion.div>
  );
};

export default ContentSearch;