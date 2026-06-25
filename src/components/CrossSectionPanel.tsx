import { useMemo, useState } from 'react';
import { TangentAnalysisResult, TangentOverlayOptions, ThresholdResult } from '../types';
import { useContainerSize } from './useContainerSize';

const ok = (v: number | null) => v != null && Number.isFinite(v);
const fmt = (v: number | null, d=1) => ok(v) ? v!.toFixed(d) : 'N/A';
const logAlt = (z: number) => Math.log10(Math.max(0, z) + 1);
const ionoBands = [
  { label: 'D', z0: 60, z1: 90, fill: '#cbd5e140' }, { label: 'E', z0: 90, z1: 150, fill: '#bfdbfe45' },
  { label: 'F1', z0: 150, z1: 250, fill: '#93c5fd40' }, { label: 'F2', z0: 250, z1: 500, fill: '#60a5fa35' },
  { label: 'Topside', z0: 500, z1: 2000, fill: '#3b82f625' }
];
const defaultOverlays: TangentOverlayOptions = { profilePoints:true, tangents:true, groundProjections:true, angleMarkers:false, distanceBrackets:false };

export function CrossSectionPanel({ results, tangentResults, activeHeights, onToggleHeight, onAddHeight, solarAz, crossAz, timeUTC, timeLocal, showIonosphereBands, showTwilightShading, onEnlarge, isMain }: { results: ThresholdResult[]; tangentResults: TangentAnalysisResult[]; activeHeights: number[]; onToggleHeight: (h:number)=>void; onAddHeight:(h:number)=>void; solarAz: number; crossAz: number; timeUTC: string; timeLocal: string; showIonosphereBands: boolean; showTwilightShading: boolean; onEnlarge?: () => void; isMain?: boolean }) {
  const { ref, size } = useContainerSize<HTMLDivElement>();
  const [viewMode, setViewMode] = useState<'overview' | 'tangent'>('overview');
  const [customHeight, setCustomHeight] = useState('');
  const [overlays, setOverlays] = useState<TangentOverlayOptions>(defaultOverlays);
  const compact = !isMain, tangent = viewMode === 'tangent';
  const w = Math.max(380, size.width || 900), baseH = Math.max(isMain ? 320 : 190, (size.height || 420) - 80);
  const h = tangent ? Math.min(baseH, Math.max(260, w * 0.58)) : baseH;
  const m = { l: compact ? 44 : 64, r: 18, t: 20, b: compact ? 38 : 56 };
  const xMin = tangent ? -25 : -2500, xMax = tangent ? 25 : 2500, yMin = 0, yMax = tangent ? 25 : 2000;
  const sx = (x: number) => m.l + ((x - xMin) / (xMax - xMin)) * (w - m.l - m.r);
  const sy = (y: number) => { const yy = tangent ? y : logAlt(y), y0 = tangent ? yMin : logAlt(yMin), y1 = tangent ? yMax : logAlt(yMax); return h - m.b - ((yy - y0) / (y1 - y0)) * (h - m.t - m.b); };
  const xt = tangent ? [-25, -10, 0, 10, 25] : [-2500, -1500, -500, 0, 500, 1500, 2500];
  const yt = tangent ? [0, 5, 10, 15, 20, 25] : [0, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];
  const clipId = `clip-${isMain ? 'main' : 'side'}-${viewMode}`;
  const inside = (p:{x:number;z:number}) => p.x>=xMin&&p.x<=xMax&&p.z>=yMin&&p.z<=yMax;
  const clippedCurve = (curve: Array<{ x: number; z: number }>) => {
    const out: Array<{x:number;z:number}> = [];
    const add = (p:{x:number;z:number}) => { if (!out.length || out[out.length-1].x!==p.x || out[out.length-1].z!==p.z) out.push(p); };
    for (let i=0;i<curve.length-1;i++) { const a=curve[i], b=curve[i+1]; if (!Number.isFinite(a.x+b.x+a.z+b.z)) continue; const ts=[0,1]; if (b.x!==a.x) { ts.push((xMin-a.x)/(b.x-a.x),(xMax-a.x)/(b.x-a.x)); } if (b.z!==a.z) { ts.push((yMin-a.z)/(b.z-a.z),(yMax-a.z)/(b.z-a.z)); } const pts=ts.filter(t=>t>=0&&t<=1).map(t=>({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)})).filter(inside).sort((p,q)=>p.z-q.z); pts.forEach(add); }
    return out.sort((a,b)=>a.z-b.z);
  };
  const visibleAngles = useMemo(() => results.filter(r => ok(r.xGroundKm) && r.xGroundKm >= xMin && r.xGroundKm <= xMax && r.groundAngleDeg != null), [results, xMin, xMax]);
  const tableRows = compact ? tangentResults.slice(0, 6) : tangentResults;
  const toggleOverlay = (k:keyof TangentOverlayOptions) => setOverlays(o => ({...o, [k]:!o[k]}));
  const addCustom = () => { const h = Number(customHeight); if (Number.isFinite(h) && h >= 0) { onAddHeight(h); setCustomHeight(''); } };

  return <div className='panel'><div className='panelHeader'><h3>Vertical Cross-Section</h3><div className='headerControls'><div className='segmented'><button className={!tangent ? 'active' : ''} onClick={() => setViewMode('overview')}>Overview</button><button className={tangent ? 'active' : ''} onClick={() => setViewMode('tangent')}>Tangent analysis</button></div>{onEnlarge && !isMain && <button onClick={onEnlarge}>Enlarge</button>}</div></div>
  <div className='analysisControls'><span>Heights:</span>{[1,5,10,50,90,110,200,300,400].map(h => <button key={h} className={activeHeights.includes(h)?'chip active':'chip'} onClick={()=>onToggleHeight(h)}>{h} km</button>)}{!compact && <><input value={customHeight} onChange={e=>setCustomHeight(e.target.value)} placeholder='custom km' /><button onClick={addCustom}>Add</button></>}{tangent && ['profilePoints','tangents','groundProjections','angleMarkers','distanceBrackets'].map(k => <label key={k}><input type='checkbox' checked={overlays[k as keyof TangentOverlayOptions]} onChange={()=>toggleOverlay(k as keyof TangentOverlayOptions)} /> {k.replace(/([A-Z])/g,' $1')}</label>)}</div>
  <div className='panelBody crossBody' ref={ref}><svg preserveAspectRatio='xMidYMid meet' viewBox={`0 0 ${w} ${h}`}><defs><clipPath id={clipId}><rect x={m.l} y={m.t} width={w-m.l-m.r} height={h-m.t-m.b} /></clipPath></defs>
    <rect x={m.l} y={m.t} width={w-m.l-m.r} height={h-m.t-m.b} fill='#f8fafc' />{showIonosphereBands && !tangent && ionoBands.map(b => <g key={b.label}><rect x={m.l} y={sy(b.z1)} width={w-m.l-m.r} height={sy(b.z0)-sy(b.z1)} fill={b.fill} /><text x={m.l+6} y={sy((b.z0+b.z1)/2)+4} fontSize={compact?'8':'10'}>{b.label}</text></g>)}
    {xt.map(t => <line key={t} x1={sx(t)} x2={sx(t)} y1={m.t} y2={h-m.b} stroke='#e2e8f0' />)}{yt.map(t => <line key={t} x1={m.l} x2={w-m.r} y1={sy(t)} y2={sy(t)} stroke='#e2e8f0' />)}
    <g clipPath={`url(#${clipId})`}>{showTwilightShading && !tangent && results.map(r => { const pts = clippedCurve(r.curve); if (pts.length < 2) return null; return <path key={`shade-${r.threshold.key}`} d={`M ${sx(pts[0].x)} ${sy(0)} ` + pts.map(p => `L ${sx(p.x)} ${sy(p.z)}`).join(' ') + ` L ${sx(pts[pts.length-1].x)} ${sy(0)} Z`} fill='#1e293b' opacity='0.10' />; })}{results.map(r => { const pts = clippedCurve(r.curve).map(p => `${sx(p.x)},${sy(p.z)}`).join(' '); return pts ? <polyline key={r.threshold.key} fill='none' stroke={r.threshold.color} strokeWidth={2.2} points={pts} /> : null; })}
    {tangent && tangentResults.map((r,i) => { if (!ok(r.profileXKm) || !ok(r.heightKm)) return null; const x=r.profileXKm!, z=r.heightKm, x0=r.tangentGroundProjectionKm; const tanLen=5, slope=Math.tan((r.tangentAngleDeg ?? 0)*Math.PI/180); return <g key={`${r.thresholdKey}-${r.heightKm}-${i}`} stroke={r.thresholdColor} fill={r.thresholdColor} opacity={r.status==='OK'?0.95:0.35}>{overlays.groundProjections && ok(x0) && <><line x1={sx(x0!)} y1={sy(0)} x2={sx(x)} y2={sy(z)} strokeDasharray='3 3' strokeWidth='1'/><circle cx={sx(x0!)} cy={sy(0)} r='3'/></>}{overlays.tangents && <line x1={sx(x-tanLen)} y1={sy(z-slope*tanLen)} x2={sx(x+tanLen)} y2={sy(z+slope*tanLen)} strokeWidth='1.5' />}{overlays.profilePoints && <circle cx={sx(x)} cy={sy(z)} r='3.5'/>}{overlays.angleMarkers && ok(r.tangentAngleDeg) && <text x={sx(x)+5} y={sy(z)-5} fontSize='9'>{r.tangentAngleDeg!.toFixed(1)}°</text>}{overlays.distanceBrackets && ok(x0) && <><line x1={sx(0)} x2={sx(x0!)} y1={sy(0)-10} y2={sy(0)-10} strokeWidth='1'/><text x={sx(x0!/2)} y={sy(0)-14} fontSize='9' textAnchor='middle'>{fmt(x0,1)} km</text></>}</g>; })}</g>
    <line x1={sx(0)} y1={m.t} x2={sx(0)} y2={h-m.b} stroke='#475569' strokeDasharray='5 4' />{visibleAngles.map((r,i) => <text key={r.threshold.key} x={sx(r.xGroundKm)+5} y={sy(0)-6-(i*12)} fontSize={compact?'8':'10'} fill={r.threshold.color}>∠ground {r.groundAngleDeg?.toFixed(2)}°</text>)}
    {xt.map(t => <text key={`xt-${t}`} x={sx(t)} y={h-(compact?18:30)} fontSize={compact?'9':'11'} textAnchor='middle'>{t}</text>)}{yt.map(t => <text key={`yt-${t}`} x={m.l-8} y={sy(t)+4} fontSize={compact?'9':'11'} textAnchor='end'>{t}</text>)}<text x={w/2} y={h-8} textAnchor='middle' fontSize={compact?'10':'12'}>Distance along terminator-normal [km]</text><text transform={`translate(16 ${h/2}) rotate(-90)`} fontSize={compact?'10':'12'} textAnchor='middle'>Altitude [km]</text>{!compact && <><text x={sx(tangent?-20:-2100)} y={m.t+16} fontSize='11'>Toward daylight</text><text x={sx(tangent?12:1700)} y={m.t+16} fontSize='11'>Toward night</text><rect x={m.l+10} y={m.t+10} width={300} height={88} fill='white' opacity='0.92' stroke='#cbd5e1' /><text x={m.l+20} y={m.t+26} fontSize='11'>solar azimuth: {ok(solarAz) ? solarAz.toFixed(2) : 'N/A'}°</text><text x={m.l+20} y={m.t+40} fontSize='11'>cross-section azimuth: {ok(crossAz) ? crossAz.toFixed(2) : 'N/A'}°</text><text x={m.l+20} y={m.t+54} fontSize='11'>UTC: {timeUTC}</text><text x={m.l+20} y={m.t+68} fontSize='11'>Local: {timeLocal}</text></>}</svg>
    {tangent && <table className={compact?'compactTable':''}><thead><tr><th>Threshold</th><th>H [km]</th><th>x(H) [km]</th><th>tangent angle [deg]</th><th>x0 [km]</th><th>signed [km]</th><th>abs [km]</th><th>status</th></tr></thead><tbody>{tableRows.map(r => <tr key={`${r.thresholdKey}-${r.heightKm}`}><td>{r.thresholdLabel}</td><td>{r.heightKm}</td><td>{fmt(r.profileXKm)}</td><td>{fmt(r.tangentAngleDeg,2)}</td><td>{fmt(r.tangentGroundProjectionKm)}</td><td>{fmt(r.signedDistanceFromStationKm)}</td><td>{fmt(r.absoluteDistanceFromStationKm)}</td><td>{r.status}</td></tr>)}</tbody></table>}{compact && tangentResults.length>tableRows.length && <div className='note'>Open panel for full table.</div>}</div></div>;
}
