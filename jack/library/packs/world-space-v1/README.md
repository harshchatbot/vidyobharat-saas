# world-space-v1 (2026-11-27, made for the Google Maps video)
Original SVG/canvas assets, free to use.
- `assets.mjs`: `A.<name>` SVG strings: gps_satellite, motorbike, map_pin, plane, wagon_phones, pink_palace (Jaipur-style facade), city_gate_berlin, concert_gate, cow, sun, planet_ringed, planet_red, planet_blue, mountain_road (no-signal), mobile_tower, scooter_ride (2 riders, phone mount).
- `globe.mjs`: `drawGlobe(ctx,{cx,cy,r,lon,lat,t,highlightIndia})` orthographic Earth with clouds + day/night; `project(lon,lat,opts)` -> [x,y,z>0 visible].
- `starfield.mjs`: `drawSpace(ctx,t,{w,h,drift})` stars, galaxy band, nebula.
- `world_map.svg` (2000x788 equirectangular, lat 84..-58, India highlighted) + `world_map.json`; `india_map.svg` (1000x1091, Jaipur at 272,371) + `india_map.json`.
- Map data: Natural Earth 1:10m, **India point-of-view file (official Indian boundaries, incl. J&K and Ladakh)**. Always use these for India maps.
Usage example: /mnt/project-files/jack-runs/2026-11-27-google-maps-v1/composition/index.html
