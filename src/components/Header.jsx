
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  User, 
  Settings, 
  LogOut, 
  Zap, 
  Calendar, 
  PenTool, 
  LayoutDashboard,
  Crown,
  Sparkles,
  Image as ImageIcon 
} from 'lucide-react';
import { checkIsPartner } from '@/lib/partner';

const Header = ({ activeTab, setActiveTab, freeGenerations, user }) => {
  const { signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isPartner, setIsPartner] = useState(false);

  // Determine if we are on the main dashboard page
  const isDashboard = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    
    // Check partner status
    if (user) {
        checkIsPartner().then(status => setIsPartner(status));
    }

    return () => window.removeEventListener('scroll', handleScroll);
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const handleLogoClick = () => {
    navigate('/');
    if (isDashboard) {
        setActiveTab('creation');
    }
  };

  const handleTabClick = (tab) => {
    if (!isDashboard) {
        navigate('/');
    } else {
        setActiveTab(tab);
    }
  };

  // Render Mobile Guest Header
  const renderMobileGuestHeader = () => (
    <div className="flex md:hidden items-center justify-between w-full h-16 px-4">
      <div 
          className="flex-shrink-0 cursor-pointer" 
          onClick={handleLogoClick}
      >
        <div className="relative w-9 h-9 flex items-center justify-center bg-blue-600 rounded-xl shadow-lg shadow-blue-900/20">
          <img src="https://horizons-cdn.hostinger.com/7a82fea1-1611-461c-8c06-3a7a7298a593/f8a707aac52e51243b6be5ea07b0a2c1.png" alt="GPT Logo" className="w-5 h-5 text-white" />
        </div>
      </div>

      <div className="flex items-center justify-center">
        <div className="bg-[#1f2937] border border-gray-700/50 rounded-full h-8 px-4 flex items-center gap-1.5 shadow-sm">
            <Zap className={`w-3.5 h-3.5 ${freeGenerations > 0 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-500'}`} />
            <span className="text-sm font-bold text-white leading-none">
                {freeGenerations ?? '...'}
            </span>
            <span className="text-[10px] text-gray-400 font-medium leading-none pt-0.5">
                créd.
            </span>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
          <button 
            onClick={() => navigate('/login')} 
            className="text-sm font-semibold text-gray-300 hover:text-white transition-colors"
          >
            Entrar
          </button>
          <Button 
            onClick={() => navigate('/signup')}
            className="bg-blue-600 hover:bg-blue-500 text-white h-9 px-4 text-xs font-bold rounded-lg shadow-lg shadow-blue-900/20"
          >
            Começar
          </Button>
      </div>
    </div>
  );

  // Render Mobile Logged-In Header
  const renderMobileAuthHeader = () => (
    <div className="flex md:hidden items-center justify-between w-full h-16 px-4 gap-2">
      <div 
          className="flex-shrink-0 cursor-pointer" 
          onClick={handleLogoClick}
      >
        <div className="relative w-9 h-9 flex items-center justify-center bg-blue-600 rounded-xl shadow-lg shadow-blue-900/20">
          <img src="https://horizons-cdn.hostinger.com/7a82fea1-1611-461c-8c06-3a7a7298a593/f8a707aac52e51243b6be5ea07b0a2c1.png" alt="GPT Logo" className="w-5 h-5 text-white" />
        </div>
      </div>

      <button 
        onClick={() => navigate('/pricing')}
        className="flex items-center h-8 px-3 rounded-lg border border-yellow-500/30 text-yellow-400 bg-transparent hover:bg-yellow-500/10 transition-colors gap-1.5"
      >
        <Crown className="w-3.5 h-3.5" />
        <span className="text-xs font-bold whitespace-nowrap">Fazer Upgrade</span>
      </button>

      <div className="flex items-center justify-center ml-auto">
        <div className="bg-[#1f2937] border border-gray-700/50 rounded-full h-8 px-3 flex items-center gap-1.5 shadow-sm whitespace-nowrap">
            <Zap className={`w-3.5 h-3.5 ${freeGenerations > 0 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-500'}`} />
            <span className="text-sm font-bold text-white leading-none">
                {freeGenerations ?? '...'}
            </span>
            <span className="text-[10px] text-gray-400 font-medium leading-none pt-0.5">
                créd.
            </span>
        </div>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full bg-blue-600/20 hover:bg-blue-600/30 p-0 flex-shrink-0 ml-1">
             <span className="text-xs font-bold text-blue-400">
                {user.email?.substring(0, 2).toUpperCase()}
             </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 bg-[#1f2937] border-gray-800 text-white" align="end" forceMount>
            <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">Minha Conta</p>
                    <p className="text-xs leading-none text-gray-400 font-normal truncate">
                        {user.email}
                    </p>
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-gray-700" />
            <DropdownMenuItem 
                onClick={() => navigate('/pricing')}
                className="focus:bg-yellow-500/10 cursor-pointer text-yellow-400 focus:text-yellow-300 md:hidden"
            >
                <Crown className="mr-2 h-4 w-4" />
                <span>Fazer Upgrade</span>
            </DropdownMenuItem>
            
            {isDashboard && (
              <>
                <DropdownMenuItem 
                  onClick={() => handleTabClick('creation')}
                  className="focus:bg-gray-700 cursor-pointer text-gray-200"
                >
                  <PenTool className="mr-2 h-4 w-4" />
                  <span>Criação</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleTabClick('prompt')}
                  className="focus:bg-gray-700 cursor-pointer text-gray-200"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  <span>Prompts</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleTabClick('image')}
                  className="focus:bg-gray-700 cursor-pointer text-gray-200"
                >
                  <ImageIcon className="mr-2 h-4 w-4" />
                  <span>Imagem</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => handleTabClick('calendar')}
                  className="focus:bg-gray-700 cursor-pointer text-gray-200"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  <span>Calendário</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-gray-700" />
              </>
            )}

            <DropdownMenuItem 
                onClick={() => navigate('/account')}
                className="focus:bg-gray-700 cursor-pointer text-gray-200"
            >
                <User className="mr-2 h-4 w-4" />
                <span>Perfil</span>
            </DropdownMenuItem>
            {isAdmin && (
                <DropdownMenuItem 
                    onClick={() => navigate('/admin')}
                    className="focus:bg-gray-700 cursor-pointer text-blue-400 focus:text-blue-400"
                >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Administração</span>
                </DropdownMenuItem>
            )}
            {isPartner && (
                <DropdownMenuItem 
                    onClick={() => navigate('/partner')}
                    className="focus:bg-gray-700 cursor-pointer text-purple-400 focus:text-purple-400"
                >
                    <Zap className="mr-2 h-4 w-4" />
                    <span>Área do Parceiro</span>
                </DropdownMenuItem>
            )}
            <DropdownMenuSeparator className="bg-gray-700" />
            <DropdownMenuItem 
                onClick={handleSignOut}
                className="focus:bg-red-900/20 text-red-400 focus:text-red-400 cursor-pointer"
            >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sair</span>
            </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <header 
      className={`sticky top-0 z-50 w-full transition-all duration-300 border-b border-gray-800 ${
        isScrolled ? 'bg-[#111828]/95 backdrop-blur-md shadow-lg' : 'bg-[#111828]'
      }`}
    >
      {!user ? (
        <div className="md:hidden">
          {renderMobileGuestHeader()}
        </div>
      ) : (
        <div className="md:hidden">
           {renderMobileAuthHeader()}
        </div>
      )}

      <div className="hidden md:flex container mx-auto px-4 h-16 items-center justify-between">
        <div 
            className="flex items-center gap-2 cursor-pointer group" 
            onClick={handleLogoClick}
        >
          <div className="relative w-8 h-8 flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg shadow-lg group-hover:shadow-blue-500/25 transition-all">
            <img src="https://horizons-cdn.hostinger.com/7a82fea1-1611-461c-8c06-3a7a7298a593/f8a707aac52e51243b6be5ea07b0a2c1.png" alt="GPT Logo" className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
            MedContent <span className="text-blue-500">Pro</span>
          </span>
        </div>

        <div className="flex items-center gap-2 bg-[#1f2937]/50 p-1 rounded-lg border border-gray-800">
             {isDashboard ? (
                 <>
                    <button
                        onClick={() => handleTabClick('creation')}
                        className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === 'creation' 
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' 
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <PenTool className="w-4 h-4 mr-2" />
                        Criação
                    </button>
                    <button
                        onClick={() => handleTabClick('prompt')}
                        className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === 'prompt' 
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' 
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Prompts
                    </button>
                    {/* NEW IMAGE TAB */}
                    <button
                        onClick={() => handleTabClick('image')}
                        className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === 'image' 
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' 
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <ImageIcon className="w-4 h-4 mr-2" />
                        Imagem
                    </button>
                    <button
                        onClick={() => handleTabClick('calendar')}
                        className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === 'calendar' 
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-900/20' 
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                    >
                        <Calendar className="w-4 h-4 mr-2" />
                        Calendário
                    </button>
                 </>
             ) : (
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center px-4 py-1.5 rounded-md text-sm font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-all"
                >
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Voltar ao Painel
                </button>
             )}

             {isPartner && (
                <button
                    onClick={() => navigate('/partner')}
                    className={`flex items-center px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                       location.pathname === '/partner'
                       ? 'bg-purple-600 text-white shadow-md shadow-purple-900/20'
                       : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                    <Zap className="w-4 h-4 mr-2" />
                    Painel do Parceiro
                </button>
             )}
        </div>

        <div className="flex items-center gap-3">
            <Button 
                onClick={() => navigate('/pricing')}
                variant="outline"
                className="flex items-center border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300 transition-colors shadow-[0_0_10px_rgba(234,179,8,0.1)]"
            >
                <Crown className="w-4 h-4 mr-2 text-yellow-500" />
                Fazer Upgrade
            </Button>

            {user && (
                <div className="flex items-center px-3 py-1.5 bg-[#1f2937] border border-gray-700 rounded-full">
                    <Zap className={`w-4 h-4 mr-2 ${freeGenerations > 0 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-500'}`} />
                    <span className="text-sm font-medium text-gray-200">
                        {freeGenerations === null ? '...' : freeGenerations} <span className="text-gray-500 ml-1">créditos</span>
                    </span>
                </div>
            )}

            {user ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-9 w-9 rounded-full ring-2 ring-gray-800 hover:ring-gray-700">
                            <Avatar className="h-9 w-9">
                                <AvatarImage src={user.user_metadata?.avatar_url} />
                                <AvatarFallback className="bg-blue-600 text-white font-medium">
                                    {user.email?.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 bg-[#1f2937] border-gray-800 text-white" align="end" forceMount>
                        <DropdownMenuLabel>
                            <div className="flex flex-col space-y-1">
                                <p className="text-sm font-medium leading-none">Minha Conta</p>
                                <p className="text-xs leading-none text-gray-400 font-normal truncate">
                                    {user.email}
                                </p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-gray-700" />
                        <DropdownMenuItem 
                            onClick={() => navigate('/account')}
                            className="focus:bg-gray-700 cursor-pointer text-gray-200"
                        >
                            <User className="mr-2 h-4 w-4" />
                            <span>Perfil</span>
                        </DropdownMenuItem>
                        {isAdmin && (
                            <DropdownMenuItem 
                                onClick={() => navigate('/admin')}
                                className="focus:bg-gray-700 cursor-pointer text-blue-400 focus:text-blue-400"
                            >
                                <Settings className="mr-2 h-4 w-4" />
                                <span>Administração</span>
                            </DropdownMenuItem>
                        )}
                        {isPartner && (
                            <DropdownMenuItem 
                                onClick={() => navigate('/partner')}
                                className="focus:bg-gray-700 cursor-pointer text-purple-400 focus:text-purple-400"
                            >
                                <Zap className="mr-2 h-4 w-4" />
                                <span>Área do Parceiro</span>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator className="bg-gray-700" />
                        <DropdownMenuItem 
                            onClick={handleSignOut}
                            className="focus:bg-red-900/20 text-red-400 focus:text-red-400 cursor-pointer"
                        >
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Sair</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                <div className="flex items-center gap-2">
                    <div className="hidden md:flex items-center px-4 py-1.5 bg-[#1f2937] border border-gray-700 rounded-full mr-2">
                         <Zap className={`w-3.5 h-3.5 mr-2 ${freeGenerations > 0 ? 'text-yellow-400 fill-yellow-400' : 'text-gray-500'}`} />
                         <span className="text-sm font-bold text-white">
                             {freeGenerations ?? '...'}
                         </span>
                         <span className="text-sm font-medium text-gray-400 ml-1">créditos</span>
                    </div>

                    <Button variant="ghost" onClick={() => navigate('/login')} className="text-gray-300 hover:text-white hover:bg-white/5">
                        Entrar
                    </Button>
                    <Button 
                        onClick={() => navigate('/signup')}
                        className="bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20"
                    >
                        Começar Agora
                    </Button>
                </div>
            )}
        </div>
      </div>
    </header>
  );
};

export default Header;
