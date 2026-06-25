import { ThresholdKey } from '../types';

export type TangentSelectionMatrix = Record<string, boolean>;
export const DEFAULT_TANGENT_HEIGHTS = [1, 5, 10, 50, 90, 110, 200, 300, 400];
export const DEFAULT_ACTIVE_TANGENT_HEIGHTS = [90, 110, 200];
export const comboKey = (threshold: ThresholdKey, heightKm: number) => `${threshold}:${heightKm}`;
export const createDefaultTangentSelection = (thresholds: ThresholdKey[], heights: number[] = DEFAULT_TANGENT_HEIGHTS): TangentSelectionMatrix =>
  Object.fromEntries(thresholds.flatMap(t => heights.map(h => [comboKey(t, h), DEFAULT_ACTIVE_TANGENT_HEIGHTS.includes(h)])));
export const setAllTangentSelections = (thresholds: ThresholdKey[], heights: number[], active: boolean): TangentSelectionMatrix =>
  Object.fromEntries(thresholds.flatMap(t => heights.map(h => [comboKey(t, h), active])));
export const activeTangentPairs = (selection: TangentSelectionMatrix, thresholds: ThresholdKey[], heights: number[]) =>
  thresholds.flatMap(thresholdKey => heights.filter(heightKm => selection[comboKey(thresholdKey, heightKm)]).map(heightKm => ({ thresholdKey, heightKm })));
