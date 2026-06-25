import { useEffect, useState } from 'react';

type Geometry = { type: string; coordinates: unknown };
type Feature = { geometry?: Geometry };
type FeatureCollection = { type?: string; features?: Feature[] };
const project = (lon: number, lat: number) => [((lon + 180) / 360) * 100, ((90 - lat) / 180) * 50];
const linePath = (coords: unknown): string => Array.isArray(coords) ? coords.map((p, i) => Array.isArray(p) ? `${i ? 'L' : 'M'} ${project(Number(p[0]), Number(p[1])).join(' ')}` : '').join(' ') : '';
const geometryPath = (g?: Geometry): string => {
  if (!g) return '';
  if (g.type === 'LineString') return linePath(g.coordinates);
  if (g.type === 'MultiLineString' || g.type === 'Polygon') return Array.isArray(g.coordinates) ? g.coordinates.map(linePath).join(' ') : '';
  if (g.type === 'MultiPolygon') return Array.isArray(g.coordinates) ? g.coordinates.flatMap(poly => Array.isArray(poly) ? poly.map(linePath) : []).join(' ') : '';
  return '';
};

export function GlobalTerminatorMapPanel({ lat, lon, subsolarLat, subsolarLon }: { lat:number; lon:number; subsolarLat:number; subsolarLon:number }) {
  const [message,setMessage]=useState('Loading world boundary GeoJSON…');
  const [paths,setPaths]=useState<string[]>([]);
  useEffect(()=>{ fetch(`${import.meta.env.BASE_URL}data/world/TM_WORLD_BORDERS-0.3.geojson`).then(r=>{ if(!r.ok) throw new Error('missing'); return r.json(); }).then((geo: FeatureCollection)=>{ const p=(geo.features ?? []).map(f=>geometryPath(f.geometry)).filter(Boolean); setPaths(p); setMessage(p.length ? 'World boundary GeoJSON loaded.' : 'World boundary GeoJSON loaded, but no drawable features were found.'); }).catch(()=>setMessage('World boundary GeoJSON not found. Place TM_WORLD_BORDERS-0.3.geojson in public/data/world/.')); },[]);
  const [sx,sy]=project(lon,lat), [ssx,ssy]=project(subsolarLon,subsolarLat), [t0x]=project(subsolarLon-90,0), [t1x]=project(subsolarLon+90,0);
  return <div className='panel'><div className='panelHeader'><h3>Global Terminator Map</h3></div><div className='panelBody mapSvgPanel'><svg viewBox='0 0 100 50'><rect width='100' height='50' fill='#e0f2fe'/>{paths.map((d,i)=><path key={i} d={d} stroke='#475569' strokeWidth='.12' fill='none'/>)}<path d={`M ${t0x} 0 Q ${ssx} 25 ${t1x} 50`} stroke='#334155' fill='none' strokeDasharray='2 2'/><circle cx={sx} cy={sy} r='1.3' fill='#dc2626'/><circle cx={ssx} cy={ssy} r='1.2' fill='#f59e0b'/><line x1={sx} y1={sy} x2={sx+8} y2={sy} stroke='#dc2626'/></svg><p className='note'>{message}</p><p className='note'>TODO: refine great-circle terminator and draw -6°, -12°, -18° twilight threshold lines.</p></div></div>;
}
