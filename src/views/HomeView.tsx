import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Code2,
  Compass,
  FlaskConical,
  Layers,
  MapPin,
  Sprout,
  Trees,
  Users,
} from 'lucide-react';
import { Department, DeveloperCardData, PlatformStats, ProjectSummary } from '../types';
import { HeroGlobe3D } from '../components/HeroGlobe3D';
import { ProjectCard } from '../components/ProjectCard';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { DomainArtwork } from '../components/DomainArtwork';
import {
  ScrollReveal,
  ScrollRevealGrid,
  ScrollRevealItem,
} from '../components/ScrollReveal';

interface HomeViewProps {
  departments: Department[];
  projects: ProjectSummary[];
  developers: DeveloperCardData[];
  stats: PlatformStats;
  onNavigate: (path: string) => void;
  onOpenQuickConsult?: () => void;
}

const DEPT_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Trees,
  Sprout,
  Code2,
  MapPin,
  Compass,
  FlaskConical,
  BarChart3,
  Layers,
};

export const HomeView: React.FC<HomeViewProps> = ({
  departments,
  projects,
  developers,
  stats,
  onNavigate,
  onOpenQuickConsult,
}) => {
  const featuredProjects = projects.slice(0, 6);
  const featuredDevelopers = developers.slice(0, 4);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const globeY = useTransform(scrollYProgress, [0, 1], [0, 32]);
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);

  return (
    <div className="space-y-16 pb-12">
      {/* HERO SECTION */}
      <section
        ref={heroRef}
        className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-[#0F1827] via-[#0B121E] to-[#080D16] overflow-hidden p-6 sm:p-10 lg:p-12"
      >
        <motion.div
          aria-hidden="true"
          style={{ scale: glowScale }}
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#A3F45B]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#62C94B]/10 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-sm font-medium text-[#A3F45B] tracking-wide"
            >
              Agência Multidisciplinar Moçambicana · Inovação, Ciência & Engenharia
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance]"
            >
              <span className="text-white">KU </span>
              <span className="text-[#A3F45B]">TIVA</span>
              <span className="block mt-2 text-2xl sm:text-3xl lg:text-[2.1rem] font-bold text-white/95">
                Ideias que se encontram.{' '}
                <span className="text-[#62C94B]">Competências que se unem.</span>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="text-base sm:text-lg text-[#AAB3C0] max-w-2xl leading-relaxed"
            >
              Conectamos especialistas moçambicanos em engenharia florestal, agricultura,
              tecnologia, geotecnologias, construção, investigação científica e consultoria para
              transformar desafios reais em soluções de alto impacto.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="flex flex-wrap items-center gap-4 pt-1"
            >
              <button
                type="button"
                onClick={() => onNavigate('/projetos')}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[#A3F45B] px-6 py-3.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-all shadow-[0_0_30px_rgba(163,244,91,0.24)] whitespace-nowrap shrink-0"
              >
                Explorar Projetos
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/sobre')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#151C27]/80 px-6 py-3.5 text-sm font-medium text-white hover:border-[#A3F45B]/50 hover:bg-[#1A2434] transition-colors whitespace-nowrap shrink-0"
              >
                Conhecer a KU TIVA
              </button>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            style={{ y: globeY }}
            className="lg:col-span-5"
          >
            <HeroGlobe3D />
          </motion.div>
        </div>
      </section>

      {/* SPECIALIZATION DEPARTMENTS */}
      <section className="space-y-6">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Departamentos de Especialização
            </h2>
            <p className="text-sm text-[#AAB3C0] mt-1">
              Sete núcleos técnicos integrados numa arquitetura colaborativa única.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/departamentos')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A3F45B] hover:underline whitespace-nowrap shrink-0"
          >
            Ver todos os departamentos
            <ArrowRight className="h-4 w-4" />
          </button>
        </ScrollReveal>

        <ScrollRevealGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {departments.map((dept) => {
            const Icon = DEPT_ICON_MAP[dept.iconName] || Layers;
            return (
              <ScrollRevealItem key={dept.id} className="h-full">
                <button
                  type="button"
                  onClick={() => onNavigate(`/departamentos/${dept.slug}`)}
                  className="group relative h-full w-full flex flex-col justify-between text-left rounded-xl border border-white/8 bg-[#151C27]/80 overflow-hidden transition-transform duration-200 hover:-translate-y-1 hover:border-[#A3F45B]/40"
                >
                  <DomainArtwork theme={dept.coverTheme} alt={dept.name} className="h-28 w-full" />
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-[#A3F45B] mb-2">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="text-xs font-mono text-[#AAB3C0]">
                          {dept.projectCount ?? 0} projetos
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-semibold text-white group-hover:text-[#A3F45B] transition-colors leading-snug">
                        {dept.name}
                      </h3>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#62C94B] group-hover:text-[#A3F45B]">
                      Explorar área
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              </ScrollRevealItem>
            );
          })}
        </ScrollRevealGrid>
      </section>

      {/* FEATURED PROJECTS */}
      <section className="space-y-6">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Projetos em Destaque
            </h2>
            <p className="text-sm text-[#AAB3C0] mt-1">
              Visualização online protegida, rigor técnico e impacto multidisciplinar.
              {stats.hasDemoData && ' Inclui exemplos demonstrativos claramente identificados.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/projetos')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A3F45B] hover:underline whitespace-nowrap shrink-0"
          >
            Ver todos os projetos
            <ArrowRight className="h-4 w-4" />
          </button>
        </ScrollReveal>

        <ScrollRevealGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {featuredProjects.map((proj) => (
            <ScrollRevealItem key={proj.id} className="h-full">
              <ProjectCard
                project={proj}
                onOpen={(slug) => onNavigate(`/projetos/${slug}`)}
                onOpenAuthor={(slug) => onNavigate(`/desenvolvedores/${slug}`)}
              />
            </ScrollRevealItem>
          ))}
        </ScrollRevealGrid>
      </section>

      {/* PLATFORM STATS & CONSULTATION BANNER */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <ScrollReveal
          delay={0.04}
          className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#151C27]/80 p-6 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mb-2">
              Indicadores Reais da Plataforma
            </h2>
            <p className="text-sm text-[#AAB3C0] mb-6">
              Métricas contabilizadas diretamente a partir da base de dados da KU TIVA.
            </p>
          </div>

          <ScrollRevealGrid className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <ScrollRevealItem>
              <div className="rounded-xl bg-[#080D16]/75 border border-white/8 p-4 h-full">
                <div className="text-2xl sm:text-3xl font-bold text-[#A3F45B]">
                  <AnimatedCounter value={stats.totalProjects} />
                </div>
                <div className="text-xs text-[#AAB3C0] mt-1">Projetos Publicados</div>
              </div>
            </ScrollRevealItem>
            <ScrollRevealItem>
              <div className="rounded-xl bg-[#080D16]/75 border border-white/8 p-4 h-full">
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  <AnimatedCounter value={stats.activeDevelopers} />
                </div>
                <div className="text-xs text-[#AAB3C0] mt-1">Desenvolvedores Ativos</div>
              </div>
            </ScrollRevealItem>
            <ScrollRevealItem>
              <div className="rounded-xl bg-[#080D16]/75 border border-white/8 p-4 h-full">
                <div className="text-2xl sm:text-3xl font-bold text-[#62C94B]">
                  <AnimatedCounter value={stats.totalViews} />
                </div>
                <div className="text-xs text-[#AAB3C0] mt-1">Visualizações Totais</div>
              </div>
            </ScrollRevealItem>
            <ScrollRevealItem>
              <div className="rounded-xl bg-[#080D16]/75 border border-white/8 p-4 h-full">
                <div className="text-2xl sm:text-3xl font-bold text-white">
                  <AnimatedCounter value={stats.totalLikes + stats.totalComments} />
                </div>
                <div className="text-xs text-[#AAB3C0] mt-1">Interações Sociais</div>
              </div>
            </ScrollRevealItem>
          </ScrollRevealGrid>
        </ScrollReveal>

        <ScrollReveal
          delay={0.12}
          className="lg:col-span-5 rounded-2xl border border-[#A3F45B]/25 bg-gradient-to-br from-[#16241B] via-[#151C27] to-[#0E1522] p-6 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#A3F45B] mb-3">
              <Briefcase className="h-4 w-4" />
              <span>Serviços & Projetos Sob Medida</span>
            </div>
            <h3 className="font-display text-xl font-bold text-white mb-2">
              Solicite um Projeto ou Consultoria
            </h3>
            <p className="text-sm text-[#AAB3C0] leading-relaxed">
              Empresas, instituições públicas e organizações podem submeter pedidos técnicos e
              receber propostas multidisciplinares da nossa equipa.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/consultoria')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-5 py-3 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-all whitespace-nowrap shrink-0"
            >
              Fazer Pedido
              <ArrowRight className="h-4 w-4" />
            </button>
            {onOpenQuickConsult && (
              <button
                type="button"
                onClick={onOpenQuickConsult}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#080D16]/75 px-4 py-3 text-sm font-medium text-white hover:border-[#A3F45B]/50 transition-colors whitespace-nowrap shrink-0"
              >
                Consultoria Rápida IA
              </button>
            )}
          </div>
        </ScrollReveal>
      </section>

      {/* FEATURED DEVELOPERS & TEAM PRESENTATION */}
      <section className="space-y-6">
        <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Desenvolvedores e Especialistas em Destaque
            </h2>
            <p className="text-sm text-[#AAB3C0] mt-1">
              Perfis multidisciplinares com competências comprovadas em campo e laboratório.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/desenvolvedores')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A3F45B] hover:underline whitespace-nowrap shrink-0"
          >
            Ver diretório completo
            <ArrowRight className="h-4 w-4" />
          </button>
        </ScrollReveal>

        <ScrollRevealGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredDevelopers.map((dev) => (
            <ScrollRevealItem key={dev.id} className="h-full">
              <button
                type="button"
                onClick={() => onNavigate(`/desenvolvedores/${dev.slug}`)}
                className="group h-full w-full text-left rounded-xl border border-white/8 bg-[#151C27]/85 p-5 transition-transform duration-200 hover:-translate-y-1 hover:border-[#A3F45B]/40 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#080D16] border border-[#A3F45B]/35 text-base font-bold text-[#A3F45B] shrink-0 overflow-hidden">
                      {dev.avatarUrl ? (
                        <img
                          src={dev.avatarUrl}
                          alt={dev.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        dev.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-semibold text-white group-hover:text-[#A3F45B] transition-colors truncate">
                        {dev.name}
                      </h3>
                      <p className="text-xs text-[#AAB3C0] truncate">
                        {dev.location || 'Moçambique'}
                        {dev.isDemo ? ' · Exemplo' : ''}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-[#62C94B] mb-2">
                    {dev.specialization || 'Especialista KU TIVA'}
                  </p>
                  <p className="text-xs text-[#AAB3C0] line-clamp-2 leading-relaxed">
                    {dev.bio || 'Membro da rede multidisciplinar KU TIVA.'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/8 flex items-center justify-between text-xs text-[#AAB3C0]">
                  <span>{dev.projectsCount ?? 0} projetos</span>
                  <span className="text-[#A3F45B] group-hover:underline">Ver perfil</span>
                </div>
              </button>
            </ScrollRevealItem>
          ))}
        </ScrollRevealGrid>
      </section>

      {/* TEAM JOIN CTA BANNER */}
      <ScrollReveal
        as="section"
        className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#121D2D] via-[#151C27] to-[#112419] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#A3F45B]">
            <Users className="h-4 w-4" />
            <span>Equipa Multidisciplinar KU TIVA</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Faça parte da <span className="text-[#A3F45B]">KU TIVA</span>
          </h2>
          <p className="text-sm text-[#AAB3C0] leading-relaxed">
            Conecte-se com engenheiros, investigadores, programadores e agrónomos, colabore em
            projetos de alto impacto e publique as suas soluções na plataforma.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/junte-se')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-6 py-3.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-all whitespace-nowrap shrink-0"
        >
          Candidatar-me à Equipa
          <ArrowRight className="h-4 w-4" />
        </button>
      </ScrollReveal>

      {/* INSTITUTIONAL FOOTER */}
      <ScrollReveal
        as="footer"
        delay={0.05}
        yOffset={14}
        className="border-t border-white/10 pt-8 pb-4 text-xs text-[#AAB3C0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div>
          <span className="font-display font-bold text-white">KU TIVA</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>Ideias que se encontram. Competências que se unem. Soluções que transformam.</span>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" onClick={() => onNavigate('/departamentos')} className="hover:text-white">
            Departamentos
          </button>
          <button type="button" onClick={() => onNavigate('/consultoria')} className="hover:text-white">
            Consultoria
          </button>
          <button type="button" onClick={() => onNavigate('/sobre')} className="hover:text-white">
            Sobre Nós
          </button>
          <button type="button" onClick={() => onNavigate('/contactos')} className="hover:text-white">
            Contactos
          </button>
        </div>
      </ScrollReveal>
    </div>
  );
};
