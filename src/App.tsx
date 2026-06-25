import { ReactNode, useMemo, useState } from 'react';
import { stations } from './data/stations';
import { InputBar } from './components/InputBar';
import { solarPositionUTC } from './math/solarPosition';
import { CrossSectionViewMode, PanelKey, Station, TangentOverlayOptions, ThresholdDef, ThresholdKey, TimeMode } from './types';
import { computeTangentAnalysis, computeThresholdResult, validateCustomPosition } from './math/terminatorGeometry';
import { CrossSectionPanel } from './components/CrossSectionPanel';
import { ControlStrip } from './components/ControlStrip';
import { download } from './math/export';
import { TangentAnalysisTablePanel } from './components/TangentAnalysisTablePanel';
import { TangentSelectionPanel } from './components/TangentSelectionPanel';
import { GlobalTerminatorMapPanel } from './components/GlobalTerminatorMapPanel';
import { SunEarthShadow3DPanel } from './components/SunEarthShadow3DPanel';
import { TimelineDiagnosticsPanel } from './components/TimelineDiagnosticsPanel';
import { ReferencesFooter } from './components/ReferencesFooter';
import { bisectRoot } from './math/rootFinding';
import { HowToUseModal } from './components/HowToUseModal';
import { activeTangentPairs, comboKey, createDefaultTangentSelection, DEFAULT_TANGENT_HEIGHTS, setAllTangentSelections } from './math/tangentSelection';
import { defaultPanelOrder, movePanel, rightPanelKeys } from './math/panelSystem';

const defs: ThresholdDef[] = [{ key: 'horizon', label: 'Horizon (0°)', angleDeg: 0, color: '#1d4ed8', active: true }, { key: 'civil', label: 'Civil (-6°)', angleDeg: -6, color: '#059669', active: true }, { key: 'nautical', label: 'Nautical (-12°)', angleDeg: -12, color: '#d97706', active: true }, { key: 'astronomical', label: 'Astronomical (-18°)', angleDeg: -18, color: '#7c3aed', active: true }];
const toIso = (d: Date) => d.toISOString().slice(0, 16);
const panelCode: Record<PanelKey, string> = { crossSection: 'XSEC', timeline: 'DIAG', tangentTable: 'TTAB', tangentControls: 'TSEL', globalMap: 'GMAP', sunEarth3d: 'SE3D' };
const panelTitle: Record<PanelKey, string> = { crossSection: 'Vertical Cross-Section', timeline: 'Solar Timeline & Diagnostics', tangentTable: 'Tangent Analysis Table', tangentControls: 'Tangent Selection', globalMap: 'Global Terminator Map', sunEarth3d: 'Sun–Earth–Shadow 3D' };

