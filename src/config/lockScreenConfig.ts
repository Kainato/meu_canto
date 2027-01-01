/**
 * Configuração das zonas reservadas pelo sistema na Tela de Bloqueio do Windows 11.
 *
 * Todos os valores são proporções relativas da tela (0 a 1):
 * - x, y: posição do canto superior esquerdo (0 = esquerda/topo, 1 = direita/base)
 * - width, height: largura e altura relativas ao tamanho total do papel de parede
 *
 * Ajuste facilmente os números abaixo caso queira alinhar com outro tema ou monitor.
 */

export interface LockScreenSafeZone {
  id: string;
  label: string;
  description: string;
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadiusPx: number;
}

export const LOCK_SCREEN_SAFE_ZONES: LockScreenSafeZone[] = [
  {
    id: 'relogio-data',
    label: 'Área do Windows',
    description: 'Relógio e data',
    x: 0.30,
    y: 0.11,
    width: 0.40,
    height: 0.25,
    borderRadiusPx: 18,
  },
  {
    id: 'widgets-notificacoes',
    label: 'Área do Windows',
    description: 'Widgets e notificações',
    x: 0.20,
    y: 0.72,
    width: 0.60,
    height: 0.21,
    borderRadiusPx: 18,
  },
];

/**
 * Converte uma zona relativa para pixels reais de acordo com a resolução escolhida.
 */
export function resolveLockScreenZonePx(
  zone: LockScreenSafeZone,
  canvasWidth: number,
  canvasHeight: number,
): { x: number; y: number; width: number; height: number } {
  // Em monitores ultrawide (21:9), mantém a largura central mais proporcional
  const isUltrawide = canvasWidth / canvasHeight > 2.0;
  const widthFactor = isUltrawide ? 0.76 : 1;
  const actualW = Math.round(zone.width * canvasWidth * widthFactor);
  const actualH = Math.round(zone.height * canvasHeight);
  const centerX = (zone.x + zone.width / 2) * canvasWidth;

  return {
    x: Math.round(centerX - actualW / 2),
    y: Math.round(zone.y * canvasHeight),
    width: actualW,
    height: actualH,
  };
}

/** Dados simulados exibidos no modo Prévia da tela de bloqueio */
export const LOCK_SCREEN_PREVIEW_DATA = {
  time: '14:32',
  date: 'Sexta-feira, 12 de maio',
  widgets: [
    {
      title: 'São Paulo',
      primary: '22°',
      secondary: 'Parcialmente nublado · Máx 25°',
    },
    {
      title: 'Agenda',
      primary: '16:00',
      secondary: 'Revisão semanal do projeto',
    },
    {
      title: 'Notificações',
      primary: '2 novas',
      secondary: 'E-mail e lembrete de foco',
    },
  ],
};
