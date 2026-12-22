// Which endings this browser has seen, so there is a reason to come back.
const KEY = 'whatif.endings';
export const ALL = ['freedom', 'acceptance', 'tomorrow', 'quiet'];
export function found() { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? ALL.filter((e) => v.includes(e)) : []; } catch { return []; } }
// Returns true the first time an ending is reached.
export function reach(ending) {
  const seen = found(); if (seen.includes(ending)) return false;
  try { localStorage.setItem(KEY, JSON.stringify([...seen, ending])); } catch { /* private mode */ }
  return true;
}
