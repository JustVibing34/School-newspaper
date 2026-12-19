/* Shared school-day engine. No location permission or account identifiers are sent to providers. */
(() => {
  'use strict';
  const zone = 'America/New_York';
  const fmt = new Intl.DateTimeFormat('en-CA', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
  function schoolDate(now = new Date()) {
    const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type,p.value]));
    return parts.year+'-'+parts.month+'-'+parts.day;
  }
  const dayLabel = date => new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'}).format(new Date(date+'T12:00:00Z'));
  const addDays = (date,n) => {const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const provider = 'https://fessenden.flikisdining.com/menu/dining-hall/';
  const meals = ['breakfast','lunch','dinner'];
  const menuLink = (meal,date) => provider+meal+'/'+date;
  const schoolCalendar = 'https://www.fessenden.org/calendar';
  const sportsCalendar = 'https://www.fessenden.org/athletics/calendar';
  const sportsOfferings = 'https://www.fessenden.org/athletics/athletic-offerings';
  const groupsByMeal = new Map();
  const el = (tag,cls,text) => {const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  function link(text,href,cls='mono red') {
    const a=el('a',cls,text);a.href=href;if(href.startsWith('https:')){a.target='_blank';a.rel='noopener noreferrer';}return a;
  }
  async function request(url) {
    const response = await fetch(url,{signal:AbortSignal.timeout(12000),cache:'no-store'});
    if (!response.ok) throw new Error('HTTP '+response.status);
    return response.json();
  }
  function stations(items) {
    const result=[];let group;
    for (const item of items || []) {
      if (!item) continue;
      if (item.is_section_title || item.is_station_header) {
        group={title:String(item.text||'Menu').trim()||'Menu',foods:[]};result.push(group);continue;
      }
      const name=String(item.food?.name||item.text||'').trim();
      if (!name) continue;
      if (!group){group={title:'Menu',foods:[]};result.push(group);}
      group.foods.push({name,cal:item.food?.rounded_nutrition_info?.calories});
    }
    return result.filter(g=>g.foods.length);
  }
  async function menu(meal,date) {
    if (!meals.includes(meal)) throw new Error('Unknown meal');
    const key=meal+':'+date;
    const existing=groupsByMeal.get(key);
    if(existing && Date.now()-existing.at<5*60*1000)return existing.promise;
    const promise=request('/flik-api/weeks/school/dining-hall/menu-type/'+meal+'/'+date.replaceAll('-','/')+'/')
      .then(data=>{
        if (!Array.isArray(data.days)) throw new Error('Unexpected menu response');
        return stations(data.days.find(d=>d.date===date)?.menu_items);
      }).catch(err=>{groupsByMeal.delete(key);throw err;});
    groupsByMeal.set(key,{at:Date.now(),promise});
    return promise;
  }
  function foodList(group, calories=false) {
    const ul=el('ul','lunch-foods');
    for (const food of group.foods) {
      const li=el('li');li.append(el('span','lunch-food',food.name));
      if(calories && food.cal!=null && Number.isFinite(Number(food.cal)))li.append(el('span','mono lunch-cal',Math.round(Number(food.cal))+' cal'));
      ul.append(li);
    }
    return ul;
  }
  const headings = {breakfast:'Breakfast',lunch:'Lunch',dinner:'Dinner'};
  let homeDate='', generation=0, weatherAt=0;
  const home=document.getElementById('school-day');
  const todayLabel=document.getElementById('school-day-date');
  async function renderMeals(date) {
    if(!home) return;
    const token=++generation;
    if(todayLabel) todayLabel.textContent=dayLabel(date)+' · Eastern time';
    await Promise.all(meals.map(async meal=>{
      const box=document.querySelector('[data-meal="'+meal+'"]');
      if(!box)return;
      const body=box.querySelector('[data-meal-content]'), source=box.querySelector('[data-meal-source]');
      source.href=menuLink(meal,date);body.replaceChildren(el('p','lunch-menu-msg','Loading '+meal+'…'));
      try{
        const groups=await menu(meal,date);
        if(generation!==token)return;
        body.replaceChildren();
        if(!groups.length){body.append(el('p','lunch-menu-msg','No '+meal+' menu is posted for this day.'));return;}
        for(const group of groups){
          const section=el('div','sd-station');section.append(el('h4','mono',group.title),foodList(group));body.append(section);
        }
      }catch{
        if(generation!==token)return;
        const p=el('p','lunch-menu-msg','Menu unavailable. ');p.append(link('Check FLIK →',menuLink(meal,date)));
        const retry=el('button','sd-retry mono','Retry');retry.type='button';retry.addEventListener('click',()=>renderMeals(schoolDate()));
        body.replaceChildren(p,retry);
      }
    }));
  }
  function weatherLabel(code) {
    if(code===0)return 'Clear'; if(code===1)return 'Mostly clear'; if(code===2)return 'Partly cloudy';if(code===3)return 'Overcast';
    if([45,48].includes(code))return 'Fog';if([51,53,55,56,57].includes(code))return 'Drizzle';
    if([61,63,65,66,67,80,81,82].includes(code))return 'Rain';if([71,73,75,77,85,86].includes(code))return 'Snow';
    if([95,96,99].includes(code))return 'Thunderstorms';return 'Current conditions';
  }
  async function weather(force=false) {
    const box=document.getElementById('school-weather');
    if(!box || (!force && Date.now()-weatherAt<15*60*1000))return;
    weatherAt=Date.now();
    box.replaceChildren(el('p','', 'Loading weather…'));
    try{
      const data=await request('/weather-api/forecast?latitude=42.35&longitude=-71.22&current=temperature_2m,weather_code,apparent_temperature&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=1');
      if(!Number.isFinite(data.current?.temperature_2m))throw new Error('Unexpected weather response');
      const cur=data.current, daily=data.daily||{};
      const temp=el('h3','sd-temperature',Math.round(cur.temperature_2m)+'°F');
      const description=el('p','',weatherLabel(cur.weather_code));
      if(Number.isFinite(cur.apparent_temperature))description.append(' · Feels like '+Math.round(cur.apparent_temperature)+'°');
      const detail=el('p','');
      if(Number.isFinite(daily.temperature_2m_max?.[0])&&Number.isFinite(daily.temperature_2m_min?.[0]))detail.textContent='High '+Math.round(daily.temperature_2m_max[0])+'° · Low '+Math.round(daily.temperature_2m_min[0])+'°';
      box.replaceChildren(temp,description,detail);
    }catch{
      const retry=el('button','sd-retry mono','Retry weather');retry.type='button';retry.addEventListener('click',()=>weather(true));
      box.replaceChildren(el('p','','Weather is temporarily unavailable.'),retry);
    }
  }
  const seasons={
    Fall:['Cross country','Football','Golf (recreational)','Mountain biking','Soccer','Tennis (recreational)','Weight training and conditioning'],
    Winter:['Basketball','Cross-country skiing','Fitness fundamentals and games','Hockey','Squash','Weight training and conditioning','Wrestling'],
    Spring:['Baseball','Crew','Golf (competitive)','Lacrosse','Mountain biking','Tennis','Track and field','Weight training and conditioning']
  };
  function calendarList(container,entries,date,limit) {
    if(!container)return;
    const upcoming=entries.filter(e=>e[0]>=date).slice(0,limit);
    container.replaceChildren();
    if(!upcoming.length){container.append(el('p','','No upcoming entries in the current calendar snapshot. Check the official calendar for updates.'));return;}
    const list=el('ul','sd-event-list');
    for(const event of upcoming){
      const li=el('li');const when=el('time','mono',new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(event[0]+'T12:00:00Z')));
      when.dateTime=event[0];const label=el('div','',event[1]);if(event[2])label.append(el('small','',event[2]));li.append(when,label);list.append(li);
    }
    container.append(list);
  }
  function renderCalendar(date) {
    const data=window.FessyCalendar||{school:[],sports:[]};
    document.querySelectorAll('[data-school-events]').forEach(node=>calendarList(node,data.school,date,Number(node.dataset.limit)||8));
    document.querySelectorAll('[data-sports-events]').forEach(node=>calendarList(node,data.sports,date,Number(node.dataset.limit)||8));
    document.querySelectorAll('[data-sport-offerings]').forEach(node=>{
      if(node.childElementCount)return;
      for(const [season,sports] of Object.entries(seasons)){
        const article=el('article','story');article.append(el('h3','',season),el('p','',sports.join(' · ')));node.append(article);
      }
    });
  }
  function personalize() {
    const personal=document.getElementById('school-personal');
    if(!personal)return;
    const user=window.FessyAuth?.user;
    personal.hidden=!user;
    const layout=document.getElementById('sd-content');
    if(!user) {
      personal.querySelector('[data-personal-name]').textContent='';
      personal.querySelector('select').value='dining';
      layout?.append(...['sd-dining','sd-campus','sd-athletics'].map(id=>document.getElementById(id)).filter(Boolean));
      return;
    }
    const first=String(user.displayName||'').trim().split(/\s+/)[0];
    personal.querySelector('[data-personal-name]').textContent=first?'Welcome, '+first+'.':'Welcome back.';
  }
  const personal=document.getElementById('school-personal');
  personal?.querySelector('select').addEventListener('change',e=>{
    if(!window.FessyAuth?.user)return;
    const selected=document.getElementById('sd-'+e.target.value);
    if(selected)document.getElementById('sd-content').prepend(selected);
  });
  window.addEventListener('fessy-auth',personalize);personalize();
  function refresh() {
    const date=schoolDate();
    if(date!==homeDate){
      homeDate=date;renderMeals(date);renderCalendar(date);
      window.dispatchEvent(new CustomEvent('fessy-school-date',{detail:date}));
    }
    if(home)weather();
  }
  window.FessySchoolDay={schoolDate,dayLabel,addDays,menu,menuLink,foodList,stations};
  refresh();setInterval(refresh,60*1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
