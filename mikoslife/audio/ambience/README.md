# Location ambience for Miko's Life

Drop one long recording per sound bed in this folder, named exactly as below
(`.mp3`, `.m4a`, `.ogg`, `.wav` or `.flac`). Reload the game and it is picked up
automatically. Beds without a file use the built-in synthesized sound.

Press **M** for the map, then **B** to see where each bed plays.

| File | Where it plays | What to record |
|---|---|---|
| `highway` | Near Autoroute Bonaventure, the Ville-Marie trench, and the edges of the map | Steady expressway traffic heard from ~100–200 m: tyre roar and trucks, no close pass-bys |
| `traffic` | Ordinary asphalt streets (downtown, Griffintown) | City street traffic at night: cars passing at 30–50 km/h, a distant bus, the odd horn |
| `cobble` | Cobbled streets of Old Montréal | Footsteps on stone, people walking and talking (French and English), a distant calèche |
| `plaza` | Place Jacques-Cartier, Place d'Armes and other squares | A busy square: crowd murmur, a distant busker or street musician, laughter |
| `cafe` | Streets lined with restaurant terraces | Terrace dining: cutlery and glass clinks, close conversation, a door now and then |
| `park` | Parks and lawns | Night park: crickets, leaves in the breeze, an occasional bird or squirrel |
| `water` | Along the quays of the Old Port | Water lapping against stone quay walls, gentle |
| `open` | Pier tips, Cité du Havre (open river) | Wide open river: wind, choppier water, far-off city |
| `canal` | Lachine Canal and the locks | Calm canal water, trickle and rush at a lock gate, ducks |
| `marina` | The two marinas | Halyards clinking on masts, hulls creaking against docks, water slapping |
| `port` | Near the cruise ships (Grand Quai, Alexandra pier) | Ship generator hum, mooring lines creaking, gulls, terminal echo |
| `fair` | Around La Grande Roue and Quai Jacques-Cartier | Ferris wheel mechanism, kids, carnival music in the distance |
| `underpass` | Standing under the Bonaventure overpass | Traffic rumbling overhead with concrete echo, expansion-joint thumps |
| `city` | Everywhere, quietly underneath | Distant city night hum, no distinct events |

**Tips**
- 5–30 minutes each. Longer files repeat less, and the game starts each one at a random point.
- Steady background without loud close events works best (those are added as one-shots).
- Stereo, 44.1/48 kHz. 128–192 kbps MP3 or AAC (`.m4a`) keeps 30 minutes around 30–40 MB.

## One-shots (optional) → put them in `audio/oneshots/`

| File | When it plays |
|---|---|
| `ship_horn` | Every 1–2½ minutes when you're near a cruise ship (replaces the synthesized horn) |
