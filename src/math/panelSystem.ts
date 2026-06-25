import { PanelKey } from '../types';

export const defaultPanelOrder: PanelKey[] = ['crossSection', 'timeline', 'tangentTable', 'tangentControls', 'globalMap', 'sunEarth3d'];
export function movePanel(order: PanelKey[], key: PanelKey, dir: -1 | 1): PanelKey[] {
  const next = [...order];
  const i = next.indexOf(key); const j = i + dir;
  if (i < 0 || j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
export const rightPanelKeys = (order: PanelKey[], main: PanelKey) => order.filter(k => k !== main);
