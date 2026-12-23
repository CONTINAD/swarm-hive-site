// The eleven sample apps, and the small matcher that finds the one closest to a sentence. No network, no model: it only compares words.
// `sure` words settle it on their own, and only words that hardly ever mean anything else are in there. Otherwise it takes two different words,
// one from `does` and one from `with`: "cut a pizza" is Half Right, "cut my bills in half" is not. `demo` apps can play themselves inside a cell (#demo).
export const APPS = [
  { slug: 'half-right', title: 'Half Right', kind: 'game', demo: 1, prompt: 'a game where you cut food exactly in half with one swipe', sure: '', does: 'cut slice chop knife swipe half halve ninja', not: 'bill cost', with: 'food pizza cake egg toast sushi bread fruit sandwich exact exactly equal equally precise precisely even evenly' },
  { slug: 'spare-planet', title: 'Spare Planet', kind: 'toy', demo: 1, wait: 1600, hold: 1000, prompt: 'a tiny planet I can hold, raise land, make it rain, see the towns light up at night', sure: 'planet terraform', does: 'world earth globe island god city', with: 'land sea ocean mountain rain town city build builder sandbox simulator terrain cloud' },
  { slug: 'bee-line', title: 'Bee Line', kind: 'game', demo: 1, wait: 700, prompt: 'a game where you’re a bee dodging spiders to collect nectar, gets harder every level', sure: 'bee nectar', does: 'spider wasp dodge avoid insect bug butterfly flappy bird', with: 'flower honey fly flappy arcade enemy obstacle maze dodge collect' },
  { slug: 'fruit-salad', title: 'Fruit Salad', kind: 'music', demo: 1, prompt: 'a beat maker where every drum is a piece of fruit', sure: 'drum beatmaker sequencer metronome', does: 'beat rhythm percussion music song sampler dj groove techno hiphop hip', with: 'beat maker loop sampler fruit bpm tempo producer hop kit' },
  { slug: 'sleeper-car', title: 'Sleeper Car', kind: 'sound', demo: 1, prompt: 'a night train I can fall asleep to, with rain and a whistle', sure: 'sleep asleep insomnia ambient ambience lofi', does: 'rain train noise sound calm relax relaxing soothing', with: 'rain wind white sound noise calm relax relaxing soothing quiet bed focus study meditate meditation whistle' },
  { slug: 'lamp-duty', title: 'Lamp Duty', kind: 'game', demo: 1, prompt: 'you run a lighthouse and have to guide boats home in the dark', sure: 'lighthouse', does: 'boat ship sea harbour harbor ocean captain sail', with: 'night dark guide rescue light beam storm rock lamp' },
  { slug: 'marble-choir', title: 'Marble Choir', kind: 'music', demo: 1, prompt: 'draw lines and marbles fall on them and sing', sure: 'marble piano xylophone melody', does: 'guitar instrument choir synth tuner ukulele violin music tune song ball', with: 'tuner draw line bounce physics gravity synth sing' },
  { slug: 'short-stack', title: 'Short Stack', kind: 'game', demo: 1, prompt: 'stack pancakes as high as you can without them falling over', sure: 'pancake jenga tetris', does: 'stack tower topple', with: 'balance tall high fall block build breakfast drop box topple' },
  { slug: 'who-had-what', title: 'Who Had What', kind: 'tool', demo: 0, prompt: 'split a restaurant bill with friends, with tip and tax, and track who ordered what', sure: '', does: 'bill receipt owe expense split tip', with: 'bill receipt expense restaurant friend dinner roommate calculator taxi' },
  { slug: 'all-at-once', title: 'All At Once', kind: 'tool', demo: 1, prompt: 'a timer that gets every dish on the table at the same time', sure: '', does: 'cook oven kitchen roast dinner meal dish recipe food egg chicken christmas thanksgiving', with: 'timer time ready clock alarm countdown' },
  { slug: 'pocket-meadow', title: 'Pocket Meadow', kind: 'toy', demo: 0, prompt: 'a chill toy where you tap to grow a little garden that keeps changing', sure: 'garden meadow tamagotchi', does: 'plant flower seed tree forest farm', with: 'grow tap chill cozy cosy zen calm nature season idle virtual' },
];
// words that ask for something none of these is, however well the rest of the sentence fits
const NOT = 'track tracker log habit workout gym fitness exercise calorie diet coin memecoin crypto token price stock mortgage quiz trivia flag football soccer basketball tennis golf cricket invader pinball fish chess sudoku wordle word crossword poker card dating chat translate weather radar forecast news photo picture camera todo race racing car spend spending budget money save saving waste salary invoice subscription month monthly week weekly schedule plan planner remind reminder calendar appointment book booking scan scanner report tech dog delivery buy sell shop store spelling fact lesson homework email job resume business customer';
const STOP = new Set('a an and are as at be by can do for from get gets have how i if in into is it its like me my of on one or that the them then they this to up us we what when where who will with you your youre app application game make made making something thing tool toy me simple small little cool fun want every without'.split(' '));
const stem = w => { w = w.length > 5 ? w.replace(/(ings?|ers?|ed)$/, '') : w; w = w.length > 3 ? w.replace(/(ches|shes|xes)$/, m => m.slice(0, -2)).replace(/s$/, '') : w; return w.length > 4 ? w.replace(/e$/, '') : w; };
const bag = t => new Set(String(t).toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem));
const INDEX = APPS.map(a => ({ a, sure: bag(a.sure), does: bag(a.does), with: bag(a.with), not: bag(a.not || '') })), VETO = bag(NOT);
/** @returns {{app:object, score:number}|null} the closest app, or null when nothing in the sentence really points at one */
export function closest(text) {
  const whole = APPS.find(a => same(a.prompt, text) || same(a.title, text)); if (whole) return { app: whole, score: 9 };
  const said = [...bag(text)], no = said.filter(w => VETO.has(w)).length * 2; let best = null;
  for (const x of INDEX) {
    let s = -no, sure = false; for (const w of said) { if (x.sure.has(w)) { s += 2; sure = true; } else if (x.does.has(w) || x.with.has(w)) s += 1; else if (x.not.has(w)) s -= 2; }
    const pair = said.some(a => x.does.has(a) && said.some(b => b !== a && (x.with.has(b) || x.sure.has(b))));
    if (s >= 2 && (sure || pair) && (!best || s > best.score)) best = { app: x.a, score: s };
  }
  return best;
}
export function same(a, b) { const f = s => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); return f(a) === f(b); }
