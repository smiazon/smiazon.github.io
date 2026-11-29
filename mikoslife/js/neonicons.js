// ============================================================================
//  Neon icons for the business signs (bizsigns.js): each one a line drawing in a 100×100 box, written as SVG path data,
//  stroked as glass tube (a wide soft glow in the tube's colour, the tube, a white-hot core). Brand marks here are stylised
//  outlines for the rest of town; the Old Port, piers and Cité Multimédia draw real logo files instead (assets/logos).
// ============================================================================
const C = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const E = (x, y, rx, ry) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
export const ICON_SRC = {
  // food and drink
  cup: 'M22 40 H70 V60 Q70 80 50 80 H42 Q22 80 22 60 Z M70 46 Q84 46 84 56 Q84 66 70 64 M14 88 H80 M32 32 Q26 24 32 16 M46 32 Q40 24 46 16 M60 32 Q54 24 60 16',
  bean: 'M50 12 C78 14 86 50 70 74 C58 92 28 88 22 64 C16 40 28 12 50 12 Z M52 14 C36 36 66 56 46 88',
  croissant: 'M8 66 C18 30 82 30 92 66 C82 58 74 56 68 60 C64 46 36 46 32 60 C26 56 18 58 8 66 Z M32 60 L40 42 M68 60 L60 42 M50 38 V52',
  bread: 'M12 70 C10 60 70 22 84 26 C94 30 90 40 30 78 C22 82 14 78 12 70 Z M34 56 L42 62 M48 46 L56 52 M62 37 L70 43',
  cake: 'M24 50 H76 L68 88 H32 Z M24 50 C20 36 34 28 40 32 C42 20 58 20 60 32 C66 28 80 36 76 50 M40 52 L44 86 M56 52 L54 86 M50 20 V12',
  cone: 'M30 44 L50 92 L70 44 M26 44 C24 28 38 18 50 22 C62 18 76 28 74 44 Z M36 56 L64 56 M40 66 L60 66',
  wine: 'M32 10 H68 C70 40 62 52 50 54 C38 52 30 40 32 10 Z M50 54 V84 M34 86 H66 M33 28 H67',
  beer: 'M26 26 H66 V86 H26 Z M66 38 H78 Q84 38 84 46 V64 Q84 72 78 72 H66 M26 26 C24 14 40 14 44 20 C50 12 64 14 66 26 M38 40 V76 M54 40 V76',
  cocktail: 'M14 16 H86 L50 54 Z M50 54 V86 M32 88 H68 M66 24 L80 8 ' + C(64, 28, 6),
  bottle: 'M42 8 H58 V26 C70 32 70 40 70 46 V90 H30 V46 C30 40 30 32 42 26 Z M30 56 H70 M30 76 H70',
  pizza: 'M50 92 L12 22 Q50 4 88 22 Z M19 34 Q50 20 81 34 ' + C(44, 44, 5) + ' ' + C(58, 58, 5) + ' ' + C(40, 64, 4),
  burger: 'M14 44 C14 18 86 18 86 44 Z M10 54 Q16 62 22 54 Q28 62 34 54 Q40 62 46 54 Q52 62 58 54 Q64 62 70 54 Q76 62 82 54 Q88 62 92 54 M12 66 H88 M16 66 C16 84 84 84 84 66 M36 32 h3 M50 28 h3 M62 34 h3',
  fries: 'M28 46 H72 L64 90 H36 Z M34 46 L30 12 M44 46 L42 8 M54 46 L56 10 M64 46 L70 14 M38 60 Q50 70 62 60',
  hotdog: 'M10 56 C10 40 90 40 90 56 C90 72 10 72 10 56 Z M6 54 C20 46 80 46 94 54 M20 52 Q30 46 40 52 Q50 58 60 52 Q70 46 80 52',
  noodle: 'M10 50 H90 C90 76 72 88 50 88 C28 88 10 76 10 50 Z M30 50 C30 32 40 40 40 50 M48 50 C48 28 58 36 58 50 M62 8 L44 50 M80 12 L52 50',
  sushi: 'M18 42 C18 28 82 28 82 42 V64 C82 78 18 78 18 64 Z M18 42 C18 56 82 56 82 42 M34 44 C40 36 60 36 66 44',
  fish: 'M8 50 C30 18 70 18 84 50 C70 82 30 82 8 50 Z M84 50 L96 32 V68 Z ' + C(28, 46, 3),
  taco: 'M8 72 C8 30 92 30 92 72 Z M16 62 Q22 50 30 58 Q36 46 44 56 Q50 44 58 56 Q66 46 72 58 Q78 50 84 62',
  fork: 'M28 10 V40 Q28 50 37 50 V92 M37 10 V40 M46 10 V40 Q46 50 37 50 M68 92 V10 C82 20 82 46 68 52',
  chef: 'M28 60 C8 56 12 28 30 32 C30 12 56 8 58 26 C72 12 94 30 76 46 C74 52 72 56 72 60 Z M28 60 V82 H72 V60 M28 71 H72',
  teapot: 'M24 44 H72 V70 C72 82 62 88 48 88 C34 88 24 82 24 70 Z M24 52 C8 48 8 68 24 68 M72 52 L92 36 M34 44 C34 30 62 30 62 44 M48 30 V24',
  boba: 'M28 28 H72 L64 92 H36 Z M22 28 H78 M52 28 L64 4 M28 44 H72 ' + C(40, 78, 3) + ' ' + C(52, 82, 3) + ' ' + C(60, 72, 3) + ' ' + C(46, 68, 3),
  donut: C(50, 50, 38) + ' ' + C(50, 50, 12) + ' M26 30 l4 4 M70 28 l-3 5 M76 62 l-5 2 M30 70 l4 -4 M52 20 l1 5',
  egg: 'M50 8 C70 8 82 44 82 62 C82 80 68 92 50 92 C32 92 18 80 18 62 C18 44 30 8 50 8 Z',
  chili: 'M30 28 C18 50 30 82 74 90 C58 76 50 56 52 34 C52 26 40 20 30 28 Z M30 28 C30 16 38 10 48 12',
  cheese: 'M8 70 L80 28 L92 50 V82 H8 Z M8 70 H92 ' + C(36, 60, 5) + ' ' + C(66, 66, 4),
  grapes: 'M50 6 V20 M50 14 C60 4 74 8 76 16 ' + [[40, 30], [60, 30], [30, 48], [50, 48], [70, 48], [40, 66], [60, 66], [50, 84]].map(([x, y]) => C(x, y, 9)).join(' '),
  sprig: 'M18 86 C40 64 60 40 86 14 M38 64 C26 60 20 50 22 42 C34 44 40 54 38 64 M54 48 C62 38 74 38 80 42 C74 52 62 54 54 48 M58 44 C50 34 52 24 58 18 C64 26 64 36 58 44',
  lantern: 'M50 4 V14 M36 14 H64 M30 20 C18 40 18 60 30 80 H70 C82 60 82 40 70 20 Z M50 20 V80 M38 20 C32 40 32 60 38 80 M62 20 C68 40 68 60 62 80 M36 86 H64 M44 86 V96 M56 86 V96',
  bagel: C(50, 50, 38) + ' ' + C(50, 50, 13) + ' M30 28 l3 2 M64 22 l3 1 M78 48 l1 3 M70 72 l-3 2 M36 76 l-3 -1 M20 56 l0 -3',
  // trades
  scissors: C(26, 76, 12) + ' ' + C(74, 76, 12) + ' M33 66 L74 8 M67 66 L26 8',
  lips: 'M8 50 C24 28 40 30 50 40 C60 30 76 28 92 50 C70 78 30 78 8 50 Z M8 50 C40 58 60 58 92 50',
  cross: 'M38 10 H62 V38 H90 V62 H62 V90 H38 V62 H10 V38 H38 Z',
  pill: 'M20 64 L64 20 C74 10 90 26 80 36 L36 80 C26 90 10 74 20 64 Z M42 42 L58 58',
  heartbeat: 'M4 54 H28 L38 30 L50 78 L60 42 L66 54 H96',
  tooth: 'M24 14 C10 22 16 50 24 64 C28 76 30 90 36 90 C42 90 42 70 50 70 C58 70 58 90 64 90 C70 90 72 76 76 64 C84 50 90 22 76 14 C66 8 58 18 50 18 C42 18 34 8 24 14 Z',
  eye: 'M6 50 C30 18 70 18 94 50 C70 82 30 82 6 50 Z ' + C(50, 50, 14),
  glasses: C(28, 56, 17) + ' ' + C(72, 56, 17) + ' M45 54 Q50 47 55 54 M11 50 L4 36 M89 50 L96 36',
  key: C(26, 50, 15) + ' M41 50 H92 M78 50 V64 M88 50 V60',
  bag: 'M16 34 H84 L90 90 H10 Z M36 34 V26 C36 8 64 8 64 26 V34',
  hanger: 'M50 32 C50 24 60 24 60 16 C60 6 42 6 42 16 M50 32 L8 64 H92 Z',
  dress: 'M40 8 L36 30 L44 40 L20 92 H80 L56 40 L64 30 L60 8 M40 8 Q50 20 60 8',
  heel: 'M8 70 C30 70 40 60 50 44 C56 36 64 40 70 48 L92 70 V78 H64 L60 70 L30 78 H8 Z M78 78 V94',
  tag: 'M8 50 L38 20 H90 V80 H38 Z ' + C(28, 50, 5),
  cart: 'M4 16 H18 L30 66 H80 L90 30 H22 ' + C(38, 80, 6) + ' ' + C(74, 80, 6),
  palette: 'M50 10 C24 10 8 30 8 50 C8 72 26 90 46 90 C56 90 58 82 54 76 C50 70 54 62 62 62 H76 C86 62 92 56 92 46 C92 24 72 10 50 10 Z ' + C(28, 42, 5) + ' ' + C(46, 26, 5) + ' ' + C(68, 32, 5) + ' ' + C(28, 64, 5),
  brush: 'M70 8 L92 30 L52 70 L30 48 Z M30 48 C18 52 14 66 8 92 C34 86 46 82 52 70',
  frame: 'M8 14 H92 V86 H8 Z M18 24 H82 V76 H18 Z M22 72 L42 46 L54 60 L64 50 L78 72',
  music: E(30, 78, 10, 8) + ' M40 78 V20 L84 12 V68 ' + E(74, 68, 10, 8) + ' M40 32 L84 24',
  guitar: 'M40 92 C18 92 12 72 22 62 C28 56 26 48 34 44 C42 40 50 46 54 50 L82 18 M76 10 L90 24 ' + C(36, 70, 6),
  camera: 'M8 34 H30 L36 22 H64 L70 34 H92 V82 H8 Z ' + C(50, 57, 15) + ' M78 42 h4',
  film: 'M8 18 H92 V82 H8 Z M22 18 V82 M78 18 V82 M12 28 h6 M12 42 h6 M12 56 h6 M12 70 h6 M82 28 h6 M82 42 h6 M82 56 h6 M82 70 h6',
  masks: 'M12 16 H50 V46 C50 64 40 74 31 74 C22 74 12 64 12 46 Z M22 34 h7 M36 34 h7 M22 56 Q31 50 40 56 M52 32 H90 V58 C90 78 80 88 71 88 C62 88 56 82 54 74 M62 48 h7 M76 48 h7 M62 72 Q71 66 80 72',
  book: 'M50 24 C40 16 20 16 8 22 V82 C20 76 40 76 50 84 C60 76 80 76 92 82 V22 C80 16 60 16 50 24 Z M50 24 V84',
  laptop: 'M18 22 H82 V66 H18 Z M6 78 H94 L86 66 H14 Z',
  phone: 'M34 6 H66 Q72 6 72 12 V88 Q72 94 66 94 H34 Q28 94 28 88 V12 Q28 6 34 6 Z M28 20 H72 M28 78 H72 M47 86 h6',
  briefcase: 'M8 32 H92 V86 H8 Z M36 32 V20 H64 V32 M8 54 H92 M46 54 V62 H54 V54',
  controller: 'M20 34 H80 C94 34 98 76 84 78 C76 80 70 64 62 64 H38 C30 64 24 80 16 78 C2 76 6 34 20 34 Z M30 44 V58 M23 51 H37 ' + C(66, 46, 3) + ' ' + C(74, 54, 3),
  dumbbell: 'M6 42 V58 M14 30 V70 M24 30 V70 M14 30 H24 M14 70 H24 M24 50 H76 M76 30 V70 M86 30 V70 M76 30 H86 M76 70 H86 M94 42 V58',
  lotus: 'M50 18 C38 34 38 60 50 76 C62 60 62 34 50 18 Z M50 76 C34 70 20 54 22 38 C34 42 44 54 50 66 M50 76 C66 70 80 54 78 38 C66 42 56 54 50 66 M50 76 C30 78 12 70 6 58 C22 56 36 62 44 72 M50 76 C70 78 88 70 94 58 C78 56 64 62 56 72',
  paw: 'M50 56 C34 56 24 72 28 82 C32 92 44 86 50 86 C56 86 68 92 72 82 C76 72 66 56 50 56 Z ' + E(24, 46, 7, 9) + ' ' + E(40, 28, 7, 9) + ' ' + E(60, 28, 7, 9) + ' ' + E(76, 46, 7, 9),
  candle: 'M38 42 H62 V92 H38 Z M50 42 V34 M50 32 C42 24 48 14 50 6 C52 14 58 24 50 32 Z',
  gift: 'M12 40 H88 V56 H12 Z M18 56 V92 H82 V56 M50 40 V92 M50 40 C40 20 22 24 30 34 C34 40 50 40 50 40 C50 40 66 40 70 34 C78 24 60 20 50 40',
  bed: 'M6 82 V28 M6 60 H94 V82 M6 68 H94 M16 60 V46 H40 V60 M44 60 V44 H88 V60',
  bell: 'M12 74 H88 M20 74 C20 42 80 42 80 74 M50 44 V36 M43 34 H57 M8 84 H92',
  key2: C(50, 26, 16) + ' M50 42 V92 M50 72 H64 M50 84 H60',
  bolt: 'M58 4 L22 54 H48 L40 96 L78 42 H52 Z',
  // shapes and symbols
  leaf: 'M50 6 L58 26 L68 20 L64 44 L80 36 L76 48 L92 52 L74 62 L78 72 L56 68 L54 94 H46 L44 68 L22 72 L26 62 L8 52 L24 48 L20 36 L36 44 L32 20 L42 26 Z',
  leaf2: 'M12 88 C12 40 40 12 88 12 C88 60 60 88 12 88 Z M12 88 L62 38',
  fleur: 'M50 6 C34 24 38 44 50 56 C62 44 66 24 50 6 Z M46 56 C40 36 16 32 14 48 C12 60 26 62 30 54 C22 52 26 42 34 48 C40 52 42 58 42 62 M54 56 C60 36 84 32 86 48 C88 60 74 62 70 54 C78 52 74 42 66 48 C60 52 58 58 58 62 M28 62 H72 M42 62 L36 92 M58 62 L64 92 M50 62 V86',
  crown: 'M10 76 L16 28 L35 52 L50 20 L65 52 L84 28 L90 76 Z M10 88 H90',
  star: 'M50 6 L61 38 L95 38 L67 58 L78 92 L50 71 L22 92 L33 58 L5 38 L39 38 Z',
  heart: 'M50 88 C8 58 4 32 22 20 C36 10 48 20 50 32 C52 20 64 10 78 20 C96 32 92 58 50 88 Z',
  moon: 'M64 8 C34 12 20 38 26 60 C32 84 58 94 82 86 C56 80 42 62 44 42 C46 26 54 14 64 8 Z M80 26 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z',
  sun: C(50, 50, 16) + ' M50 6 V22 M50 78 V94 M6 50 H22 M78 50 H94 M19 19 L30 30 M70 70 L81 81 M81 19 L70 30 M30 70 L19 81',
  anchor: C(50, 12, 7) + ' M50 19 V90 M32 32 H68 M12 58 C14 82 34 90 50 90 C66 90 86 82 88 58 M6 66 L12 56 L22 62 M94 66 L88 56 L78 62',
  wave: 'M4 46 Q16 30 28 46 Q40 62 52 46 Q64 30 76 46 Q88 62 96 50 M4 68 Q16 52 28 68 Q40 84 52 68 Q64 52 76 68 Q88 84 96 72',
  bike: C(24, 66, 16) + ' ' + C(76, 66, 16) + ' M24 66 L40 40 H66 L76 66 M40 40 L52 66 L66 40 M34 32 H46 M62 28 L66 40 M58 28 H70',
  diamond: 'M24 16 H76 L94 38 L50 90 L6 38 Z M6 38 H94 M36 16 L30 38 L50 90 L70 38 L64 16',
  ring: C(50, 62, 26) + ' M40 30 L50 16 L60 30 Z',
  flower: 'M50 42 C36 12 64 12 50 42 M58 50 C88 36 88 64 58 50 M50 58 C64 88 36 88 50 58 M42 50 C12 64 12 36 42 50 ' + C(50, 50, 8),
  globe: C(50, 50, 38) + ' M12 50 H88 M50 12 C30 30 30 70 50 88 M50 12 C70 30 70 70 50 88 M20 30 H80 M20 70 H80',
  clock: C(50, 50, 38) + ' M50 22 V50 L68 62',
  house: 'M8 50 L50 12 L92 50 M20 40 V90 H80 V40 M42 90 V64 H58 V90',
  bank: 'M6 36 L50 10 L94 36 Z M12 42 H88 M22 46 V78 M40 46 V78 M60 46 V78 M78 46 V78 M10 84 H90 M6 92 H94',
  office: 'M24 92 V10 H76 V92 M12 92 H88 M36 22 h8 M56 22 h8 M36 38 h8 M56 38 h8 M36 54 h8 M56 54 h8 M44 92 V74 H56 V92',
  arrow: 'M8 50 H86 M64 28 L90 50 L64 72',
  plane: 'M50 6 C56 6 56 20 56 30 L92 52 V60 L56 50 V74 L68 84 V92 L50 86 L32 92 V84 L44 74 V50 L8 60 V52 L44 30 C44 20 44 6 50 6 Z',
  ticket: 'M8 28 H92 V42 C84 42 84 58 92 58 V72 H8 V58 C16 58 16 42 8 42 Z M64 28 V72',
  // stylised brand marks (neon outlines, after the real signs)
  siren: C(50, 50, 45) + ' ' + C(50, 50, 31) + ' M37 34 L41 23 L46 31 L50 20 L54 31 L59 23 L63 34 Z M41 43 C41 34 59 34 59 43 C59 53 50 58 50 58 C50 58 41 53 41 43 Z M42 57 C30 61 26 72 31 80 M58 57 C70 61 74 72 69 80 M42 57 L34 46 M58 57 L66 46',
  arches: 'M8 92 C8 30 17 10 30 10 C45 10 48 40 50 58 C52 40 55 10 70 10 C83 10 92 30 92 92',
  owl: 'M50 88 C24 88 12 68 12 48 C12 34 18 22 26 12 L36 26 C44 22 56 22 64 26 L74 12 C82 22 88 34 88 48 C88 68 76 88 50 88 Z ' + C(35, 48, 11) + ' ' + C(65, 48, 11) + ' M45 64 L50 72 L55 64',
  domino: 'M24 6 H76 Q86 6 86 16 V84 Q86 94 76 94 H24 Q14 94 14 84 V16 Q14 6 24 6 Z M14 50 H86 ' + C(50, 28, 7) + ' ' + C(34, 70, 7) + ' ' + C(66, 70, 7),
  keystone: 'M28 12 H72 L88 88 H12 Z',
  hexflower: 'M50 6 L88 28 V72 L50 94 L12 72 V28 Z M50 30 L68 40 V60 L50 70 L32 60 V40 Z',
  sglobe: C(50, 50, 40) + ' M66 30 C58 22 34 22 34 37 C34 52 66 48 66 63 C66 78 40 78 32 68',
  bird: 'M6 52 C26 30 40 34 50 46 C60 34 74 30 94 52 C74 44 62 50 50 66 C38 50 26 44 6 52 Z',
  bun: 'M12 46 C12 12 88 12 88 46 Z M12 58 H88 C88 86 12 86 12 58 Z M4 54 C30 30 80 26 96 42',
  oval: E(50, 50, 46, 30),
  shield: 'M50 6 L88 18 V46 C88 70 72 84 50 94 C28 84 12 70 12 46 V18 Z',
  lion: 'M50 14 C30 14 18 30 18 48 C18 70 34 86 50 86 C66 86 82 70 82 48 C82 30 70 14 50 14 Z M36 46 h6 M58 46 h6 M44 64 Q50 70 56 64 M50 54 V62 M18 40 L8 30 M82 40 L92 30 M30 20 L24 8 M70 20 L76 8 M50 14 V4',
  circlek: C(50, 50, 40) + ' M38 28 V72 M38 52 L62 28 M45 45 L64 72',
  hsbc: 'M8 50 L30 16 H70 L92 50 L70 84 H30 Z M30 16 L50 50 L30 84 M70 16 L50 50 L70 84',
  balloon: 'M50 6 C76 6 86 28 80 48 C74 64 58 72 54 78 H46 C42 72 26 64 20 48 C14 28 24 6 50 6 Z M40 84 H60 V94 H40 Z M50 6 C38 28 38 58 46 78 M50 6 C62 28 62 58 54 78',
  bmo: C(50, 46, 38) + ' M28 60 L38 32 L50 54 L62 32 L72 60 M22 92 H78',
};
const CACHE = new Map();
export function iconPath(id) { let p = CACHE.get(id); if (p === undefined) { const s = ICON_SRC[id]; p = s ? new Path2D(s) : null; CACHE.set(id, p); } return p; }
export const ICON_IDS = Object.keys(ICON_SRC);

