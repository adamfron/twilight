import { degToRad, radToDeg } from './angle';
import { TangentAnalysisResult, ThresholdDef, ThresholdResult } from '../types';

export const R_EARTH_KM = 6371;
export const horizonDipDeg = (zKm:number)=> radToDeg(Math.acos(R_EARTH_KM/(R_EARTH_KM+Math.max(0,zKm))));
export function xFromZAlpha(eStationDeg:number,zKm:number,alphaDeg:number){
  return R_EARTH_KM*degToRad(eStationDeg + horizonDipDeg(zKm)-alphaDeg);
}
export function dxDzAtHeight(zKm:number){
  if (zKm <= 0) return Number.POSITIVE_INFINITY;
  const a = R_EARTH_KM / (R_EARTH_KM + zKm);
  return R_EARTH_KM * (R_EARTH_KM / ((R_EARTH_KM + zKm) ** 2 * Math.sqrt(1 - a ** 2)));
}
export function tangentAngleDegAtHeight(zKm:number){
  if (zKm <= 0) return 0;
  const dxDz = dxDzAtHeight(zKm);
  return Number.isFinite(dxDz) && dxDz !== 0 ? radToDeg(Math.atan(1 / dxDz)) : null;
}

const altitudeSamplesKm = [
  0, 0.02, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 25, 30,
  45, 60, 75, 90, 110, 150, 200, 250, 300, 350, 400, 500, 700, 1000, 1500, 2000
];

export function computeThresholdResult(eStationDeg:number,t:ThresholdDef):ThresholdResult{
  const curve=altitudeSamplesKm.map(z=>({z,x:xFromZAlpha(eStationDeg,z,t.angleDeg)}));
  const xGroundKm=xFromZAlpha(eStationDeg,0,t.angleDeg);
  const status=Math.abs(xGroundKm)<1?'OK':'Projected to ground';
  return { threshold:t, xGroundKm, groundAngleDeg:0.0, angleAt90Deg:tangentAngleDegAtHeight(90), angleAt110Deg:tangentAngleDegAtHeight(110), status, warnings:[], curve };
}

const finiteOrNull = (v:number) => Number.isFinite(v) ? v : null;
export function computeTangentAnalysis(eStationDeg:number, thresholds:ThresholdDef[], heightsKm:number[], visibleKeys?: string[], view?:{xMin:number;xMax:number;yMin:number;yMax:number}, activePairs?: Array<{thresholdKey:string;heightKm:number}>):TangentAnalysisResult[] {
  if (!thresholds.some(t => !visibleKeys || visibleKeys.includes(t.key))) return heightsKm.map(h => ({thresholdKey:'horizon',thresholdLabel:'No visible threshold',thresholdAngleDeg:0,thresholdColor:'#64748b',heightKm:h,profileXKm:null,tangentAngleDeg:null,tangentGroundProjectionKm:null,signedDistanceFromStationKm:null,absoluteDistanceFromStationKm:null,status:'no visible threshold profile'}));
  const activeSet = activePairs ? new Set(activePairs.map(p => `${p.thresholdKey}:${p.heightKm}`)) : null;
  return thresholds.filter(t => !visibleKeys || visibleKeys.includes(t.key)).flatMap(t => heightsKm.filter(h => !activeSet || activeSet.has(`${t.key}:${h}`)).map(heightKm => {
    if (heightKm < 0) return { thresholdKey:t.key, thresholdLabel:t.label, thresholdAngleDeg:t.angleDeg, thresholdColor:t.color, heightKm, profileXKm:null, tangentAngleDeg:null, tangentGroundProjectionKm:null, signedDistanceFromStationKm:null, absoluteDistanceFromStationKm:null, status:'height below valid range' };
    const profileXKm = xFromZAlpha(eStationDeg, heightKm, t.angleDeg);
    const tangentAngleDeg = tangentAngleDegAtHeight(heightKm);
    const dxDz = dxDzAtHeight(heightKm);
    const x0 = heightKm <= 0 ? profileXKm : profileXKm - heightKm * dxDz;
    const allFinite = [profileXKm, tangentAngleDeg, x0].every(v => v != null && Number.isFinite(v));
    const inView = !view || (profileXKm >= view.xMin && profileXKm <= view.xMax && heightKm >= view.yMin && heightKm <= view.yMax);
    const status = allFinite ? (inView ? 'OK' : 'outside current view') : 'not finite';
    return { thresholdKey:t.key, thresholdLabel:t.label, thresholdAngleDeg:t.angleDeg, thresholdColor:t.color, heightKm, profileXKm:finiteOrNull(profileXKm), tangentAngleDeg:finiteOrNull(tangentAngleDeg ?? NaN), tangentGroundProjectionKm:finiteOrNull(x0), signedDistanceFromStationKm:finiteOrNull(x0), absoluteDistanceFromStationKm:finiteOrNull(Math.abs(x0)), status };
  }));
}

export function validateCustomPosition(lat:number, lon:number, altM:number) {
  const warnings:string[] = [];
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) warnings.push('Latitude must be between -90 and +90 degrees.');
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) warnings.push('Longitude must be between -180 and +180 degrees.');
  if (!Number.isFinite(altM)) warnings.push('Altitude must be finite.');
  return { valid: warnings.length === 0, warnings };
}
