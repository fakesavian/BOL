import type maplibregl from "maplibre-gl";

/**
 * Shared basemap for every map on the site, so the hero preview and the Radar
 * product read as the same instrument rather than two different maps.
 */
export const mapStyle: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    "dark-basemap": {
      type: "raster",
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
      tileSize: 256,
      attribution: "Imagery © Esri and contributors",
    },
  },
  layers: [
    {
      id: "dark-basemap",
      type: "raster",
      source: "dark-basemap",
      paint: {
        "raster-opacity": 0.72,
        "raster-saturation": -0.45,
        "raster-contrast": 0.16,
        "raster-brightness-max": 0.7,
      },
    },
  ],
};
