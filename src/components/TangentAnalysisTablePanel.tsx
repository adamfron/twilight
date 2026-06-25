import { TangentAnalysisResult } from '../types';
const ok = (v: number | null) => v != null && Number.isFinite(v);
const fmt = (v: number | null, d=1) => ok(v) ? v!.toFixed(d) : 'N/A';
export function TangentAnalysisTablePanel({ results, isMain }: { results: TangentAnalysisResult[]; isMain?: boolean }) {
  const rows = isMain ? results : results.slice(0, 5);
  const okCount = results.filter(r => r.status === 'OK').length;
  return <div className='panel'><div className='panelHeader'><h3>Tangent Analysis Table</h3><span className='statusText'>{okCount}/{results.length} visible</span></div><div className='panelBody tablePanel'>
    {!isMain ? <div className='note'>Condensed summary. Enlarge for all tangent columns.</div> : null}
    <table className={!isMain ? 'compactTable' : ''}><thead><tr><th>Threshold</th><th>H [km]</th><th>x(H) [km]</th><th>tangent angle [deg]</th><th>tangent ground projection x0 [km]</th><th>signed distance from station [km]</th><th>abs distance [km]</th><th>status</th></tr></thead><tbody>{rows.map(r => <tr key={`${r.thresholdKey}-${r.heightKm}`}><td>{r.thresholdLabel}</td><td>{r.heightKm}</td><td>{fmt(r.profileXKm)}</td><td>{fmt(r.tangentAngleDeg,2)}</td><td>{fmt(r.tangentGroundProjectionKm)}</td><td>{fmt(r.signedDistanceFromStationKm)}</td><td>{fmt(r.absoluteDistanceFromStationKm)}</td><td>{r.status}</td></tr>)}</tbody></table>
  </div></div>;
}
