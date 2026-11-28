import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  Heart,
  MessageSquare,
  Search,
  Send,
  Share2,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Department, ProjectComment, ProjectSummary, ProtectedMediaItem } from '../types';
import { ProjectCard } from '../components/ProjectCard';
import { DomainArtwork } from '../components/DomainArtwork';
import { ProtectedViewer } from '../components/ProtectedViewer';
import { KuTivaLoader } from '../components/BrandMark';

interface ProjectsListProps {
  departments: Department[];
  onNavigate: (path: string) => void;
}

export const ProjectsCatalogView: React.FC<ProjectsListProps> = ({
  departments,
  onNavigate,
}) => {
  const { user, apiFetch } = useAuth();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sort, setSort] = useState('recent');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (deptFilter) params.set('department', deptFilter);
    if (statusFilter) params.set('status', statusFilter);
    params.set('sort', sort);

    apiFetch(`/api/projects?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) setProjects(data.projects || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, deptFilter, statusFilter, sort, apiFetch]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Portfólio de Projetos
          </h1>
          <p className="text-sm text-[#AAB3C0] mt-1">
            Explore projetos técnicos multidisciplinares com documentação em visualização online
            protegida.
          </p>
        </div>

        {(user?.role === 'developer' || user?.role === 'admin') && (
          <button
            type="button"
            onClick={() => onNavigate('/painel')}
            className="rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors whitespace-nowrap shrink-0"
          >
            Publicar Novo Projeto
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-white/10 bg-[#151C27]/80 p-4">
        <div className="relative">
          <Search className="h-4 w-4 text-[#AAB3C0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar título ou resumo..."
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

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por estado"
          className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
        >
          <option value="">Todos os Estados</option>
          <option value="Em Curso">Em Curso</option>
          <option value="Investigação">Investigação</option>
          <option value="Implementado">Implementado</option>
          <option value="Concluído">Concluído</option>
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Ordenar projetos"
          className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
        >
          <option value="recent">Mais Recentes</option>
          <option value="popular">Mais Gostados</option>
          <option value="views">Mais Visualizados</option>
        </select>
      </div>

      {loading ? (
        <KuTivaLoader label="A carregar projetos..." />
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#151C27]/60 p-10 text-center text-sm text-[#AAB3C0]">
          Nenhum projeto encontrado com estes critérios.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onOpen={(slug) => onNavigate(`/projetos/${slug}`)}
              onOpenAuthor={(slug) => onNavigate(`/desenvolvedores/${slug}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface ProjectDetailProps {
  slug: string;
  onNavigate: (path: string) => void;
  onToast: (msg: string) => void;
}

export const ProjectDetailView: React.FC<ProjectDetailProps> = ({
  slug,
  onNavigate,
  onToast,
}) => {
  const { user, openAuthModal, apiFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<ProjectSummary | null>(null);
  const [media, setMedia] = useState<ProtectedMediaItem[]>([]);
  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<ProjectComment | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadDetail = () => {
    setLoading(true);
    apiFetch(`/api/projects/${encodeURIComponent(slug)}`)
      .then((res) => res.json())
      .then((data) => {
        setProject(data.project || null);
        setMedia(data.media || []);
        setComments(data.comments || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDetail();
  }, [slug]);

  const handleLike = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!project) return;
    const res = await apiFetch(`/api/projects/${project.id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setProject((prev) =>
        prev
          ? { ...prev, hasLiked: data.liked, likesCount: data.likesCount }
          : prev
      );
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!project || !commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await apiFetch(`/api/projects/${project.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({
          content: commentText.trim(),
          parentId: replyTo?.id || null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => [...prev, data.comment]);
        setProject((prev) =>
          prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : prev
        );
        setCommentText('');
        setReplyTo(null);
      }
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (id: number) => {
    const res = await apiFetch(`/api/comments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== id && c.parentId !== id));
      onToast('Comentário removido.');
    }
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    const res = await apiFetch(`/api/projects/${project.id}`, { method: 'DELETE' });
    if (res.ok) {
      onToast('Projeto eliminado.');
      onNavigate('/projetos');
    }
  };

  const permanentUrl = `${window.location.origin}/projetos/${slug}`;

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(permanentUrl);
    setCopied(true);
    onToast('Link permanente copiado.');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWhatsApp = () => {
    const text = encodeURIComponent(`${project?.title} — KU TIVA: ${permanentUrl}`);
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const shareLinkedIn = () => {
    const url = encodeURIComponent(permanentUrl);
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const shareFacebook = () => {
    const url = encodeURIComponent(permanentUrl);
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  if (loading) return <KuTivaLoader label="A carregar dossiê do projeto..." />;

  if (!project) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#151C27] p-8 text-center">
        <p className="text-white mb-3">Projeto não encontrado.</p>
        <button
          type="button"
          onClick={() => onNavigate('/projetos')}
          className="text-sm text-[#A3F45B] hover:underline"
        >
          Voltar aos projetos
        </button>
      </div>
    );
  }

  const topComments = comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<number, ProjectComment[]>();
  for (const c of comments) {
    if (c.parentId) {
      const list = repliesByParent.get(c.parentId) || [];
      list.push(c);
      repliesByParent.set(c.parentId, list);
    }
  }

  const canManage =
    user && (user.role === 'admin' || user.id === project.author?.id);

  return (
    <div className="space-y-8 pb-14 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/projetos')}
          className="inline-flex items-center gap-2 text-sm text-[#AAB3C0] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar aos projetos
        </button>

        {canManage && (
          <button
            type="button"
            onClick={handleDeleteProject}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar Projeto
          </button>
        )}
      </div>

      {/* Header Card */}
      <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 overflow-hidden">
        <DomainArtwork
          theme={project.coverTheme}
          imageUrl={project.coverViewUrl}
          alt={project.title}
          className="h-64 sm:h-80 w-full"
        />

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAB3C0]">
            {project.department && (
              <button
                type="button"
                onClick={() => onNavigate(`/departamentos/${project.department!.slug}`)}
                className="text-[#A3F45B] font-medium hover:underline"
              >
                {project.department.name}
              </button>
            )}
            <span aria-hidden="true">·</span>
            <span>Estado: {project.status}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(project.publishedAt).toLocaleDateString('pt-PT')}
            </span>
            {project.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#AAB3C0]">Exemplo demonstrativo</span>
              </>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance]">
            {project.title}
          </h1>

          <p className="text-base text-[#D0D7E2] leading-relaxed">{project.description}</p>

          {/* Author & Social Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
            {project.author && (
              <button
                type="button"
                onClick={() => onNavigate(`/desenvolvedores/${project.author!.slug}`)}
                className="flex items-center gap-3 text-left hover:opacity-90"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#080D16] border border-[#A3F45B]/40 text-sm font-bold text-[#A3F45B] overflow-hidden">
                  {project.author.avatarUrl ? (
                    <img
                      src={project.author.avatarUrl}
                      alt={project.author.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    project.author.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    {project.author.name}
                  </div>
                  <div className="text-xs text-[#AAB3C0]">
                    {project.author.specialization || 'Desenvolvedor KU TIVA'}
                  </div>
                </div>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleLike}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all border ${
                  project.hasLiked
                    ? 'bg-[#A3F45B] text-[#080D16] border-[#A3F45B]'
                    : 'bg-[#080D16]/70 text-white border-white/12 hover:border-[#A3F45B]/50'
                }`}
              >
                <Heart className={`h-4 w-4 ${project.hasLiked ? 'fill-[#080D16]' : ''}`} />
                <span className="font-mono">{project.likesCount}</span>
                <span>{project.hasLiked ? 'Gostou' : 'Gostar'}</span>
              </button>

              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#080D16]/70 border border-white/12 px-3.5 py-2 text-xs text-[#AAB3C0] font-mono">
                <Eye className="h-4 w-4" />
                {project.viewsCount} visualizações
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#080D16]/70 border border-white/12 px-3.5 py-2 text-xs text-white hover:border-[#A3F45B]/50 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#A3F45B]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copiado' : 'Link'}</span>
              </button>
            </div>
          </div>

          {/* External Social Share Row */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#AAB3C0]">
            <span className="inline-flex items-center gap-1.5">
              <Share2 className="h-3.5 w-3.5 text-[#A3F45B]" />
              Partilhar:
            </span>
            <button
              type="button"
              onClick={shareWhatsApp}
              className="hover:text-[#A3F45B] underline-offset-4 hover:underline"
            >
              WhatsApp
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={shareLinkedIn}
              className="hover:text-[#A3F45B] underline-offset-4 hover:underline"
            >
              LinkedIn
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={shareFacebook}
              className="hover:text-[#A3F45B] underline-offset-4 hover:underline"
            >
              Facebook
            </button>
          </div>
        </div>
      </div>

      {/* Technical Structure */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">Objetivos</h2>
          <p className="text-sm text-[#D0D7E2] leading-relaxed whitespace-pre-line">
            {project.objectives}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">Metodologia</h2>
          <p className="text-sm text-[#D0D7E2] leading-relaxed whitespace-pre-line">
            {project.methodology}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#A3F45B]" />
            Ferramentas Utilizadas
          </h2>
          <p className="text-sm text-[#D0D7E2] leading-relaxed">
            {project.tools.length > 0 ? project.tools.join(' · ') : 'Não especificadas.'}
          </p>
          {project.collaborators.length > 0 && (
            <div className="pt-2 border-t border-white/8 text-xs text-[#AAB3C0]">
              Colaboradores: <span className="text-white">{project.collaborators.join(', ')}</span>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">Resultados</h2>
          <p className="text-sm text-[#D0D7E2] leading-relaxed whitespace-pre-line">
            {project.results}
          </p>
        </div>
      </div>

      {/* Protected Online Document & Visual Plate Viewer */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-white">
          Documentação e Pranchas Visuais (Visualização Online)
        </h2>
        <ProtectedViewer
          media={media}
          viewerLabel={user ? user.email : 'Visitante'}
        />
      </section>

      {/* Comments & Replies */}
      <section className="rounded-2xl border border-white/10 bg-[#151C27]/80 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#A3F45B]" />
            Comentários ({comments.length})
          </h2>
        </div>

        <form onSubmit={handleCommentSubmit} className="space-y-3">
          {replyTo && (
            <div className="flex items-center justify-between rounded-lg bg-[#080D16] px-3.5 py-2 text-xs text-[#AAB3C0]">
              <span>
                A responder a <strong className="text-white">{replyTo.author.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="text-[#A3F45B] hover:underline"
              >
                Cancelar
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={
                user
                  ? 'Escreva o seu comentário técnico ou questão...'
                  : 'Inicie sessão para comentar este projeto...'
              }
              onFocus={() => {
                if (!user) openAuthModal('login');
              }}
              className="flex-1 rounded-xl border border-white/12 bg-[#080D16] px-4 py-3 text-sm text-white placeholder-[#AAB3C0]/70 focus:border-[#A3F45B] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingComment}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#A3F45B] px-5 py-3 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              {submittingComment ? 'A enviar...' : 'Publicar'}
            </button>
          </div>
        </form>

        <div className="space-y-4">
          {topComments.length === 0 ? (
            <p className="text-sm text-[#AAB3C0]">
              Ainda não existem comentários. Seja o primeiro a iniciar a discussão.
            </p>
          ) : (
            topComments.map((c) => {
              const replies = repliesByParent.get(c.id) || [];
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-white/8 bg-[#080D16]/65 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-sm font-semibold text-white">
                        {c.author.name}
                      </span>
                      <span className="mx-2 text-xs text-[#AAB3C0]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-[#AAB3C0] font-mono">
                        {new Date(c.createdAt).toLocaleDateString('pt-PT')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            openAuthModal('login');
                            return;
                          }
                          setReplyTo(c);
                        }}
                        className="text-[#A3F45B] hover:underline"
                      >
                        Responder
                      </button>
                      {user && (user.role === 'admin' || user.id === c.author.id) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          className="text-red-300 hover:underline"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#D0D7E2] leading-relaxed">{c.content}</p>

                  {replies.length > 0 && (
                    <div className="mt-3 pl-4 sm:pl-6 space-y-2.5 border-t border-white/8 pt-3">
                      {replies.map((r) => (
                        <div key={r.id} className="rounded-lg bg-[#151C27]/70 p-3">
                          <div className="flex items-center justify-between gap-2 text-xs mb-1">
                            <span className="font-semibold text-white">{r.author.name}</span>
                            {user && (user.role === 'admin' || user.id === r.author.id) && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(r.id)}
                                className="text-red-300 hover:underline"
                              >
                                Remover
                              </button>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#D0D7E2]">{r.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
