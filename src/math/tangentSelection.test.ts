import { describe, expect, it } from 'vitest';
import { activeTangentPairs, comboKey, createDefaultTangentSelection, DEFAULT_TANGENT_HEIGHTS, setAllTangentSelections } from './tangentSelection';
import { computeTangentAnalysis } from './terminatorGeometry';
import { ThresholdDef } from '../types';
const thresholds: ThresholdDef[] = [{ key:'horizon', label:'Horizon 0°', angleDeg:0, color:'#00f', active:true }, { key:'civil', label:'Civil -6°', angleDeg:-6, color:'#0a0', active:true }];
describe('tangent selection and results', () => {
  it('defaults visible thresholds at 90, 110, and 200 km', () => {
    const s = createDefaultTangentSelection(['horizon','civil']);
    expect(s[comboKey('horizon', 90)]).toBe(true);
    expect(s[comboKey('civil', 200)]).toBe(true);
    expect(s[comboKey('civil', 50)]).toBe(false);
  });
  it('generates only active combinations without NaN or Infinity', () => {
    const selection = createDefaultTangentSelection(['horizon','civil']);
    const pairs = activeTangentPairs(selection, ['horizon','civil'], DEFAULT_TANGENT_HEIGHTS);
    const rows = computeTangentAnalysis(-6, thresholds, DEFAULT_TANGENT_HEIGHTS, ['horizon','civil'], undefined, pairs);
    expect(rows).toHaveLength(6);
    for (const row of rows) for (const value of [row.profileXKm, row.tangentAngleDeg, row.tangentGroundProjectionKm, row.signedDistanceFromStationKm, row.absoluteDistanceFromStationKm]) expect(value == null || Number.isFinite(value)).toBe(true);
  });
  it('can show and hide all combinations', () => {
    expect(activeTangentPairs(setAllTangentSelections(['horizon'], [1, 5], true), ['horizon'], [1, 5])).toHaveLength(2);
    expect(activeTangentPairs(setAllTangentSelections(['horizon'], [1, 5], false), ['horizon'], [1, 5])).toHaveLength(0);
  });
});
