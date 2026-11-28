import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Search, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Department, DeveloperCardData, ProjectSummary } from '../types';
import { DomainArtwork } from '../components/DomainArtwork';
import { ProjectCard } from '../components/ProjectCard';
import { KuTivaLoader } from '../components/BrandMark';

interface DepartmentsListProps {
  departments: Department[];
  onNavigate: (path: string) => void;
  onRefreshBootstrap: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const DepartmentsListView: React.FC<DepartmentsListProps> = ({
  departments,
  onNavigate,
  onRefreshBootstrap,
  onToast,
}) => {
  const { user, apiFetch } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [description, setDescription] = useState('');
  const [coverTheme, setCoverTheme] = useState('tech');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch('/api/departments', {
        method: 'POST',
        body: JSON.stringify({ name, shortName, description, coverTheme }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar categoria');
      setShowCreate(false);
      setName('');
      setShortName('');
      setDescription('');
      await onRefreshBootstrap();
      onToast('Novo departamento criado com sucesso.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Departamentos & Categorias
          </h1>
          <p className="text-sm text-[#AAB3C0] mt-1 max-w-2xl">
            Cada departamento reúne especialistas dedicados, projetos publicados, investigação e
            serviços de consultoria.
          </p>
        </div>

        {user?.role === 'admin' && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-4 py-2.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Nova Categoria
          </button>
        )}
      </div>

      {showCreate && user?.role === 'admin' && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-[#A3F45B]/30 bg-[#151C27] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-white">
            Criar Novo Departamento / Categoria
          </h2>
          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-xs text-red-200">
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Energia Solar e Redes"
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3.5 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Nome Curto
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Ex: Energia"
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3.5 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Tema Visual
              </label>
              <select
                value={coverTheme}
                onChange={(e) => setCoverTheme(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3.5 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              >
                <option value="forest">Florestal & Ambiente</option>
                <option value="agriculture">Agricultura</option>
                <option value="tech">Tecnologia</option>
                <option value="gis">Geotecnologias & SIG</option>
                <option value="engineering">Engenharia</option>
                <option value="science">Ciência</option>
                <option value="consulting">Consultoria & Dados</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
              Descrição *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva a missão e competências desta área..."
              className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3.5 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16] disabled:opacity-60"
            >
              {submitting ? 'A guardar...' : 'Criar Categoria'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-xl border border-white/12 px-4 py-2.5 text-sm text-[#AAB3C0] hover:text-white"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {departments.map((dept) => (
          <button
            key={dept.id}
            type="button"
            onClick={() => onNavigate(`/departamentos/${dept.slug}`)}
            className="group text-left rounded-xl border border-white/10 bg-[#151C27]/85 overflow-hidden transition-transform duration-200 hover:-translate-y-1 hover:border-[#A3F45B]/45 flex flex-col"
          >
            <DomainArtwork theme={dept.coverTheme} alt={dept.name} className="h-44 w-full" />
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-[#A3F45B] mb-2">
                  {dept.projectCount ?? 0} projetos publicados
                </div>
                <h2 className="font-display text-lg font-bold text-white group-hover:text-[#A3F45B] transition-colors mb-2">
                  {dept.name}
                </h2>
                <p className="text-sm text-[#AAB3C0] leading-relaxed">{dept.description}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-white/8 flex items-center justify-between text-xs font-medium text-[#A3F45B]">
                <span>Abrir página do departamento</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

interface DepartmentDetailProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export const DepartmentDetailView: React.FC<DepartmentDetailProps> = ({ slug, onNavigate }) => {
  const { apiFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [department, setDepartment] = useState<Department | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [popular, setPopular] = useState<ProjectSummary[]>([]);
  const [developers, setDevelopers] = useState<DeveloperCardData[]>([]);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'popular' | 'recent'>('all');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch(`/api/departments/${encodeURIComponent(slug)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setDepartment(data.department || null);
        setProjects(data.projects || []);
        setPopular(data.popularProjects || []);
        setDevelopers(data.developers || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, apiFetch]);

  if (loading) return <KuTivaLoader label="A carregar departamento..." />;

  if (!department) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#151C27] p-8 text-center">
        <p className="text-white font-medium mb-3">Departamento não encontrado.</p>
        <button
          type="button"
          onClick={() => onNavigate('/departamentos')}
          className="text-sm text-[#A3F45B] hover:underline"
        >
          Voltar aos departamentos
        </button>
      </div>
    );
  }

  const baseList = tab === 'popular' ? popular : tab === 'recent' ? projects.slice(0, 4) : projects;
  const filtered = baseList.filter(
    (p) =>
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.summary.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-10 pb-12">
      <button
        type="button"
        onClick={() => onNavigate('/departamentos')}
        className="inline-flex items-center gap-2 text-sm text-[#AAB3C0] hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Todos os departamentos
      </button>

      {/* Department Presentation Banner */}
      <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DomainArtwork
            theme={department.coverTheme}
            alt={department.name}
            className="h-56 lg:h-full w-full"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="text-xs font-mono text-[#A3F45B]">
            Departamento KU TIVA · {projects.length} projetos · {developers.length} profissionais
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {department.name}
          </h1>
          <p className="text-sm sm:text-base text-[#AAB3C0] leading-relaxed">
            {department.description}
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate(`/consultoria?area=${department.slug}`)}
              className="rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors"
            >
              Solicitar Consultoria nesta Área
            </button>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#151C27] border border-white/10">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'popular', label: 'Populares' },
              { id: 'recent', label: 'Recentes' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-[#A3F45B] text-[#080D16]'
                  : 'text-[#AAB3C0] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-[#AAB3C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar neste departamento..."
            className="w-full rounded-xl border border-white/12 bg-[#151C27] pl-10 pr-4 py-2 text-sm text-white placeholder-[#AAB3C0]/70 focus:border-[#A3F45B] focus:outline-none"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#151C27]/60 p-8 text-center text-sm text-[#AAB3C0]">
          Nenhum projeto encontrado com os filtros selecionados neste departamento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((proj) => (
            <ProjectCard
              key={proj.id}
              project={proj}
              onOpen={(s) => onNavigate(`/projetos/${s}`)}
              onOpenAuthor={(s) => onNavigate(`/desenvolvedores/${s}`)}
            />
          ))}
        </div>
      )}

      {/* Associated Professionals */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#A3F45B]" />
          <h2 className="font-display text-xl font-bold text-white">
            Profissionais Associados
          </h2>
        </div>

        {developers.length === 0 ? (
          <p className="text-sm text-[#AAB3C0]">
            Sem profissionais atribuídos diretamente a este núcleo até ao momento.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {developers.map((dev) => (
              <button
                key={dev.id}
                type="button"
                onClick={() => onNavigate(`/desenvolvedores/${dev.slug}`)}
                className="text-left rounded-xl border border-white/10 bg-[#151C27]/85 p-5 hover:border-[#A3F45B]/45 transition-colors"
              >
                <div className="font-display text-base font-semibold text-white">
                  {dev.name}
                </div>
                <div className="text-xs text-[#A3F45B] mt-0.5">
                  {dev.specialization || department.shortName}
                </div>
                <div className="text-xs text-[#AAB3C0] mt-2">
                  {dev.location || 'Moçambique'}
                  {dev.isDemo ? ' · Exemplo' : ''}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
