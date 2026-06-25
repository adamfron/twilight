import { TangentOverlayOptions, ThresholdDef, ThresholdKey } from '../types';
import { comboKey, DEFAULT_ACTIVE_TANGENT_HEIGHTS } from '../math/tangentSelection';
export function TangentSelectionPanel({ thresholds, heights, selection, overlays, isMain, onToggle, onAddHeight, onRemoveHeight, onShowAll, onHideAll, onDefaults, onToggleOverlay }: { thresholds: ThresholdDef[]; heights: number[]; selection: Record<string, boolean>; overlays: TangentOverlayOptions; isMain?: boolean; onToggle:(t:ThresholdKey,h:number)=>void; onAddHeight:(h:number)=>void; onRemoveHeight:(h:number)=>void; onShowAll:()=>void; onHideAll:()=>void; onDefaults:()=>void; onToggleOverlay:(k:keyof TangentOverlayOptions)=>void }) {
  const active = thresholds.flatMap(t => heights.map(h => selection[comboKey(t.key,h)])).filter(Boolean).length;
  const add = () => { const raw = prompt('Height in km'); const h = Number(raw); if (Number.isFinite(h) && h >= 0) onAddHeight(h); };
  return <div className='panel'><div className='panelHeader'><h3>Tangent Selection</h3><span className='statusText'>{active} active</span></div><div className='panelBody selectionPanel'>
    <div className='analysisControls'><button onClick={add}>Add height</button><button onClick={()=>onRemoveHeight(heights[heights.length-1])}>Remove height column</button><button onClick={onShowAll}>Show all</button><button onClick={onHideAll}>Hide all</button><button onClick={onDefaults}>Defaults</button></div>
    <div className='matrixWrap'><table className={!isMain?'compactTable':''}><thead><tr><th>Threshold</th>{heights.map(h => <th key={h}>{h} km</th>)}</tr></thead><tbody>{thresholds.map(t => <tr key={t.key}><td style={{color:t.color}}>{t.label}</td>{heights.map(h => <td key={h}><label className={selection[comboKey(t.key,h)]?'matrixCell active':'matrixCell'}><input type='checkbox' checked={!!selection[comboKey(t.key,h)]} onChange={()=>onToggle(t.key,h)} />✓</label></td>)}</tr>)}</tbody></table></div>
    <div className='analysisControls'>{(Object.keys(overlays) as Array<keyof TangentOverlayOptions>).map(k => <label key={k}><input type='checkbox' checked={overlays[k]} onChange={()=>onToggleOverlay(k)} /> {k.replace(/([A-Z])/g,' $1')}</label>)}</div>
    <div className='note'>Defaults: visible thresholds at {DEFAULT_ACTIVE_TANGENT_HEIGHTS.join(', ')} km. Overlay toggles affect drawing only.</div>
  </div></div>;
}