// ---------------------------------------------------------------- designed marks (data/signs_unique.py mk): for a business whose own logo could not be
// found, a mark of its own: a frame (s), a trade glyph (g) or its monogram (m, drawn by bizsigns.js in the sign's own font), an ornament (o).
// markPath() gives, in the same 100×100 box: the frame and ornament paths and the box [cx, cy, size] the glyph or the monogram sits in.
const P = (n, r0, r1, a0 = -Math.PI / 2, cx = 50, cy = 50) => { let s = ''; for (let i = 0; i < n * (r1 ? 2 : 1); i++) { const r = r1 && i % 2 ? r1 : r0, a = a0 + i * Math.PI * 2 / (n * (r1 ? 2 : 1)); s += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1) + ' '; } return s + 'Z'; };
const RR = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
const SCALLOP = (() => { let s = ''; const n = 14, R = 41; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; const x0 = 50 + Math.cos(a0) * R, y0 = 50 + Math.sin(a0) * R, x1 = 50 + Math.cos(a1) * R, y1 = 50 + Math.sin(a1) * R; s += (i ? '' : `M${x0.toFixed(1)} ${y0.toFixed(1)} `) + `A9.5 9.5 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} `; } return s + 'Z'; })();
/* frame path, and the content box [cx, cy, size] */
const SHAPE = {
  circle: [C(50, 50, 45), [50, 50, 54]], ring: [C(50, 50, 46) + ' ' + C(50, 50, 38), [50, 50, 46]], diamond: ['M50 3 L97 50 L50 97 L3 50 Z', [50, 50, 44]],
  hex: [P(6, 47, 0, -Math.PI / 2), [50, 50, 52]], oct: [P(8, 47, 0, -Math.PI / 8), [50, 50, 56]],
  shield: ['M13 8 H87 V46 C87 74 67 88 50 97 C33 88 13 74 13 46 Z', [50, 46, 50]], arch: ['M12 95 V46 A38 38 0 0 1 88 46 V95 Z', [50, 58, 52]],
  rsq: [RR(6, 6, 88, 88, 16), [50, 50, 60]], burst: [P(16, 48, 40), [50, 50, 50]], oval: [E(50, 50, 47, 36), [50, 50, 44]], scallop: [SCALLOP, [50, 50, 50]],
  crest: ['M9 18 Q50 0 91 18 V58 Q91 86 50 97 Q9 86 9 58 Z', [50, 50, 52]], tri: ['M50 5 L96 90 H4 Z', [50, 64, 36]], pill: [RR(2, 24, 96, 52, 26), [50, 50, 40]],
  tag: ['M6 26 H68 L95 50 L68 74 H6 Z ' + C(76, 50, 4), [38, 50, 40]], house: ['M8 48 L50 8 L92 48 V93 H8 Z', [50, 62, 44]],
  drop: ['M50 3 C62 22 88 44 88 63 A38 34 0 0 1 12 63 C12 44 38 22 50 3 Z', [50, 62, 42]], star: [P(5, 49, 21, -Math.PI / 2), [50, 54, 24]],
};
/* an ornament round the content box (cx, cy, size): a bar under it, dots, rays, laurels, small stars, a chevron, ticks */
function ornament(o, s, b) {
  const [cx, cy, z] = b, h = z / 2;
  switch (o) {
    case 'bar': return `M${cx - h * 0.8} ${cy + h + 3} H${cx + h * 0.8}`;
    case 'dots': return [-1, 0, 1].map(k => C(cx + k * 8, cy - h - 5, 1.6)).join(' ');
    case 'rays': return s === 'circle' || s === 'ring' || s === 'scallop' || s === 'burst' ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4 + Math.PI / 8; return `M${(50 + Math.cos(a) * 30).toFixed(1)} ${(50 + Math.sin(a) * 30).toFixed(1)} L${(50 + Math.cos(a) * 35).toFixed(1)} ${(50 + Math.sin(a) * 35).toFixed(1)}`; }).join(' ')
      : `M${cx - 9} ${cy - h - 2} L${cx - 13} ${cy - h - 8} M${cx} ${cy - h - 3} V${cy - h - 10} M${cx + 9} ${cy - h - 2} L${cx + 13} ${cy - h - 8}`;
    case 'laurel': return `M${cx - h - 2} ${cy - h * 0.6} Q${cx - h - 8} ${cy + h * 0.5} ${cx - 3} ${cy + h + 4} M${cx + h + 2} ${cy - h * 0.6} Q${cx + h + 8} ${cy + h * 0.5} ${cx + 3} ${cy + h + 4}`
      + [-1, 1].map(k => [0.1, 0.45, 0.8].map(t => { const x = cx + k * (h + 5 - t * 6), y = cy - h * 0.4 + t * h * 1.4; return `M${x.toFixed(1)} ${y.toFixed(1)} l${(k * 4).toFixed(1)} -3`; }).join(' ')).join(' ');
    case 'stars': return [-1, 1].map(k => P(4, 3.2, 1.2, -Math.PI / 2, cx + k * (h + 7), cy)).join(' ');
    case 'chev': return `M${cx - 7} ${cy - h - 3} L${cx} ${cy - h - 9} L${cx + 7} ${cy - h - 3}`;
    case 'ticks': return `M${cx} ${cy - h - 3} V${cy - h - 8} M${cx} ${cy + h + 3} V${cy + h + 8} M${cx - h - 3} ${cy} H${cx - h - 8} M${cx + h + 3} ${cy} H${cx + h + 8}`;
  }
  return '';
}
const MCACHE = new Map();
export function markPath(mk) {
  const key = mk.s + '|' + (mk.o || ''); let r = MCACHE.get(key);
  if (!r) { const sh = SHAPE[mk.s] || SHAPE.circle; const b = sh[1].slice(); if (mk.o && mk.o !== 'rays') b[2] *= 0.86; const o = mk.o ? ornament(mk.o, mk.s, b) : '';
    r = { frame: new Path2D(sh[0]), orn: o ? new Path2D(o) : null, box: b }; MCACHE.set(key, r); }
  return r;
}
export const MARK_SHAPES = Object.keys(SHAPE);
