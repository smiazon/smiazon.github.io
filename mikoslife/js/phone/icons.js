// ============================================================================
//  The smiphone's glyphs (2026-12-13, the owner): thin white line drawings of our own, set inside the glass bubs. 48 × 48, round caps.
// ============================================================================
const G = {
  messages: '<path d="M10 12h28v19H23l-7 7v-7h-6z"/><path d="M16 19h16M16 25h10" opacity=".6"/>',
  photos: '<circle cx="24" cy="24" r="4"/><path d="M24 20c-3-6-1-12 0-13 1 1 3 7 0 13M28 24c6-3 12-1 13 0-1 1-7 3-13 0M24 28c3 6 1 12 0 13-1-1-3-7 0-13M20 24c-6 3-12 1-13 0 1-1 7-3 13 0"/><path d="M27 21c4-5 9-6 10-6 0 1-1 6-6 10M21 27c-4 5-9 6-10 6 0-1 1-6 6-10M27 27c5 4 6 9 6 10-1 0-6-1-10-6M21 21c-5-4-6-9-6-10 1 0 6 1 10 6" opacity=".55"/>',
  camera: '<circle cx="24" cy="25" r="8.5"/><circle cx="24" cy="25" r="4"/><path d="M10 17h7l3-4h8l3 4h7v20H10z"/><circle cx="34.5" cy="20.5" r="1" fill="currentColor"/>',
  music: '<path d="M19 33V13l15-3v19"/><circle cx="15.5" cy="33" r="3.8"/><circle cx="30.5" cy="29.5" r="3.8"/><path d="M19 18l15-3" opacity=".55"/>',
  videos: '<rect x="9" y="13" width="30" height="22" rx="3"/><path d="M21 19.5v9l7.5-4.5z" fill="currentColor"/><path d="M9 18h30M9 30h30" opacity=".35"/>',
  stage: '<path d="M10 36h28"/><path d="M17 11l-6 22M24 9v24M31 11l6 22" opacity=".55"/><circle cx="17" cy="11" r="1.6"/><circle cx="24" cy="9" r="1.6"/><circle cx="31" cy="11" r="1.6"/><circle cx="13" cy="40" r="1" fill="currentColor"/><circle cx="19" cy="40" r="1" fill="currentColor"/><circle cx="25" cy="40" r="1" fill="currentColor"/><circle cx="31" cy="40" r="1" fill="currentColor"/><circle cx="37" cy="40" r="1" fill="currentColor"/>',
  a4: '<rect x="14" y="9" width="20" height="28" rx="1"/><path d="M18 31l4-12 4 12M19.5 27h5" /><path d="M28 24v7M27 28h4" opacity=".8"/><path d="M14 40h20" opacity=".4"/>',
  games: '<circle cx="17" cy="18" r="6"/><circle cx="31" cy="18" r="5"/><circle cx="17" cy="31" r="5"/><circle cx="31" cy="31" r="6"/>',
  notes: '<path d="M13 10h22v28H13z"/><path d="M17 17h14M17 22h14M17 27h9" opacity=".7"/><path d="M29 36l9-13 3 2-9 13-4 1z"/>',
  map: '<path d="M9 14l9-3 12 4 9-3v23l-9 3-12-4-9 3z"/><path d="M18 11v23M30 15v23" opacity=".5"/><path d="M24 29s-5-5-5-9a5 5 0 0 1 10 0c0 4-5 9-5 9z"/><circle cx="24" cy="20" r="1.6"/>',
  weather: '<circle cx="19" cy="19" r="5.5"/><path d="M19 8v3M8 19h3M11.2 11.2l2.1 2.1M26.8 11.2l-2.1 2.1M11.2 26.8l2.1-2.1" opacity=".7"/><path d="M18 36h17a6 6 0 0 0 0-12 8 8 0 0 0-15 2 5 5 0 0 0-2 10z"/>',
  clock: '<circle cx="24" cy="24" r="14"/><path d="M24 15v9l6 4"/><circle cx="24" cy="24" r="1.4" fill="currentColor"/>',
  settings: '<path d="M11 15h26M11 24h26M11 33h26" opacity=".5"/><circle cx="18" cy="15" r="3"/><circle cx="31" cy="24" r="3"/><circle cx="21" cy="33" r="3"/>',
  bubpop: '<circle cx="16" cy="30" r="7"/><circle cx="30" cy="31" r="6"/><circle cx="23" cy="18" r="6.5"/><path d="M33 11l2-4M37 15l4-2M36 20l4 1" opacity=".7"/>',
  roofhop: '<path d="M6 38l10-8 8 6 10-10 8 6"/><path d="M22 18c0-3 2-5 5-5s4 2 4 4-2 3-4 3"/><path d="M24 10l1-3M30 10l1-3" opacity=".7"/><path d="M20 22v-4" opacity=".5"/>',
  // (2026-12-14, the owner: more games) Treat Rain, Sniff Trail, Pigeon Dash, Fetch, Sun Nap
  treats: '<path d="M8 12h32l-3 5H11z"/><rect x="15" y="22" width="7" height="5" rx="1.5"/><path d="M28 27l4-4M27.5 22.5a1.6 1.6 0 1 0 1 1M33.5 28.5a1.6 1.6 0 1 0-1-1"/><path d="M14 40c3-4 7-4 10 0 3-4 7-4 10 0" opacity=".6"/>',
  sniff: '<path d="M9 9h30v30H9z" opacity=".5"/><path d="M9 19h12M27 9v12M17 29h14M31 29v10" opacity=".8"/><path d="M14 14c4 2 6 6 9 9s6 4 10 3" stroke-dasharray="2 2.5"/><circle cx="14" cy="14" r="2"/>',
  pigeons: '<path d="M6 38h12v-8h10v8h14" opacity=".6"/><path d="M16 22c2-5 8-7 13-5l4-3 1 3-3 2c0 5-4 8-9 8-3 0-5-1-6-2"/><path d="M22 20l-4-6M26 18l1-6" opacity=".7"/><circle cx="31" cy="16" r=".8" fill="currentColor"/>',
  fetch: '<path d="M8 38h32" opacity=".6"/><path d="M33 38V14l6 3-6 3"/><path d="M10 30c6-14 14-18 20-16" stroke-dasharray="2 2.5" opacity=".8"/><path d="M26 11l6 3"/>',
  nap: '<rect x="12" y="10" width="24" height="16" rx="1"/><path d="M24 10v16M12 18h24" opacity=".5"/><path d="M10 38l6-8h20l6 8z" opacity=".6"/><path d="M30 31h5l-5 5h5" stroke-width="1.6"/>',
  // the controls
  back: '<path d="M29 12L17 24l12 12"/>', fwd: '<path d="M19 12l12 12-12 12"/>', play: '<path d="M17 12v24l19-12z" fill="currentColor"/>',
  pause: '<path d="M17 12v24M31 12v24" stroke-width="5"/>', next: '<path d="M12 13v22l14-11zM26 13v22l14-11z" fill="currentColor"/>', prev: '<path d="M36 13v22L22 24zM22 13v22L8 24z" fill="currentColor"/>',
  shuffle: '<path d="M8 16h7c8 0 10 16 18 16h7M8 32h7c3 0 5-2 6.5-5M26.5 21c1.5-3 3.5-5 6.5-5h7M36 12l4 4-4 4M36 28l4 4-4 4"/>', repeat: '<path d="M10 22v-3a5 5 0 0 1 5-5h22M32 9l5 5-5 5M38 26v3a5 5 0 0 1-5 5H11M16 39l-5-5 5-5"/>',
  home: '<path d="M10 23L24 11l14 12"/><path d="M14 20v16h20V20"/>', out: '<path d="M27 10h11v11M38 10L23 25M33 28v10H10V15h10"/>', reload: '<path d="M37 24a13 13 0 1 1-3.8-9.2"/><path d="M37 9v7h-7"/>',
  trash: '<path d="M11 15h26M19 15v-4h10v4M14 15l2 23h16l2-23"/>', plus: '<path d="M24 12v24M12 24h24"/>', shutter: '<circle cx="24" cy="24" r="15"/>',
  wide: '<path d="M10 18v-8h8M38 18v-8h-8M10 30v8h8M38 30v8h-8"/>', focus: '<circle cx="24" cy="24" r="12"/><circle cx="24" cy="24" r="4"/>',
};
export const glyph = (k, extra = '') => `<svg viewBox="0 0 48 48" aria-hidden="true" ${extra}>${G[k] || ''}</svg>`;
