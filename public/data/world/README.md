# World boundary data

Place frontend-ready world-boundary data here for future global terminator visualizations.

Expected path for the optional border dataset:

- `public/data/world/TM_WORLD_BORDERS-0.3.geojson`

The Vite app should fetch it with a base-aware URL such as:

```ts
`${import.meta.env.BASE_URL}data/world/TM_WORLD_BORDERS-0.3.geojson`
```

Prefer GeoJSON or TopoJSON in the browser. Convert original shapefiles to GeoJSON/TopoJSON before use; this app should not parse raw shapefiles directly unless a suitable dependency is already present and justified.
