import React, { useEffect, useState } from 'react';
import { Briefcase, Layers, Search, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Department, DeveloperCardData, ProjectSummary } from '../types';
import { ProjectCard } from '../components/ProjectCard';
import { KuTivaLoader } from '../components/BrandMark';

interface SearchViewProps {
  initialQuery: string;
  onNavigate: (path: string) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({ initialQuery, onNavigate }) => {
  const { apiFetch } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState('all');
  const [sort, setSort] = useState('relevance');
  const [loading, setLoading] = useState(true);

  const [results, setResults] = useState<{
    projects: ProjectSummary[];
    developers: DeveloperCardData[];
    categories: Department[];
    skills: string[];
    services: { slug: string; title: string; description: string; departmentSlug: string }[];
  }>({
    projects: [],
    developers: [],
    categories: [],
    skills: [],
    services: [],
  });

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    params.set('type', type);
    params.set('sort', sort);

    apiFetch(`/api/search?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setResults({
            projects: data.projects || [],
            developers: data.developers || [],
            categories: data.categories || [],
            skills: data.skills || [],
            services: data.services || [],
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, type, sort, apiFetch]);

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Pesquisa Global</h1>
        <p className="text-sm text-[#AAB3C0] mt-1">
          Localize projetos, desenvolvedores, categorias, competências técnicas e serviços de
          consultoria.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-xl border border-white/10 bg-[#151C27]/85 p-4">
        <div className="md:col-span-2 relative">
          <Search className="h-4 w-4 text-[#AAB3C0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escreva palavras-chave, ferramentas ou nomes..."
            className="w-full rounded-lg border border-white/12 bg-[#080D16] pl-10 pr-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
          />
        </div>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          aria-label="Filtrar tipo de resultado"
          className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
        >
          <option value="all">Tudo</option>
          <option value="projects">Projetos</option>
          <option value="developers">Desenvolvedores</option>
          <option value="categories">Categorias</option>
          <option value="skills">Competências</option>
          <option value="services">Serviços</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Ordenar resultados"
          className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
        >
          <option value="relevance">Relevância</option>
          <option value="recent">Mais Recentes</option>
          <option value="popular">Mais Gostados</option>
          <option value="views">Mais Visualizados</option>
        </select>
      </div>

      {loading ? (
        <KuTivaLoader label="A pesquisar na plataforma..." />
      ) : (
        <div className="space-y-10">
          {results.projects.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-white">
                Projetos ({results.projects.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {results.projects.map((p) => (
                  <ProjectCard
                    key={p.id}
                    project={p}
                    onOpen={(s) => onNavigate(`/projetos/${s}`)}
                    onOpenAuthor={(s) => onNavigate(`/desenvolvedores/${s}`)}
                  />
                ))}
              </div>
            </section>
          )}

          {results.developers.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <User className="h-5 w-5 text-[#A3F45B]" />
                Desenvolvedores ({results.developers.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.developers.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate(`/desenvolvedores/${d.slug}`)}
                    className="text-left rounded-xl border border-white/10 bg-[#151C27]/85 p-5 hover:border-[#A3F45B]/45 transition-colors"
                  >
                    <div className="font-display font-semibold text-white">{d.name}</div>
                    <div className="text-xs text-[#A3F45B] mt-0.5">
                      {d.specialization || 'Especialista'}
                    </div>
                    <div className="text-xs text-[#AAB3C0] mt-2 truncate">
                      {d.skills.join(' · ')}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.categories.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#A3F45B]" />
                Categorias e Departamentos ({results.categories.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onNavigate(`/departamentos/${c.slug}`)}
                    className="text-left rounded-xl border border-white/10 bg-[#151C27]/85 p-5 hover:border-[#A3F45B]/45 transition-colors"
                  >
                    <div className="font-display font-semibold text-white">{c.name}</div>
                    <p className="text-xs text-[#AAB3C0] mt-1 line-clamp-2">{c.description}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.skills.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#A3F45B]" />
                Competências Identificadas ({results.skills.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {results.skills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => setQuery(skill)}
                    className="rounded-lg border border-white/12 bg-[#151C27] px-3 py-1.5 text-xs text-[#D0D7E2] hover:border-[#A3F45B] hover:text-[#A3F45B] transition-colors"
                  >
                    {skill}
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.services.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-[#A3F45B]" />
                Serviços de Consultoria ({results.services.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.services.map((srv) => (
                  <button
                    key={srv.slug}
                    type="button"
                    onClick={() => onNavigate(`/consultoria?area=${srv.departmentSlug}`)}
                    className="text-left rounded-xl border border-white/10 bg-[#151C27]/85 p-5 hover:border-[#A3F45B]/45 transition-colors"
                  >
                    <div className="font-display font-semibold text-white">{srv.title}</div>
                    <p className="text-xs text-[#AAB3C0] mt-1 line-clamp-2">{srv.description}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.projects.length === 0 &&
            results.developers.length === 0 &&
            results.categories.length === 0 &&
            results.skills.length === 0 &&
            results.services.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-[#151C27]/70 p-10 text-center text-sm text-[#AAB3C0]">
                Sem resultados para "{query}". Tente outro termo técnico.
              </div>
            )}
        </div>
      )}
    </div>
  );
};
