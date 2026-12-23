// The eleven sample apps, and the small matcher that finds the one closest to a sentence. No network, no model: it only compares words.
// `sure` words settle it on their own, `near` words need a second one beside them. `demo` apps can play themselves inside a cell (#demo).
export const APPS = [
  { slug: 'half-right', title: 'Half Right', kind: 'game', demo: 1, prompt: 'a game where you cut food exactly in half with one swipe', sure: 'half halves ninja', near: 'cut slice equal equally exact exactly food knife swipe split pizza cake chop egg toast precise even evenly sushi' },
  { slug: 'spare-planet', title: 'Spare Planet', kind: 'toy', demo: 1, wait: 1600, hold: 1000, prompt: 'a tiny planet I can hold, raise land, make it rain, see the towns light up at night', sure: 'planet globe terraform god', near: 'world earth land sea ocean island mountain rain town city build builder sandbox simulator terrain cloud' },
  { slug: 'bee-line', title: 'Bee Line', kind: 'game', demo: 1, wait: 700, prompt: 'a game where you’re a bee dodging spiders to collect nectar, gets harder every level', sure: 'bee nectar spider wasp', near: 'dodge avoid insect bug butterfly flower honey fly flappy bird arcade enemy obstacle level' },
  { slug: 'fruit-salad', title: 'Fruit Salad', kind: 'music', demo: 1, prompt: 'a beat maker where every drum is a piece of fruit', sure: 'drum beat beatmaker sequencer metronome rhythm percussion', near: 'music loop song fruit sampler dj groove techno hiphop hip hop bpm tempo producer sound' },
  { slug: 'sleeper-car', title: 'Sleeper Car', kind: 'sound', demo: 1, prompt: 'a night train I can fall asleep to, with rain and a whistle', sure: 'sleep asleep insomnia ambient ambience lofi', near: 'rain train calm calming relax relaxing night wind noise white sound soothing quiet meditate meditation bed focus study' },
  { slug: 'lamp-duty', title: 'Lamp Duty', kind: 'game', demo: 1, prompt: 'you run a lighthouse and have to guide boats home in the dark', sure: 'lighthouse', near: 'boat ship sea harbour harbor night dark guide rescue light beam ocean storm captain sail rock' },
  { slug: 'marble-choir', title: 'Marble Choir', kind: 'music', demo: 1, prompt: 'draw lines and marbles fall on them and sing', sure: 'marble piano guitar instrument melody choir xylophone synth tuner ukulele violin', near: 'music draw line ball bounce physics gravity note tune song sing' },
  { slug: 'short-stack', title: 'Short Stack', kind: 'game', demo: 1, prompt: 'stack pancakes as high as you can without them falling over', sure: 'pancake stack tetris jenga topple', near: 'tower balance tall fall block build breakfast drop' },
  { slug: 'who-had-what', title: 'Who Had What', kind: 'tool', demo: 0, prompt: 'split a restaurant bill with friends, with tip and tax, and track who ordered what', sure: 'bill receipt owe expense', near: 'split restaurant tip tax friend dinner pay cost roommate rent calculator' },
  { slug: 'all-at-once', title: 'All At Once', kind: 'tool', demo: 1, prompt: 'a timer that gets every dish on the table at the same time', sure: 'cook oven kitchen roast thanksgiving', near: 'timer dish dinner meal recipe food egg plate chicken table christmas' },
  { slug: 'pocket-meadow', title: 'Pocket Meadow', kind: 'toy', demo: 0, prompt: 'a chill toy where you tap to grow a little garden that keeps changing', sure: 'garden meadow', near: 'grow plant flower seed farm tree forest nature season cozy cosy chill zen tamagotchi' },
];
// words that ask for something none of these is, however well the rest of the sentence fits
const NOT = 'track tracker log habit workout gym fitness exercise calorie diet coin memecoin crypto token price stock mortgage quiz trivia flag football soccer basketball tennis golf cricket invader pinball fish chess sudoku wordle word crossword poker card dating chat translate weather radar forecast news photo picture camera todo race racing car';
const STOP = new Set('a an and are as at be by can do for from get gets have how i if in into is it its like me my of on one or that the them then they this to up us we what when where who will with you your youre app application game make made making something thing tool toy me simple small little cool fun want every without'.split(' '));
const stem = w => { w = w.length > 5 ? w.replace(/(ings?|ers?|ed)$/, '') : w; w = w.length > 3 ? w.replace(/(ches|shes|xes)$/, m => m.slice(0, -2)).replace(/s$/, '') : w; return w.length > 4 ? w.replace(/e$/, '') : w; };
const bag = t => new Set(String(t).toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem));
const INDEX = APPS.map(a => ({ a, sure: bag(a.sure), near: bag(a.near) })), VETO = bag(NOT);
/** @returns {{app:object, score:number}|null} the closest app, or null when nothing in the sentence really points at one */
export function closest(text) {
  const whole = APPS.find(a => same(a.prompt, text) || same(a.title, text)); if (whole) return { app: whole, score: 9 };
  const said = [...bag(text)], no = said.filter(w => VETO.has(w)).length * 2; let best = null;
  for (const x of INDEX) { let s = -no; for (const w of said) s += x.sure.has(w) ? 2 : x.near.has(w) ? 1 : 0; if (s >= 2 && (!best || s > best.score)) best = { app: x.a, score: s }; }
  return best;
}
export function same(a, b) { const f = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); return f(a) === f(b); }
