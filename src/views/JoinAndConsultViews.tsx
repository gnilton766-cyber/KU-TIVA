import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Compass,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Department, DeveloperApplication } from '../types';

interface JoinApplicationViewProps {
  departments: Department[];
  onToast: (msg: string) => void;
}

export const JoinApplicationView: React.FC<JoinApplicationViewProps> = ({
  departments,
  onToast,
}) => {
  const { user, apiFetch, openAuthModal } = useAuth();
  const [myApps, setMyApps] = useState<DeveloperApplication[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    location: '',
    specialization: '',
    education: '',
    skills: '',
    experience: '',
    portfolioUrl: '',
    motivation: '',
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        email: prev.email || user.email || '',
        location: prev.location || user.location || 'Maputo, Moçambique',
      }));
      apiFetch('/api/applications/mine')
        .then((r) => (r.ok ? r.json() : { applications: [] }))
        .then((d) => setMyApps(d.applications || []));
    }
  }, [user, apiFetch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao submeter candidatura.');
      setSubmitted(true);
      onToast('Candidatura enviada para avaliação administrativa.');
      if (user) {
        setMyApps((prev) => [data.application, ...prev]);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const STATUS_LABEL: Record<string, string> = {
    pending: 'Aguardando Análise Administrativa',
    interview: 'Entrevista Agendada',
    practical_test: 'Teste Prático Atribuído',
    approved: 'Aprovada (Acesso de Desenvolvedor Ativo)',
    rejected: 'Não Aprovada Nesta Fase',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white">
          Junte-se à <span className="text-[#A3F45B]">KU TIVA</span>
        </h1>
        <p className="text-sm sm:text-base text-[#AAB3C0] leading-relaxed">
          Candidate-se para integrar a rede de desenvolvedores e especialistas da KU TIVA. Todas
          as candidaturas passam por análise administrativa, entrevista e eventual teste prático
          antes da atribuição de permissões de publicação.
        </p>
      </div>

      {!user && (
        <div className="rounded-xl border border-[#A3F45B]/25 bg-[#151C27]/90 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-[#D0D7E2]">
            Recomendamos iniciar sessão com a sua conta para acompanhar o estado da candidatura,
            entrevista e teste prático diretamente nesta página.
          </div>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="rounded-xl bg-[#A3F45B] px-4 py-2 text-xs font-semibold text-[#080D16] whitespace-nowrap shrink-0"
          >
            Entrar / Criar Conta
          </button>
        </div>
      )}

      {myApps.length > 0 && (
        <div className="rounded-2xl border border-white/12 bg-[#151C27]/85 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#A3F45B]" />
            Estado da Sua Candidatura
          </h2>
          {myApps.map((app) => (
            <div
              key={app.id}
              className="rounded-xl border border-white/10 bg-[#080D16]/75 p-4 space-y-2 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-white">{app.specialization}</span>
                <span className="text-xs font-medium text-[#A3F45B]">
                  {STATUS_LABEL[app.status] || app.status}
                </span>
              </div>
              {app.interviewDate && (
                <p className="text-xs text-[#D0D7E2]">
                  Entrevista marcada: <strong className="text-white">{app.interviewDate}</strong>
                </p>
              )}
              {app.practicalTestTask && (
                <p className="text-xs text-[#D0D7E2]">
                  Teste prático: <span className="text-white">{app.practicalTestTask}</span>
                </p>
              )}
              {app.adminNotes && (
                <p className="text-xs text-[#AAB3C0]">Nota administrativa: {app.adminNotes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {submitted ? (
        <div className="rounded-2xl border border-[#A3F45B]/35 bg-[#151C27] p-8 text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-[#A3F45B] mx-auto" />
          <h2 className="font-display text-xl font-bold text-white">
            Candidatura Submetida com Sucesso
          </h2>
          <p className="text-sm text-[#AAB3C0] max-w-lg mx-auto">
            A administração da KU TIVA irá rever o seu perfil, formação e portfólio. Poderá
            agendar uma entrevista ou teste prático antes da aprovação final.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm text-white hover:border-[#A3F45B]"
          >
            Submeter Outra Candidatura
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 sm:p-8 space-y-5"
        >
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Telefone / WhatsApp *
              </label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+258 84 ..."
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Localização (Cidade / Província) *
              </label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Ex: Maputo, Moçambique"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Área de Especialização *
              </label>
              <input
                type="text"
                required
                list="dept-options"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                placeholder="Selecione ou escreva a sua área"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
              <datalist id="dept-options">
                {departments.map((d) => (
                  <option key={d.id} value={d.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Formação Académica / Técnica *
              </label>
              <input
                type="text"
                required
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
                placeholder="Ex: Licenciatura em Engenharia Informática"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Competências (separadas por vírgula) *
              </label>
              <input
                type="text"
                required
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="Ex: QGIS, Python, Agronomia, AutoCAD"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Link de Portfólio / LinkedIn / GitHub
              </label>
              <input
                type="url"
                value={form.portfolioUrl}
                onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
              Experiência Profissional e Projetos Relevantes *
            </label>
            <textarea
              rows={3}
              required
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
              Motivação para Integrar a KU TIVA *
            </label>
            <textarea
              rows={3}
              required
              value={form.motivation}
              onChange={(e) => setForm({ ...form, motivation: e.target.value })}
              className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-6 py-3 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'A submeter...' : 'Enviar Candidatura'}
          </button>
        </form>
      )}
    </div>
  );
};

interface ConsultoriaViewProps {
  departments: Department[];
  initialArea?: string;
  onToast: (msg: string) => void;
  onOpenQuickConsult?: () => void;
}

export const ConsultoriaView: React.FC<ConsultoriaViewProps> = ({
  departments,
  initialArea = '',
  onToast,
  onOpenQuickConsult,
}) => {
  const { user, apiFetch } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    clientName: user?.name || '',
    organization: '',
    contact: user?.email || '',
    departmentSlug: initialArea || departments[0]?.slug || 'tecnologia-programacao',
    description: '',
    budget: '',
    deadline: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch('/api/consultations', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao enviar pedido.');
      setSubmitted(true);
      onToast('Pedido de consultoria enviado à administração.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#A3F45B]">
            <Briefcase className="h-4 w-4" />
            <span>Serviços Multidisciplinares KU TIVA</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white">
            Solicitação de Projeto ou Consultoria
          </h1>
          <p className="text-sm sm:text-base text-[#AAB3C0] leading-relaxed">
            Empresas, instituições públicas, ONGs e particulares podem solicitar estudos técnicos,
            desenvolvimento tecnológico, projetos de engenharia, análises SIG ou consultoria
            estratégica.
          </p>
        </div>
        {onOpenQuickConsult && (
          <button
            type="button"
            onClick={onOpenQuickConsult}
            className="rounded-xl border border-[#A3F45B]/45 bg-[#151C27] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#A3F45B] hover:bg-[#A3F45B] hover:text-[#080D16] transition-colors whitespace-nowrap shrink-0"
          >
            Tirar Dúvidas com IA
          </button>
        )}
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-[#A3F45B]/35 bg-[#151C27] p-8 text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-[#A3F45B] mx-auto" />
          <h2 className="font-display text-xl font-bold text-white">
            Pedido Registado com Sucesso
          </h2>
          <p className="text-sm text-[#AAB3C0] max-w-lg mx-auto">
            A sua solicitação foi encaminhada para a coordenação administrativa da KU TIVA, que
            irá alocar os especialistas adequados e entrar em contacto.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setForm((prev) => ({ ...prev, description: '', budget: '', deadline: '' }));
            }}
            className="mt-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm text-white hover:border-[#A3F45B]"
          >
            Novo Pedido de Consultoria
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-6 sm:p-8 space-y-5"
        >
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Nome do Solicitante *
              </label>
              <input
                type="text"
                required
                value={form.clientName}
                onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Organização / Empresa / Instituição
              </label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                placeholder="Opcional para particulares"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Contacto (Email ou Telefone) *
              </label>
              <input
                type="text"
                required
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                placeholder="email@empresa.mz ou +258..."
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Área Pretendida *
              </label>
              <select
                value={form.departmentSlug}
                onChange={(e) => setForm({ ...form, departmentSlug: e.target.value })}
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Orçamento Estimado (Opcional)
              </label>
              <input
                type="text"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="Ex: 250.000 MZN ou A definir"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
                Prazo Pretendido *
              </label>
              <input
                type="text"
                required
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                placeholder="Ex: 60 dias / Q2 2027"
                className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#AAB3C0] mb-1.5">
              Descrição da Necessidade / Escopo Técnico *
            </label>
            <textarea
              rows={5}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Descreva os objetivos, localização do projeto, entregáveis esperados e contexto..."
              className="w-full rounded-xl border border-white/12 bg-[#080D16] px-4 py-2.5 text-sm text-white focus:border-[#A3F45B] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#A3F45B] px-6 py-3 text-sm font-semibold text-[#080D16] hover:bg-[#b5f87a] transition-colors disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'A enviar...' : 'Enviar Pedido de Consultoria'}
          </button>
        </form>
      )}
    </div>
  );
};

export const AboutView: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="rounded-2xl border border-white/10 bg-[#151C27]/85 p-8 space-y-5">
        <p className="text-xs font-medium text-[#A3F45B]">Sobre a Agência</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          KU TIVA — Ideias que se encontram. Competências que se unem.
        </h1>
        <p className="text-base text-[#D0D7E2] leading-relaxed">
          A KU TIVA é uma agência multidisciplinar moçambicana concebida para aproximar ciência,
          tecnologia, engenharia, agricultura, meio ambiente e consultoria estratégica numa única
          plataforma colaborativa.
        </p>
        <p className="text-sm text-[#AAB3C0] leading-relaxed">
          O nosso modelo combina a visibilidade profissional de perfis técnicos verificados, a
          apresentação visual rigorosa de projetos com proteção de documentos online e um canal
          direto de consultoria para empresas, instituições públicas e iniciativas de impacto em
          Moçambique e além-fronteiras.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-2">
          <Compass className="h-6 w-6 text-[#A3F45B]" />
          <h2 className="font-display text-lg font-semibold text-white">Missão</h2>
          <p className="text-sm text-[#AAB3C0] leading-relaxed">
            Unir talentos multidisciplinares moçambicanos para conceber projetos sustentáveis,
            tecnologicamente robustos e orientados para resultados concretos.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-2">
          <ShieldCheck className="h-6 w-6 text-[#62C94B]" />
          <h2 className="font-display text-lg font-semibold text-white">Rigor e Proteção</h2>
          <p className="text-sm text-[#AAB3C0] leading-relaxed">
            Controlo de acesso por papéis no servidor, curadoria administrativa de especialistas e
            visualização online protegida de documentação técnica.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#151C27]/80 p-6 space-y-2">
          <Users className="h-6 w-6 text-[#A3F45B]" />
          <h2 className="font-display text-lg font-semibold text-white">Colaboração</h2>
          <p className="text-sm text-[#AAB3C0] leading-relaxed">
            Equipas que cruzam agronomia, SIG, programação, engenharia civil e investigação para
            soluções completas.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/projetos')}
          className="rounded-xl bg-[#A3F45B] px-5 py-3 text-sm font-semibold text-[#080D16]"
        >
          Explorar Projetos
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/junte-se')}
          className="rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-white hover:border-[#A3F45B]"
        >
          Candidatar-me como Desenvolvedor
        </button>
      </div>
    </div>
  );
};

export const ContactView: React.FC<{
  settings: Record<string, string>;
  onNavigate: (path: string) => void;
}> = ({ settings, onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">Contactos Institucionais</h1>
        <p className="text-sm text-[#AAB3C0] mt-1">
          Fale com a equipa da KU TIVA para parcerias, imprensa ou pedidos de consultoria.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-xl border border-white/10 bg-[#151C27]/85 p-6 space-y-2">
          <MapPin className="h-5 w-5 text-[#A3F45B]" />
          <h2 className="font-display text-base font-semibold text-white">Sede</h2>
          <p className="text-sm text-[#AAB3C0]">
            {settings.headquarters || 'Maputo, Moçambique'}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#151C27]/85 p-6 space-y-2">
          <Mail className="h-5 w-5 text-[#A3F45B]" />
          <h2 className="font-display text-base font-semibold text-white">Email</h2>
          <p className="text-sm text-[#AAB3C0]">
            {settings.contact_email || 'contacto@kutiva.mz'}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#151C27]/85 p-6 space-y-2">
          <Phone className="h-5 w-5 text-[#A3F45B]" />
          <h2 className="font-display text-base font-semibold text-white">Telefone</h2>
          <p className="text-sm text-[#AAB3C0]">
            {settings.contact_phone || '+258 84 000 0000'}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#A3F45B]/25 bg-[#151C27]/85 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Tem um projeto específico em mente?
          </h2>
          <p className="text-sm text-[#AAB3C0]">
            Utilize o formulário estruturado de consultoria para receber uma proposta técnica.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/consultoria')}
          className="rounded-xl bg-[#A3F45B] px-5 py-3 text-sm font-semibold text-[#080D16]"
        >
          Solicitar Consultoria
        </button>
      </div>
    </div>
  );
};
