import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, FileText, Lock, ShieldCheck } from 'lucide-react';
import { ProtectedMediaItem } from '../types';

interface ProtectedViewerProps {
  media: ProtectedMediaItem[];
  viewerLabel: string;
}

export const ProtectedViewer: React.FC<ProtectedViewerProps> = ({ media, viewerLabel }) => {
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);

  if (media.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#151C27]/70 p-8 text-center">
        <FileText className="h-8 w-8 text-[#AAB3C0] mx-auto mb-3" />
        <p className="text-sm text-[#AAB3C0]">
          Nenhum documento ou prancha visual associada a este projeto até ao momento.
        </p>
      </div>
    );
  }

  const currentMedia = media[activeMediaIdx] || media[0];
  const pages = currentMedia.contentPages || [];
  const currentPage = pages[pageIdx] || pages[0];

  return (
    <div
      className="rounded-xl border border-white/10 bg-[#0F1622] overflow-hidden select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Viewer Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#151C27]/90 px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <Lock className="h-4 w-4 text-[#A3F45B] shrink-0" />
          <span className="text-sm font-medium text-white truncate">
            Visualizador Online Protegido
          </span>
          <span className="text-xs text-[#AAB3C0] hidden sm:inline">
            · Acesso apenas para leitura no navegador
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {media.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setActiveMediaIdx(idx);
                setPageIdx(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                idx === activeMediaIdx
                  ? 'bg-[#A3F45B] text-[#080D16]'
                  : 'bg-[#080D16]/70 text-[#AAB3C0] hover:text-white border border-white/10'
              }`}
            >
              {m.title}
            </button>
          ))}
        </div>
      </div>

      {/* Viewer Stage (No download controls, context menu disabled, subtle watermark) */}
      <div className="relative p-6 sm:p-8 min-h-[320px] bg-gradient-to-b from-[#0E1521] to-[#090E17]">
        {/* Watermark overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.045]"
        >
          <span className="font-display text-3xl sm:text-4xl font-bold tracking-widest -rotate-12 text-white whitespace-nowrap">
            KU TIVA · {viewerLabel}
          </span>
        </div>

        {currentMedia.protectedViewUrl ? (
          <div className="relative z-10 flex flex-col items-center">
            <img
              src={currentMedia.protectedViewUrl}
              alt={currentMedia.title}
              draggable={false}
              referrerPolicy="no-referrer"
              className="max-h-[460px] w-auto rounded-lg border border-white/10 object-contain pointer-events-none"
            />
          </div>
        ) : currentPage ? (
          <div className="relative z-10 max-w-3xl mx-auto">
            <div className="flex items-center justify-between text-xs text-[#AAB3C0] mb-4 pb-3 border-b border-white/10 font-mono">
              <span>{currentMedia.title}</span>
              <span>
                Página {pageIdx + 1} de {pages.length}
              </span>
            </div>

            <h4 className="font-display text-xl font-semibold text-white mb-4">
              {currentPage.heading}
            </h4>

            <p className="text-[15px] leading-relaxed text-[#D0D7E2] whitespace-pre-line mb-6">
              {currentPage.body}
            </p>

            {currentPage.metrics && currentPage.metrics.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                {currentPage.metrics.map((metric, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-[#151C27]/80 border border-white/8 px-4 py-2.5 text-xs text-[#AAB3C0]"
                  >
                    {metric}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center justify-center py-12 text-center">
            <Eye className="h-7 w-7 text-[#AAB3C0] mb-2" />
            <p className="text-sm text-[#AAB3C0]">Sem páginas disponíveis neste documento.</p>
          </div>
        )}
      </div>

      {/* Pagination & Honest Protection Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#151C27]/70 px-5 py-3 text-xs text-[#AAB3C0]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#62C94B] shrink-0" />
          <span>
            Conteúdo protegido por acesso temporário. Transferência de ficheiros originais desativada.
          </span>
        </div>

        {pages.length > 1 && !currentMedia.protectedViewUrl && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pageIdx === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 bg-[#080D16] text-white disabled:opacity-40 hover:border-[#A3F45B]/50 transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
            <button
              type="button"
              disabled={pageIdx >= pages.length - 1}
              onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 bg-[#080D16] text-white disabled:opacity-40 hover:border-[#A3F45B]/50 transition-colors"
            >
              Seguinte
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
