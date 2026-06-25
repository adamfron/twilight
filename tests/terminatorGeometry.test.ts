import { describe,it,expect } from 'vitest';
import { degToRad, radToDeg } from '../src/math/angle';
import { computeTangentAnalysis, dxDzAtHeight, horizonDipDeg, tangentAngleDegAtHeight, validateCustomPosition, xFromZAlpha } from '../src/math/terminatorGeometry';
import { ThresholdDef } from '../src/types';

const threshold: ThresholdDef = { key:'horizon', label:'Horizon (0°)', angleDeg:0, color:'#000', active:true };

describe('geometry',()=>{
  it('deg/rad conversion',()=>expect(radToDeg(degToRad(90))).toBeCloseTo(90,6));
  it('ground intersection finite',()=>expect(Number.isFinite(xFromZAlpha(-3,0,-6))).toBe(true));
  it('horizon dip finite and positive at finite altitude',()=>expect(horizonDipDeg(110)).toBeGreaterThan(0));
  it('computes finite-height tangent angle analytically',()=>expect(tangentAngleDegAtHeight(90)).toBeGreaterThan(0));
  it('uses exact limiting ground tangent angle of zero',()=>expect(tangentAngleDegAtHeight(0)).toBe(0));
  it('computes tangent ground projection using x0 = xH - H dx/dz',()=>{
    const r = computeTangentAnalysis(-3, [threshold], [90])[0];
    expect(r.tangentGroundProjectionKm).toBeCloseTo(r.profileXKm! - 90 * dxDzAtHeight(90), 6);
  });
  it('keeps tangent-analysis outputs finite or null without NaN/Infinity',()=>{
    const rows = computeTangentAnalysis(-3, [threshold], [1,5,10,90,110,200,300,400]);
    for (const row of rows) for (const v of [row.profileXKm,row.tangentAngleDeg,row.tangentGroundProjectionKm,row.signedDistanceFromStationKm,row.absoluteDistanceFromStationKm]) expect(v == null || Number.isFinite(v)).toBe(true);
  });
  it('validates custom positions',()=>{
    expect(validateCustomPosition(52, 21, 0).valid).toBe(true);
    expect(validateCustomPosition(95, 21, 0).valid).toBe(false);
    expect(validateCustomPosition(52, 200, 0).valid).toBe(false);
  });
});
