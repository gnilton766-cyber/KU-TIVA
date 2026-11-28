import React, { useState } from 'react';
import { ShieldCheck, Sparkles, UserCheck, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { KuTivaLogoMark } from './BrandMark';

export const AuthModal: React.FC = () => {
  const { authModalOpen, authModalMode, closeAuthModal, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError((err as Error).message || 'Não foi possível concluir a autenticação.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070D]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-white/12 bg-[#151C27] p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Fechar janela de autenticação"
          className="absolute top-4 right-4 rounded-lg p-2 text-[#AAB3C0] hover:bg-white/5 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <KuTivaLogoMark size={34} animate={false} />
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold text-white">
              {authModalMode === 'register' ? 'Criar conta na KU TIVA' : 'Entrar na KU TIVA'}
            </h2>
            <p className="text-xs text-[#AAB3C0]">
              Acesso seguro e sincronizado com o seu perfil
            </p>
          </div>
        </div>

        <p className="text-sm text-[#D0D7E2] leading-relaxed mb-5">
          Inicie sessão com a sua conta Google para interagir com projetos, guardar gostos, comentar, acompanhar candidaturas ou gerir publicações.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-[#A3F45B] px-5 py-3 text-sm font-semibold text-[#080D16] hover:bg-[#b4f878] transition-all shadow-[0_0_25px_rgba(163,244,91,0.22)] disabled:opacity-60"
        >
          <span>{busy ? 'A autenticar...' : 'Continuar com Google'}</span>
        </button>

        <div className="mt-6 pt-5 border-t border-white/10 space-y-3 text-xs text-[#AAB3C0]">
          <div className="flex items-start gap-2.5">
            <Users className="h-4 w-4 text-[#A3F45B] shrink-0 mt-0.5" />
            <div>
              <span className="text-white font-medium">Visitante autenticado:</span> pode gostar, comentar, responder e candidatar-se à equipa.
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <UserCheck className="h-4 w-4 text-[#62C94B] shrink-0 mt-0.5" />
            <div>
              <span className="text-white font-medium">Desenvolvedor aprovado:</span> publica e gere os seus próprios projetos e perfil técnico.
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#7AD8FF] shrink-0 mt-0.5" />
            <div>
              <span className="text-white font-medium">Administrador:</span> governa categorias, aprova candidaturas e modera toda a plataforma.
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1 text-[11px] text-[#AAB3C0]/80">
            <Sparkles className="h-3.5 w-3.5 text-[#A3F45B]" />
            <span>Todas as permissões são validadas no servidor.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
