# Data sources and licences

Every outside source the game's Old Montréal and Old Port are built from, with its licence. The in-game credits
(js/menu.js, THE CITY) carry the same list in short. Raw downloads of the 2026-10 sweep are logged in
data/raw/sweep/DOWNLOADS.md (file, URL, size, licence).

## Map and city data
- **OpenStreetMap** (streets, footprints, names, businesses, opening hours, outdoor seating, entrances, building levels and
  roof shapes): © OpenStreetMap contributors, ODbL 1.0. Pulled through the Overpass API (data/fetch_osm.py, data/sweep_import.py).
- **Ville de Montréal open data** (donnees.montreal.ca), CC BY 4.0: terrain, shorelines, quays, roadways, sidewalks, rail,
  3D buildings, LiDAR heights and canopy (data/vmtl.py, city3d.py, lidar_bld.py); and, from the 2026-10 sweep: public trees
  (species, trunk DBH), fire hydrants, parking sign poles, large-park street furniture, built-heritage directory,
  subsidised murals, commercial occupancy survey 2025 (ground-floor businesses).
- **Gouvernement du Québec, MRNF**: Orthomosaïque 2018 aerial photos (data/ortho.py), CC BY 4.0.
- **BIXI Montréal** station list (GBFS feed), BIXI open data terms.

## Businesses
- **Overture Maps Foundation**, Places theme, release 2026-10-21.0: CDLA-Permissive-2.0. Its records merge several sources;
  the ones used here carry Meta, Microsoft, AllThePlaces (CC0) and **Foursquare OS Places** (Apache-2.0, © Foursquare Labs, Inc.;
  NOTICE kept below) attributions.
- Ville de Montréal commercial occupancy survey 2025 (CC BY 4.0) and OpenStreetMap (ODbL), merged in data/sweep_import.py.

Foursquare NOTICE (Apache-2.0): "The Foursquare OS Places dataset is licensed under the Apache License, Version 2.0" with
attribution to Foursquare Labs, Inc. This project changed the data: clipped to Old Montréal, filtered to street-level trades,
merged with the city survey and OSM.

## Murals
- **Artducommun**, mural on the Mission Old Brewery (Saint-Laurent and Viger, 2007, Programme graffitis et murales): placed on
  its wall from the city's own photo of it (Ville de Montréal, "Murales subventionnées", CC BY 4.0; image URL in
  data/raw/sweep/DOWNLOADS.md), cropped to the scroll-and-totem part that fits the city model's wall (assets/murals/).
  The dataset's two other murals in the box (Club Soda, 1110 Saint-Laurent) are a kilometre out of sight and not placed.

## Built heritage
- Ville de Montréal "édifices patrimoniaux" (CC BY 4.0): each building's name, type and year go into its facade record;
  buildings with no street photo of their own are dressed for their era and type (world.js heritageRecords).

## Street-level photos
- **Mapillary** images and map-feature detections: © Mapillary contributors, CC BY-SA 4.0 (data/mapillary.py,
  mly_views.py, facade_refs.py, sweep_views.py, sweep_piers.py). Used as references for facades and for the
  photo-versus-render sweep; the photos themselves are not shipped in the game.

## Streets (2026-12-22)
- `data/streets_real.py` (run `python3 -I data/streets_real.py`) reads what is already on disk and writes `data/streets_real.json`:
  every mapped crossing with its real marking (0 none, 1 two white lines, 2 zebra bars, 3 mapped but not said), tactile plates and lowered
  kerbs, from OpenStreetMap (ODbL). `js/world.js` paints and lowers the kerbs from it. No file, no crossings from it: the old rule runs.
  Its `sq` list holds the named squares that are mapped only as a paved area (Place Jacques-Cartier); `buildGround` in `js/world.js` paves
  their whole outline.
- `data/check_streets.js` measures the built world against the same data, street by street, and each named
  square's floor over its whole area. With the game open, in the console:
  `const C=await import('/data/check_streets.js'); console.log(C.text(await C.run()))`. It changes nothing in the game.
- `js/world.js`: `REAL_PAVING=true` lays each street in its mapped paving (false brings the setts back everywhere);
  `WALK_OUT` and `WALK_REAL` set the pavement width: 0 and true follow the city's surveyed kerbs, 0.5 and false bring back the
  wider pavements of 2026-11-27.
- `js/streetgnd.js` draws the wear on the ground (patches, cracks, joints, puddles, worn paint, iron covers). Add `?nostreetwear` to the
  address to see the ground without it.

## Shop fronts (2026-12-22)
- Each business stands once, at its mapped address (`data/realdata.json`), with the paint, door, awning and make read off its street photo
  where there is one (`data/storefronts.json`). What a photo does not settle is drawn from the business's own name, and never the same as
  another front in view: `js/shopkit.js` keeps the list of what stands where. No picture, logo or font was added.
- A bay with no known business is a quiet unit (blinds, papered windows, a hall, a workshop), not a made-up shop.
- `js/shopkit.js` the joinery (shopfronts, doors, awnings, cornices, roofs, downpipes); `js/shopwindow.js` the window displays and the rooms behind
  the doors; `js/signart.js` and `js/bizsigns.js` the signs; `js/shopart.js` the door cards, hours (real ones from OpenStreetMap where given),
  words on the glass, small neon, flags and the sharp windows near Miko; `js/chalk.js` the chalk boards.
- Signs in `assets/logos` are used where the folder is there. Without it every shop gets its own lettered sign.
- `data/check_fronts.js` walks every front in the playable area and counts what repeats. With the game open, in the console:
  `const C=await import('/data/check_fronts.js'); console.log(C.text(await C.run()))`. It changes nothing in the game.
  The counts before and after this work are at the foot of that file.

## Light, finish and interface (2026-12-22)
- Everything here is computed in the game: no picture, sound or data was added.
- `js/sunshade.js` draws the shade buildings throw on the streets and how much sky each spot sees, from the outlines already in
  `js/world.js`. It starts after play does, so it adds nothing to the load. Set `__miko.S.noShade=true` in the console to see without it;
  Graphics on Light turns it off.
- `js/core.js`: contact shadows, softer edges (`S.noAA=true` turns them off), the neutral daylight and calmer golden hour of Human vision, sky in the
  window panes, and wet ground that blurs what it mirrors except in puddles. Human vision's grade is `gradeD`; the other looks keep theirs.
- `js/chars2d.js`: hats and coats are worn only once their drawings are on the graphics card, and the drawings shrink until all of them fit on a
  phone (before, some people had no head for a few seconds, and on phones 742 drawings were left out).
- `js/hud.js`: the mini map, the street's name and the quest's note rest while she walks and come back when she stands, when something new
  happens or near the goal. Settings, HUD: When needed, Always, Hidden (kept as `miko.hudAll`, on this computer only).

## Not used (yet)
- Répertoire du patrimoine culturel du Québec, MURAL festival archive, Wikimedia Commons landmark photos: not fetched in
  this sweep (the city's heritage directory and murals dataset cover the area); list each author here if added.
- Foursquare OS Places direct download: gated behind an account on Hugging Face since 2025, so only its Overture copy is used.
