import React, { useEffect, useState } from 'react';
import {
  Activity,
  Briefcase,
  Check,
  FolderPlus,
  MessageSquare,
  Settings,
  Shield,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ConsultationRequest,
  Department,
  DeveloperApplication,
  ProjectSummary,
  UserProfile,
} from '../types';
import { KuTivaLoader } from '../components/BrandMark';

interface WorkspaceProps {
  departments: Department[];
  onNavigate: (path: string) => void;
  onRefreshBootstrap: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const DeveloperWorkspaceView: React.FC<WorkspaceProps> = ({
  departments,
  onNavigate,
  onRefreshBootstrap,
  onToast,
}) => {
  const { user, apiFetch } = useAuth();
  const [myProjects, setMyProjects] = useState<ProjectSummary[]>([]);
  const [myStats, setMyStats] = useState({
    publishedProjects: 0,
    totalViews: 0,
    totalLikesReceived: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showPublish, setShowPublish] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    summary: '',
    description: '',
    departmentId: departments[0]?.id || 1,
    collaboratorsText: '',
    objectives: '',
    methodology: '',
    toolsText: '',
    results: '',
    status: 'Em Curso',
    docHeading: '1. Dossiê Técnico de Arquitetura',
    docBody: '',
    coverImage: '',
    plateImage: '',
    plateTitle: 'Prancha Visual Técnica',
  });

