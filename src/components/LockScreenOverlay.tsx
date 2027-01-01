import React from 'react';
import { Bell, Calendar, CloudSun } from 'lucide-react';
import {
  LOCK_SCREEN_PREVIEW_DATA,
  LOCK_SCREEN_SAFE_ZONES,
  resolveLockScreenZonePx,
} from '../config/lockScreenConfig';

interface LockScreenOverlayProps {
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  showZones: boolean;
  zoneOpacity: number;
  showPreview: boolean;
}

export const LockScreenOverlay: React.FC<LockScreenOverlayProps> = ({
  canvasWidth,
  canvasHeight,
  zoom,
  showZones,
  zoneOpacity,
  showPreview,
}) => {
  const s = (canvasWidth / 1920) * zoom;

  return (
    <div className="absolute inset-0 pointer-events-none select-none z-20">
      {/* Zonas semitransparentes "Área do Windows" */}
      {showZones &&
        LOCK_SCREEN_SAFE_ZONES.map((zone) => {
          const rect = resolveLockScreenZonePx(zone, canvasWidth, canvasHeight);
          return (
            <div
              key={zone.id}
              className="absolute flex flex-col items-center justify-center border-[1.5px] border-dashed border-[#94B8E8]/65 bg-[#94B8E8]/[0.08]"
              style={{
                left: `${rect.x * zoom}px`,
                top: `${rect.y * zoom}px`,
                width: `${rect.width * zoom}px`,
                height: `${rect.height * zoom}px`,
                borderRadius: `${Math.max(8, zone.borderRadiusPx * s)}px`,
                opacity: zoneOpacity,
              }}
            >
              {!showPreview && (
                <div className="text-center px-3">
                  <div
                    className="font-semibold text-[#DBEAFE]/90 tracking-wide"
                    style={{ fontSize: `${Math.max(9, Math.round(14 * s))}px` }}
                  >
                    {zone.label}
                  </div>
                  <div
                    className="text-[#94B8E8]/80 mt-0.5"
                    style={{ fontSize: `${Math.max(8, Math.round(11.5 * s))}px` }}
                  >
                    {zone.description}
                  </div>
                </div>
              )}
            </div>
          );
        })}

      {/* Prévia simulada do relógio, data e widgets do Windows 11 */}
      {showPreview && (
        <>
          {LOCK_SCREEN_SAFE_ZONES.map((zone) => {
            const rect = resolveLockScreenZonePx(zone, canvasWidth, canvasHeight);

            if (zone.id === 'relogio-data') {
              return (
                <div
                  key={`preview-${zone.id}`}
                  className="absolute flex flex-col items-center justify-center text-center"
                  style={{
                    left: `${rect.x * zoom}px`,
                    top: `${rect.y * zoom}px`,
                    width: `${rect.width * zoom}px`,
                    height: `${rect.height * zoom}px`,
                  }}
                >
                  <div
                    className="font-semibold text-white leading-none tracking-tight tabular-nums"
                    style={{
                      fontSize: `${Math.max(24, Math.round(122 * s))}px`,
                      textShadow: '0 6px 28px rgba(0,0,0,0.48)',
                    }}
                  >
                    {LOCK_SCREEN_PREVIEW_DATA.time}
                  </div>
                  <div
                    className="font-medium text-white/90 mt-1"
                    style={{
                      fontSize: `${Math.max(10, Math.round(24 * s))}px`,
                      textShadow: '0 2px 12px rgba(0,0,0,0.5)',
                    }}
                  >
                    {LOCK_SCREEN_PREVIEW_DATA.date}
                  </div>
                </div>
              );
            }

            if (zone.id === 'widgets-notificacoes') {
              const icons = [CloudSun, Calendar, Bell];
              return (
                <div
                  key={`preview-${zone.id}`}
                  className="absolute flex items-center justify-center px-2"
                  style={{
                    left: `${rect.x * zoom}px`,
                    top: `${rect.y * zoom}px`,
                    width: `${rect.width * zoom}px`,
                    height: `${rect.height * zoom}px`,
                    gap: `${Math.max(6, Math.round(18 * s))}px`,
                  }}
                >
                  {LOCK_SCREEN_PREVIEW_DATA.widgets.map((widget, idx) => {
                    const Icon = icons[idx % icons.length];
                    return (
                      <div
                        key={widget.title}
                        className="flex-1 max-w-[34%] h-[78%] flex flex-col justify-between border border-white/15 bg-[#12161E]/60 text-left overflow-hidden"
                        style={{
                          backdropFilter: 'blur(16px)',
                          WebkitBackdropFilter: 'blur(16px)',
                          borderRadius: `${Math.max(6, Math.round(14 * s))}px`,
                          padding: `${Math.max(6, Math.round(16 * s))}px`,
                          boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1 text-white/75">
                          <span
                            className="font-medium truncate"
                            style={{ fontSize: `${Math.max(7, Math.round(13 * s))}px` }}
                          >
                            {widget.title}
                          </span>
                          <Icon
                            style={{
                              width: `${Math.max(9, Math.round(18 * s))}px`,
                              height: `${Math.max(9, Math.round(18 * s))}px`,
                            }}
                            className="shrink-0 text-white/80"
                          />
                        </div>
                        <div className="min-w-0">
                          <div
                            className="font-semibold text-white leading-tight tabular-nums truncate"
                            style={{ fontSize: `${Math.max(10, Math.round(28 * s))}px` }}
                          >
                            {widget.primary}
                          </div>
                          <div
                            className="text-white/70 truncate mt-0.5"
                            style={{ fontSize: `${Math.max(6.5, Math.round(11.5 * s))}px` }}
                          >
                            {widget.secondary}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            }

            return null;
          })}
        </>
      )}
    </div>
  );
};
