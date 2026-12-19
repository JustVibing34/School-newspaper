import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import banks from '../../games/banks.json' with { type: 'json' };

const games = ['wordle', 'spelling-bee', 'sudoku', 'crossword'];
const reply = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' }
});

function score(game, index, result, elapsed) {
  const bank = banks.data[game];
  const words = result?.words;
  if (game === 'wordle') {
    if (!Array.isArray(words) || !words.length || words.length > 6 ||
        words.at(-1) !== bank.answers[index] || words.slice(0,-1).includes(bank.answers[index]) ||
        !words.every(w => bank.guesses.includes(w))) return null;
    return words.length;
  }
  if (game === 'spelling-bee') {
    if (!Array.isArray(words) || words.length !== 5 || new Set(words).size !== 5 ||
        !words.every(w => bank[index].words.includes(w)) ||
        !Number.isSafeInteger(result.attempts) || result.attempts < 5) return null;
    return result.attempts;
  }
  const answer = game === 'sudoku' ? bank[index].solution : bank[index].rows.join('');
  return result?.grid === answer ? elapsed : null;
}

export default async function rank(request) {
  if (request.method !== 'POST') return reply({}, 405);
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return reply({}, 401);
  try {
    const { game, day, action, result } = await request.json();
    const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date());
    if (!games.includes(game) || !['start','read','finish'].includes(action)) return reply({},400);
    if (day !== date) return reply({},409);
    const auth = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+banks.key, {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({idToken:token})
    });
    if (!auth.ok) return reply({},401);
    const user = (await auth.json()).users?.[0];
    if (!user?.localId || user.disabled || !user.emailVerified) return reply({},403);
    const key = date+'/'+game;
    const id = createHash('sha256').update(key+':'+user.localId).digest('hex');
    const store = getStore({name:'observer-daily', consistency:'strong'});
    // Conditional writes preserve simultaneous finishes and the first start time.
    for (let retry=0; retry<6; retry++) {
      const snapshot = await store.getWithMetadata(key,{type:'json'});
      const rows = snapshot?.data ?? {};
      const now = Date.now();
      const mine = rows[id];
      if (action === 'start' && !mine) {
        rows[id] = {start:now};
      } else if (action === 'finish' && !mine?.elapsed) {
        if (!mine || now <= mine.start) return reply({},409);
        const elapsed = now - mine.start;
        const index = (Date.parse(date)/86400000 + games.indexOf(game)*23)%100;
        const value = score(game,index,result,elapsed);
        if (value === null) return reply({},422);
        rows[id] = {value,elapsed};
      } else {
        return standings(rows,id);
      }
      const saved = await store.setJSON(key,rows,snapshot ? {onlyIfMatch:snapshot.etag} : {onlyIfNew:true});
      if (saved.modified) return standings(rows,id);
    }
    return reply({},503);
  } catch {
    return reply({},503);
  }
}

function standings(rows,id) {
  const sorted = Object.entries(rows).filter(([,r])=>r.elapsed)
    .sort(([,a],[,b])=>a.value-b.value || a.elapsed-b.elapsed);
  const position = sorted.findIndex(([key])=>key===id);
  return reply({
    position:position+1,
    started:!!rows[id]?.start,
    leaders:sorted.slice(0,10).map(([key,{value,elapsed}])=>({
      label:key===id ? 'You' : 'Player '+key.slice(0,6).toUpperCase(),value,elapsed
    }))
  });
}
