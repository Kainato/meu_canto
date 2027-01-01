import React, { useState } from 'react';
import { Check, FolderOpen, LayoutGrid, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { SavedProject } from '../types/wallpaper';
import { formatRelativeDate } from '../utils/projectsStorage';

interface ProjectsModalProps {
  projects: SavedProject[];
  activeProjectId: string;
  onClose: () => void;
  onOpenProject: (id: string) => void;
  onCreateProject: (name: string, withTemplate: boolean) => void;
  onOpenTemplates: () => void;
  onRenameProject: (id: string, name: string) => void;
  onDeleteProject: (id: string) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  projects,
  activeProjectId,
  onClose,
  onOpenProject,
  onCreateProject,
  onOpenTemplates,
  onRenameProject,
  onDeleteProject,
}) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sorted = [...projects].sort((a, b) => b.updatedAt - a.updatedAt);

  const handleCreate = (withTemplate: boolean) => {
    const trimmed = newName.trim() || `Projeto ${projects.length + 1}`;
    onCreateProject(trimmed, withTemplate);
    setNewName('');
    onClose();
  };

  const commitRename = (id: string) => {
    const trimmed = editingValue.trim();
    if (trimmed) {
      onRenameProject(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] rounded-xl bg-[#13161C] border border-[#262C3A] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#232834]">
          <div>
            <h2
              id="projects-modal-title"
              className="text-[17px] font-semibold text-[#F1F5F9]"
            >
              Meus projetos
            </h2>
            <p className="text-[12px] text-[#8E98A8] mt-0.5 tabular-nums">
              {projects.length}{' '}
              {projects.length === 1 ? 'projeto salvo no navegador' : 'projetos salvos no navegador'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-[#1E232D] transition-colors"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de criação rápida */}
        <div className="px-6 py-3.5 border-b border-[#232834] bg-[#101318] flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate(true);
            }}
            placeholder="Nome do novo projeto..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#0C0E12] border border-[#232834] text-[12.5px] text-[#F1F5F9] placeholder:text-[#64748B] outline-none focus:border-[#E09F3E]"
          />
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTemplates();
            }}
            className="px-3 py-2 rounded-lg border border-[#2B3242] bg-[#181C24] hover:border-[#E09F3E]/60 text-[12px] font-medium text-[#CBD5E1] hover:text-[#FDE68A] flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Templates
          </button>
          <button
            type="button"
            onClick={() => handleCreate(false)}
            className="px-3.5 py-2 rounded-lg border border-[#2B3242] bg-[#181C24] hover:border-[#3E485C] text-[12px] font-medium text-[#E2E8F0] transition-colors whitespace-nowrap"
          >
            Novo em branco
          </button>
          <button
            type="button"
            onClick={() => handleCreate(true)}
            className="px-3.5 py-2 rounded-lg bg-[#E09F3E] hover:bg-[#EBAD4E] text-[#0C0E12] text-[12px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Criar projeto
          </button>
        </div>

        {/* Grade de projetos */}
        <div className="flex-1 overflow-y-auto custom-scroll p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sorted.map((project) => {
              const isActive = project.id === activeProjectId;
              const isEditing = editingId === project.id;
              const isConfirmingDelete = confirmDeleteId === project.id;

              const fallbackBg =
                project.config.background.mode === 'gradiente'
                  ? `linear-gradient(${project.config.background.gradientAngle}deg, ${project.config.background.gradientFrom}, ${project.config.background.gradientTo})`
                  : project.config.background.solidColor;

              return (
                <div
                  key={project.id}
                  className={`rounded-xl border overflow-hidden flex flex-col transition-colors ${
                    isActive
                      ? 'border-[#E09F3E]/80 bg-[#1B1914]'
                      : 'border-[#232834] bg-[#181C24] hover:border-[#384152]'
                  }`}
                >
                  {/* Miniatura clicável */}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProject(project.id);
                      onClose();
                    }}
                    className="relative w-full aspect-video bg-[#0C0E12] overflow-hidden border-b border-[#232834] group"
                    style={!project.thumbnail ? { background: fallbackBg } : undefined}
                  >
                    {project.thumbnail ? (
                      <img
                        src={project.thumbnail}
                        alt={`Prévia de ${project.name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[11px] text-white/45">
                        {project.items.length} objetos
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#F1F5F9]">
                      <FolderOpen className="w-3.5 h-3.5" />
                      {isActive ? 'Continuar editando' : 'Abrir'}
                    </div>
                  </button>

                  {/* Info e ações */}
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <input
                            autoFocus
                            type="text"
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(project.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            onBlur={() => commitRename(project.id)}
                            className="flex-1 min-w-0 px-2 py-1 rounded bg-[#0C0E12] border border-[#E09F3E] text-[12.5px] text-[#F1F5F9] outline-none"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => commitRename(project.id)}
                            className="p-1 text-[#E09F3E]"
                            aria-label="Salvar nome"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#F1F5F9] truncate">
                            {project.name}
                          </span>
                          {isActive && (
                            <span className="text-[10.5px] font-medium text-[#E09F3E] shrink-0">
                              Aberto
                            </span>
                          )}
                        </div>
                      )}
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#8E98A8] tabular-nums">
                        <span className="font-mono">
                          {project.config.resolution.replace('x', '×')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeDate(project.updatedAt)}</span>
                      </div>
                    </div>

                    {isConfirmingDelete ? (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#232834]">
                        <span className="text-[11px] text-red-300">Excluir projeto?</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded text-[11px] text-[#9AA4B4] hover:text-[#F1F5F9]"
                          >
                            Não
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(project.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded bg-red-500/20 border border-red-500/40 text-[11px] font-medium text-red-300 hover:bg-red-500/30"
                          >
                            Sim
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-2 border-t border-[#232834]">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenProject(project.id);
                            onClose();
                          }}
                          className="text-[11.5px] font-medium text-[#E09F3E] hover:underline"
                        >
                          {isActive ? 'Voltar ao editor' : 'Abrir'}
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(project.id);
                              setEditingValue(project.name);
                            }}
                            title="Renomear"
                            className="p-1.5 rounded text-[#8E98A8] hover:text-[#F1F5F9] hover:bg-white/5 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(project.id)}
                            title="Excluir projeto"
                            className="p-1.5 rounded text-[#8E98A8] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
