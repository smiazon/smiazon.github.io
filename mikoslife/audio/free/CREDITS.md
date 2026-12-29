# Free recordings: credits

Recordings that ship with the game in place of sounds that were made in code. `js/audio.js` plays `sfx/<name>_N.m4a` (a random take) for
the sound of that name, `js/ambience.js` plays `ambience/<bed>.m4a` as that location bed (the owner's own beds in `audio/ambience` win
where both exist), and the flat, the radio, the pig, the festival and the trains ask for theirs by name. Where a file is missing the old
synthesized sound plays. The Fanal console's recordings are in `audio/tv` (credits in `audio/tv/CREDITS.md`); the flat's drum kit uses
the kit samples there, and the snow paw steps (`crunch`) reuse the Fanal's snow steps (Corsica_S, CC0).

Downloaded on 2026-11-29 without any login from BigSoundBank.com (Joseph Sardin, every sound CC0), Wikimedia Commons (licence from each file
page), and the CC0 sample libraries of Versilian Studios on GitHub (VCSL, VSCO 2 Community Edition). Files were cut, trimmed of silence,
faded, peak-normalised (beds loudness-matched and cut to loop seamlessly) and re-encoded to AAC (.m4a, 44.1 kHz; mono effects, mono or
stereo beds as recorded).

Added on 2026-12-21 (the last sounds made in code, swapped for real ones), downloaded without any login from BigSoundBank.com (CC0) and
Wikimedia Commons, cut the same way; seamless loops (washer, dryer, fridgehum, kettle, skateroll) carry 0.06 s of wrap at each end, so they play
with loopStart 0.06 and loopEnd at the duration minus 0.06. A few are Kenney's CC0 foley (audio/library/kenney), re-encoded. Pitched: shimmer (0.89x),
sigh (1.2x), and second takes of a few at 0.9-1.15x. The originals stay in data/raw/sfx_src (git-ignored).

