(() => {
  const get = id => document.getElementById(id);
  const frame = get('puzzles'), play = get('ranked'), back = get('practice');
  const panel = get('standings'), status = get('rank-status'), retry = get('retry-score');
  const games = ['wordle','spelling-bee','sudoku','crossword'];
  const labels = ['Wordle','Spelling Bee','Sudoku','Crossword'];
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date());
  const day = today(), serial = Date.parse(day)/86400000;
  const user = () => window.FessyAuth?.user;
  let current, locked = null, version = 0, observer, owner, pending;
  get('date-label').textContent = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'long',day:'numeric'}).format(new Date())+' · Eastern';

  function mount() {
    observer?.disconnect();
    frame.contentWindow.location.replace('/games/play.html?mode='+(locked || 'practice')+'#'+(current || api.featured));
  }
  const rankedIndex = game => (serial+games.indexOf(game)*23)%100;
  const api = window.dailyGames = {
    featured: games[serial%4],
    get locked() { return locked; },
    index: game => (rankedIndex(game)+(locked?0:47))%100,
    practiceIndex(game,requested,previous) {
      if (locked) return rankedIndex(game);
      if (requested !== rankedIndex(game)) return requested;
      const skipped = requested+(requested<previous?-1:1);
      return skipped<0 || skipped>99 ? previous : skipped;
    },
    excluded: rankedIndex,
    key: () => locked ? ':'+day+':'+owner : ':practice',
    opened(game) {
      current = game;
      const doc = frame.contentDocument;
      if (doc) {
        doc.body.style.minHeight = '0';
        observer?.disconnect();
        observer = new ResizeObserver(()=>{ frame.style.height = Math.ceil(doc.body.getBoundingClientRect().height)+2+'px'; });
        observer.observe(doc.body);
      }
      refresh();
    },
    finish(game,index,state) {
      if (locked !== game || index !== api.index(game) || !user() || owner !== user().uid) return;
      pending = state.guesses ? {words:state.guesses.slice()} :
        state.found ? {words:state.found.slice(),attempts:state.attempts} : {grid:state.values.join('')};
      send('finish');
    }
  };

  function refresh() {
    version++;
    const i = games.indexOf(current);
    const ranked = i >= 0 && !!user();
    play.hidden = !ranked || !!locked;
    play.disabled = true;
    retry.hidden = true;
    back.hidden = !locked;
    panel.hidden = true;
    panel.querySelector('ol').replaceChildren();
    get('daily-title').textContent = i<0 ? 'Practice' : labels[i]+(locked?' · Ranked':' · Practice');
    get('rank-info').textContent = i<0 ? 'Chess and Where at Fessy are open for practice.' :
      ['Fewest guesses wins.','Find five words. Accuracy is five divided by words submitted.','Fastest solve wins.','Fastest solve wins.'][i]+
      ' One ranked round per day. The clock runs from the first ranked start, including breaks. Ties go to the faster finish.';
    status.textContent = i<0 ? '' : ranked ? 'Loading standings…' : 'Sign in above for ranked play and today’s leaderboard.';
    if (ranked) send(pending?'finish':'read');
  }

  async function send(action) {
    const turn = ++version, account = user(), game = current;
    if (!account) return;
    retry.hidden = true;
    play.disabled = true;
    try {
      const token = await account.getIdToken();
      if (turn!==version) return;
      const res = await fetch('/.netlify/functions/rank',{
        method:'POST', signal:AbortSignal.timeout(15000), headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({action,game,day,result:pending})
      });
      if (!res.ok) throw Error();
      const {leaders,position,started} = await res.json();
      if (turn!==version || user()?.uid!==account.uid) return;
      if (action==='read' && locked && started && !position) {
        // A reload after an interrupted upload must not strand a completed round.
        try {
          const prefix = game==='spelling-bee'?'fessenden-observer-games-school-v2:':'fessenden-observer-games-v1:';
          const saved = JSON.parse(localStorage.getItem(prefix+game+api.key()));
          const state = saved?.puzzles?.[api.index(game)];
          if (state?.completed) return api.finish(game,api.index(game),state);
        } catch { /* Storage is optional. */ }
      }
      if (action==='start' && !position) {
        locked = game;
        owner = account.uid;
        mount();
        return;
      }
      if (position) pending = null;
      play.hidden = !!locked || !!position;
      play.disabled = false;
      play.textContent = started?'Resume ranked':'Play ranked';
      panel.hidden = false;
      panel.querySelector('ol').replaceChildren(...leaders.map(row=>{
        const item = document.createElement('li');
        const time = (row.elapsed/1000).toFixed(2)+' s';
        const score = game==='wordle'?row.value+'/6 · ' : game==='spelling-bee'?(500/row.value).toFixed(1)+'% · ':'';
        item.textContent = row.label+' · '+score+time;
        return item;
      }));
      status.textContent = position?'Your rank today is #'+position+'.':locked?'Ranked clock running.':
        'Ranked answers are checked on the server. Scores appear under a daily alias.'+(leaders.length?'':' No finishes yet.');
      if (action==='finish') panel.open = true;
    } catch {
      if (turn!==version) return;
      status.textContent = day!==today()?'A new day has started. Reload for today’s games.':
        pending?'Score not confirmed. Retry before leaving this round.':'Ranked play is unavailable. Practice still works.';
      retry.hidden = false;
      retry.onclick = ()=>send(action);
    }
  }
  play.onclick = ()=>send('start');
  back.onclick = ()=>{
    if (pending && !confirm('Leave without confirming this score?')) return;
    version++;
    locked = owner = pending = null;
    mount();
  };
  window.addEventListener('fessy-auth',()=>{
    if (locked && owner!==user()?.uid) {
      panel.querySelector('ol').replaceChildren();
      status.textContent = '';
      retry.hidden = back.hidden = true;
      version++;
      locked = owner = pending = null;
      panel.hidden = true;
      mount();
    } else if (current) refresh();
  });
  function rollover() { if (day!==today()) location.reload(); }
  setInterval(rollover,30000);
  document.addEventListener('visibilitychange',rollover);
  window.addEventListener('pageshow',rollover);
  panel.addEventListener('toggle',()=>{
    if (panel.open && !panel.hidden && !locked && user()) send('read');
  });
  mount();
})();
