import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bot,
  MessageSquareText,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { Department } from '../types';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface QuickConsultAIProps {
  departments: Department[];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

const STARTER_QUESTIONS = [
  'Que departamento da KU TIVA trata de mapeamento por drone e SIG?',
  'Como posso planear um projeto de agricultura de precisão em Moçambique?',
  'Que informações preciso preparar antes de pedir uma consultoria formal?',
];

export const QuickConsultAI: React.FC<QuickConsultAIProps> = ({
  departments,
  isOpen,
  onOpen,
  onClose,
  onNavigate,
}) => {
  const [selectedDept, setSelectedDept] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Olá. Sou o assistente de consultoria rápida da KU TIVA. Coloque uma dúvida técnica, peça orientação sobre departamentos ou explore como estruturar o seu projeto.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: 'user', text: trimmed },
    ];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.filter((_, idx) => idx > 0), // Exclude initial static greeting
          departmentSlug: selectedDept || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível obter resposta.');
      }
      setMessages((prev) => [...prev, { role: 'model', text: data.reply }]);
    } catch (err) {
      setError((err as Error).message || 'Erro ao contactar o serviço de consultoria.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleReset = () => {
    setMessages([
      {
        role: 'model',
        text: 'Olá. Sou o assistente de consultoria rápida da KU TIVA. Coloque uma dúvida técnica, peça orientação sobre departamentos ou explore como estruturar o seu projeto.',
      },
    ]);
    setError(null);
  };

  const handleFormalize = () => {
    onClose();
    const areaQuery = selectedDept ? `?area=${encodeURIComponent(selectedDept)}` : '';
    onNavigate(`/consultoria${areaQuery}`);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Abrir Consultoria Rápida IA"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-xl bg-[#A3F45B] px-4 py-3 text-sm font-semibold text-[#080D16] shadow-[0_8px_30px_rgba(163,244,91,0.28)] hover:bg-[#b5f87a] transition-all whitespace-nowrap"
        >
          <MessageSquareText className="h-4 w-4 shrink-0" />
          <span>Consultoria Rápida</span>
        </button>
      )}

      {/* Slide-Up Glassmorphic Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-50 flex flex-col rounded-2xl border border-white/15 bg-[#0F1622]/95 backdrop-blur-xl shadow-2xl overflow-hidden max-h-[82vh]"
            role="dialog"
            aria-label="Consultoria Rápida KU TIVA"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#151C27]/95 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3F45B]/15 border border-[#A3F45B]/35 text-[#A3F45B] shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold text-white truncate">
                    Consultoria Rápida KU TIVA
                  </h2>
                  <p className="text-[11px] text-[#AAB3C0] truncate">
                    Orientação técnica imediata
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Nova conversa"
                  className="rounded-lg p-1.5 text-[#AAB3C0] hover:bg-white/5 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar consultoria rápida"
                  className="rounded-lg p-1.5 text-[#AAB3C0] hover:bg-white/5 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Department Context Selector */}
            <div className="border-b border-white/8 bg-[#0B111B]/80 px-4 py-2.5 flex items-center gap-2">
              <label htmlFor="ai-dept-select" className="text-[11px] text-[#AAB3C0] shrink-0">
                Área:
              </label>
              <select
                id="ai-dept-select"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="flex-1 rounded-lg border border-white/10 bg-[#151C27] px-2.5 py-1 text-xs text-white focus:border-[#A3F45B] focus:outline-none"
              >
                <option value="">Geral / Multidisciplinar</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.slug}>
                    {d.shortName}
                  </option>
                ))}
              </select>
            </div>

            {/* Messages Viewport */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[260px] max-h-[420px]"
            >
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[86%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#A3F45B] text-[#080D16] font-medium'
                        : 'bg-[#151C27] border border-white/10 text-[#E2E8F0]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {messages.length === 1 && !loading && (
                <div className="pt-2 space-y-2">
                  <p className="text-[11px] text-[#AAB3C0]">Perguntas frequentes:</p>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendQuestion(q)}
                        className="text-left rounded-lg border border-white/10 bg-[#151C27]/70 px-3 py-2 text-xs text-[#D0D7E2] hover:border-[#A3F45B]/50 hover:text-white transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-xl border border-white/10 bg-[#151C27] px-3.5 py-2.5 text-xs text-[#AAB3C0]">
                    A analisar a sua questão...
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {error}
                </div>
              )}
            </div>

            {/* Footer Input & Formalize CTA */}
            <div className="border-t border-white/10 bg-[#151C27]/90 p-3 space-y-2.5">
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Escreva a sua pergunta..."
                  disabled={loading}
                  className="flex-1 rounded-xl border border-white/12 bg-[#080D16] px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-[#AAB3C0]/70 focus:border-[#A3F45B] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Enviar pergunta"
                  className="inline-flex items-center justify-center rounded-xl bg-[#A3F45B] p-2.5 text-[#080D16] hover:bg-[#b5f87a] transition-colors disabled:opacity-50 shrink-0"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

              <div className="flex items-center justify-between text-[11px] text-[#AAB3C0] px-1">
                <span>Precisa de proposta formal?</span>
                <button
                  type="button"
                  onClick={handleFormalize}
                  className="inline-flex items-center gap-1 font-medium text-[#A3F45B] hover:underline"
                >
                  Solicitar Consultoria
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
