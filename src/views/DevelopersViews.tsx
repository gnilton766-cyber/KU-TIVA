import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Check,
  Edit3,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Department, DeveloperCardData, ProjectSummary, UserProfile } from '../types';
import { ProjectCard } from '../components/ProjectCard';
import { KuTivaLoader } from '../components/BrandMark';

interface DevelopersDirectoryProps {
  departments: Department[];
  onNavigate: (path: string) => void;
}

export const DevelopersDirectoryView: React.FC<DevelopersDirectoryProps> = ({
  departments,
  onNavigate,
}) => {
  const { apiFetch } = useAuth();
  const [developers, setDevelopers] = useState<DeveloperCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch('/api/developers')
      .then((res) => res.json())
      .then((data) => {
        if (active) setDevelopers(data.developers || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const filtered = developers.filter((d) => {
    const matchesDept = !deptFilter || d.departmentSlug === deptFilter;
    const matchesQ =
      !q.trim() ||
      d.name.toLowerCase().includes(q.toLowerCase()) ||
      (d.specialization?.toLowerCase().includes(q.toLowerCase()) ?? false) ||
      d.skills.some((s) => s.toLowerCase().includes(q.toLowerCase()));
    return matchesDept && matchesQ;
  });

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Desenvolvedores & Especialistas
          </h1>
          <p className="text-sm text-[#AAB3C0] mt-1">
            Perfis profissionais multidisciplinares com competências, formação e projetos
            publicados.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/junte-se')}
          className="rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors whitespace-nowrap shrink-0"
        >
          Junte-se à KU TIVA
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#151C27]/80 p-4">
        <div className="relative">
          <Search className="h-4 w-4 text-[#AAB3C0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar por nome, especialização ou competência..."
            className="w-full rounded-lg border border-white/12 bg-[#080D16] pl-9 pr-3 py-2 text-sm text-white placeholder-[#AAB3C0]/70 focus:border-[#A3F45B] focus:outline-none"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filtrar por departamento"
          className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
        >
          <option value="">Todos os Departamentos</option>
          {departments.map((d) => (
            <option key={d.id} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <KuTivaLoader label="A carregar diretório de especialistas..." />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#151C27]/60 p-10 text-center text-sm text-[#AAB3C0]">
          Nenhum especialista encontrado com estes filtros.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((dev) => (
            <button
              key={dev.id}
              type="button"
              onClick={() => onNavigate(`/desenvolvedores/${dev.slug}`)}
              className="group text-left rounded-xl border border-white/10 bg-[#151C27]/85 p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#A3F45B]/45 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3.5 mb-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#080D16] border border-[#A3F45B]/40 text-lg font-bold text-[#A3F45B] shrink-0 overflow-hidden">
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
                    <h2 className="font-display text-base font-bold text-white group-hover:text-[#A3F45B] transition-colors truncate">
                      {dev.name}
                    </h2>
                    <p className="text-xs text-[#62C94B] truncate">
                      {dev.specialization || 'Especialista KU TIVA'}
                    </p>
                    <p className="text-xs text-[#AAB3C0] mt-0.5">
                      {dev.location || 'Moçambique'}
                      {dev.isDemo ? ' · Exemplo' : ''}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#D0D7E2] line-clamp-2 leading-relaxed mb-3">
                  {dev.bio || 'Membro da equipa multidisciplinar KU TIVA.'}
                </p>

                {dev.skills.length > 0 && (
                  <p className="text-xs text-[#AAB3C0] truncate">
                    {dev.skills.slice(0, 4).join(' · ')}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-3.5 border-t border-white/8 flex items-center justify-between text-xs text-[#AAB3C0] font-mono">
                <span>{dev.projectsCount ?? 0} projetos</span>
                <span>{dev.totalViews ?? 0} visualizações</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface DeveloperProfileViewProps {
  slug: string;
  departments: Department[];
  onNavigate: (path: string) => void;
  onToast: (msg: string) => void;
}

export const DeveloperProfileView: React.FC<DeveloperProfileViewProps> = ({
  slug,
  departments,
  onNavigate,
  onToast,
}) => {
  const { user, apiFetch, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [developer, setDeveloper] = useState<UserProfile | null>(null);
  const [published, setPublished] = useState<ProjectSummary[]>([]);
  const [collaborations, setCollaborations] = useState<ProjectSummary[]>([]);
  const [stats, setStats] = useState({
    publishedCount: 0,
    collaborationsCount: 0,
    totalViews: 0,
    totalLikes: 0,
  });
  const [editing, setEditing] = useState(false);

  // Edit form state
  const [form, setForm] = useState({
    name: '',
    bio: '',
    specialization: '',
    departmentSlug: '',
    skillsText: '',
    education: '',
    experience: '',
    location: '',
    phone: '',
    website: '',
    linkedin: '',
    github: '',
  });
  const [saving, setSaving] = useState(false);

  const loadProfile = () => {
    setLoading(true);
    apiFetch(`/api/developers/${encodeURIComponent(slug)}`)
      .then((res) => res.json())
      .then((data) => {
        const dev = data.developer || null;
        setDeveloper(dev);
        setPublished(data.publishedProjects || []);
        setCollaborations(data.collaborations || []);
        if (data.stats) setStats(data.stats);
        if (dev) {
          setForm({
            name: dev.name || '',
            bio: dev.bio || '',
            specialization: dev.specialization || '',
            departmentSlug: dev.departmentSlug || '',
            skillsText: (dev.skills || []).join(', '),
            education: dev.education || '',
            experience: dev.experience || '',
            location: dev.location || '',
            phone: dev.phone || '',
            website: dev.website || '',
            linkedin: dev.linkedin || '',
            github: dev.github || '',
          });
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProfile();
  }, [slug]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: form.name,
          bio: form.bio,
          specialization: form.specialization,
          departmentSlug: form.departmentSlug,
          skills: form.skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          education: form.education,
          experience: form.experience,
          location: form.location,
          phone: form.phone,
          website: form.website,
          linkedin: form.linkedin,
          github: form.github,
        }),
      });
      if (res.ok) {
        await refreshProfile();
        loadProfile();
        setEditing(false);
        onToast('Perfil atualizado com sucesso.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <KuTivaLoader label="A carregar perfil profissional..." />;

  if (!developer) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#151C27] p-8 text-center">
        <p className="text-white mb-3">Perfil de desenvolvedor não encontrado.</p>
        <button
          type="button"
          onClick={() => onNavigate('/desenvolvedores')}
          className="text-sm text-[#A3F45B] hover:underline"
        >
          Voltar ao diretório
        </button>
      </div>
    );
  }

  const isOwner = user && user.id === developer.id;

  return (
    <div className="space-y-8 pb-12 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/desenvolvedores')}
          className="inline-flex items-center gap-2 text-sm text-[#AAB3C0] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar aos desenvolvedores
        </button>

        {isOwner && (
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#A3F45B]/45 bg-[#151C27] px-4 py-2 text-xs font-semibold text-[#A3F45B] hover:bg-[#A3F45B] hover:text-[#080D16] transition-colors"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editing ? 'Fechar Edição' : 'Editar Meu Perfil'}
          </button>
        )}
      </div>

      {/* Inline Profile Editor */}
      {editing && isOwner && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[#A3F45B]/35 bg-[#151C27] p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">
            Atualizar Informações Profissionais
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Nome Completo</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Especialização</label>
              <input
                type="text"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Departamento Principal</label>
              <select
                value={form.departmentSlug}
                onChange={(e) => setForm({ ...form, departmentSlug: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              >
                <option value="">Selecionar departamento</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Localização</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#AAB3C0] mb-1">Biografia</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">
                Competências (separadas por vírgula)
              </label>
              <input
                type="text"
                value={form.skillsText}
                onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Formação Académica</label>
              <input
                type="text"
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
                className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#AAB3C0] mb-1">Experiência Profissional</label>
            <textarea
              rows={2}
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Telefone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Website (https://...)"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
            <input
              type="text"
              placeholder="LinkedIn URL"
              value={form.linkedin}
              onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
              className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
            <input
              type="text"
              placeholder="GitHub URL"
              value={form.github}
              onChange={(e) => setForm({ ...form, github: e.target.value })}
              className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16]"
          >
            <Check className="h-4 w-4" />
            {saving ? 'A guardar...' : 'Guardar Alterações'}
          </button>
        </form>
      )}

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 sm:p-8">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div className="flex items-start sm:items-center gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#080D16] border border-[#A3F45B]/45 text-2xl font-bold text-[#A3F45B] shrink-0 overflow-hidden">
              {developer.avatarUrl ? (
                <img
                  src={developer.avatarUrl}
                  alt={developer.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                developer.name.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div className="text-xs text-[#AAB3C0] mb-1">
                <span>Endereço público: /desenvolvedores/{developer.slug}</span>
                {developer.isDemo && <span> · Exemplo demonstrativo</span>}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {developer.name}
              </h1>
              <p className="text-sm font-medium text-[#A3F45B] mt-1">
                {developer.specialization || 'Membro KU TIVA'}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#AAB3C0] mt-2">
                {developer.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {developer.location}
                  </span>
                )}
                {developer.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" />
                    {developer.email}
                  </span>
                )}
                {developer.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {developer.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full md:w-auto">
            <div className="rounded-xl bg-[#080D16]/75 border border-white/8 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-[#A3F45B]">
                {stats.publishedCount}
              </div>
              <div className="text-[11px] text-[#AAB3C0]">Publicados</div>
            </div>
            <div className="rounded-xl bg-[#080D16]/75 border border-white/8 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-white">
                {stats.collaborationsCount}
              </div>
              <div className="text-[11px] text-[#AAB3C0]">Colaborações</div>
            </div>
            <div className="rounded-xl bg-[#080D16]/75 border border-white/8 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-white">
                {stats.totalLikes}
              </div>
              <div className="text-[11px] text-[#AAB3C0]">Gostos</div>
            </div>
            <div className="rounded-xl bg-[#080D16]/75 border border-white/8 px-4 py-3 text-center">
              <div className="font-mono text-lg font-bold text-[#62C94B]">
                {stats.totalViews}
              </div>
              <div className="text-[11px] text-[#AAB3C0]">Visualizações</div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div>
              <h2 className="text-xs font-semibold text-[#A3F45B] mb-1.5">Biografia</h2>
              <p className="text-sm text-[#D0D7E2] leading-relaxed">
                {developer.bio || 'Sem biografia registada.'}
              </p>
            </div>
            {developer.experience && (
              <div>
                <h2 className="text-xs font-semibold text-[#A3F45B] mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5" />
                  Experiência
                </h2>
                <p className="text-sm text-[#D0D7E2] leading-relaxed">
                  {developer.experience}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            {developer.education && (
              <div>
                <h2 className="text-xs font-semibold text-[#A3F45B] mb-1.5 flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Formação
                </h2>
                <p className="text-sm text-[#D0D7E2]">{developer.education}</p>
              </div>
            )}

            {developer.skills.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold text-[#A3F45B] mb-1.5">Competências</h2>
                <p className="text-sm text-[#D0D7E2] leading-relaxed">
                  {developer.skills.join(' · ')}
                </p>
              </div>
            )}

            {(developer.website || developer.linkedin || developer.github) && (
              <div>
                <h2 className="text-xs font-semibold text-[#A3F45B] mb-1.5 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  Ligações Profissionais
                </h2>
                <div className="flex flex-wrap gap-3 text-xs">
                  {developer.website && (
                    <a
                      href={developer.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white hover:text-[#A3F45B] underline"
                    >
                      Website
                    </a>
                  )}
                  {developer.linkedin && (
                    <a
                      href={developer.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white hover:text-[#A3F45B] underline"
                    >
                      LinkedIn
                    </a>
                  )}
                  {developer.github && (
                    <a
                      href={developer.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white hover:text-[#A3F45B] underline"
                    >
                      GitHub
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Published Projects */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">
          Projetos Publicados ({published.length})
        </h2>
        {published.length === 0 ? (
          <p className="text-sm text-[#AAB3C0]">Ainda sem projetos publicados.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {published.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onOpen={(s) => onNavigate(`/projetos/${s}`)}
              />
            ))}
          </div>
        )}
      </section>

      {collaborations.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white">
            Colaborações ({collaborations.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {collaborations.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onOpen={(s) => onNavigate(`/projetos/${s}`)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