export default function App() {
  const [stationId, setStationId] = useState(stations[0].id); const [customLat,setCustomLat]=useState(52.0); const [customLon,setCustomLon]=useState(5.0); const [customAltM,setCustomAltM]=useState(0); const [date, setDate] = useState('2026-05-19'); const [manualTime, setManualTime] = useState('04:00'); const [mode, setMode] = useState<TimeMode>('manual'); const [anchor, setAnchor] = useState('0');
  const [activeUtc, setActiveUtc] = useState('2026-05-19T04:00'); const [main, setMain] = useState<PanelKey>('crossSection'); const [panelOrder, setPanelOrder] = useState<PanelKey[]>(defaultPanelOrder); const [status, setStatus] = useState(''); const [howTo, setHowTo] = useState(false);
  const [visibleThresholds, setVisibleThresholds] = useState<ThresholdKey[]>(defs.map(d => d.key));
  const [showIonosphereBands, setShowIonosphereBands] = useState(true);
  const [showTwilightShading, setShowTwilightShading] = useState(true);
  const [activeAnalysisHeights, setActiveAnalysisHeights] = useState<number[]>(DEFAULT_TANGENT_HEIGHTS);
  const [tangentSelection, setTangentSelection] = useState(() => createDefaultTangentSelection(defs.map(d => d.key)));
  const [crossSectionMode, setCrossSectionMode] = useState<CrossSectionViewMode>('overview');
  const [tangentOverlays, setTangentOverlays] = useState<TangentOverlayOptions>({ profilePoints:true, tangents:true, groundProjections:true, angleMarkers:false, distanceBrackets:false });
  const customValidation = validateCustomPosition(customLat, customLon, customAltM);
  const presetStation = stations.find(s => s.id === stationId) ?? stations[0]; const station: Station = stationId === 'custom' ? { id:'custom', name:'Custom position', latitude: customValidation.valid ? customLat : 0, longitude: customValidation.valid ? customLon : 0, altitudeM: Number.isFinite(customAltM) ? customAltM : 0 } : presetStation; const anchorDef = defs.find(d => d.angleDeg === Number(anchor))!;
  const computeTime = () => { if (mode === 'manual') return `${date}T${manualTime}`; const start = new Date(`${date}T00:00:00Z`); const f = (m: number) => solarPositionUTC(new Date(start.getTime() + m * 60000), station.latitude, station.longitude).elevationDeg - anchorDef.angleDeg; let root: number | null = null; for (let a = 0; a < 24 * 60 - 30; a += 30) { const b = a + 30; const fa = f(a), fb = f(b); if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue; if (fa === 0 || fa * fb <= 0) { const r = bisectRoot(f, a, b, 1e-4, 50); if (r != null) { const up = f(Math.min(r + 1, 1439)) - f(Math.max(r - 1, 0)); if ((mode === 'morning' && up > 0) || (mode === 'evening' && up < 0)) { root = r; break; } } } } if (root == null) { setStatus('No crossing on selected date'); return activeUtc; } const d = new Date(start.getTime() + root * 60000); return toIso(d); };
  const onCompute = () => setActiveUtc(computeTime());
  const activeDate = new Date(activeUtc + 'Z'); const solar = solarPositionUTC(activeDate, station.latitude, station.longitude);
  const crossAz = (solar.azimuthDeg + 180) % 360, frontAz = (crossAz + 90) % 360;
  const results = useMemo(() => defs.map(d => computeThresholdResult(solar.elevationDeg, d)), [solar.elevationDeg]);
  const filteredResults = results.map(r => ({ ...r, curve: visibleThresholds.includes(r.threshold.key) ? r.curve : [] }));
  const activePairs = useMemo(() => activeTangentPairs(tangentSelection, visibleThresholds, activeAnalysisHeights), [tangentSelection, visibleThresholds, activeAnalysisHeights]);
  const tangentResults = useMemo(() => computeTangentAnalysis(solar.elevationDeg, defs, activeAnalysisHeights, visibleThresholds, { xMin:-2500, xMax:2500, yMin:0, yMax:2500 }, activePairs), [solar.elevationDeg, activeAnalysisHeights, visibleThresholds, activePairs]);
  const timeline = Array.from({ length: 97 }, (_, i) => { const h = i * 0.25; const d = new Date(`${date}T00:00:00Z`); d.setUTCMinutes(d.getUTCMinutes() + h * 60); return { h, e: solarPositionUTC(d, station.latitude, station.longitude).elevationDeg }; });
  const onExport = (fmt: 'csv' | 'json') => { const payload = { station, dateTimeUTC: new Date(activeUtc + 'Z').toISOString(), mode, anchor, solar, crossSectionAzimuthDeg: crossAz, terminatorFrontAzimuthDeg: frontAz, activeAnalysisHeights, activeThresholdHeightCombinations: activePairs, tangentSelection, panelOrder, crossSectionMode, activeThresholds: visibleThresholds, results, tangentAnalysis: tangentResults }; if (fmt === 'json') download('twilight.json', JSON.stringify(payload, null, 2), 'application/json'); else download('twilight.csv', 'section,threshold,heightKm,xGroundKm,groundAngleDeg,xH,tangentAngleDeg,x0,signedDistanceKm,absoluteDistanceKm,status,crossAzimuthDeg,terminatorFrontAzimuthDeg\n' + results.map(r => `threshold,${r.threshold.label},,${r.xGroundKm},${r.groundAngleDeg},,,,,${r.status},${crossAz},${frontAz}`).concat(tangentResults.map(r => `tangent,${r.thresholdLabel},${r.heightKm},,,${r.profileXKm ?? ''},${r.tangentAngleDeg ?? ''},${r.tangentGroundProjectionKm ?? ''},${r.signedDistanceFromStationKm ?? ''},${r.absoluteDistanceFromStationKm ?? ''},${r.status},${crossAz},${frontAz}`)).join('\n'), 'text/csv'); };
  const onStep = (m: number) => { const d = new Date(activeUtc + 'Z'); d.setUTCMinutes(d.getUTCMinutes() + m); setActiveUtc(toIso(d)); };
  const exportName = () => {
    const site = station.id === 'pl612' ? 'PL612' : station.id === 'lama' ? 'LAMA' : 'CUSTOM';
    const ts = new Date(activeUtc + 'Z').toISOString().replace(/[-:]/g, '').replace('.000', '');
    const modeCode = mode === 'morning' ? 'MOR' : mode === 'evening' ? 'EVE' : 'MAN';
    const anchorCode = ({ '0': 'H00', '-6': 'C06', '-12': 'N12', '-18': 'A18' } as Record<string, string>)[anchor] ?? 'H00';
    return `TWI0VIS_${site}_${ts.slice(0, 8)}T${ts.slice(9, 15)}Z_${modeCode}_${anchorCode}_${panelCode[main]}.png`;
  };
  const onPng = async () => {
    const panel = document.querySelector('.left .panel .panelBody') as HTMLElement | null;
    if (!panel) return setStatus('No active panel found.');
    try {
      const rect = panel.getBoundingClientRect();
      const clone = panel.cloneNode(true) as HTMLElement;
      clone.style.margin = '0';
      clone.querySelectorAll('button').forEach(b => b.remove());
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(rect.width)}' height='${Math.round(rect.height)}'><foreignObject width='100%' height='100%'>${new XMLSerializer().serializeToString(clone)}</foreignObject></svg>`;
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
      const canvas = document.createElement('canvas'); canvas.width = Math.round(rect.width * 2); canvas.height = Math.round(rect.height * 2);
      const ctx = canvas.getContext('2d'); if (!ctx) return setStatus('PNG failed.');
      ctx.scale(2, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, rect.width, rect.height); ctx.drawImage(img, 0, 0);
      canvas.toBlob(b => { if (!b) return setStatus('PNG failed.'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = exportName(); a.click(); setStatus('PNG exported from active panel.'); });
    } catch {
      setStatus('PNG export failed for this panel.');
    }
  };

  const onCopy = async () => { const txt = `TWILIGHT\nStation: ${station.name}\nLat/Lon/Alt: ${station.latitude}, ${station.longitude}, ${station.altitudeM} m\nUTC: ${new Date(activeUtc + 'Z').toISOString()}\nMode: ${mode}\nAnchor: ${anchorDef.label}\nSolar elevation: ${solar.elevationDeg.toFixed(2)}\nSolar azimuth: ${solar.azimuthDeg.toFixed(2)}\nCross-section azimuth: ${crossAz.toFixed(2)}\nTerminator-front azimuth: ${frontAz.toFixed(2)}`; try { await navigator.clipboard.writeText(txt); setStatus('Copied results to clipboard'); } catch { setStatus(txt); } };
  const diagnostics = results.filter(r => visibleThresholds.includes(r.threshold.key)).map(r => ({ threshold: r.threshold.label, eventTime: mode === 'manual' ? '' : new Date(activeUtc + 'Z').toISOString().slice(11, 16), xGroundKm: r.xGroundKm, groundAngleDeg: r.groundAngleDeg, angleAt90Deg: r.angleAt90Deg, angleAt110Deg: r.angleAt110Deg, status: r.status }));
  const stationLocalTime = station.timeZone ? new Intl.DateTimeFormat('sv-SE', { timeZone: station.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(activeUtc + 'Z')).replace(' ', 'T') : 'N/A';
  const toggleCombo = (t: ThresholdKey, h:number) => setTangentSelection(v => ({ ...v, [comboKey(t,h)]: !v[comboKey(t,h)] }));
  const addHeight = (h:number) => setActiveAnalysisHeights(v => [...new Set([...v, h])].sort((a,b)=>a-b));
  const removeHeight = (h:number) => setActiveAnalysisHeights(v => v.length > 1 ? v.filter(x => x !== h) : v);
  const resetDefaults = () => setTangentSelection(createDefaultTangentSelection(visibleThresholds, activeAnalysisHeights));
  const toggleOverlay = (k:keyof TangentOverlayOptions) => setTangentOverlays(o => ({ ...o, [k]: !o[k] }));
  const panels: Record<PanelKey, ReactNode> = {
    crossSection: <CrossSectionPanel results={filteredResults} tangentResults={tangentResults} solarAz={solar.azimuthDeg} crossAz={crossAz} timeUTC={new Date(activeUtc + 'Z').toISOString()} timeLocal={stationLocalTime} showIonosphereBands={showIonosphereBands} showTwilightShading={showTwilightShading} viewMode={crossSectionMode} onViewMode={setCrossSectionMode} overlays={tangentOverlays} isMain={main === 'crossSection'} />,
    timeline: <TimelineDiagnosticsPanel timeline={timeline} selectedHour={activeDate.getUTCHours() + activeDate.getUTCMinutes() / 60} elev={solar.elevationDeg} solarAz={solar.azimuthDeg} crossAz={crossAz} frontAz={frontAz} anchor={anchorDef} mode={mode} eventTime={mode === 'manual' ? '' : new Date(activeUtc + 'Z').toISOString().slice(11, 16)} status={status} diagnostics={diagnostics} isMain={main === 'timeline'} />,
    tangentTable: <TangentAnalysisTablePanel results={tangentResults} isMain={main === 'tangentTable'} />,
    tangentControls: <TangentSelectionPanel thresholds={defs.filter(d=>visibleThresholds.includes(d.key))} heights={activeAnalysisHeights} selection={tangentSelection} overlays={tangentOverlays} isMain={main === 'tangentControls'} onToggle={toggleCombo} onAddHeight={addHeight} onRemoveHeight={removeHeight} onShowAll={()=>setTangentSelection(setAllTangentSelections(visibleThresholds, activeAnalysisHeights, true))} onHideAll={()=>setTangentSelection(setAllTangentSelections(visibleThresholds, activeAnalysisHeights, false))} onDefaults={resetDefaults} onToggleOverlay={toggleOverlay} />,
    globalMap: <GlobalTerminatorMapPanel lat={station.latitude} lon={station.longitude} subsolarLat={solar.declinationDeg} subsolarLon={((new Date(activeUtc+'Z').getUTCHours()+new Date(activeUtc+'Z').getUTCMinutes()/60)-12)*-15} />,
    sunEarth3d: <SunEarthShadow3DPanel lat={station.latitude} lon={station.longitude} />
  };
  const right = rightPanelKeys(panelOrder, main);
  const panelShell = (k:PanelKey, state:'thumbnail'|'collapsed') => <div key={k} className={`panelSlot ${state}`}><div className='panelSlotBar'><strong>{panelTitle[k]}</strong><span><button onClick={()=>setMain(k)}>Enlarge</button><button onClick={()=>setPanelOrder(o=>movePanel(o,k,-1))}>↑</button><button onClick={()=>setPanelOrder(o=>movePanel(o,k,1))}>↓</button></span></div>{state==='thumbnail' && panels[k]}</div>;
  return <div className='app'><header className='compactHeader'><h1><strong>TWILIGHT</strong> — Terminator Web Interface for Local Inclination Geometry, Heights & Twilight</h1></header>
    <InputBar stations={stations} stationId={stationId} onStation={setStationId} customLat={customLat} customLon={customLon} customAltM={customAltM} onCustomLat={setCustomLat} onCustomLon={setCustomLon} onCustomAltM={setCustomAltM} customWarnings={stationId === 'custom' ? customValidation.warnings : []} date={date} onDate={setDate} manualTime={manualTime} onManualTime={setManualTime} mode={mode} onMode={setMode} anchor={anchor} onAnchor={setAnchor} onCompute={onCompute} onHowTo={() => setHowTo(true)} visibleThresholds={visibleThresholds} onToggleThreshold={k => setVisibleThresholds(v => v.includes(k) ? v.filter(x => x !== k) : [...v, k])} />
    <main><section className='left'>{panels[main]}</section><aside className='right'>{right.slice(0,2).map(k => panelShell(k,'thumbnail'))}{right.slice(2).map(k => panelShell(k,'collapsed'))}</aside></main>
    <ControlStrip onExport={onExport} onStep={onStep} onPng={onPng} onCopy={onCopy} status={status} showIonosphereBands={showIonosphereBands} showTwilightShading={showTwilightShading} onToggleIonosphere={() => setShowIonosphereBands(v => !v)} onToggleTwilight={() => setShowTwilightShading(v => !v)} /><ReferencesFooter /><HowToUseModal open={howTo} onClose={() => setHowTo(false)} /></div>;
}
