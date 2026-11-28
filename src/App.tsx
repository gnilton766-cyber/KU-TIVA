import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Briefcase,
  FolderKanban,
  Home,
  Info,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Phone,
  Search,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { KuTivaLoader, KuTivaLogoMark } from './components/BrandMark';
import { ParticleCanvas } from './components/ParticleCanvas';
import { AuthModal } from './components/AuthModal';
import { QuickConsultAI } from './components/QuickConsultAI';
import { Department, DeveloperCardData, PlatformStats, ProjectSummary } from './types';
import { HomeView } from './views/HomeView';
import { DepartmentDetailView, DepartmentsListView } from './views/DepartmentsViews';
import { ProjectDetailView, ProjectsCatalogView } from './views/ProjectsViews';
import { DeveloperProfileView, DevelopersDirectoryView } from './views/DevelopersViews';
import {
  AboutView,
  ConsultoriaView,
  ContactView,
  JoinApplicationView,
} from './views/JoinAndConsultViews';
import { SearchView } from './views/SearchView';
import {
  AdminDashboardView,
  DeveloperWorkspaceView,
} from './views/WorkspaceAndAdminViews';

function AppShell() {
  const { user, openAuthModal, logout, apiFetch } = useAuth();
  const [path, setPath] = useState(() => window.location.pathname + window.location.search);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickConsultOpen, setQuickConsultOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [bootLoading, setBootLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [developers, setDevelopers] = useState<DeveloperCardData[]>([]);
  const [stats, setStats] = useState<PlatformStats>({
    totalProjects: 0,
    activeDevelopers: 0,
    totalUsers: 0,
    totalLikes: 0,
    totalComments: 0,
    totalViews: 0,
    hasDemoData: false,
  });
  const [settings, setSettings] = useState<Record<string, string>>({});

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await apiFetch('/api/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      setDepartments(data.departments || []);
      setProjects(data.projects || []);
      setDevelopers(data.developers || []);
      if (data.stats) setStats(data.stats);
      if (data.settings) setSettings(data.settings);
    } finally {
      setBootLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap, user?.id]);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target: string) => {
    if (window.location.pathname + window.location.search !== target) {
      window.history.pushState({}, '', target);
    }
    setPath(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/pesquisa?q=${encodeURIComponent(searchInput.trim())}`);
  };

  const [pathname, searchStr] = path.split('?');
  const queryParams = new URLSearchParams(searchStr || '');

  const navItems = [
    { label: 'Início', to: '/', icon: Home },
    { label: 'Projetos', to: '/projetos', icon: FolderKanban },
    { label: 'Departamentos', to: '/departamentos', icon: Layers },
    { label: 'Desenvolvedores', to: '/desenvolvedores', icon: Users },
    { label: 'Consultoria', to: '/consultoria', icon: Briefcase },
    { label: 'Sobre Nós', to: '/sobre', icon: Info },
    { label: 'Contactos', to: '/contactos', icon: Phone },
  ];

  const isNavActive = (to: string) => {
    if (to === '/') return pathname === '/';
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  const renderPage = () => {
    if (bootLoading) {
      return <KuTivaLoader label="A inicializar plataforma KU TIVA..." />;
    }

    if (pathname === '/' || pathname === '') {
      return (
        <HomeView
          departments={departments}
          projects={projects}
          developers={developers}
          stats={stats}
          onNavigate={navigate}
          onOpenQuickConsult={() => setQuickConsultOpen(true)}
        />
      );
    }
    if (pathname === '/projetos') {
      return <ProjectsCatalogView departments={departments} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/projetos/')) {
      const slug = decodeURIComponent(pathname.replace('/projetos/', ''));
      return <ProjectDetailView slug={slug} onNavigate={navigate} onToast={showToast} />;
    }
    if (pathname === '/departamentos') {
      return (
        <DepartmentsListView
          departments={departments}
          onNavigate={navigate}
          onRefreshBootstrap={loadBootstrap}
          onToast={showToast}
        />
      );
    }
    if (pathname.startsWith('/departamentos/')) {
      const slug = decodeURIComponent(pathname.replace('/departamentos/', ''));
      return <DepartmentDetailView slug={slug} onNavigate={navigate} />;
    }
    if (pathname === '/desenvolvedores') {
      return <DevelopersDirectoryView departments={departments} onNavigate={navigate} />;
    }
    if (pathname.startsWith('/desenvolvedores/')) {
      const slug = decodeURIComponent(pathname.replace('/desenvolvedores/', ''));
      return (
        <DeveloperProfileView
          slug={slug}
          departments={departments}
          onNavigate={navigate}
          onToast={showToast}
        />
      );
    }
    if (pathname === '/consultoria') {
      return (
        <ConsultoriaView
          departments={departments}
          initialArea={queryParams.get('area') || ''}
          onToast={showToast}
          onOpenQuickConsult={() => setQuickConsultOpen(true)}
        />
      );
    }
    if (pathname === '/junte-se') {
      return <JoinApplicationView departments={departments} onToast={showToast} />;
    }
    if (pathname === '/sobre') {
      return <AboutView onNavigate={navigate} />;
    }
    if (pathname === '/contactos') {
      return <ContactView settings={settings} onNavigate={navigate} />;
    }
    if (pathname === '/pesquisa') {
      return (
        <SearchView initialQuery={queryParams.get('q') || ''} onNavigate={navigate} />
      );
    }
    if (pathname === '/painel') {
      return (
        <DeveloperWorkspaceView
          departments={departments}
          onNavigate={navigate}
          onRefreshBootstrap={loadBootstrap}
          onToast={showToast}
        />
      );
    }
    if (pathname === '/admin') {
      return (
        <AdminDashboardView
          departments={departments}
          onNavigate={navigate}
          onRefreshBootstrap={loadBootstrap}
          onToast={showToast}
        />
      );
    }

    return (
      <HomeView
        departments={departments}
        projects={projects}
        developers={developers}
        stats={stats}
        onNavigate={navigate}
      />
    );
  };

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div className="space-y-6">
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <KuTivaLogoMark size={38} />
          <div>
            <div className="font-display text-lg font-extrabold tracking-tight text-white leading-none">
              KU <span className="text-[#A3F45B]">TIVA</span>
            </div>
            <div className="text-[11px] text-[#AAB3C0] mt-1 leading-tight">
              Ideias que se encontram.
            </div>
          </div>
        </button>

        {/* Primary Nav */}
        <nav className="space-y-1" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.to);
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => navigate(item.to)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#A3F45B]/18 to-transparent text-[#A3F45B] border border-[#A3F45B]/25'
                    : 'text-[#AAB3C0] hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {user && (user.role === 'developer' || user.role === 'admin') && (
            <button
              type="button"
              onClick={() => navigate('/painel')}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isNavActive('/painel')
                  ? 'bg-gradient-to-r from-[#A3F45B]/18 to-transparent text-[#A3F45B] border border-[#A3F45B]/25'
                  : 'text-[#AAB3C0] hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>Meu Painel</span>
            </button>
          )}

          {user && user.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isNavActive('/admin')
                  ? 'bg-gradient-to-r from-[#A3F45B]/18 to-transparent text-[#A3F45B] border border-[#A3F45B]/25'
                  : 'text-[#AAB3C0] hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span>Administração</span>
            </button>
          )}
        </nav>
      </div>

      {/* Bottom Join KU TIVA Card */}
      <div className="rounded-xl border border-white/10 bg-[#0B111B]/90 p-4 space-y-3 mt-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#A3F45B]">
          <Sparkles className="h-4 w-4" />
          <span>Junte-se à KU TIVA</span>
        </div>
        <p className="text-xs text-[#AAB3C0] leading-relaxed">
          Faça parte da nossa equipa multidisciplinar de inovadores.
        </p>
        <button
          type="button"
          onClick={() => navigate('/junte-se')}
          className="w-full rounded-lg bg-[#A3F45B] px-3 py-2 text-xs font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors"
        >
          Solicitar Entrada
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080D16] text-white relative flex">
      <ParticleCanvas />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/8 bg-[#0A101B]/90 backdrop-blur-md sticky top-0 h-screen z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0A101B] border-r border-white/10 h-full overflow-y-auto">
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-[#AAB3C0] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-white/8 bg-[#080D16]/85 backdrop-blur-md px-4 sm:px-8 py-3.5">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 max-w-xl">
              <button
                type="button"
                aria-label="Abrir menu"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-lg border border-white/12 bg-[#151C27] p-2 text-white"
              >
                <Menu className="h-5 w-5" />
              </button>

              <form onSubmit={handleGlobalSearch} className="relative flex-1">
                <Search className="h-4 w-4 text-[#AAB3C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Pesquisar projetos, desenvolvedores, competências..."
                  className="w-full rounded-xl border border-white/10 bg-[#151C27]/90 pl-10 pr-4 py-2 text-sm text-white placeholder-[#AAB3C0]/70 focus:border-[#A3F45B] focus:outline-none"
                />
              </form>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {user ? (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/desenvolvedores/${user.slug}`)}
                    className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#151C27] px-3 py-1.5 text-xs hover:border-[#A3F45B]/50 transition-colors"
                  >
                    <div className="h-6 w-6 rounded-full bg-[#080D16] text-[#A3F45B] font-bold flex items-center justify-center overflow-hidden">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        user.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <span className="hidden sm:inline font-medium text-white max-w-[130px] truncate">
                      {user.name}
                    </span>
                    <span className="text-[11px] text-[#A3F45B] hidden md:inline">
                      {user.role === 'admin'
                        ? 'Admin'
                        : user.role === 'developer'
                        ? 'Dev'
                        : 'Visitante'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    title="Terminar sessão"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#151C27] px-3 py-2 text-xs text-[#AAB3C0] hover:text-white transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Sair</span>
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="rounded-xl border border-white/15 bg-[#151C27] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:border-[#A3F45B]/50 transition-colors whitespace-nowrap shrink-0"
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="rounded-xl bg-[#A3F45B] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors whitespace-nowrap shrink-0"
                  >
                    Criar conta
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Viewport with Smooth Transitions */}
        <main className="flex-1 px-4 sm:px-8 pt-6 sm:pt-8">
          <div className="max-w-[1280px] mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 right-5 z-50 rounded-xl border border-[#A3F45B]/40 bg-[#151C27] px-4 py-3 text-sm text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      <QuickConsultAI
        departments={departments}
        isOpen={quickConsultOpen}
        onOpen={() => setQuickConsultOpen(true)}
        onClose={() => setQuickConsultOpen(false)}
        onNavigate={navigate}
      />

      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </MotionConfig>
  );
}
