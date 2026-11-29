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

## Not used (yet)
- Répertoire du patrimoine culturel du Québec, MURAL festival archive, Wikimedia Commons landmark photos: not fetched in
  this sweep (the city's heritage directory and murals dataset cover the area); list each author here if added.
- Foursquare OS Places direct download: gated behind an account on Hugging Face since 2025, so only its Overture copy is used.
