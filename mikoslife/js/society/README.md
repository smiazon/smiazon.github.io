# Society data

Plain data for `js/society.js`, the engine. These are ES modules with no imports. Written 2026-12-05.

| file | exports | counts |
|---|---|---|
| `jobs.js` | `GROUPS`, `PLACES`, `NEW_CLIPS`, `NEW_PROPS`, `CLIP_PROPS` | 105 groups, 453 roles |
| `schedules.js` | `ARCHETYPES`, `QUIRKS` | 193 archetypes, 249 quirks |
| `lines.js` | `LINES` | 9,462 distinct lines: 453 role sets (13 to 21 lines each, median 16), plus `any` (1,501 shared lines and 747 quirk lines) |

Check everything with `node <scratchpad>/check_society.mjs`. It copies each file to `*_c45.mjs`, imports it, and prints counts, duplicates, length, dashes and emoji, near duplicates, and any clips or props that don't exist yet.

## jobs.js

`GROUPS = [{ id, name, roles: [role] }]`. Every field of a role is always filled in, so the engine never needs a default:

```
{ id, name,
  places: ['street', ...],        // PLACES keys: street curb square quay park alley shopfront terrace construction market metro
                                  //   church port river stage school hospital office bar busstop bikepath parking rooftop
  hours: [[5,13], [22,4]],         // 24 h; an end smaller than its start wraps past midnight
  days: 'all' | 'week' | 'weekend',
  wx: 'any' | 'dry' | 'snow' | 'rain',
  season: 'all' | 'winter' | 'summer',
  count: [min, max],               // people per 100 m of a matching place; the crew is added on top
  crew: [min, max],                // [1,1] means solo; the first person is the lead
  age: 'adult' | 'young' | 'old' | 'kid' | 'any',
  outfit: { style, tags: [], colors: [] },   // style is a chars2d.js STY key; tags are hi-vis, hardhat, apron, chef, scrubs, uniform-blue...
  props: ['broom', ...],
  activities: [{ clip, sec: [min, max], move: 'stay' | 'wander' | 'patrol' | 'route', weight }],
  interacts: [roleId, ...],        // every id exists
  lines: roleId }                  // the key into LINES
```

The stub uses a different shape in three places:
- `crew` is `[min, max]`, not a number.
- `outfit.style` is one STY key, and the hi-vis style tags are in `outfit.tags`.
- `colors` holds plain names (`orange`, `navy`), not hex values.

`PLACES[kind].at` gives the npclife.js spot words (`bench park square quay wall curb lane walk`) that each place kind maps to.

**Clips and props that are not drawn yet.** 75 clips are new. `NEW_CLIPS[name]` gives the existing chars2d.js clip to play in their place, in the same way as `LIFE_FALL`, so every role works today. The most used new clips:
- `kneelSet` (19 roles)
- `clipboard` (16)
- `ladder`, `scan` and `talkRadio` (9 each)
- `signal` (7)
- `patrolWalk` (6)
- `hose`, `carryPole`, `coil` and `stamp` (5 each)

100 props are new. `NEW_PROPS[name]` gives the nearest existing prop, or `''` when the prop should be left off. `CLIP_PROPS` lists instruments and other things a clip already draws.

## schedules.js

One person is made from a seed, so the same person comes back to the same door every day:

1. `r = seeded(seed)`. The seed is the street id × 4096 + the person's slot along the street.
2. **Streets.** The home street is the seed's street. The work street is:
   - the same street (p 0.35)
   - a street within 400 m (0.45)
   - a street across town (0.2)
3. **Role.** Pick one from `GROUPS`, weighted by each role's `count` on the work street's place kinds. About 4 in 10 residents get no street job (`role = null`), more at night and on weekends.
4. **Archetype.** Pick one whose `fits` names the role id, `g:<groupId>`, or `*`. A person with no role picks from the `off` archetypes. A `week` archetype becomes `restDay` on weekends.
5. **Offsets.**
   - The whole day moves by `±knobs.shift` hours.
   - Each block edge moves by a further `±knobs.jit` minutes.
   - A block marked `opt` is skipped with probability `knobs.skip`, and the block before it stretches to fill the gap.
6. **Quirks.** Pick 1 to 3 from `QUIRKS` by weight:
   - at most one per slot (`hand dog walk voice look habit`)
   - follow each quirk's `season` and `age`
   - skip a quirk whose `not` list names the role or its group
7. **Look.** Use `people.js lookFor`, then add the role's outfit tags, then the quirk's `look` tag.

A block is `{ from, to, at, act, opt }`. Every archetype covers 0 to 24 h with no gaps.

`at` is one of:
- `home`
- `work` (the role's places on the work street)
- a PLACES key
- `town` (any street within 600 m)

`act` names come from a small set, each mapping to clips. The full list is in the schedules.js header. `work` plays the role's `activities`. `sleep` and `chores` happen indoors, so they aren't drawn.

At a few thousand seeds per district this gives thousands of different days. A role has about 1 to 6 archetypes, and the shift, jitter, skip and quirk choices give every person in a role a different day. About 200 of them are drawn at once near Miko.

## lines.js

```
LINES[roleId | 'any'] = {
  greet, work, dog, bump,
  weather: { rain, snow, sun, cold, hot, fog, wind },
  hour:    { dawn, morning, noon, afternoon, evening, night },
  place:   { <PLACES key> },
  season:  { winter, spring, summer, fall },
  day:     { weekday, weekend, monday, friday },
  between: [[a, b, (a, b)], ...],
  quirk:   { <quirkId>: [] } }
```

Not every sub-pool is in every role. `place`, `season`, `day` and `quirk` live under `any` only.

A `between` entry is a short exchange of 2 to 5 lines. The speakers alternate a, b, a, b.

### How the engine picks a line

For a person near Miko:

1. **Quirk.** With p 0.25, if they have a quirk with lines, say one from `any.quirk[quirkId]`.
2. **Context.** Otherwise pick a context in this order, taking the first that has lines:
   - `bump` if she just touched them
   - `dog` (p 0.15)
   - `weather[now]` if it's raining or snowing, or if it's very cold or hot (p 0.3)
   - `hour[part of day]` (p 0.25)
   - `greet` on first sight
   - otherwise `work`

   Look in `LINES[role.lines]` first, then fall back to `LINES.any`. `any` also adds `place[at]`, `season` and `day` to the mix (p 0.2).
3. **Crew.** Two crew members, or a role and one of its `interacts` partners, standing within 3 m play a `between` exchange to each other. Each line shows for about 2.5 s.

Hours map to parts of the day like this:

| part | hours |
|---|---|
| dawn | 5 to 7 |
| morning | 7 to 11 |
| noon | 11 to 14 |
| afternoon | 14 to 17 |
| evening | 17 to 21 |
| night | 21 to 5 |

**No-repeat rule.** Keep a ring of the last 400 lines said anywhere in town, plus each person's last 6. Draw up to 8 times to find a line in neither. If none is found, take the oldest one in the ring. A person never says the same line to Miko twice in one in-game day.

## Copy rules

The lines follow the UI copy rules:
- No emoji, and no em or en dashes.
- No line is over 120 characters, and 5 are over 90.
- No lyrics, no quotes from books or films, no brands, and no real living people.
- About one line in five is in simple French or franglais.

**Duplicates.** There are no exact duplicates. Two lines that are the same once lowercased and with punctuation removed also count as duplicates; the merge dropped 27 exchanges because of them. A few echo replies inside exchanges were kept, such as "Rolling?" answered by "Rolling.". 8 lines (0.08%) are near duplicates, with word trigram Jaccard ≥ 0.6.
