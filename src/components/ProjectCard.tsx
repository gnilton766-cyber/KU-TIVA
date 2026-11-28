import React from 'react';
import { Eye, Heart, MessageSquare } from 'lucide-react';
import { ProjectSummary } from '../types';
import { DomainArtwork } from './DomainArtwork';

interface ProjectCardProps {
  project: ProjectSummary;
  onOpen: (slug: string) => void;
  onOpenAuthor?: (slug: string) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onOpen,
  onOpenAuthor,
}) => {
  return (
    <article className="group flex flex-col rounded-xl border border-white/8 bg-[#151C27]/85 overflow-hidden transition-transform duration-200 hover:-translate-y-1 hover:border-[#A3F45B]/35">
      <button
        type="button"
        onClick={() => onOpen(project.slug)}
        className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A3F45B]"
      >
        <DomainArtwork
          theme={project.coverTheme}
          imageUrl={project.coverViewUrl}
          alt={project.title}
          className="h-44 w-full"
        />
      </button>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAB3C0] mb-2">
          <span className="text-[#A3F45B] font-medium">
            {project.department?.shortName || 'Multidisciplinar'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{project.status}</span>
          {project.isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#AAB3C0]/80">Exemplo</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(project.slug)}
          className="text-left focus:outline-none"
        >
          <h3 className="font-display text-base font-semibold text-white leading-snug group-hover:text-[#A3F45B] transition-colors line-clamp-2 mb-2">
            {project.title}
          </h3>
        </button>

        <p className="text-sm text-[#AAB3C0] leading-relaxed line-clamp-2 mb-4 flex-1">
          {project.summary}
        </p>

        <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-white/8 text-xs text-[#AAB3C0]">
          {project.author ? (
            <button
              type="button"
              onClick={() => onOpenAuthor?.(project.author!.slug)}
              className="flex items-center gap-2 min-w-0 hover:text-white transition-colors text-left"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#080D16] border border-white/15 text-[11px] font-semibold text-[#A3F45B] shrink-0 overflow-hidden">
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
              <span className="truncate">{project.author.name}</span>
            </button>
          ) : (
            <span>KU TIVA</span>
          )}

          <div className="flex items-center gap-3 font-mono shrink-0">
            <span className="inline-flex items-center gap-1" title="Gostos">
              <Heart
                className={`h-3.5 w-3.5 ${
                  project.hasLiked ? 'fill-[#A3F45B] text-[#A3F45B]' : ''
                }`}
              />
              {project.likesCount}
            </span>
            <span className="inline-flex items-center gap-1" title="Comentários">
              <MessageSquare className="h-3.5 w-3.5" />
              {project.commentsCount}
            </span>
            <span className="inline-flex items-center gap-1" title="Visualizações">
              <Eye className="h-3.5 w-3.5" />
              {project.viewsCount}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
