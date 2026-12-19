import { BlobsServer } from '@netlify/blobs/server';
import { setEnvironmentContext } from '@netlify/blobs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import rank from '../netlify/functions/rank.mjs';
import banks from './banks.json' with {type:'json'};

const directory = mkdtempSync(tmpdir()+'/observer-');
const server = new BlobsServer({directory});
const {port} = await server.start();
setEnvironmentContext({apiURL:'http://127.0.0.1:'+port,siteID:'local',token:'test'});
const realFetch = globalThis.fetch;
globalThis.fetch = (url,options) => String(url).startsWith('https://identitytoolkit.googleapis.com/')
  ? Response.json({users:[{localId:JSON.parse(options.body).idToken,emailVerified:true}]})
  : realFetch(url,options);
const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
const games = ['wordle','spelling-bee','sudoku','crossword'];
try {
  for (const [i,game] of games.entries()) {
    const call = (action, result={}, uid='first', date=day) => rank(new Request('https://local.test/',{
      method:'POST',headers:uid?{Authorization:'Bearer '+uid}:{},
      body:JSON.stringify({action,game,result,day:date})
    }));
    const index = (Date.parse(day)/86400000 + i*23)%100;
    const bank = banks.data[game];
    const solution = [
      {words:[bank.answers?.[index]]}, {words:bank[index]?.words?.slice(0,5),attempts:6},
      {grid:bank[index]?.solution}, {grid:bank[index]?.rows?.join('')}
    ][i];
    assert.equal((await call('read',{},'')).status,401);
    assert.equal((await call('read',{},'first','2000-01-01')).status,409);
    assert.equal((await call('finish',solution)).status,409);
    assert.equal((await (await call('start')).json()).started,true);
    assert.equal((await call('finish')).status,422);
    assert.equal((await (await call('finish',solution)).json()).position,1);
    assert.equal((await (await call('finish',solution)).json()).leaders.length,1);
    const other = await (await call('read',{},'second')).json();
    assert.equal(other.position,0);
    assert.match(other.leaders[0].label,/^Player [0-9A-F]{6}$/);
    assert.equal((await (await call('start',{},'second')).json()).started,true);
    assert.equal((await (await call('finish',solution,'second')).json()).leaders.length,2);
    console.log('PASS',game);
  }
} finally {
  await server.stop();
  rmSync(directory,{recursive:true,force:true});
}