  const loadWorkspace = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [meRes, projRes] = await Promise.all([
        apiFetch('/api/auth/me'),
        apiFetch('/api/projects'),
      ]);
      const meData = await meRes.json();
      const projData = await projRes.json();
      if (meData.stats) setMyStats(meData.stats);
      const mine = (projData.projects || []).filter(
        (p: ProjectSummary) => p.author?.id === user.id
      );
      setMyProjects(mine);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [user]);

  if (!user || (user.role !== 'developer' && user.role !== 'admin')) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-8 text-center max-w-xl mx-auto space-y-4">
        <Shield className="h-10 w-10 text-[#A3F45B] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">
          Área Exclusiva para Desenvolvedores Aprovados
        </h1>
        <p className="text-sm text-[#AAB3C0]">
          Apenas contas com permissão de Desenvolvedor ou Administrador podem publicar e gerir
          projetos na KU TIVA.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/junte-se')}
          className="rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16]"
        >
          Candidatar-me a Desenvolvedor
        </button>
      </div>
    );
  }

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'coverImage' | 'plateImage'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('A imagem não deve ultrapassar 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          summary: form.summary,
          description: form.description || form.summary,
          departmentId: Number(form.departmentId),
          collaborators: form.collaboratorsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          objectives: form.objectives,
          methodology: form.methodology,
          tools: form.toolsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          results: form.results,
          status: form.status,
          coverImage: form.coverImage || undefined,
          plateImage: form.plateImage || undefined,
          plateTitle: form.plateTitle,
          documentPages: form.docBody.trim()
            ? [{ heading: form.docHeading || 'Documentação Online', body: form.docBody }]
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao publicar projeto.');
      setShowPublish(false);
      setForm({
        ...form,
        title: '',
        summary: '',
        description: '',
        objectives: '',
        methodology: '',
        results: '',
        docBody: '',
        coverImage: '',
        plateImage: '',
      });
      await Promise.all([loadWorkspace(), onRefreshBootstrap()]);
      onToast('Projeto publicado com visualização online protegida.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await apiFetch(`/api/projects/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await Promise.all([loadWorkspace(), onRefreshBootstrap()]);
      onToast('Projeto eliminado.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Painel do Desenvolvedor
          </h1>
          <p className="text-sm text-[#AAB3C0] mt-1">
            Gerencie os seus projetos publicados, métricas e perfil público.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate(`/desenvolvedores/${user.slug}`)}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-white hover:border-[#A3F45B]"
          >
            Ver & Editar Meu Perfil
          </button>
          <button
            type="button"
            onClick={() => setShowPublish((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a]"
          >
            <FolderPlus className="h-4 w-4" />
            {showPublish ? 'Fechar Formulário' : 'Publicar Projeto'}
          </button>
        </div>
      </div>

      {/* Personal Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#151C27]/85 p-5">
          <div className="font-mono text-2xl font-bold text-[#A3F45B]">
            {myStats.publishedProjects}
          </div>
          <div className="text-xs text-[#AAB3C0] mt-1">Projetos Publicados</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#151C27]/85 p-5">
          <div className="font-mono text-2xl font-bold text-white">
            {myStats.totalLikesReceived}
          </div>
          <div className="text-xs text-[#AAB3C0] mt-1">Gostos Recebidos</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#151C27]/85 p-5">
          <div className="font-mono text-2xl font-bold text-[#62C94B]">
            {myStats.totalViews}
          </div>
          <div className="text-xs text-[#AAB3C0] mt-1">Visualizações Totais</div>
        </div>
      </div>

      {/* Publish Form */}
      {showPublish && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-[#A3F45B]/35 bg-[#151C27] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-xl font-bold text-white">
            Publicar Novo Projeto Multidisciplinar
          </h2>
          {error && (
            <div className="rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#AAB3C0] mb-1">Título do Projeto *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Departamento *</label>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: Number(e.target.value) })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#AAB3C0] mb-1">Resumo Executivo *</label>
            <input
              type="text"
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#AAB3C0] mb-1">Descrição Detalhada</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Objetivos *</label>
              <textarea
                rows={3}
                required
                value={form.objectives}
                onChange={(e) => setForm({ ...form, objectives: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Metodologia *</label>
              <textarea
                rows={3}
                required
                value={form.methodology}
                onChange={(e) => setForm({ ...form, methodology: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#AAB3C0] mb-1">Resultados *</label>
              <textarea
                rows={2}
                required
                value={form.results}
                onChange={(e) => setForm({ ...form, results: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#AAB3C0] mb-1">
                  Ferramentas Utilizadas (vírgula)
                </label>
                <input
                  type="text"
                  value={form.toolsText}
                  onChange={(e) => setForm({ ...form, toolsText: e.target.value })}
                  placeholder="Ex: QGIS, Python, React, LoRaWAN"
                  className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#AAB3C0] mb-1">Colaboradores</label>
                  <input
                    type="text"
                    value={form.collaboratorsText}
                    onChange={(e) => setForm({ ...form, collaboratorsText: e.target.value })}
                    className="w-full rounded-xl border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAB3C0] mb-1">Estado</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
                  >
                    <option value="Em Curso">Em Curso</option>
                    <option value="Investigação">Investigação</option>
                    <option value="Implementado">Implementado</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Online Protected Document & Visual Plate */}
          <div className="rounded-xl border border-white/10 bg-[#080D16]/60 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-[#A3F45B]">
              Conteúdo para Visualizador Online Protegido (sem download)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#AAB3C0] mb-1">
                  Secção do Documento Online
                </label>
                <input
                  type="text"
                  value={form.docHeading}
                  onChange={(e) => setForm({ ...form, docHeading: e.target.value })}
                  className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white mb-2"
                />
                <textarea
                  rows={3}
                  value={form.docBody}
                  onChange={(e) => setForm({ ...form, docBody: e.target.value })}
                  placeholder="Escreva o conteúdo técnico que será apresentado no visualizador protegido..."
                  className="w-full rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-[#AAB3C0] mb-1">
                    Capa Personalizada (máx. 2MB, protegida)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'coverImage')}
                    className="block w-full text-xs text-[#AAB3C0] file:mr-3 file:rounded-lg file:border-0 file:bg-[#151C27] file:px-3 file:py-1.5 file:text-xs file:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#AAB3C0] mb-1">
                    Prancha / Diagrama Visual (máx. 2MB, visualização temporária)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, 'plateImage')}
                    className="block w-full text-xs text-[#AAB3C0] file:mr-3 file:rounded-lg file:border-0 file:bg-[#151C27] file:px-3 file:py-1.5 file:text-xs file:text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#A3F45B] px-6 py-3 text-sm font-semibold text-[#080D16] disabled:opacity-60"
          >
            {submitting ? 'A publicar...' : 'Publicar Projeto'}
          </button>
        </form>
      )}

      {/* My Projects List */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Os Meus Projetos</h2>
        {loading ? (
          <KuTivaLoader label="A carregar os seus projetos..." />
        ) : myProjects.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#151C27]/70 p-8 text-center text-sm text-[#AAB3C0]">
            Ainda não publicou projetos com a sua conta. Clique em "Publicar Projeto" para criar o
            primeiro.
          </div>
        ) : (
          <div className="space-y-3">
            {myProjects.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#151C27]/85 p-4"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/projetos/${p.slug}`)}
                    className="font-display font-semibold text-white hover:text-[#A3F45B] text-left"
                  >
                    {p.title}
                  </button>
                  <div className="text-xs text-[#AAB3C0] font-mono mt-1">
                    {p.department?.shortName} · {p.status} · {p.likesCount} gostos · {p.viewsCount}{' '}
                    visualizações
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/projetos/${p.slug}`)}
                    className="rounded-lg border border-white/12 px-3 py-1.5 text-xs text-white hover:border-[#A3F45B]"
                  >
                    Abrir
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

interface AdminDashboardProps {
  departments: Department[];
  onNavigate: (path: string) => void;
  onRefreshBootstrap: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardProps> = ({
  departments,
  onNavigate,
  onRefreshBootstrap,
  onToast,
}) => {
  const { user, apiFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<
    'overview' | 'applications' | 'consultations' | 'users' | 'comments' | 'settings'
  >('overview');
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    activeDevelopers: 0,
    publishedProjects: 0,
    totalLikes: 0,
    totalComments: 0,
    totalViews: 0,
    pendingApplications: 0,
    consultationRequests: 0,
  });
  const [activity, setActivity] = useState<
    { id: number; actorName: string; action: string; target: string; createdAt: string }[]
  >([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [apps, setApps] = useState<DeveloperApplication[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRequest[]>([]);
  const [commentsList, setCommentsList] = useState<
    { id: number; content: string; authorName: string; projectId: number; createdAt: string }[]
  >([]);
  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  // Interview / test inputs per application
  const [appNotes, setAppNotes] = useState<Record<number, { interview: string; task: string; notes: string }>>({});

  const loadAdmin = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/admin/overview');
      if (!res.ok) return;
      const data = await res.json();
      setMetrics(data.metrics);
      setActivity(data.recentActivity || []);
      setUsersList(data.users || []);
      setApps(data.applications || []);
      setConsultations(data.consultations || []);
      setCommentsList(data.comments || []);
      setSettingsForm(data.settings || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAdmin();
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-8 text-center max-w-xl mx-auto space-y-3">
        <Shield className="h-10 w-10 text-[#A3F45B] mx-auto" />
        <h1 className="font-display text-2xl font-bold text-white">Acesso Administrativo</h1>
        <p className="text-sm text-[#AAB3C0]">
          Esta área é reservada exclusivamente a administradores da KU TIVA.
        </p>
      </div>
    );
  }

  if (loading) return <KuTivaLoader label="A carregar painel administrativo..." />;

  const handleRoleChange = async (userId: number, role: string) => {
    const res = await apiFetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok) {
      await Promise.all([loadAdmin(), onRefreshBootstrap()]);
      onToast('Permissões atualizadas.');
    }
  };

  const handleAppAction = async (
    appId: number,
    status: 'interview' | 'practical_test' | 'approved' | 'rejected'
  ) => {
    const extra = appNotes[appId] || { interview: '', task: '', notes: '' };
    const res = await apiFetch(`/api/admin/applications/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        interviewDate: extra.interview || undefined,
        practicalTestTask: extra.task || undefined,
        adminNotes: extra.notes || undefined,
      }),
    });
    if (res.ok) {
      await Promise.all([loadAdmin(), onRefreshBootstrap()]);
      onToast('Estado da candidatura atualizado.');
    }
  };

  const handleConsultationStatus = async (id: number, status: string) => {
    const res = await apiFetch(`/api/admin/consultations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadAdmin();
      onToast('Pedido de consultoria atualizado.');
    }
  };

  const handleDeleteComment = async (id: number) => {
    const res = await apiFetch(`/api/comments/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadAdmin();
      onToast('Comentário eliminado.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      await onRefreshBootstrap();
      onToast('Configurações gerais guardadas.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Painel Administrativo KU TIVA
          </h1>
          <p className="text-sm text-[#AAB3C0] mt-1">
            Monitorização integral, aprovação de desenvolvedores, gestão de categorias e
            consultorias.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/departamentos')}
          className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-white hover:border-[#A3F45B]"
        >
          Gerir Categorias ({departments.length})
        </button>
      </div>

      {/* 8 Real KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Utilizadores', val: metrics.totalUsers },
          { label: 'Desenvolvedores Ativos', val: metrics.activeDevelopers },
          { label: 'Projetos Publicados', val: metrics.publishedProjects },
          { label: 'Visualizações', val: metrics.totalViews },
          { label: 'Gostos', val: metrics.totalLikes },
          { label: 'Comentários', val: metrics.totalComments },
          { label: 'Candidaturas Pendentes', val: metrics.pendingApplications },
          { label: 'Pedidos Consultoria', val: metrics.consultationRequests },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-white/10 bg-[#151C27]/85 p-4"
          >
            <div className="font-mono text-2xl font-bold text-[#A3F45B]">{kpi.val}</div>
            <div className="text-xs text-[#AAB3C0] mt-1">{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl border border-white/10 bg-[#151C27]">
        {(
          [
            { id: 'overview', label: 'Atividade Recente', icon: Activity },
            { id: 'applications', label: `Candidaturas (${apps.length})`, icon: UserCheck },
            { id: 'consultations', label: `Consultorias (${consultations.length})`, icon: Briefcase },
            { id: 'users', label: `Utilizadores (${usersList.length})`, icon: Users },
            { id: 'comments', label: `Comentários (${commentsList.length})`, icon: MessageSquare },
            { id: 'settings', label: 'Configurações', icon: Settings },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-[#A3F45B] text-[#080D16]'
                  : 'text-[#AAB3C0] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Atividade Recente</h2>
          {activity.length === 0 ? (
            <p className="text-sm text-[#AAB3C0]">Sem atividade registada ainda.</p>
          ) : (
            <div className="divide-y divide-white/8">
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <span className="font-semibold text-white">{item.actorName}</span>{' '}
                    <span className="text-[#AAB3C0]">{item.action}</span>{' '}
                    <span className="text-[#A3F45B]">{item.target}</span>
                  </div>
                  <span className="text-xs font-mono text-[#AAB3C0]">
                    {new Date(item.createdAt).toLocaleString('pt-PT')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'applications' && (
        <div className="space-y-4">
          {apps.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#151C27]/70 p-8 text-center text-sm text-[#AAB3C0]">
              Nenhuma candidatura submetida até ao momento.
            </div>
          ) : (
            apps.map((app) => {
              const draft = appNotes[app.id] || {
                interview: app.interviewDate || '',
                task: app.practicalTestTask || '',
                notes: app.adminNotes || '',
              };
              return (
                <div
                  key={app.id}
                  className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        {app.fullName}
                      </h3>
                      <p className="text-xs text-[#A3F45B]">
                        {app.specialization} · {app.location}
                      </p>
                      <p className="text-xs text-[#AAB3C0] mt-1">
                        {app.email} · {app.phone} · Formação: {app.education}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-white bg-[#080D16] border border-white/12 px-3 py-1 rounded-lg">
                      Estado: {app.status}
                    </span>
                  </div>

                  <div className="text-sm text-[#D0D7E2] space-y-1">
                    <p>
                      <strong className="text-white">Experiência:</strong> {app.experience}
                    </p>
                    <p>
                      <strong className="text-white">Motivação:</strong> {app.motivation}
                    </p>
                    {app.portfolioUrl && (
                      <p>
                        <strong className="text-white">Portfólio:</strong>{' '}
                        <a
                          href={app.portfolioUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#A3F45B] underline"
                        >
                          {app.portfolioUrl}
                        </a>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/10">
                    <input
                      type="text"
                      placeholder="Data/Link Entrevista"
                      value={draft.interview}
                      onChange={(e) =>
                        setAppNotes({
                          ...appNotes,
                          [app.id]: { ...draft, interview: e.target.value },
                        })
                      }
                      className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Enunciado Teste Prático"
                      value={draft.task}
                      onChange={(e) =>
                        setAppNotes({
                          ...appNotes,
                          [app.id]: { ...draft, task: e.target.value },
                        })
                      }
                      className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      placeholder="Notas Administrativas"
                      value={draft.notes}
                      onChange={(e) =>
                        setAppNotes({
                          ...appNotes,
                          [app.id]: { ...draft, notes: e.target.value },
                        })
                      }
                      className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-2 text-xs text-white"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleAppAction(app.id, 'interview')}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-[#A3F45B]"
                    >
                      Agendar Entrevista
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAppAction(app.id, 'practical_test')}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white hover:border-[#A3F45B]"
                    >
                      Enviar Teste Prático
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAppAction(app.id, 'approved')}
                      className="rounded-lg bg-[#A3F45B] px-3.5 py-1.5 text-xs font-semibold text-[#080D16]"
                    >
                      Aprovar Desenvolvedor
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAppAction(app.id, 'rejected')}
                      className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-xs text-red-200"
                    >
                      Recusar
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'consultations' && (
        <div className="space-y-4">
          {consultations.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#151C27]/70 p-8 text-center text-sm text-[#AAB3C0]">
              Nenhum pedido de consultoria recebido ainda.
            </div>
          ) : (
            consultations.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {c.clientName} {c.organization ? `(${c.organization})` : ''}
                    </h3>
                    <p className="text-xs text-[#A3F45B]">
                      Área: {c.departmentSlug} · Contacto: {c.contact}
                    </p>
                    <p className="text-xs text-[#AAB3C0] mt-0.5">
                      Prazo: {c.deadline} · Orçamento: {c.budget || 'Não especificado'}
                    </p>
                  </div>
                  <select
                    value={c.status}
                    onChange={(e) => handleConsultationStatus(c.id, e.target.value)}
                    className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="new">Novo</option>
                    <option value="in_review">Em Análise</option>
                    <option value="proposal_sent">Proposta Enviada</option>
                    <option value="completed">Concluído</option>
                  </select>
                </div>
                <p className="text-sm text-[#D0D7E2]">{c.description}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-[#AAB3C0]">
              <tr>
                <th className="px-5 py-3.5">Nome</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Tipo</th>
                <th className="px-5 py-3.5">Permissão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {usersList.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-medium text-white">{u.name}</td>
                  <td className="px-5 py-3 text-xs text-[#AAB3C0]">{u.email}</td>
                  <td className="px-5 py-3 text-xs text-[#AAB3C0]">
                    {u.isDemo ? 'Exemplo' : 'Conta Real'}
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={u.role}
                      disabled={u.id === user.id}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="rounded-lg border border-white/12 bg-[#080D16] px-3 py-1.5 text-xs text-white disabled:opacity-60"
                    >
                      <option value="visitor">Visitante</option>
                      <option value="developer">Desenvolvedor</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'comments' && (
        <div className="space-y-3">
          {commentsList.length === 0 ? (
            <p className="text-sm text-[#AAB3C0]">Sem comentários registados.</p>
          ) : (
            commentsList.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#151C27]/85 p-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#A3F45B] font-medium">
                    {c.authorName} · Projeto #{c.projectId}
                  </div>
                  <p className="text-sm text-[#D0D7E2] mt-1">{c.content}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteComment(c.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-200 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-display text-lg font-bold text-white">
            Configurações Gerais da Plataforma
          </h2>
          {[
            { key: 'agency_name', label: 'Nome da Agência' },
            { key: 'agency_slogan', label: 'Slogan Principal' },
            { key: 'headquarters', label: 'Sede / Localização' },
            { key: 'contact_email', label: 'Email Institucional' },
            { key: 'contact_phone', label: 'Telefone Institucional' },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-xs text-[#AAB3C0] mb-1">{field.label}</label>
              <input
                type="text"
                value={settingsForm[field.key] || ''}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, [field.key]: e.target.value })
                }
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
          ))}
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-5 py-2.5 text-sm font-semibold text-[#080D16]"
          >
            <Check className="h-4 w-4" />
            Guardar Configurações
          </button>
        </form>
      )}
    </div>
  );
};
