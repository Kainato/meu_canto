import React from 'react';
import { Bell, Folder, Globe, Search, Wifi, Volume2, BatteryFull } from 'lucide-react';

interface TaskbarPreviewProps {
  heightPx: number;
  zoom: number;
  scaleFactor: number;
}

export const TaskbarPreview: React.FC<TaskbarPreviewProps> = ({
  heightPx,
  zoom,
  scaleFactor,
}) => {
  const renderedH = Math.max(20, Math.round(heightPx * zoom));
  const iconSize = Math.max(10, Math.min(20, Math.round(renderedH * 0.42)));
  const fontSize = Math.max(8, Math.min(11, Math.round(10.5 * scaleFactor * zoom * 1.15)));

  return (
    <div
      className="absolute left-0 right-0 bottom-0 z-30 flex items-center justify-between px-3 select-none pointer-events-none border-t border-white/10"
      style={{
        height: `${renderedH}px`,
        backgroundColor: 'rgba(20, 23, 30, 0.78)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      }}
      aria-label="Prévia da barra de tarefas do Windows 11"
    >
      {/* Espaço esquerdo (widgets discreto) */}
      <div className="flex items-center gap-1.5 opacity-60">
        <div
          className="rounded-sm bg-sky-400/70"
          style={{ width: iconSize * 0.75, height: iconSize * 0.75 }}
        />
        {renderedH >= 28 && (
          <div className="flex flex-col gap-[2px]">
            <div className="h-[3px] w-7 rounded bg-white/50" />
            <div className="h-[2px] w-5 rounded bg-white/30" />
          </div>
        )}
      </div>

      {/* Ícones centralizados do Windows 11 */}
      <div className="flex items-center" style={{ gap: `${Math.max(4, iconSize * 0.65)}px` }}>
        {/* Botão Iniciar (4 quadrados Win11) */}
        <div
          className="grid grid-cols-2 grid-rows-2 p-[1px]"
          style={{
            width: iconSize,
            height: iconSize,
            gap: '1.5px',
          }}
        >
          <span className="bg-[#56B2FA] rounded-[1px]" />
          <span className="bg-[#4398E8] rounded-[1px]" />
          <span className="bg-[#3485DC] rounded-[1px]" />
          <span className="bg-[#2371CA] rounded-[1px]" />
        </div>

        {/* Busca */}
        <Search className="text-white/75" style={{ width: iconSize * 0.88, height: iconSize * 0.88 }} />

        {/* Explorador de arquivos */}
        <Folder
          className="text-[#E8B85C] fill-[#E8B85C]/30"
          style={{ width: iconSize * 0.92, height: iconSize * 0.92 }}
        />

        {/* Navegador */}
        <Globe
          className="text-[#5CC6FF]"
          style={{ width: iconSize * 0.88, height: iconSize * 0.88 }}
        />

        {/* Dois apps fixados discretos */}
        <span
          className="rounded-[4px] bg-[#A78BFA]/75 border border-white/15"
          style={{ width: iconSize * 0.85, height: iconSize * 0.85 }}
        />
        <span
          className="rounded-[4px] bg-[#4ADE80]/70 border border-white/15"
          style={{ width: iconSize * 0.85, height: iconSize * 0.85 }}
        />
      </div>

      {/* Bandeja do sistema direita */}
      <div
        className="flex items-center text-white/80 tabular-nums"
        style={{ gap: `${Math.max(4, iconSize * 0.45)}px` }}
      >
        <Wifi style={{ width: iconSize * 0.68, height: iconSize * 0.68 }} />
        <Volume2 style={{ width: iconSize * 0.68, height: iconSize * 0.68 }} />
        <BatteryFull style={{ width: iconSize * 0.72, height: iconSize * 0.72 }} />
        {renderedH >= 24 && (
          <div className="flex flex-col items-end leading-tight ml-1" style={{ fontSize: `${fontSize}px` }}>
            <span>14:32</span>
            {renderedH >= 32 && <span className="opacity-70 text-[0.86em]">12/05</span>}
          </div>
        )}
        <Bell className="opacity-70" style={{ width: iconSize * 0.62, height: iconSize * 0.62 }} />
      </div>
    </div>
  );
};
