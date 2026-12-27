// Meshes one body off the main thread.
import { seedShapes, sculpt } from './sculpt.js';
onmessage = (e) => { const { id, seed } = e.data; seedShapes(seed); const parts = sculpt(id); postMessage({ id, parts }, parts.flatMap((p) => Object.values(p).map((a) => a.buffer))); };