**Not CC0 (credit needed, also in the game's Credits):**
- CC BY-SA 4.0: `sfx/mr73_1` (Calvin411), `sfx/squeak_*` (grey squirrel, British Library recording), `takes/fair` (DrTrumpet), `sfx/xbell_*` (VincentLR, a level crossing's bell). Edited
  cuts of CC BY-SA files stay under CC BY-SA 4.0.
- CC BY 3.0: `sfx/chitter_*` (jnargus), `sfx/oink_1` (erdie). CC BY 4.0: `sfx/boat_*` (Work With Sounds / Werstas).
- Public domain: `sfx/siren_1` (lezer), `sfx/flush_1` (gradha), `sfx/taprun_1` and `sfx/tapoff_1` (stephan), `sfx/sigh_*` (soerena, pdsounds.org).

| File | Used by | Source page | Author | Original file | Licence |
|---|---|---|---|---|---|
| sfx/arrive_1.m4a | a waypoint reached | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios | sus_A4_r01_main.wav (Hand Chimes) | CC0 |
| sfx/boat_1.m4a | a boat on the river | [WWS MSThti.ogg](https://commons.wikimedia.org/wiki/File:WWS_MSThti.ogg) | Work With Sounds / Werstas (The Finnish Labour Museum) | WWS_MSThti.ogg | CC BY 4.0 |
| sfx/boat_2.m4a | a boat on the river | [WWS MSThti.ogg](https://commons.wikimedia.org/wiki/File:WWS_MSThti.ogg) | Work With Sounds / Werstas (The Finnish Labour Museum) | WWS_MSThti.ogg | CC BY 4.0 |
| sfx/boat_3.m4a | a boat on the river | [WWS MSThti.ogg](https://commons.wikimedia.org/wiki/File:WWS_MSThti.ogg) | Work With Sounds / Werstas (The Finnish Labour Museum) | WWS_MSThti.ogg | CC BY 4.0 |
| sfx/buzz_1.m4a | the flickering lamp | [Neon or transformer #1 (#2118)](https://bigsoundbank.com/neon-or-transformer-1-s2118.html) | Joseph Sardin (BigSoundBank) | 2118.flac | CC0 |
| sfx/buzz_2.m4a | the flickering lamp | [Neon or transformer #1 (#2118)](https://bigsoundbank.com/neon-or-transformer-1-s2118.html) | Joseph Sardin (BigSoundBank) | 2118.flac | CC0 |
| sfx/buzz_3.m4a | the flickering lamp | [Neon or transformer #1 (#2118)](https://bigsoundbank.com/neon-or-transformer-1-s2118.html) | Joseph Sardin (BigSoundBank) | 2118.flac | CC0 |
| sfx/camshutter_1.m4a | Miko's camera (items.js) | [Trigger of Camera #1 (#2394)](https://bigsoundbank.com/trigger-of-camera-1-s2394.html) | Joseph Sardin (BigSoundBank) | 2394.flac | CC0 |
| sfx/chimes_1.m4a | Chinatown wind chimes | [Cluster Chimes #1 (#2687)](https://bigsoundbank.com/cluster-chimes-1-s2687.html) | Joseph Sardin (BigSoundBank) | 2687.ogg | CC0 |
| sfx/chimes_2.m4a | Chinatown wind chimes | [Cluster Chimes #1 (#2687)](https://bigsoundbank.com/cluster-chimes-1-s2687.html) | Joseph Sardin (BigSoundBank) | 2687.ogg | CC0 |
| sfx/chimes_3.m4a | Chinatown wind chimes | [Cluster Chimes #1 (#2687)](https://bigsoundbank.com/cluster-chimes-1-s2687.html) | Joseph Sardin (BigSoundBank) | 2687.ogg | CC0 |
| sfx/chimes_4.m4a | Chinatown wind chimes | [Cluster Chimes #1 (#2687)](https://bigsoundbank.com/cluster-chimes-1-s2687.html) | Joseph Sardin (BigSoundBank) | 2687.ogg | CC0 |
| sfx/chitter_1.m4a | a raccoon or squirrel scolds | [Baby Raccoon Chatter 1.flac](https://commons.wikimedia.org/wiki/File:Baby_Raccoon_Chatter_1.flac) | jnargus | Baby_Raccoon_Chatter_1.flac | CC BY 3.0 |
| sfx/chitter_2.m4a | a raccoon or squirrel scolds | [Baby Raccoon Chatter 2.flac](https://commons.wikimedia.org/wiki/File:Baby_Raccoon_Chatter_2.flac) | jnargus | Baby_Raccoon_Chatter_2.flac | CC BY 3.0 |
| sfx/clack_1.m4a | trains over rail joints | [Freight train passes Phelan, startles Canadian geese.flac](https://commons.wikimedia.org/wiki/File:Freight_train_passes_Phelan,_startles_Canadian_geese.flac) | Extemporalist | Freight_train_passes_Phelan,_startles_Canadian_geese.flac | CC0 |
| sfx/clack_2.m4a | trains over rail joints | [Freight train passes Phelan, startles Canadian geese.flac](https://commons.wikimedia.org/wiki/File:Freight_train_passes_Phelan,_startles_Canadian_geese.flac) | Extemporalist | Freight_train_passes_Phelan,_startles_Canadian_geese.flac | CC0 |
| sfx/clack_3.m4a | trains over rail joints | [Freight train passes Phelan, startles Canadian geese.flac](https://commons.wikimedia.org/wiki/File:Freight_train_passes_Phelan,_startles_Canadian_geese.flac) | Extemporalist | Freight_train_passes_Phelan,_startles_Canadian_geese.flac | CC0 |
| sfx/clack_4.m4a | trains over rail joints | [Freight train passes Phelan, startles Canadian geese.flac](https://commons.wikimedia.org/wiki/File:Freight_train_passes_Phelan,_startles_Canadian_geese.flac) | Extemporalist | Freight_train_passes_Phelan,_startles_Canadian_geese.flac | CC0 |
| sfx/click_1.m4a | the flat: TV, records, aquarium, seats (home.js) | [Old switch (#0540)](https://bigsoundbank.com/old-switch-s0540.html) | Joseph Sardin (BigSoundBank) | 0540.ogg | CC0 |
| sfx/click_2.m4a | the flat: TV, records, aquarium, seats (home.js) | [Old switch (#0540)](https://bigsoundbank.com/old-switch-s0540.html) | Joseph Sardin (BigSoundBank) | 0540.ogg | CC0 |
| sfx/click_3.m4a | the flat: TV, records, aquarium, seats (home.js) | [Old switch (#0540)](https://bigsoundbank.com/old-switch-s0540.html) | Joseph Sardin (BigSoundBank) | 0540.ogg | CC0 |
| sfx/click_4.m4a | the flat: TV, records, aquarium, seats (home.js) | [Old switch (#0540)](https://bigsoundbank.com/old-switch-s0540.html) | Joseph Sardin (BigSoundBank) | 0540.ogg | CC0 |
| sfx/clink_1.m4a | map waypoint, café terraces | [Cheers, small wineglass #1 (#1325)](https://bigsoundbank.com/cheers-small-wineglass-1-s1325.html) | Joseph Sardin (BigSoundBank) | 1325.flac | CC0 |
| sfx/confetti_1.m4a | festival confetti cannons (festival.js) | [Firecrackers (#0919)](https://bigsoundbank.com/firecrackers-s0919.html) | Joseph Sardin (BigSoundBank) | 0919.ogg | CC0 |
| sfx/confetti_2.m4a | festival confetti cannons (festival.js) | [Firecrackers (#0919)](https://bigsoundbank.com/firecrackers-s0919.html) | Joseph Sardin (BigSoundBank) | 0919.ogg | CC0 |
| sfx/crackle_1.m4a | a fireplace through a window | [Fireplace #3 (#2855)](https://bigsoundbank.com/fireplace-3-s2855.html) | Joseph Sardin (BigSoundBank) | 2855.ogg | CC0 |
| sfx/crackle_2.m4a | a fireplace through a window | [Fireplace #3 (#2855)](https://bigsoundbank.com/fireplace-3-s2855.html) | Joseph Sardin (BigSoundBank) | 2855.ogg | CC0 |
| sfx/crackle_3.m4a | a fireplace through a window | [Fireplace #3 (#2855)](https://bigsoundbank.com/fireplace-3-s2855.html) | Joseph Sardin (BigSoundBank) | 2855.ogg | CC0 |
| sfx/crackle_4.m4a | a fireplace through a window | [Fireplace #3 (#2855)](https://bigsoundbank.com/fireplace-3-s2855.html) | Joseph Sardin (BigSoundBank) | 2855.ogg | CC0 |
| sfx/discover_1.m4a | a place found (three notes mixed) | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios | glock_medium_C5_01.wav, _G5_01, _C6_01 (Glockenspiel) | CC0 |
| sfx/door_1.m4a | the flat door (home.js) | [Whoosh #6 (#1799)](https://bigsoundbank.com/whoosh-6-s1799.html) | Joseph Sardin (BigSoundBank) | 1799.flac | CC0 |
| sfx/drip_1.m4a | rain drips | [Drops of water #1 (#1384)](https://bigsoundbank.com/drops-of-water-1-s1384.html) | Joseph Sardin (BigSoundBank) | 1384.flac | CC0 |
| sfx/drip_2.m4a | rain drips | [Drops of water #1 (#1384)](https://bigsoundbank.com/drops-of-water-1-s1384.html) | Joseph Sardin (BigSoundBank) | 1384.flac | CC0 |
| sfx/drip_3.m4a | rain drips | [Drops of water #1 (#1384)](https://bigsoundbank.com/drops-of-water-1-s1384.html) | Joseph Sardin (BigSoundBank) | 1384.flac | CC0 |
| sfx/drip_4.m4a | rain drips | [Drops of water #1 (#1384)](https://bigsoundbank.com/drops-of-water-1-s1384.html) | Joseph Sardin (BigSoundBank) | 1384.flac | CC0 |
| sfx/fwreport_1.m4a | festival fireworks (festival.js) | [Fireworks #1 (#0831)](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin (BigSoundBank) | 0831.ogg | CC0 |
| sfx/fwreport_2.m4a | festival fireworks (festival.js) | [Fireworks #1 (#0831)](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin (BigSoundBank) | 0831.ogg | CC0 |
| sfx/fwreport_3.m4a | festival fireworks (festival.js) | [Fireworks #1 (#0831)](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin (BigSoundBank) | 0831.ogg | CC0 |
| sfx/fwreport_4.m4a | festival fireworks (festival.js) | [Fireworks #1 (#0831)](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin (BigSoundBank) | 0831.ogg | CC0 |
| sfx/fwreport_5.m4a | festival fireworks (festival.js) | [Fireworks #1 (#0831)](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin (BigSoundBank) | 0831.ogg | CC0 |
| sfx/fwreport_6.m4a | festival fireworks (festival.js) | [Fireworks #1 (#0831)](https://bigsoundbank.com/fireworks-s0831.html) | Joseph Sardin (BigSoundBank) | 0831.ogg | CC0 |
| sfx/kibble_1.m4a | the flat: Miko eats (home.js); an apple, not kibble | [Apple crunched #1 (#1113)](https://bigsoundbank.com/apple-crunched-1-s1113.html) | Joseph Sardin (BigSoundBank) | 1113.flac | CC0 |
| sfx/kibble_2.m4a | the flat: Miko eats (home.js); an apple, not kibble | [Apple crunched #1 (#1113)](https://bigsoundbank.com/apple-crunched-1-s1113.html) | Joseph Sardin (BigSoundBank) | 1113.flac | CC0 |
| sfx/kibble_3.m4a | the flat: Miko eats (home.js); an apple, not kibble | [Apple crunched #1 (#1113)](https://bigsoundbank.com/apple-crunched-1-s1113.html) | Joseph Sardin (BigSoundBank) | 1113.flac | CC0 |
| sfx/mr73_1.m4a | the métro ride | [MR-73 depart Metro de Montreal.ogg](https://commons.wikimedia.org/wiki/File:MR-73_depart_Metro_de_Montreal.ogg) | Calvin411 | MR-73_depart_Metro_de_Montreal.ogg | CC BY-SA 4.0 (this cut stays CC BY-SA 4.0) |
| sfx/oink_1.m4a | Truffle the pig (events.js) | [Pig grunt - Erdie.ogg](https://commons.wikimedia.org/wiki/File:Pig_grunt_-_Erdie.ogg) | erdie | Pig_grunt_-_Erdie.ogg | CC BY 3.0 |
| sfx/pencil_1.m4a | the wall map ring (wallmap.js) | [Pencil #2 (#3233)](https://bigsoundbank.com/pencil-2-s3233.html) | Joseph Sardin (BigSoundBank) | 3233.flac | CC0 |
| sfx/pencil_2.m4a | the wall map ring (wallmap.js) | [Pencil #2 (#3233)](https://bigsoundbank.com/pencil-2-s3233.html) | Joseph Sardin (BigSoundBank) | 3233.flac | CC0 |
| sfx/piano_c3.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_C3_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/piano_c4.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_C4_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/piano_c5.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_C5_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/piano_c6.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_C6_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/piano_g3.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_G3_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/piano_g4.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_G4_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/piano_g5.m4a | the flat keyboard (homeplay.js) | [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios | UR1_G5_mf_RR1.wav (Keys/Upright Nr1) | CC0 |
| sfx/radiostatic.m4a | the radio between stations (radio.js) | [Radio, frequency sweep #1 (#2617)](https://bigsoundbank.com/radio-frequency-sweep-1-s2617.html) | Joseph Sardin (BigSoundBank) | 2617.flac | CC0 |
| sfx/rumble_1.m4a | passing trains and the métro under the street (trains.js, wow.js) | [Old metro, interior (#3040)](https://bigsoundbank.com/old-metro-interior-s3040.html) | Joseph Sardin (BigSoundBank) | 3040.ogg | CC0 |
| sfx/rustle_1.m4a | leaves in a park | [Wind in a Tree (#0659)](https://bigsoundbank.com/wind-in-a-tree-s0659.html) | Joseph Sardin (BigSoundBank) | 0659.flac | CC0 |
| sfx/rustle_2.m4a | leaves in a park | [Wind in a Tree (#0659)](https://bigsoundbank.com/wind-in-a-tree-s0659.html) | Joseph Sardin (BigSoundBank) | 0659.flac | CC0 |
| sfx/rustle_3.m4a | leaves in a park | [Wind in a Tree (#0659)](https://bigsoundbank.com/wind-in-a-tree-s0659.html) | Joseph Sardin (BigSoundBank) | 0659.flac | CC0 |
| sfx/rustle_4.m4a | leaves in a park | [Wind in a Tree (#0659)](https://bigsoundbank.com/wind-in-a-tree-s0659.html) | Joseph Sardin (BigSoundBank) | 0659.flac | CC0 |
| sfx/scan_1.m4a | the drone scan | [Autofocus Canon D600 (#0688)](https://bigsoundbank.com/autofocus-canon-d600-s0688.html) | Joseph Sardin (BigSoundBank) | 0688.ogg | CC0 |
| sfx/scan_2.m4a | the drone scan | [Autofocus Canon D600 (#0688)](https://bigsoundbank.com/autofocus-canon-d600-s0688.html) | Joseph Sardin (BigSoundBank) | 0688.ogg | CC0 |
| sfx/siren_1.m4a | a siren downtown | [American police siren i.ogg](https://commons.wikimedia.org/wiki/File:American_police_siren_i.ogg) | lezer | American_police_siren_i.ogg | Public domain |
| sfx/splash_1.m4a | Miko: a paw in a puddle | [Splash, Small #1 (#1529)](https://bigsoundbank.com/splash-small-1-s1529.html) | Joseph Sardin (BigSoundBank) | 1529.flac | CC0 |
| sfx/splash_2.m4a | Miko: a paw in a puddle | [Splash, small #4 (#1532)](https://bigsoundbank.com/splash-small-4-s1532.html) | Joseph Sardin (BigSoundBank) | 1532.flac | CC0 |
| sfx/squeak_1.m4a | a squirrel runs off | [Grey Squirrel (Sciurus carolinensis) (W1CDR0001470 BD12).ogg](https://commons.wikimedia.org/wiki/File:Grey_Squirrel_(Sciurus_carolinensis)_(W1CDR0001470_BD12).ogg) | British Library wildlife recording (no recordist named on the file page) | Grey_Squirrel_(Sciurus_carolinensis)_(W1CDR0001470_BD12).ogg | CC BY-SA 4.0 (these cuts stay CC BY-SA 4.0) |
| sfx/squeak_2.m4a | a squirrel runs off | [Grey Squirrel (Sciurus carolinensis) (W1CDR0001470 BD12).ogg](https://commons.wikimedia.org/wiki/File:Grey_Squirrel_(Sciurus_carolinensis)_(W1CDR0001470_BD12).ogg) | British Library wildlife recording (no recordist named on the file page) | Grey_Squirrel_(Sciurus_carolinensis)_(W1CDR0001470_BD12).ogg | CC BY-SA 4.0 (these cuts stay CC BY-SA 4.0) |
| sfx/squeak_3.m4a | a squirrel runs off | [Grey Squirrel (Sciurus carolinensis) (W1CDR0001470 BD12).ogg](https://commons.wikimedia.org/wiki/File:Grey_Squirrel_(Sciurus_carolinensis)_(W1CDR0001470_BD12).ogg) | British Library wildlife recording (no recordist named on the file page) | Grey_Squirrel_(Sciurus_carolinensis)_(W1CDR0001470_BD12).ogg | CC BY-SA 4.0 (these cuts stay CC BY-SA 4.0) |
| sfx/stamp_1.m4a | the postcard stamp | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios | Cajon_hit2_pp_rr1.wav (Cajon) | CC0 |
| sfx/step_soil_1.m4a | Miko: paw steps on soil and gravel (pitched up) | [Steps on the Twigs (#1301)](https://bigsoundbank.com/steps-on-the-twigs-s1301.html) | Joseph Sardin (BigSoundBank) | 1301.flac | CC0 |
| sfx/step_soil_2.m4a | Miko: paw steps on soil and gravel (pitched up) | [Steps on the Twigs (#1301)](https://bigsoundbank.com/steps-on-the-twigs-s1301.html) | Joseph Sardin (BigSoundBank) | 1301.flac | CC0 |
| sfx/step_soil_3.m4a | Miko: paw steps on soil and gravel (pitched up) | [Steps on the Twigs (#1301)](https://bigsoundbank.com/steps-on-the-twigs-s1301.html) | Joseph Sardin (BigSoundBank) | 1301.flac | CC0 |
| sfx/step_soil_4.m4a | Miko: paw steps on soil and gravel (pitched up) | [Steps on the Twigs (#1301)](https://bigsoundbank.com/steps-on-the-twigs-s1301.html) | Joseph Sardin (BigSoundBank) | 1301.flac | CC0 |
| sfx/thunder_1.m4a | storm thunder | [Thunder #1 (#2718)](https://bigsoundbank.com/thunder-s2718.html) | Joseph Sardin (BigSoundBank) | 2718.flac | CC0 |
| sfx/thunder_2.m4a | storm thunder | [Thunder #2 (#3113)](https://bigsoundbank.com/thunder-2-s3113.html) | Joseph Sardin (BigSoundBank) | 3113.flac | CC0 |
| sfx/tub_1.m4a | the flat: getting into the tub (home.js) | [Swirl in the water (#0192)](https://bigsoundbank.com/swirl-in-the-water-s0192.html) | Joseph Sardin (BigSoundBank) | 0192.ogg | CC0 |
| sfx/tub_2.m4a | the flat: getting into the tub (home.js) | [Swirl in the water (#0192)](https://bigsoundbank.com/swirl-in-the-water-s0192.html) | Joseph Sardin (BigSoundBank) | 0192.ogg | CC0 |
| sfx/tub_3.m4a | the flat: getting into the tub (home.js) | [Swirl in the water (#0192)](https://bigsoundbank.com/swirl-in-the-water-s0192.html) | Joseph Sardin (BigSoundBank) | 0192.ogg | CC0 |
| sfx/tub_4.m4a | the flat: getting into the tub (home.js) | [Swirl in the water (#0192)](https://bigsoundbank.com/swirl-in-the-water-s0192.html) | Joseph Sardin (BigSoundBank) | 0192.ogg | CC0 |
| sfx/unlock_1.m4a | an item earned (three notes mixed) | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios | sus_C5_r01_main.wav, sus_E5, sus_C6 (Hand Chimes) | CC0 |
| sfx/wish_1.m4a | a shooting star | [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios | windchimes_slowDesc1.wav (Mark Trees) | CC0 |
| sfx/step_stone_1.m4a | Miko: paw steps on stone (pitched up; a shoe on parquet) | [Footsteps, Shoe on Parquet (#0376)](https://bigsoundbank.com/sound-s0376.html) | Joseph Sardin (BigSoundBank) | 0376.flac | CC0 |
| sfx/step_stone_2.m4a | Miko: paw steps on stone (pitched up; a shoe on parquet) | [Footsteps, Shoe on Parquet (#0376)](https://bigsoundbank.com/sound-s0376.html) | Joseph Sardin (BigSoundBank) | 0376.flac | CC0 |
| sfx/step_stone_3.m4a | Miko: paw steps on stone (pitched up; a shoe on parquet) | [Footsteps, Shoe on Parquet (#0376)](https://bigsoundbank.com/sound-s0376.html) | Joseph Sardin (BigSoundBank) | 0376.flac | CC0 |
| sfx/step_stone_4.m4a | Miko: paw steps on stone (pitched up; a shoe on parquet) | [Footsteps, Shoe on Parquet (#0376)](https://bigsoundbank.com/sound-s0376.html) | Joseph Sardin (BigSoundBank) | 0376.flac | CC0 |
| sfx/step_wood_1.m4a | Miko: paw steps on wood (pitched up; bare feet on wooden stairs) | [Footsteps (barefoot on wooden stairs) (#0181)](https://bigsoundbank.com/sound-s0181.html) | Joseph Sardin (BigSoundBank) | 0181.ogg | CC0 |
| sfx/step_wood_2.m4a | Miko: paw steps on wood (pitched up; bare feet on wooden stairs) | [Footsteps (barefoot on wooden stairs) (#0181)](https://bigsoundbank.com/sound-s0181.html) | Joseph Sardin (BigSoundBank) | 0181.ogg | CC0 |
| sfx/step_wood_3.m4a | Miko: paw steps on wood (pitched up; bare feet on wooden stairs) | [Footsteps (barefoot on wooden stairs) (#0181)](https://bigsoundbank.com/sound-s0181.html) | Joseph Sardin (BigSoundBank) | 0181.ogg | CC0 |
| sfx/step_wood_4.m4a | Miko: paw steps on wood (pitched up; bare feet on wooden stairs) | [Footsteps (barefoot on wooden stairs) (#0181)](https://bigsoundbank.com/sound-s0181.html) | Joseph Sardin (BigSoundBank) | 0181.ogg | CC0 |
| sfx/step_grass_1.m4a | Miko: paw steps on grass (pitched up; steps in short grass) | [Steps in the short grass (#0854)](https://bigsoundbank.com/sound-s0854.html) | Joseph Sardin (BigSoundBank) | 0854.ogg | CC0 |
| sfx/step_grass_2.m4a | Miko: paw steps on grass (pitched up; steps in short grass) | [Steps in the short grass (#0854)](https://bigsoundbank.com/sound-s0854.html) | Joseph Sardin (BigSoundBank) | 0854.ogg | CC0 |
| sfx/step_grass_3.m4a | Miko: paw steps on grass (pitched up; steps in short grass) | [Steps in the short grass (#0854)](https://bigsoundbank.com/sound-s0854.html) | Joseph Sardin (BigSoundBank) | 0854.ogg | CC0 |
| sfx/step_grass_4.m4a | Miko: paw steps on grass (pitched up; steps in short grass) | [Steps in the short grass (#0854)](https://bigsoundbank.com/sound-s0854.html) | Joseph Sardin (BigSoundBank) | 0854.ogg | CC0 |
| sfx/step_soft_1.m4a | Miko: paw steps on soft ground (pitched up; slippers on a wooden floor) | [feet (slipper on floor) (#0373)](https://bigsoundbank.com/sound-s0373.html) | Joseph Sardin (BigSoundBank) | 0373.ogg | CC0 |
| sfx/step_soft_2.m4a | Miko: paw steps on soft ground (pitched up; slippers on a wooden floor) | [feet (slipper on floor) (#0373)](https://bigsoundbank.com/sound-s0373.html) | Joseph Sardin (BigSoundBank) | 0373.ogg | CC0 |
| sfx/step_soft_3.m4a | Miko: paw steps on soft ground (pitched up; slippers on a wooden floor) | [feet (slipper on floor) (#0373)](https://bigsoundbank.com/sound-s0373.html) | Joseph Sardin (BigSoundBank) | 0373.ogg | CC0 |
| sfx/step_soft_4.m4a | Miko: paw steps on soft ground (pitched up; slippers on a wooden floor) | [feet (slipper on floor) (#0373)](https://bigsoundbank.com/sound-s0373.html) | Joseph Sardin (BigSoundBank) | 0373.ogg | CC0 |
| sfx/tvstatic_1.m4a | the flat: TV static between channels (home.js) | [Zapping (#2134)](https://bigsoundbank.com/sound-s2134.html) | Joseph Sardin (BigSoundBank) | 2134.flac | CC0 |
| sfx/bowl_1.m4a | the flat: the water bowl, when no lapping take is there (home.js) | [Water fountain for cat or dog (#0717)](https://bigsoundbank.com/sound-s0717.html) | Joseph Sardin (BigSoundBank) | 0717.ogg | CC0 |
| sfx/bowl_2.m4a | the flat: the water bowl, when no lapping take is there (home.js) | [Water fountain for cat or dog (#0717)](https://bigsoundbank.com/sound-s0717.html) | Joseph Sardin (BigSoundBank) | 0717.ogg | CC0 |
| sfx/jet_1.m4a | a jet passing overhead | [Jet airliner overhead.ogg](https://commons.wikimedia.org/wiki/File:Jet_airliner_overhead.ogg) | Jud McCranie | Jet_airliner_overhead.ogg | CC BY-SA 4.0 (this cut stays CC BY-SA 4.0) |
| ambience/cafe.m4a | café terraces bed | [Small Restaurant Conversations (#3542)](https://bigsoundbank.com/small-restaurant-conversations-s3542.html) | Joseph Sardin (BigSoundBank) | 3542.ogg | CC0 |
| ambience/city.m4a | city night hum, everywhere | [Paris by Night (#0680)](https://bigsoundbank.com/paris-by-night-s0680.html) | Joseph Sardin (BigSoundBank) | 0680.ogg | CC0 |
| takes/fair.m4a | screams and calls at the carnival, cut from it (carnsound.js) | [Wurstelprater Wien 2024 Sombrero Karusell.ogg](https://commons.wikimedia.org/wiki/File:Wurstelprater_Wien_2024_Sombrero_Karusell.ogg) | DrTrumpet | Wurstelprater_Wien_2024_Sombrero_Karusell.ogg | CC BY-SA 4.0 (this cut stays CC BY-SA 4.0) |
| ambience/highway.m4a | highway bed | [Highway (#0122)](https://bigsoundbank.com/highway-s0122.html) | Joseph Sardin (BigSoundBank) | 0122.ogg | CC0 |
| ambience/marina.m4a | marina bed | [Pontoon, marina (#1444)](https://bigsoundbank.com/pontoon-marina-s1444.html) | Joseph Sardin (BigSoundBank) | 1444.ogg | CC0 |
| ambience/park.m4a | parks bed (crickets) | [Campaign at Night #4 (#1880)](https://bigsoundbank.com/campaign-at-night-4-s1880.html) | Joseph Sardin (BigSoundBank) | 1880.ogg | CC0 |
| ambience/traffic.m4a | street traffic bed | [Street and Roads (#0608)](https://bigsoundbank.com/street-and-roads-s0608.html) | Joseph Sardin (BigSoundBank) | 0608.ogg | CC0 |
| ambience/underpass.m4a | under the overpass bed | [Under a highway bridge (#0123)](https://bigsoundbank.com/under-a-highway-bridge-s0123.html) | Joseph Sardin (BigSoundBank) | 0123.ogg | CC0 |
| ambience/wind.m4a | wind on the heights and in storms (audio.js) | [Wind in the Trees (#0904)](https://bigsoundbank.com/forest-wind-in-the-trees-s0904.html) | Joseph Sardin (BigSoundBank) | 0904.ogg | CC0 |
| sfx/flush_1.m4a | the flat's toilets (flatact.js) | [Flushing the toilet.ogg](https://commons.wikimedia.org/wiki/File:Flushing_the_toilet.ogg) | gradha | Flushing_the_toilet.ogg | Public domain |
| sfx/taprun_1.m4a | a flat tap running, looped (flatact.js) | [Faucet water into sink.ogg](https://commons.wikimedia.org/wiki/File:Faucet_water_into_sink.ogg) | stephan | Faucet_water_into_sink.ogg | Public domain |
| sfx/tapoff_1.m4a | a flat tap turned off, the drain (flatact.js) | [Faucet water into sink.ogg](https://commons.wikimedia.org/wiki/File:Faucet_water_into_sink.ogg) | stephan | Faucet_water_into_sink.ogg | Public domain |
| sfx/bag_1.m4a | the bag opened and closed (inventory.js) | [Canvas bag on floor (#0576)](https://bigsoundbank.com/canvas-bag-on-floor-s0576.html) | Joseph Sardin (BigSoundBank) | 0576.ogg | CC0 |
| sfx/bag_2.m4a | the bag opened and closed (inventory.js) | [Canvas bag on floor (#0576)](https://bigsoundbank.com/canvas-bag-on-floor-s0576.html) | Joseph Sardin (BigSoundBank) | 0576.ogg | CC0 |
| sfx/bag_3.m4a | the bag opened and closed (inventory.js) | [Canvas bag on floor (#0576)](https://bigsoundbank.com/canvas-bag-on-floor-s0576.html) | Joseph Sardin (BigSoundBank) | 0576.ogg | CC0 |
| sfx/blow_1.m4a | blowing the bubble wand, the lantern out (tools/bubbles.js, tools/lantern.js) | [Blow hard #1 (#1602)](https://bigsoundbank.com/blow-hard-1-s1602.html) | Joseph Sardin (BigSoundBank) | 1602.flac | CC0 |
| sfx/blow_2.m4a | blowing the bubble wand, the lantern out (tools/bubbles.js, tools/lantern.js) | [Blow hard #1 (#1602)](https://bigsoundbank.com/blow-hard-1-s1602.html) | Joseph Sardin (BigSoundBank) | 1602.flac | CC0 |
| sfx/bounce_1.m4a | the ball bouncing (tools/ball.js) | [Ball Rebounds (#1045)](https://bigsoundbank.com/ball-rebounds-s1045.html) | Joseph Sardin (BigSoundBank) | 1045.flac | CC0 |
| sfx/bounce_2.m4a | the ball bouncing (tools/ball.js) | [Ball Rebounds (#1045)](https://bigsoundbank.com/ball-rebounds-s1045.html) | Joseph Sardin (BigSoundBank) | 1045.flac | CC0 |
| sfx/bounce_3.m4a | the ball bouncing (tools/ball.js) | [Ball Rebounds (#1045)](https://bigsoundbank.com/ball-rebounds-s1045.html) | Joseph Sardin (BigSoundBank) | 1045.flac | CC0 |
| sfx/chess_1.m4a | a chess piece set down (chess.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactWood_light_000-003.ogg | CC0 |
| sfx/chess_2.m4a | a chess piece set down (chess.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactWood_light_000-003.ogg | CC0 |
| sfx/chess_3.m4a | a chess piece set down (chess.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactWood_light_000-003.ogg | CC0 |
| sfx/chess_4.m4a | a chess piece set down (chess.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactWood_light_000-003.ogg | CC0 |
| sfx/clapper_1.m4a | the western film set's slate (audio.js) | [Clapperboard (#1011)](https://bigsoundbank.com/clapperboard-s1011.html) | Joseph Sardin (BigSoundBank) | 1011.flac | CC0 |
| sfx/clapper_2.m4a | the western film set's slate (audio.js) | [Clapperboard (#1011)](https://bigsoundbank.com/clapperboard-s1011.html) | Joseph Sardin (BigSoundBank) | 1011.flac | CC0 |
| sfx/clapper_3.m4a | the western film set's slate (audio.js) | [Clapperboard (#1011)](https://bigsoundbank.com/clapperboard-s1011.html) | Joseph Sardin (BigSoundBank) | 1011.flac | CC0 |
| sfx/claps_1.m4a | onlookers clapping a frisbee streak (tools/frisbee.js) | [Applause #1 (#1765)](https://bigsoundbank.com/applause-1-s1765.html) | Joseph Sardin (BigSoundBank) | 1765.ogg | CC0 |
| sfx/claps_2.m4a | onlookers clapping a frisbee streak (tools/frisbee.js) | [Applause #1 (#1765)](https://bigsoundbank.com/applause-1-s1765.html) | Joseph Sardin (BigSoundBank) | 1765.ogg | CC0 |
| sfx/cloth_1.m4a | a toy out of the pouch, tucked away (tools/held.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | cloth1-4.ogg | CC0 |
| sfx/cloth_2.m4a | a toy out of the pouch, tucked away (tools/held.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | cloth1-4.ogg | CC0 |
| sfx/cloth_3.m4a | a toy out of the pouch, tucked away (tools/held.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | cloth1-4.ogg | CC0 |
| sfx/cloth_4.m4a | a toy out of the pouch, tucked away (tools/held.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | cloth1-4.ogg | CC0 |
| sfx/crewchat_1.m4a | the film crew's murmur (audio.js) | [Crowd of 50-60 People #1 (#3515)](https://bigsoundbank.com/crowd-of-50-60-people-1-s3515.html) | Joseph Sardin (BigSoundBank) | 3515.ogg | CC0 |
| sfx/crewchat_2.m4a | the film crew's murmur (audio.js) | [Crowd of 50-60 People #1 (#3515)](https://bigsoundbank.com/crowd-of-50-60-people-1-s3515.html) | Joseph Sardin (BigSoundBank) | 3515.ogg | CC0 |
| sfx/crewchat_3.m4a | the film crew's murmur (audio.js) | [Crowd of 50-60 People #1 (#3515)](https://bigsoundbank.com/crowd-of-50-60-people-1-s3515.html) | Joseph Sardin (BigSoundBank) | 3515.ogg | CC0 |
| sfx/drag_1.m4a | a drag on a joint (homelife.js, homevibe.js) | [Cigarette #1 (#2132)](https://bigsoundbank.com/cigarette-1-s2132.html) | Joseph Sardin (BigSoundBank) | 2132.flac | CC0 |
| sfx/drag_2.m4a | a drag on a joint (homelife.js, homevibe.js) | [Cigarette #2 (#2133)](https://bigsoundbank.com/cigarette-2-s2133.html) | Joseph Sardin (BigSoundBank) | 2133.flac | CC0 |
| sfx/dreamchime_1.m4a | the dream: two-legged, floating, waking (dream.js) | [Chimes "butterfly" #1 (#2087)](https://bigsoundbank.com/chimes-butterfly-1-s2087.html) | Joseph Sardin (BigSoundBank) | 2087.flac | CC0 |
| sfx/dreamchime_2.m4a | the dream: two-legged, floating, waking (dream.js) | [Chimes "butterfly" #1 (#2087)](https://bigsoundbank.com/chimes-butterfly-1-s2087.html) | Joseph Sardin (BigSoundBank) | 2087.flac | CC0 |
| sfx/dryer_1.m4a | the flat's dryer running, a seamless loop (flatact.js) | [Washing machine in drying mode (#0106)](https://bigsoundbank.com/washing-machine-in-drying-mode-s0106.html) | Joseph Sardin (BigSoundBank) | 0106.ogg | CC0 |
| sfx/exhale_1.m4a | the breath out after (homelife.js, homevibe.js) | [Sigh by the Mouth (#1405)](https://bigsoundbank.com/sigh-by-the-mouth-s1405.html) | Joseph Sardin (BigSoundBank) | 1405.flac | CC0 |
| sfx/exhale_2.m4a | the breath out after (homelife.js, homevibe.js) | [Sigh by the Mouth (#1405)](https://bigsoundbank.com/sigh-by-the-mouth-s1405.html) | Joseph Sardin (BigSoundBank) | 1405.flac | CC0 |
| sfx/exit_1.m4a | out of the door, a soft high ting (audio.js) | [Chimes "butterfly" #1 (#2087)](https://bigsoundbank.com/chimes-butterfly-1-s2087.html) | Joseph Sardin (BigSoundBank) | 2087.flac | CC0 |
| sfx/fizz_1.m4a | the bath bomb fizzing (flatact.js) | [Sparkling water (#0230)](https://bigsoundbank.com/sparkling-water-s0230.html) | Joseph Sardin (BigSoundBank) | 0230.ogg | CC0 |
| sfx/flick_1.m4a | menu move (menu.js) | [Turned Page (#0164)](https://bigsoundbank.com/turned-page-s0164.html) | Joseph Sardin (BigSoundBank) | 0164.ogg | CC0 |
| sfx/fork_1.m4a | a fork on a plate (homelife.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactPlate_light_000-002.ogg | CC0 |
| sfx/fork_2.m4a | a fork on a plate (homelife.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactPlate_light_000-002.ogg | CC0 |
| sfx/fork_3.m4a | a fork on a plate (homelife.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactPlate_light_000-002.ogg | CC0 |
| sfx/fridgeclick_1.m4a | the fridge's compressor stopping (flatlife.js) | [Fridge (#1157)](https://bigsoundbank.com/fridge-s1157.html) | Joseph Sardin (BigSoundBank) | 1157.ogg | CC0 |
| sfx/fridgehum_1.m4a | the fridge's hum, a seamless loop (flatlife.js); the lava lamp's hum, low-passed (flatact.js) | [Fridge (#1157)](https://bigsoundbank.com/fridge-s1157.html) | Joseph Sardin (BigSoundBank) | 1157.ogg | CC0 |
| sfx/fridgeopen_1.m4a | the fridge opened (homelife.js) | [Fridge door (#1158)](https://bigsoundbank.com/fridge-door-s1158.html) | Joseph Sardin (BigSoundBank) | 1158.ogg | CC0 |
| sfx/fridgeopen_2.m4a | the fridge opened (homelife.js) | [Fridge door (#1158)](https://bigsoundbank.com/fridge-door-s1158.html) | Joseph Sardin (BigSoundBank) | 1158.ogg | CC0 |
| sfx/fridgeshut_1.m4a | the fridge shut (homelife.js) | [Fridge door (#1158)](https://bigsoundbank.com/fridge-door-s1158.html) | Joseph Sardin (BigSoundBank) | 1158.ogg | CC0 |
| sfx/fridgeshut_2.m4a | the fridge shut (homelife.js) | [Fridge door (#1158)](https://bigsoundbank.com/fridge-door-s1158.html) | Joseph Sardin (BigSoundBank) | 1158.ogg | CC0 |
| sfx/heater_1.m4a | the baseboard heater ticking as it warms (flatlife.js) | [Heat expansion (#3093)](https://bigsoundbank.com/heat-expansion-s3093.html) | Joseph Sardin (BigSoundBank) | 3093.ogg | CC0 |
| sfx/heater_2.m4a | the baseboard heater ticking as it warms (flatlife.js) | [Heat expansion (#3093)](https://bigsoundbank.com/heat-expansion-s3093.html) | Joseph Sardin (BigSoundBank) | 3093.ogg | CC0 |
| sfx/heater_3.m4a | the baseboard heater ticking as it warms (flatlife.js) | [Heat expansion (#3093)](https://bigsoundbank.com/heat-expansion-s3093.html) | Joseph Sardin (BigSoundBank) | 3093.ogg | CC0 |
| sfx/heater_4.m4a | the baseboard heater ticking as it warms (flatlife.js) | [Heat expansion (#3093)](https://bigsoundbank.com/heat-expansion-s3093.html) | Joseph Sardin (BigSoundBank) | 3093.ogg | CC0 |
| sfx/icam_1.m4a | the instant camera's clicks (instantcam.js) | [Instamatic, Triggering #1 (#2821)](https://bigsoundbank.com/instamatic-triggering-1-s2821.html) | Joseph Sardin (BigSoundBank) | 2821.flac | CC0 |
| sfx/icam_2.m4a | the instant camera's clicks (instantcam.js) | [Instamatic, Triggering #1 (#2821)](https://bigsoundbank.com/instamatic-triggering-1-s2821.html) | Joseph Sardin (BigSoundBank) | 2821.flac | CC0 |
| sfx/icamwhirr_1.m4a | the instant camera's print coming out (instantcam.js) | [Calculator-printer #1 (#3553)](https://bigsoundbank.com/calculator-printer-1-s3553.html) | Joseph Sardin (BigSoundBank) | 3553.flac | CC0 |
| sfx/kettle_1.m4a | the kettle heating, a seamless loop (homelife.js) | [Electric kettle #2 (#1154)](https://bigsoundbank.com/electric-kettle-2-s1154.html) | Joseph Sardin (BigSoundBank) | 1154.ogg | CC0 |
| sfx/key_1.m4a | the bag's selection tick (inventory.js) | [Typewriter, Key (#2842)](https://bigsoundbank.com/typewriter-key-s2842.html) | Joseph Sardin (BigSoundBank) | 2842.flac | CC0 |
| sfx/kick_1.m4a | the ball kicked, the phone fetch toy landing (tools/ball.js, phone/gamekit.js) | [Ball Kicked (#1044)](https://bigsoundbank.com/ball-kicked-s1044.html) | Joseph Sardin (BigSoundBank) | 1044.flac | CC0 |
| sfx/kick_2.m4a | the ball kicked, the phone fetch toy landing (tools/ball.js, phone/gamekit.js) | [Ball Kicked (#1044)](https://bigsoundbank.com/ball-kicked-s1044.html) | Joseph Sardin (BigSoundBank) | 1044.flac | CC0 |
| sfx/kick_3.m4a | the ball kicked, the phone fetch toy landing (tools/ball.js, phone/gamekit.js) | [Ball Kicked (#1044)](https://bigsoundbank.com/ball-kicked-s1044.html) | Joseph Sardin (BigSoundBank) | 1044.flac | CC0 |
| sfx/kick_4.m4a | the ball kicked, the phone fetch toy landing (tools/ball.js, phone/gamekit.js) | [Ball Kicked (#1044)](https://bigsoundbank.com/ball-kicked-s1044.html) | Joseph Sardin (BigSoundBank) | 1044.flac | CC0 |
| sfx/kick_5.m4a | the ball kicked, the phone fetch toy landing (tools/ball.js, phone/gamekit.js) | [Ball Kicked (#1044)](https://bigsoundbank.com/ball-kicked-s1044.html) | Joseph Sardin (BigSoundBank) | 1044.flac | CC0 |
| sfx/land_1.m4a | the phone pigeons game, a landing (phone/gamekit.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactSoft_heavy_000-001.ogg | CC0 |
| sfx/land_2.m4a | the phone pigeons game, a landing (phone/gamekit.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactSoft_heavy_000-001.ogg | CC0 |
| sfx/latch_1.m4a | a door shut in the flat (homelife.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | doorClose_1-4.ogg | CC0 |
| sfx/latch_2.m4a | a door shut in the flat (homelife.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | doorClose_1-4.ogg | CC0 |
| sfx/latch_3.m4a | a door shut in the flat (homelife.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | doorClose_1-4.ogg | CC0 |
| sfx/latch_4.m4a | a door shut in the flat (homelife.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | doorClose_1-4.ogg | CC0 |
| sfx/lighter_1.m4a | a lighter (homelife.js, homevibe.js, tools/lantern.js) | [Lighter (#0049)](https://bigsoundbank.com/lighter-s0049.html) | Joseph Sardin (BigSoundBank) | 0049.ogg | CC0 |
| sfx/lighter_2.m4a | a lighter (homelife.js, homevibe.js, tools/lantern.js) | [Lighter (#0049)](https://bigsoundbank.com/lighter-s0049.html) | Joseph Sardin (BigSoundBank) | 0049.ogg | CC0 |
| sfx/mbox_as.m4a | a music box, A#4 (as mbox_gs) | [Music box, A# #1 (#1866)](https://bigsoundbank.com/music-box-ad-1-s1866.html) | Joseph Sardin (BigSoundBank) | 1866.flac | CC0 |
| sfx/mbox_c.m4a | a music box, C5 (as mbox_gs) | [Music box, C #1 (#1867)](https://bigsoundbank.com/music-box-c-1-s1867.html) | Joseph Sardin (BigSoundBank) | 1867.flac | CC0 |
| sfx/mbox_ds.m4a | a music box, D#5 (as mbox_gs) | [Music box, D# #1 (#1869)](https://bigsoundbank.com/music-box-dd-1-s1869.html) | Joseph Sardin (BigSoundBank) | 1869.flac | CC0 |
| sfx/mbox_f.m4a | a music box, F5 (as mbox_gs) | [Music box, F #1 (#1870)](https://bigsoundbank.com/music-box-f-1-s1870.html) | Joseph Sardin (BigSoundBank) | 1870.flac | CC0 |
| sfx/mbox_g.m4a | a music box, G5 (as mbox_gs) | [Music box, G #1 (#1871)](https://bigsoundbank.com/music-box-g-1-s1871.html) | Joseph Sardin (BigSoundBank) | 1871.flac | CC0 |
| sfx/mbox_gs.m4a | a music box, G#4: the jingle, small rewards, the call tones, the phone games, the console (audio.js, flatact.js, flatplants.js, inventory.js, flatpc.js, phone/gamekit.js, tvconsole.js) | [Music box, G# #1 (#1865)](https://bigsoundbank.com/music-box-gd-1-s1865.html) | Joseph Sardin (BigSoundBank) | 1865.flac | CC0 |
| sfx/nose_1.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/nose_2.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/nose_3.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/nose_4.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/nose_5.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/nose_6.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/nose_7.m4a | Miko's sniffs, short single puffs (audio.js sniffVoice) | [Dogs Breathing (#1547)](https://bigsoundbank.com/dogs-breathing-s1547.html) | Joseph Sardin (BigSoundBank) | 1547 (cut from the Fanal's tv/shared/sniff_2, _3) | CC0 |
| sfx/ovending_1.m4a | the oven timer (homelife.js) | [Microwave Bell (#1631)](https://bigsoundbank.com/microwave-bell-s1631.html) | Joseph Sardin (BigSoundBank) | 1631.flac | CC0 |
| sfx/page_1.m4a | a page turned (flatact.js, homelife.js, menu.js) | [Pages that Turn #5 (#2212)](https://bigsoundbank.com/pages-that-turn-5-s2212.html) | Joseph Sardin (BigSoundBank) | 2212.flac | CC0 |
| sfx/page_2.m4a | a page turned (flatact.js, homelife.js, menu.js) | [Pages that Turn #5 (#2212)](https://bigsoundbank.com/pages-that-turn-5-s2212.html) | Joseph Sardin (BigSoundBank) | 2212.flac | CC0 |
| sfx/page_3.m4a | a page turned (flatact.js, homelife.js, menu.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | bookFlip1.ogg | CC0 |
| sfx/page_4.m4a | a page turned (flatact.js, homelife.js, menu.js) | [Turned Page (#0164)](https://bigsoundbank.com/turned-page-s0164.html) | Joseph Sardin (BigSoundBank) | 0164.ogg | CC0 |
| sfx/paper_1.m4a | the fridge note (fridgenote.js); menu back (menu.js) | [Paper (#0785)](https://bigsoundbank.com/paper-s0785.html) | Joseph Sardin (BigSoundBank) | 0785.ogg | CC0 |
| sfx/paper_2.m4a | the fridge note (fridgenote.js); menu back (menu.js) | [Paper (#0785)](https://bigsoundbank.com/paper-s0785.html) | Joseph Sardin (BigSoundBank) | 0785.ogg | CC0 |
| sfx/paper_3.m4a | the fridge note (fridgenote.js); menu back (menu.js) | [Paper (#0785)](https://bigsoundbank.com/paper-s0785.html) | Joseph Sardin (BigSoundBank) | 0785.ogg | CC0 |
| sfx/paper_4.m4a | the fridge note (fridgenote.js); menu back (menu.js) | [Paper (#0785)](https://bigsoundbank.com/paper-s0785.html) | Joseph Sardin (BigSoundBank) | 0785.ogg | CC0 |
| sfx/penclick_1.m4a | the laser pointer on and off (tools/laser.js) | [Pen click (#0613)](https://bigsoundbank.com/pen-click-s0613.html) | Joseph Sardin (BigSoundBank) | 0613.ogg | CC0 |
| sfx/penclick_2.m4a | the laser pointer on and off (tools/laser.js) | [Pen click (#0613)](https://bigsoundbank.com/pen-click-s0613.html) | Joseph Sardin (BigSoundBank) | 0613.ogg | CC0 |
| sfx/penclick_3.m4a | the laser pointer on and off (tools/laser.js) | [Pen click (#0613)](https://bigsoundbank.com/pen-click-s0613.html) | Joseph Sardin (BigSoundBank) | 0613.ogg | CC0 |
| sfx/pocket_1.m4a | a pocket's click (inventory.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | metalClick.ogg, beltHandle1-2.ogg | CC0 |
| sfx/pocket_2.m4a | a pocket's click (inventory.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | metalClick.ogg, beltHandle1-2.ogg | CC0 |
| sfx/pocket_3.m4a | a pocket's click (inventory.js) | [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio) | Kenney (kenney.nl) | metalClick.ogg, beltHandle1-2.ogg | CC0 |
| sfx/pop_1.m4a | bubbles, the ball put away, the phone (tools/bubbles.js, tools/ball.js, phone/phone.js) | [Bubbles Burst (#1074)](https://bigsoundbank.com/bubbles-burst-s1074.html) | Joseph Sardin (BigSoundBank) | 1074.flac | CC0 |
| sfx/pop_2.m4a | bubbles, the ball put away, the phone (tools/bubbles.js, tools/ball.js, phone/phone.js) | [Bubbles Burst (#1074)](https://bigsoundbank.com/bubbles-burst-s1074.html) | Joseph Sardin (BigSoundBank) | 1074.flac | CC0 |
| sfx/pop_3.m4a | bubbles, the ball put away, the phone (tools/bubbles.js, tools/ball.js, phone/phone.js) | [Bubbles Burst (#1074)](https://bigsoundbank.com/bubbles-burst-s1074.html) | Joseph Sardin (BigSoundBank) | 1074.flac | CC0 |
| sfx/pop_4.m4a | bubbles, the ball put away, the phone (tools/bubbles.js, tools/ball.js, phone/phone.js) | [Bubbles Burst (#1074)](https://bigsoundbank.com/bubbles-burst-s1074.html) | Joseph Sardin (BigSoundBank) | 1074.flac | CC0 |
| sfx/pop_5.m4a | bubbles, the ball put away, the phone (tools/bubbles.js, tools/ball.js, phone/phone.js) | [Bubbles Burst (#1074)](https://bigsoundbank.com/bubbles-burst-s1074.html) | Joseph Sardin (BigSoundBank) | 1074.flac | CC0 |
| sfx/pop_6.m4a | bubbles, the ball put away, the phone (tools/bubbles.js, tools/ball.js, phone/phone.js) | [Bubbles Burst (#1074)](https://bigsoundbank.com/bubbles-burst-s1074.html) | Joseph Sardin (BigSoundBank) | 1074.flac | CC0 |
| sfx/pour_1.m4a | tea poured (homelife.js) | [Hot water in mug #1 (#1155)](https://bigsoundbank.com/hot-water-in-mug-s1155.html) | Joseph Sardin (BigSoundBank) | 1155.flac | CC0 |
| sfx/pour_2.m4a | tea poured (homelife.js) | [Hot water in mug #1 (#1155)](https://bigsoundbank.com/hot-water-in-mug-s1155.html) | Joseph Sardin (BigSoundBank) | 1155.flac | CC0 |
| sfx/pourwine_1.m4a | wine poured (homelife.js) | [Serving Wine #1 (#1721)](https://bigsoundbank.com/serving-wine-1-s1721.html) | Joseph Sardin (BigSoundBank) | 1721.flac | CC0 |
| sfx/pourwine_2.m4a | wine poured (homelife.js) | [Serving Wine #1 (#1721)](https://bigsoundbank.com/serving-wine-1-s1721.html) | Joseph Sardin (BigSoundBank) | 1721.flac | CC0 |
| sfx/shimmer_1.m4a | the discovery film's opening swell (audio.js), pitched down | [Chimes "Dream" #1 (#2079)](https://bigsoundbank.com/chimes-dream-1-s2079.html) | Joseph Sardin (BigSoundBank) | 2079.flac | CC0 |
| sfx/sigh_1.m4a | Miko's sigh, settling (audio.js: onboard.js, dream.js), pitched up | [Dog.ogg](https://commons.wikimedia.org/wiki/File:Dog.ogg) | soerena (pdsounds.org) | Dog.ogg | Public domain (PD-pdsounds) |
| sfx/sigh_2.m4a | Miko's sigh, settling (audio.js: onboard.js, dream.js), pitched up | [Dog.ogg](https://commons.wikimedia.org/wiki/File:Dog.ogg) | soerena (pdsounds.org) | Dog.ogg | Public domain (PD-pdsounds) |
| sfx/sit_1.m4a | a flatmate sitting; a toy caught (homelife.js, tools/held.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactSoft_medium_000-002.ogg | CC0 |
| sfx/sit_2.m4a | a flatmate sitting; a toy caught (homelife.js, tools/held.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactSoft_medium_000-002.ogg | CC0 |
| sfx/sit_3.m4a | a flatmate sitting; a toy caught (homelife.js, tools/held.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactSoft_medium_000-002.ogg | CC0 |
| sfx/skateknock_1.m4a | the skateboard set down and picked up (tools/skateboard.js) | [Parisian Skate Park Ambience #2 (#3544)](https://bigsoundbank.com/parisian-skate-park-ambience-2-s3544.html) | Joseph Sardin (BigSoundBank) | 3544.ogg | CC0 |
| sfx/skateknock_2.m4a | the skateboard set down and picked up (tools/skateboard.js) | [Parisian Skate Park Ambience #2 (#3544)](https://bigsoundbank.com/parisian-skate-park-ambience-2-s3544.html) | Joseph Sardin (BigSoundBank) | 3544.ogg | CC0 |
| sfx/skateroll_1.m4a | the skateboard's roll, a seamless loop under its soft low-pass (tools/skatesound.js) | [Trash can rolling on a road #1 (#1287)](https://bigsoundbank.com/trash-can-rolling-on-a-road-1-s1287.html) | Joseph Sardin (BigSoundBank) | 1287.ogg | CC0 |
| sfx/sparkle_1.m4a | the dream's double jump (dream.js) | [Chimes "Dream" #1 (#2079)](https://bigsoundbank.com/chimes-dream-1-s2079.html) | Joseph Sardin (BigSoundBank) | 2079.flac | CC0 |
| sfx/sparkle_2.m4a | the dream's double jump (dream.js) | [Chimes "Dream" #1 (#2079)](https://bigsoundbank.com/chimes-dream-1-s2079.html) | Joseph Sardin (BigSoundBank) | 2079.flac | CC0 |
| sfx/sprinkle_1.m4a | sprinkled on the dough (homelife.js) | [Cereal in bowl #1 (#2071)](https://bigsoundbank.com/cereal-in-bowl-1-s2071.html) | Joseph Sardin (BigSoundBank) | 2071.flac | CC0 |
| sfx/sprinkle_2.m4a | sprinkled on the dough (homelife.js) | [Cereal in bowl #1 (#2071)](https://bigsoundbank.com/cereal-in-bowl-1-s2071.html) | Joseph Sardin (BigSoundBank) | 2071.flac | CC0 |
| sfx/stir_1.m4a | cookie dough stirred (homelife.js) | [Spoon into a Mug of Coffee (#0410)](https://bigsoundbank.com/spoon-into-a-mug-of-coffee-s0410.html) | Joseph Sardin (BigSoundBank) | 0410.ogg | CC0 |
| sfx/stir_2.m4a | cookie dough stirred (homelife.js) | [Spoon into a Mug of Coffee (#0410)](https://bigsoundbank.com/spoon-into-a-mug-of-coffee-s0410.html) | Joseph Sardin (BigSoundBank) | 0410.ogg | CC0 |
| sfx/stir_3.m4a | cookie dough stirred (homelife.js) | [Spoon into a Mug of Coffee (#0410)](https://bigsoundbank.com/spoon-into-a-mug-of-coffee-s0410.html) | Joseph Sardin (BigSoundBank) | 0410.ogg | CC0 |
| sfx/swish_1.m4a | the frisbee and the phone fetch throw, the dream's jump, the kite (tools/frisbee.js, phone/gamekit.js, dream.js, tools/kite.js) | [Whoosh #3 (#1795)](https://bigsoundbank.com/whoosh-3-s1795.html) | Joseph Sardin (BigSoundBank) | 1795.flac | CC0 |
| sfx/swish_2.m4a | the frisbee and the phone fetch throw, the dream's jump, the kite (tools/frisbee.js, phone/gamekit.js, dream.js, tools/kite.js) | [Whoosh #3 (#1795)](https://bigsoundbank.com/whoosh-3-s1795.html) | Joseph Sardin (BigSoundBank) | 1795.flac | CC0 |
| sfx/swish_3.m4a | the frisbee and the phone fetch throw, the dream's jump, the kite (tools/frisbee.js, phone/gamekit.js, dream.js, tools/kite.js) | [Whoosh #4 (#1796)](https://bigsoundbank.com/whoosh-4-s1796.html) | Joseph Sardin (BigSoundBank) | 1796.flac | CC0 |
| sfx/swish_4.m4a | the frisbee and the phone fetch throw, the dream's jump, the kite (tools/frisbee.js, phone/gamekit.js, dream.js, tools/kite.js) | [Whoosh #4 (#1796)](https://bigsoundbank.com/whoosh-4-s1796.html) | Joseph Sardin (BigSoundBank) | 1796.flac | CC0 |
| sfx/swoosh_1.m4a | the phone's open, close and back; the console's rows and guide (phone/phone.js, tvconsole.js) | [Whoosh #5 (#1797)](https://bigsoundbank.com/whoosh-5-s1797.html) | Joseph Sardin (BigSoundBank) | 1797.flac | CC0 |
| sfx/swoosh_2.m4a | the phone's open, close and back; the console's rows and guide (phone/phone.js, tvconsole.js) | [Whoosh #5 (#1797)](https://bigsoundbank.com/whoosh-5-s1797.html) | Joseph Sardin (BigSoundBank) | 1797.flac | CC0 |
| sfx/tap_1.m4a | the phone: moving through icons and lists (phone/phone.js) | [Finger on Smartphone (#2650)](https://bigsoundbank.com/finger-on-smartphone-s2650.html) | Joseph Sardin (BigSoundBank) | 2650.ogg | CC0 |
| sfx/tap_2.m4a | the phone: moving through icons and lists (phone/phone.js) | [Finger on Smartphone (#2650)](https://bigsoundbank.com/finger-on-smartphone-s2650.html) | Joseph Sardin (BigSoundBank) | 2650.ogg | CC0 |
| sfx/tap_3.m4a | the phone: moving through icons and lists (phone/phone.js) | [Finger on Smartphone (#2650)](https://bigsoundbank.com/finger-on-smartphone-s2650.html) | Joseph Sardin (BigSoundBank) | 2650.ogg | CC0 |
| sfx/tap_4.m4a | the phone: moving through icons and lists (phone/phone.js) | [Finger on Smartphone (#2650)](https://bigsoundbank.com/finger-on-smartphone-s2650.html) | Joseph Sardin (BigSoundBank) | 2650.ogg | CC0 |
| sfx/ticktock_1.m4a | the hall clock (flatlife.js) | [Clock (#0007)](https://bigsoundbank.com/clock-s0007.html) | Joseph Sardin (BigSoundBank) | 0007.ogg | CC0 |
| sfx/ticktock_2.m4a | the hall clock (flatlife.js) | [Clock (#0007)](https://bigsoundbank.com/clock-s0007.html) | Joseph Sardin (BigSoundBank) | 0007.ogg | CC0 |
| sfx/tock_1.m4a | the frisbee caught, hitting a wall, landing (tools/frisbee.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactPlate_light_003-004.ogg, impactGeneric_light_000.ogg | CC0 |
| sfx/tock_2.m4a | the frisbee caught, hitting a wall, landing (tools/frisbee.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactPlate_light_003-004.ogg, impactGeneric_light_000.ogg | CC0 |
| sfx/tock_3.m4a | the frisbee caught, hitting a wall, landing (tools/frisbee.js) | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) | Kenney (kenney.nl) | impactPlate_light_003-004.ogg, impactGeneric_light_000.ogg | CC0 |
| sfx/vacuum_1.m4a | the phone nap game's robot vacuum (phone/gamekit.js) | [Robot vacuum, back to the base (#1624)](https://bigsoundbank.com/robot-vacuum-s1624.html) | Joseph Sardin (BigSoundBank) | 1624.ogg | CC0 |
| sfx/warm_1.m4a | the phone nap game, a contented breath (phone/gamekit.js) | [Sigh by the nose (#1404)](https://bigsoundbank.com/sigh-by-the-nose-s1404.html) | Joseph Sardin (BigSoundBank) | 1404.ogg | CC0 |
| sfx/warm_2.m4a | the phone nap game, a contented breath (phone/gamekit.js) | [Sigh by the nose (#1404)](https://bigsoundbank.com/sigh-by-the-nose-s1404.html) | Joseph Sardin (BigSoundBank) | 1404.ogg | CC0 |
| sfx/washer_1.m4a | the flat's washer running, a seamless loop (flatact.js) | [Washing machine in drying mode (#0106)](https://bigsoundbank.com/washing-machine-in-drying-mode-s0106.html) | Joseph Sardin (BigSoundBank) | 0106.ogg | CC0 |
| sfx/xbell_1.m4a | the level crossing's bell (audio.js: xing.js) | [Il segnale acustico di un passaggio a livello automatico.wav](https://commons.wikimedia.org/wiki/File:Il_segnale_acustico_di_un_passaggio_a_livello_automatico.wav) | VincentLR | Il_segnale_acustico_di_un_passaggio_a_livello_automatico.wav | CC BY-SA 4.0 (these cuts stay CC BY-SA 4.0) |
| sfx/xbell_2.m4a | the level crossing's bell (audio.js: xing.js) | [Il segnale acustico di un passaggio a livello automatico.wav](https://commons.wikimedia.org/wiki/File:Il_segnale_acustico_di_un_passaggio_a_livello_automatico.wav) | VincentLR | Il_segnale_acustico_di_un_passaggio_a_livello_automatico.wav | CC BY-SA 4.0 (these cuts stay CC BY-SA 4.0) |
| sfx/xbell_3.m4a | the level crossing's bell (audio.js: xing.js) | [Il segnale acustico di un passaggio a livello automatico.wav](https://commons.wikimedia.org/wiki/File:Il_segnale_acustico_di_un_passaggio_a_livello_automatico.wav) | VincentLR | Il_segnale_acustico_di_un_passaggio_a_livello_automatico.wav | CC BY-SA 4.0 (these cuts stay CC BY-SA 4.0) |
| ambience/plaza.m4a | the squares' crowd, when the owner's rare plaza bed sits out (ambience.js), a seamless loop | [Crowd of 50-60 People #1 (#3515)](https://bigsoundbank.com/crowd-of-50-60-people-1-s3515.html) | Joseph Sardin (BigSoundBank) | 3515.ogg | CC0 |
| sfx/keys_1.m4a | the house keys at the door (walkhome.js) | [Keys in a hand (#0445)](https://bigsoundbank.com/keys-in-a-hand-s0445.html) | Joseph Sardin (BigSoundBank) | 0445.m4a | CC0 |
| sfx/keys_2.m4a | the house keys at the door (walkhome.js) | [Keys in a hand (#0445)](https://bigsoundbank.com/keys-in-a-hand-s0445.html) | Joseph Sardin (BigSoundBank) | 0445.m4a | CC0 |
| sfx/keys_3.m4a | the house keys at the door (walkhome.js) | [Keys in a hand (#0445)](https://bigsoundbank.com/keys-in-a-hand-s0445.html) | Joseph Sardin (BigSoundBank) | 0445.m4a | CC0 |
| sfx/keylock_1.m4a | the key in the lock (walkhome.js) | [Keys and lock #4 (#2417)](https://bigsoundbank.com/keys-and-lock-4-s2417.html) | Joseph Sardin (BigSoundBank) | 2417.m4a | CC0 |
| ambience/carousel.m4a | the carnival's merry-go-round (carnsound.js), a seamless loop | [Old merry-go-round (#2674)](https://bigsoundbank.com/old-merry-go-round-s2674.html) | Joseph Sardin (BigSoundBank) | 2674.m4a | CC0 |
| ambience/riders.m4a | the riders' cries at the carnival (carnsound.js) | [Attraction: flying chairs (#1462)](https://bigsoundbank.com/attraction-flying-chairs-s1462.html), [Rollercoaster Goudurix #1 (#1453)](https://bigsoundbank.com/rollercoaster-goudurix-1-s1453.html), [Goudurix #2 (#1454)](https://bigsoundbank.com/rollercoaster-goudurix-2-s1454.html), [OzIris #2 (#1458)](https://bigsoundbank.com/rollercoaster-oziris-2-s1458.html) | Joseph Sardin (BigSoundBank) | 1462, 1453, 1454, 1458.m4a | CC0 |
| guitar/ac_*.m4a | the Martin's strings (guitar.js) | [Spanish classical guitar](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html) | roberto@zenvoid.org, FreePats | SpanishClassicalGuitar-SFZ+FLAC-20190618 | CC0 |
| guitar/el_*.m4a | the Telecaster's and the Stratocaster's strings (guitar.js) | [FSBS Electric Guitar Clean #1](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html) | FreePats | EGuitarFSBS-clean-bridge-small-SFZ+FLAC-20260807 | CC0 |
| guitar/ba_*.m4a | the bass's strings (guitar.js) | [Bass Guitar YR, finger](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html) | Andrea Biasior, FreePats | FingerBassYR-SFZ+FLAC-20190930 | CC0 |
| station3.m4a | Station 3 (radio.js) | the free notes listed above (guitar, bass, upright piano) and harbour sounds | played by data/radio/havre_tunes.py | three original tunes written for this game | CC0 notes, own music |

Added on 2026-12-28 (the street's sounds, more of them and further apart: js/streetsound.js), downloaded without any login from BigSoundBank.com and cut by
data/cut_street_sounds.py. Each number is the recording's own on bigsoundbank.com.

| File | Where it plays | Recording | Author | Licence |
|---|---|---|---|---|
| sfx/bellsmall_1 | the chapel, on the hour | #0135 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/bellbig_1, _2 | the basilica, on the hour | #0830 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/gull_1 to _5 | gulls over the quays | #2573 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/heels_1 to _6 | people walking by | #2627, #2628, #0166, #2629, #2630 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/suitcase_1 to _3 | a suitcase on the cobbles | #0801, #0802 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/bikepass_1 to _3 | a bicycle going by | #0140, #1283 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/broom_1 to _4 | a shopkeeper sweeping | #0163, #0024 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/dock_1, _2 | a pontoon at the water | #1845 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/talk_1 to _8 | talk down the street | #3094, #2969, #3096 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/laugh_1 to _3 | a laugh at a terrace | #0490, #0475 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/rollup_1, rolldown_1 | a shop shutter, morning and night | #2471, #2474 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/wings_1 to _4 | pigeons taking off | #0840, #0476 | Joseph Sardin (BigSoundBank) | CC0 |
| ambience/fair.m4a | the fair, a three minute loop: people outdoors, with the riders' cries (ambience/riders) far off | #2968, #1462, #1453 | Joseph Sardin (BigSoundBank) | CC0 |
| sfx/plates_1 to _5, glass_1 to _5 | plates and glasses at the terraces | [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds) impactPlate_light, impactGlass_light | Kenney (kenney.nl) | CC0 |
