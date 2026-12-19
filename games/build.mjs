import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

// GitHub's web editor appends a newline. Publish the original bytes separately.
const source = readFileSync('games/puzzles.html', 'utf8').replace(/\r?\n$/, '');
const digest = createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0'+source).digest('hex');
if (digest !== '9ac385806a98c1714bddede1a882ce409bd8b5a0') throw Error('Review puzzle integration before changing the source');
mkdirSync('dist/games', { recursive: true });
writeFileSync('dist/games/puzzles.html', source);

const data = {};
for (const [, game, raw] of source.matchAll(/const GAME="([^"]+)",DATA=(.+);$/gm)) {
  data[game] = JSON.parse(raw);
  if ((data[game].answers || data[game]).length !== 100) throw Error(game);
}
if (Object.keys(data).length !== 4) throw Error('Incomplete puzzle banks');
const key = readFileSync('firebase-config.js','utf8').match(/apiKey:\s*['"]([^'"]+)/)[1];
writeFileSync('games/banks.json', JSON.stringify({key, data}));

// Only the integrated copy has daily hooks. Preserve all template markup and CSS.
const integrated = source
  .replace('const memoryStores=', `
const daily = parent === window ? null : parent.dailyGames;
const memoryStores=`)
  .replaceAll(/const KEY=('[^']+'\+GAME);/g, 'const KEY=$1+(daily?.key(GAME)||"");')
  .replaceAll(';openPuzzle(index)}\n', ';openPuzzle(daily?.index(GAME) ?? index)}\n')
  .replaceAll('function openPuzzle(n){index=', 'function openPuzzle(n){if(daily)n=daily.practiceIndex(GAME,n,index);index=')
  .replaceAll("$('#prev').disabled=index===0;$('#next').disabled=index===99;",`
    const excluded=daily?.excluded(GAME);
    $('#prev').disabled=index===0 || (index===1 && excluded===0);
    $('#next').disabled=index===99 || (index===98 && excluded===99);`)
  .replaceAll("$('#completed').textContent=count+' / 100 solved';",`
    const solved=count-Number(!!store.puzzles[excluded]?.completed);
    $('#completed').textContent=daily?.locked?'Ranked':daily?solved+' / 99 solved':count+' / 100 solved';`)
  .replace("pending='';state.draft='';render();if(state.completed)", "pending=ended()?'':state.draft||'';render();if(state.completed)")
  .replaceAll('function finish(message){state.completed=true;', `function finish(message){
    if (!state.completed) daily?.finish(GAME,index,state);
    state.completed=true;`)
  .replace("if(typed.length<4)", "if(typed.length){state.attempts=(state.attempts||0)+1;save()}if(typed.length<4)")
  .replace("if(state.found.length===puzzle.words.length)", "if(daily?.locked && state.found.length===5) finish('Five words found!');else if(state.found.length===puzzle.words.length)")
  .replace("function handle(k){k=k.toLowerCase()", "function handle(k){if(daily?.locked && state.completed)return;k=k.toLowerCase()")
  .replace("const slug=Object.hasOwn", "const slug=daily?.locked || (Object.hasOwn")
  .replace("?requested:'wordle';", "?requested:daily?.featured||'wordle');")
  .replace('games[slug](host,controller.signal);', `games[slug](host,controller.signal);
    daily?.opened(slug);
    if(daily?.locked){
      for(const el of document.querySelectorAll('nav,#prev,#next,#random,#reset,#check,#cross-check,#hint,#cross-hint,#bee-hint')) el.style.setProperty('display','none','important');
      document.querySelector('#completed').textContent='Ranked';
    }`);
if (integrated.split('daily?.index').length !== 5) throw Error('Missing daily hooks');
writeFileSync('dist/games/play.html', integrated);
