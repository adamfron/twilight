export type TimeMode = 'morning' | 'evening' | 'manual';
export type ThresholdKey = 'horizon' | 'civil' | 'nautical' | 'astronomical';
export type CrossSectionViewMode = 'overview' | 'tangent';
export interface ThresholdDef { key: ThresholdKey; label: string; angleDeg: number; color: string; active: boolean; }
export interface Station { id: string; name: string; latitude: number; longitude: number; altitudeM: number; approx?: boolean; timeZone?: string; }
export interface SolarPosition { elevationDeg: number; azimuthDeg: number; declinationDeg: number; }
export interface ThresholdResult { threshold: ThresholdDef; xGroundKm: number; groundAngleDeg: number | null; angleAt90Deg: number | null; angleAt110Deg: number | null; status: string; warnings: string[]; curve: Array<{x:number;z:number}>; }
export interface TangentAnalysisResult { thresholdKey: ThresholdKey; thresholdLabel: string; thresholdAngleDeg: number; thresholdColor: string; heightKm: number; profileXKm: number | null; tangentAngleDeg: number | null; tangentGroundProjectionKm: number | null; signedDistanceFromStationKm: number | null; absoluteDistanceFromStationKm: number | null; status: string; }
export interface TangentOverlayOptions { profilePoints: boolean; tangents: boolean; groundProjections: boolean; angleMarkers: boolean; distanceBrackets: boolean; }
export type PanelKey = 'crossSection'|'timeline'|'tangentTable'|'tangentControls'|'globalMap'|'sunEarth3d';
export type PanelState = 'main'|'thumbnail'|'collapsed';
export interface TangentSelectionPair { thresholdKey: ThresholdKey; heightKm: number; }
export interface PanelConfig { key: PanelKey; title: string; order: number; state: PanelState; description?: string; status?: string; }
