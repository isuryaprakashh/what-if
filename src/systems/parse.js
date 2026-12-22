// The to-do list without AI: plain rules that tidy messy thoughts into short tasks.
import { plain } from './plain.js';

// What a task is about decides its picture, its landmark, its first small step and the look of the world.
const KINDS = [
  { icon: 'phone', mark: 'phone', theme: 'ocean', test: /\b(call|phone|ring|dentist|doctor|appointment|hospital|clinic|book (a|an|the|my)|reserve)\b/i, step: 'Find the number and press call' },
  { icon: 'letter', mark: 'letter', theme: 'autumn', test: /\b(reply|replied|respond|email|e-mail|mail|message|text|write to|write back|letter|apologi[sz]e|thank)\b/i, step: 'Open the chat and write one line' },
  { icon: 'form', mark: 'board', theme: 'desert', test: /\b(pay|bill|tax|rent|bank|form|apply|application|renew|register|submit|passport|visa|licen[cs]e|insurance|resume|cv|job|internship)\b/i, step: 'Open it and fill in the first line' },
  { icon: 'book', mark: 'book', theme: 'forest', test: /\b(study|exam|test|revise|assignment|homework|essay|report|project|thesis|read|learn|course|class|code|presentation|portfolio)\b/i, step: 'Open the file and write one bad sentence' },
  { icon: 'form', mark: 'flag', theme: 'meadow', test: /\b(exercis\w*|gym|run|running|walk|workout|yoga|sleep|diet|weight)\b/i, step: 'Put your shoes by the door' },
  { icon: 'form', mark: 'home', theme: 'candy', test: /\b(clean|wash|laundry|dishes|tidy|room|kitchen|cook|groceries|shopping|fix|repair)\b/i, step: 'Do two minutes of it, then stop' },
];
const OTHER = { icon: 'form', mark: 'lamp', theme: 'meadow', step: 'Spend two minutes on it, then stop' };
export const kindOf = (text) => KINDS.find((k) => k.test.test(text)) || OTHER;

// Words people wrap around the real task.
const START = /^(?:(?:and|but|so|also|then|plus|or|because|well|ok(?:ay)?|um+|uh+|ugh+|like|maybe|please|still|just|really|finally|actually|honestly|probably|again|anyway)\b[\s,]*|(?:i|we)(?:'m| am| was|'ve| have| had)?\s+(?:(?:still|really|just|also|always|probably|actually|definitely)\s+)*(?:need(?:s|ed)? to|have to|has to|had to|got to|gotta|should(?: really| probably)?|must|ought to|want to|wanna|would like to|keep (?:putting off|avoiding|delaying|postponing|forgetting to|meaning to)|been (?:putting off|avoiding|meaning to)|going to|gonna|trying to|supposed to|(?:have |has )?(?:not|never)(?: yet)?|haven't(?: yet)?|havent|didn't|didnt|can't|cannot|forgot to|forgot|must)\b\s*|(?:have not|has not|haven't|havent|hasn't|have never|need(?:s)? to|have to|has to|should|must|got to|gotta|want to|to-?do:?|todo:?|remember to|don't forget to|dont forget to|not|never|yet|to)\b\s*)/i;
const DONE = { replied: 'reply', called: 'call', finished: 'finish', started: 'start', paid: 'pay', cleaned: 'clean', written: 'write', sent: 'send', booked: 'book', submitted: 'submit', applied: 'apply', studied: 'study', done: 'do', updated: 'update', read: 'read', fixed: 'fix', washed: 'wash', putting: 'put', studying: 'study', cleaning: 'clean', calling: 'call', replying: 'reply', writing: 'write', paying: 'pay', finishing: 'finish', exercising: 'exercise', booking: 'book', applying: 'apply' };
// "my resume is so old" is a state, not a task. These turn it into one.
const STATES = [
  [/^(?:my|the|our)\s+(.{2,30}?)\s+(?:is|are|looks?)\s+(?:(?:so|very|too|really|still|quite|a bit)\s+)*(?:old|outdated|out of date|bad|empty|blank)$/i, 'Update my $1'],
  [/^(?:my|the|our)\s+(.{2,30}?)\s+(?:is|are|looks?)\s+(?:(?:so|very|too|really|still|quite|a|an)\s+)*(?:dirty|messy|mess|untidy)$/i, 'Clean my $1'],
  [/^(?:my|the|our)\s+(.{2,30}?)\s+(?:is|are)\s+(?:(?:still|almost|nearly|already|now)\s+)*(?:due|late|overdue|pending|unfinished|incomplete|half done|not done)(?:\s+.*)?$/i, 'Finish my $1'],
];
const CARE = /\b(suicid\w*|kill(?:ing)? my ?self|end(?:ing)? my life|want to die|wanna die|don'?t want to (?:live|be alive)|self[- ]?harm\w*|hurt(?:ing)? my ?self|cut(?:ting)? my ?self)\b/i;

function tidy(part) {
  let s = plain(part, 200).replace(/[\s.…:]+$/, '').replace(/^[\s\-*•\d.)\]\[]+(?=\p{L})/u, '');
  for (let i = 0; i < 6; i++) { const next = s.replace(START, '').trim(); if (next === s || !next) break; s = next; }
  for (const [test, to] of STATES) if (test.test(s)) { s = s.replace(test, to); break; }
  s = s.replace(/\s+(?:yet|already|again|soon|someday|anymore|too|though|as well|or something|and stuff)$/i, '').replace(/^(\p{L}+)/u, (w) => DONE[w.toLowerCase()] || w);
  if (s.length > 40) { const short = s.slice(0, 41).replace(/\s+\S*$/, ''); s = short.length > 12 && short.length <= 40 ? short : [...s].slice(0, 40).join(''); }
  s = s.replace(/\s+(?:and|or|but|the|a|an|to|for|of|with|my|because|that)$/i, '').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

export function parsePlan(text) {
  if (CARE.test(text)) return { care: true, tasks: [] };
  const parts = String(text ?? '').split(/[\n;,!?।]+|(?<!\b(?:prof|dr|mr|mrs|ms|st|no|vs))\.(?=\s|$)|\s[-–—]\s|\b(?:and then|and also|but also|and|but|then|also|because|plus)\b/i);
  const found = []; const seen = new Set();
  for (const part of parts) {
    const title = tidy(part); const id = title.toLowerCase();
    if (title.length < 3 || seen.has(id) || /^(?:i|it|this|that|they|he|she|there|everything|nothing|something|stuff|things?|gone|been|much|many|so much|too much|so many|too many)(?:\s|'|$)/i.test(title)) continue;
    seen.add(id); found.push({ title, step: kindOf(title).step });
  }
  // More than four: keep the ones we recognise as real tasks, in the order they were written.
  const real = found.filter((t) => kindOf(t.title) !== OTHER); const keep = found.length > 4 ? new Set([...real, ...found].slice(0, 4)) : new Set(found);
  return { tasks: found.filter((t) => keep.has(t)) };
}
// A world without AI: the first task decides the look.
const NAMES = { ocean: 'The Quiet Shore', autumn: 'The Unsent Woods', desert: 'The Paper Dunes', forest: 'The Unread Forest', meadow: 'The Waiting Meadow', candy: 'The Untidy Hills' };
export const parseWorld = (titles) => { const { theme } = kindOf(titles[0] || ''); return { theme, name: NAMES[theme] }; };
