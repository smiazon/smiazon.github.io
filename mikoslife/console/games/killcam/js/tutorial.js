// One hint at a time. It goes when you do the move, and what you have learned stays learned.
import { TRACKS } from './data.js';
import { audio } from './audio.js';
import { pad } from './pad.js';

export const keys = (s) => s.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');

export function createTutorial({ profile, toast }) {
  const hint = document.getElementById('hint');
  let done = new Set(profile.learned || []), quiet = false, shown = '';

  function render() {
    const cur = TRACKS.find((t) => !done.has(t.id));
    const text = cur && !profile.tutorialDone && !quiet ? keys(pad.active ? cur.pad : cur.hint) : '';
    if (text !== shown) { shown = text; hint.innerHTML = text; hint.classList.remove('in'); void hint.offsetWidth; hint.classList.add('in'); }
  }
  return {
    // later contracts have their own job to do, so the hints wait for sessions and the first contract
    reset(q, never) { quiet = never || (q && done.has('kill') && done.has('trick')); shown = ' '; render(); },
    render,
    hit(id) {
      if (done.has(id) || profile.tutorialDone) return;
      const cur = TRACKS.find((t) => !done.has(t.id));
      done.add(id); profile.learned = [...done]; profile.save();
      if (cur && cur.id === id && !quiet) audio.play('tape');
      render();
      if (done.size === TRACKS.length) { profile.tutorialDone = true; profile.save(); render(); toast('That is every move'); }
    },
  };
}
