/* Full lunch archive, sharing the school-local date and FLIK data engine with the homepage. */
(() => {
  const box=document.getElementById('lunch-menu'), day=window.FessySchoolDay;
  if(!box||!day)return;
  const label=document.getElementById('lunch-menu-date'),prev=document.getElementById('lunch-prev'),next=document.getElementById('lunch-next'),today=document.getElementById('lunch-today'),source=document.getElementById('lunch-menu-link');
  let current=day.schoolDate(),lastToday=current,sequence=0;
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  async function show(){
    const date=current,token=++sequence;
    label.textContent=day.dayLabel(date);source.href=day.menuLink('lunch',date);today.hidden=date===day.schoolDate();
    box.replaceChildren(el('p','lunch-menu-msg','Loading the menu…'));
    try{
      const groups=await day.menu('lunch',date);
      if(token!==sequence)return;
      box.replaceChildren();
      if(!groups.length){box.append(el('p','lunch-menu-msg','No lunch menu is posted for this day.'));return;}
      groups.forEach(group=>{const card=el('article','story lunch-station');card.append(el('h3','mono',group.title),day.foodList(group,true));box.append(card);});
    }catch{
      if(token!==sequence)return;
      const p=el('p','lunch-menu-msg','Couldn’t load the menu right now. ');
      const a=el('a','red','See the menu on FLIK →');a.href=day.menuLink('lunch',date);a.target='_blank';a.rel='noopener noreferrer';p.append(a);box.replaceChildren(p);
      const retry=el('button','sd-retry mono','Retry');retry.type='button';retry.addEventListener('click',show);box.append(retry);
    }
  }
  prev.addEventListener('click',()=>{current=day.addDays(current,-1);show();});
  next.addEventListener('click',()=>{current=day.addDays(current,1);show();});
  today.addEventListener('click',()=>{current=day.schoolDate();show();});
  window.addEventListener('fessy-school-date',e=>{if(current===lastToday){current=e.detail;show();}else today.hidden=current===e.detail;lastToday=e.detail;});
  show();
})();
