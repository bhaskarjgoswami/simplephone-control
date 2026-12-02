/* Shared, deterministic Child-profile rules used by the parent page and interactive prototype. */
(function(root){
  'use strict';
  const mapFrameBase=typeof document!=='undefined'&&document.currentScript?.src?new URL('location-map.html',document.currentScript.src).href:'location-map.html';
  const CORE=['contacts','messages','dial'];
  const CATALOG={youtubekids:['YouTube Kids','#B71C1C','play'],khankids:['Khan Academy Kids','#087A67','user'],classroom:['Classroom','#287B45','user'],duolingo:['Duolingo','#397B15','globe'],meet:['Google Meet','#1769AA','camera']};
  const KNOWN=[...CORE,'whatsapp','camera','photos','youtube','chrome',...Object.keys(CATALOG)];
  const min=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3)):null;
  function defaults(){return [
    {id:'school',on:false,days:[1,2,3,4,5],from:'08:00',to:'15:00',apps:[...CORE]},
    {id:'homework',on:false,days:[1,2,3,4,5],from:'17:00',to:'18:00',apps:[...CORE,'camera','photos','khankids','classroom']},
    {id:'weekend',on:false,days:[6,7],from:'09:00',to:'18:00',apps:[...CORE,'camera','photos','youtubekids','khankids']}
  ];}
  const names={school:'School',homework:'Homework',weekend:'Weekend'};
  function normalise(input){return defaults().map(d=>{
    const r=Array.isArray(input)?input.find(r=>r&&r.id===d.id):null;if(!r)return d;
    const days=Array.isArray(r.days)?[...new Set(r.days.filter(n=>Number.isInteger(n)&&n>=1&&n<=7))]:d.days;
    const from=typeof r.from==='string'?r.from:d.from,to=typeof r.to==='string'?r.to:d.to;
    return {...d,from,to,days,on:r.on===true&&min(from)!==null&&min(to)!==null&&from!==to&&days.length>0,apps:[...new Set([...CORE,...(Array.isArray(r.apps)?r.apps:d.apps).filter(a=>KNOWN.includes(a))])]};
  });}
  function active(r,date=new Date()){
    const a=min(r.from),b=min(r.to),m=date.getHours()*60+date.getMinutes(),day=(date.getDay()+6)%7+1;
    if(!r.on||a===null||b===null||a===b)return false;
    return a<b?r.days.includes(day)&&m>=a&&m<b:(r.days.includes(day)&&m>=a)||(r.days.includes(day===1?7:day-1)&&m<b);
  }
  function effective(cfg,date=new Date()){
    const mode=cfg.mode||'basic';let base=[...CORE,...(cfg.modes?.[mode]||[])];
    const n=cfg.night||{};const a=min(n.from),b=min(n.to),m=date.getHours()*60+date.getMinutes();
    const night=n.on&&a!==null&&b!==null&&a!==b&&(a<b?m>=a&&m<b:m>=a||m<b);
    if(night)base=[...CORE,...(cfg.modes?.basic||[])];
    const rules=cfg.profile==='child'?normalise(cfg.routines).filter(r=>active(r,date)):[];
    for(const r of rules)base=base.filter(id=>CORE.includes(id)||r.apps.includes(id));
    return {apps:[...new Set(base.filter(a=>KNOWN.includes(a)))],label:night?'Bedtime':rules.length?rules.map(r=>names[r.id]).join(' + '):mode==='basic'?'Basic':'Free time',rules,night};
  }
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function routineEditor(cfg,labels){
    const routines=normalise(cfg.routines);
    return `<section class="cf-card" aria-label="Child routines"><div class="cf-heading"><span class="cf-eyebrow">Daily routines</span><h3>School, homework & weekend</h3><p>Uses the child phone’s time, even offline. Calls and messages stay available. Overlapping routines use the stricter app choices.</p></div>${routines.map(r=>`<div class="cf-routine"><label class="cf-switch"><span><b>${names[r.id]}</b><small>${r.from}–${r.to} · ${r.on?'On':'Off'}</small></span><input type="checkbox" role="switch" aria-label="${names[r.id]} schedule" data-cf="routine" data-rule="${r.id}" data-field="on" ${r.on?'checked':''}><span class="cf-toggle-track" aria-hidden="true"></span></label><details data-section="routine-${r.id}"><summary>Edit ${names[r.id].toLowerCase()} schedule</summary><div class="cf-days">${['M','T','W','T','F','S','S'].map((d,i)=>`<label title="${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i]}"><input type="checkbox" data-cf="routine" data-rule="${r.id}" data-field="day" value="${i+1}" ${r.days.includes(i+1)?'checked':''}><span>${d}</span></label>`).join('')}</div><div class="cf-times"><label>From<input type="time" data-cf="routine" data-rule="${r.id}" data-field="from" value="${r.from}" required></label><label>Until<input type="time" data-cf="routine" data-rule="${r.id}" data-field="to" value="${r.to}" required></label></div><p class="cf-note">Apps available during this routine. An app must also be approved in Full mode.</p><div class="cf-app-checks">${Object.entries(labels).filter(([id])=>!CORE.includes(id)).map(([id,label])=>`<label><input type="checkbox" data-cf="routine" data-rule="${r.id}" data-field="app" value="${id}" ${r.apps.includes(id)?'checked':''}>${escape(label)}</label>`).join('')}</div><p class="cf-note">Calls and messages cannot be removed.</p></details></div>`).join('')}</section>`;
  }
  function editRoutine(input,id,field,value,checked){
    const list=normalise(input),r=list.find(r=>r.id===id);if(!r)throw Error('Unknown routine.');
    if(field==='on')r.on=!!checked;
    else if(field==='day'){r.days=checked?[...new Set([...r.days,Number(value)])]:r.days.filter(n=>n!==Number(value));if(!r.days.length)throw Error('Choose at least one day.');}
    else if(field==='app'&&KNOWN.includes(value)&&!CORE.includes(value))r.apps=checked?[...new Set([...r.apps,value])]:r.apps.filter(a=>a!==value);
    else if(field==='from'||field==='to'){if(min(value)===null)throw Error('Choose a valid time.');r[field]=value;}
    if(r.from===r.to)throw Error('Start and end times must be different.');
    return list;
  }

  function nextChange(cfg,date=new Date()){
    const candidates=[];
    const rules=cfg.profile==='child'?normalise(cfg.routines).filter(r=>r.on):[];
    for(let offset=-1;offset<=7;offset++){
      const day=new Date(date);day.setDate(day.getDate()+offset);const weekday=(day.getDay()+6)%7+1;
      for(const r of rules){if(!r.days.includes(weekday))continue;
        for(const [time,roll] of [[r.from,0],[r.to,min(r.to)<min(r.from)?1:0]]){const when=new Date(day);when.setDate(when.getDate()+roll);when.setHours(Math.floor(min(time)/60),min(time)%60,0,0);if(when>date)candidates.push(when);}
      }
      if(cfg.night?.on)for(const time of [cfg.night.from,cfg.night.to]){if(min(time)===null)continue;const when=new Date(day);when.setHours(Math.floor(min(time)/60),min(time)%60,0,0);if(when>date)candidates.push(when);}
    }
    const current=effective(cfg,date);
    for(const when of candidates.sort((a,b)=>a-b)){const after=effective(cfg,new Date(+when+1000));if(after.label!==current.label||after.apps.join()!==current.apps.join())return {at:+when,label:after.label};}
    return null;
  }
  function rulesHtml(cfg,used={},extra={},labels={},date=new Date()){
    const state=effective(cfg,date),next=nextChange(cfg,date),time=next?new Date(next.at).toLocaleString([], {weekday:'short',hour:'numeric',minute:'2-digit'}):'';
    const approved=[...new Set([...CORE,...(cfg.modes?.full||[]),...(cfg.modes?.basic||[])])];
    return `<section class="cf-card"><div class="cf-heading"><span class="cf-eyebrow">My phone rules</span><h3>${escape(state.label)} time</h3><p>Family calls and messages stay available. ${next?'Next: '+escape(next.label)+' · '+escape(time):'Your parent chooses which apps you can use.'}</p></div>${approved.filter(a=>a!=='dial').map(id=>{
      const limit=Number(cfg.limits?.[id])||0,left=limit?Math.max(0,limit+(Number(extra[id])||0)-(Number(used[id])||0)):null;
      const available=state.apps.includes(id),status=CORE.includes(id)?'Always available':!available?'Paused by '+state.label:left===0?'Time used up today':left===null?'No daily limit':left+' minutes left today';
      return `<div class="cf-rule-row"><span>${escape(labels[id]||id)}</span><b class="${!available||left===0?'cf-paused':''}">${escape(status)}</b></div>`;
    }).join('')}<div class="cf-heading"><p>When daily time runs out, you can ask your parent for more. Extra time does not override school or bedtime rules.</p></div></section>`;
  }

  function health(status,cfg,now=Date.now()){
    if(!status||!Number.isFinite(Number(status.t)))return {tone:'waiting',title:'Waiting for the phone',detail:'No device status received yet. Open KinPhone on the phone and check its internet.',pending:!!cfg?.ts};
    const age=Math.max(0,now-Number(status.t)),fresh=age<=Math.max(180000,Math.min(Number(status.hb)||0,900000)+180000),pending=Number(status.a||0)<Number(cfg?.ts||0),issues=[];
    if(status.np)issues.push('KinPhone is switched off on the phone');
    const h=status.health;
    if(h){for(const [id,label] of [['calls','Calling permission'],['sms','Message permissions'],['location','Location access'],['notifications','Phone notifications'],['alarms','Precise schedule alarms']])if(h[id]===false)issues.push(label+' needs attention');if(!h.managed&&!h.guard)issues.push('Standard protection only; app restrictions may be easier to leave');}
    const minutes=Math.max(1,Math.round(age/60000));
    return {tone:!fresh||issues.length?'attention':pending?'waiting':'ok',title:!fresh?'Phone has not connected recently':issues.length?'Phone needs attention':pending?'Waiting for the phone to apply changes':'Phone checked in recently',detail:(!fresh?`Last update ${minutes} minutes ago. Its current state is unknown. `:'')+(pending?'Your latest changes are not confirmed on the phone. ':'')+(issues.length?issues.join('. ')+'.':fresh?'Last contact '+(age<60000?'just now':minutes+' minutes ago')+'.':''),fresh,pending,issues};
  }
  function healthHtml(status,cfg,now=Date.now()){
    const state=health(status,cfg,now);
    return `<section class="cf-banner cf-health ${state.tone}" role="status" aria-live="polite"><b>${escape(state.title)}</b><span>${escape(state.detail)}</span></section>`;
  }

  function alertTestHtml(state={},confirmed=false,requestedId=''){
    if(requestedId&&state.id!==requestedId){state={};confirmed=false;}
    const stage=state.sent===true?'The phone sent the test to the alert relay. This does not confirm that a notification appeared on your device.':state.sent===false?'The phone could not send the test. Check its connection and try again.':'Send a test, then confirm whether it appeared in your ntfy notifications.';
    return `<section class="cf-card"><div class="cf-heading"><span class="cf-eyebrow">Know alerts can reach you</span><h3>Test parent notifications</h3><p>${confirmed?'You confirmed receiving this test on this device. Re-test after changing notification settings.':escape(stage)}</p><div class="cf-buttons"><button type="button" data-cf-action="alert-test">Send test alert</button>${state.sent===true&&!confirmed?'<button type="button" data-cf-action="alert-confirm">Yes, I received it</button>':''}</div><p class="cf-note">Requires the ntfy subscription described in Settings. Relay acceptance, device delivery and you seeing an alert are different steps.</p></div></section>`;
  }
  function checkinsHtml(entries=[],acks=[]){
    return `<section class="cf-card"><div class="cf-heading"><h3>Check-ins</h3><p>Tap Seen to let your child know you received it.</p></div>${entries.length?entries.slice(-10).reverse().map(e=>`<div class="cf-checkin"><div><b>${escape(e.label||'Check-in')}</b><small>${escape(new Date(e.t).toLocaleString([], {weekday:'short',hour:'numeric',minute:'2-digit'}))} · ${acks.includes(e.id)?'You acknowledged this':'Received by the parent page'}</small></div>${e.id&&!acks.includes(e.id)?`<button type="button" data-cf-action="checkin-ack" data-id="${escape(e.id)}">Seen</button>`:''}</div>`).join(''):'<div class="cf-heading"><p>Their check-ins will appear here.</p></div>'}</section>`;
  }

  const EVENT_NAMES={checkin:'Check-in created',request:'Extra time requested',approved:'Extra time approved',denied:'Extra time declined',routine:'Routine applied',settings:'Phone settings updated',ack:'Check-in acknowledged',mode:'Mode changed',night:'Night schedule',battery:'Battery low',charged:'Fully charged',normal:'Switched to a normal phone',kinon:'KinPhone turned on again',pin:'Family PIN used',sos:'SOS pressed'};
  function events(input,now=Date.now()){
    const seen=new Set();return (Array.isArray(input)?input:[]).filter(e=>{
      if(!e||typeof e.id!=='string'||seen.has(e.id)||!EVENT_NAMES[e.type]||!Number.isFinite(e.at)||e.at<now-7*86400000||e.at>now+60000)return false;
      seen.add(e.id);return true;
    }).sort((a,b)=>a.at-b.at).slice(-300);
  }
  function summaryHtml(input,now=Date.now()){
    const list=events(input,now),count=t=>list.filter(e=>e.type===t).length;
    return `<section class="cf-card"><div class="cf-heading"><span class="cf-eyebrow">A quick family catch-up</span><h3>The last 7 days</h3><p>${list.length?'Only events recorded by this phone are included. Earlier days may have no data.':'No recorded history yet. New check-ins, requests and rule changes will appear here.'}</p></div><div class="cf-stats">${[['checkin','Check-ins created'],['request','Time requests'],['approved','Requests approved'],['routine','Routine changes']].map(([type,label])=>`<div><b>${count(type)}</b><span>${label}</span></div>`).join('')}</div><details class="cf-history"><summary>Recent family activity</summary>${list.slice(-12).reverse().map(e=>`<div class="cf-event"><b>${EVENT_NAMES[e.type]}</b><span>${escape(e.detail||'')}</span><time>${escape(new Date(e.at).toLocaleString([], {weekday:'short',hour:'numeric',minute:'2-digit'}))}</time></div>`).join('')||'<p class="cf-note">No events recorded yet.</p>'}<p class="cf-note">No message contents, browsing history or location routes are collected for this summary.</p></details></section>`;
  }

  /** Senior Activity card (same look as the prototype): icon, what happened, when. Last 7 days, newest first; no message text or locations. */
  const ACT_ICON={mode:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    battery:'<rect x="2" y="7" width="18" height="10" rx="2"/><path d="M22 11v2"/>',charged:'<rect x="2" y="7" width="18" height="10" rx="2"/><path d="M22 11v2"/><path d="M11 9l-2 3h4l-2 3"/>',
    night:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',sos:'<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 18h.01"/>',
    pin:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',normal:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',kinon:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>'};
  function seniorActivityHtml(input,now=Date.now()){
    const all=events(input,now).filter(e=>e.type!=='settings');
    const when=at=>{const d=new Date(at),t=d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}),day=new Date(now);day.setHours(0,0,0,0);return at>=day.getTime()?'Today, '+t:at>=day.getTime()-86400000?'Yesterday, '+t:d.toLocaleDateString([], {weekday:'short'})+', '+t;};
    const rows=[];
    all.forEach((e,i)=>{
      if(e.type==='charged'&&rows.length&&rows[rows.length-1].type==='battery'&&!rows[rows.length-1].done){rows[rows.length-1].sub+='. Charged by '+new Date(e.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});rows[rows.length-1].done=true;return;}
      let title=e.detail||EVENT_NAMES[e.type],sub=when(e.at);
      const m=e.type==='mode'&&/^Changed to (\w+) by (.+)$/.exec(e.detail||'');
      if(m){title='Mode changed to '+m[1];sub='By '+m[2]+', '+sub;}
      if(e.type==='charged')title='Fully charged';
      rows.push({type:e.type,title,sub});
    });
    const list=rows.slice(-15).reverse();
    return list.length?'<div class="cf-act">'+list.map(r=>`<div class="cf-al"><div class="cf-al-ic${r.type==='sos'?' sos':''}"><svg viewBox="0 0 24 24">${ACT_ICON[r.type]||ACT_ICON.night}</svg></div><div><b>${escape(r.title)}</b><span>${escape(r.sub)}</span></div></div>`).join('')+'</div>'
      :'<p class="cf-note">Nothing yet. Mode changes, night lock, low battery, SOS and family PIN use will show here.</p>';
  }

  // Preserve expanded groups through polling and saves without opening every section.
  const sections=new Map();
  function section(id,title,subtitle,content){return `<details class="cf-section" data-section="${escape(id)}"><summary><span><b>${escape(title)}</b>${subtitle?`<small>${escape(subtitle)}</small>`:''}</span><span class="cf-section-chevron" aria-hidden="true">›</span></summary><div class="cf-section-body">${content}</div></details>`;}
  function rememberSections(container,key='controller'){for(const el of container.querySelectorAll('details[data-section]'))sections.set(key+':'+el.dataset.section,el.open);}
  function restoreSections(container,key='controller'){for(const el of container.querySelectorAll('details[data-section]')){const id=key+':'+el.dataset.section;if(sections.has(id))el.open=sections.get(id);}}
  function mapUrl(location){
    if(!location||typeof location.lat!=='number'||typeof location.lng!=='number'||!Number.isFinite(location.lat)||!Number.isFinite(location.lng)||Math.abs(location.lat)>85||Math.abs(location.lng)>180)return null;
    const lat=Number(location.lat.toFixed(6)),lng=Number(location.lng.toFixed(6)),dx=.006/Math.max(.1,Math.cos(lat*Math.PI/180));
    const url=new URL('https://www.openstreetmap.org/export/embed.html');
    url.searchParams.set('bbox',[Math.max(-180,lng-dx),Math.max(-85,lat-.006),Math.min(180,lng+dx),Math.min(85,lat+.006)].join(','));
    url.searchParams.set('layer','mapnik');url.searchParams.set('marker',lat+','+lng);return url.href;
  }
  function mapHtml(location,enabled=false,demo=false){
    const url=mapUrl(location);if(!url)return '<div class="cf-map-empty">A map will appear here after a location is received.</div>';
    const marker=new URL(url).searchParams.get('marker').split(',');const openUrl='https://www.openstreetmap.org/?mlat='+marker[0]+'&mlon='+marker[1]+'#map=16/'+marker[0]+'/'+marker[1];
    const note=demo?'Sample map only — this is not a child’s live location.':'Shows the last received position. Request a new location to update it.';
    if(!enabled)return `<div class="cf-map-placeholder"><span class="cf-map-icon" aria-hidden="true">⌖</span><b>${demo?'Preview the sample map':'View this location on a map'}</b><p>Loading the map shares the displayed coordinates and your IP address with OpenStreetMap.</p><button type="button" data-map-show>Show map</button></div>`;
    const frameUrl=mapFrameBase+'#lat='+marker[0]+'&lng='+marker[1];
    return `<div class="cf-map"><iframe src="${escape(frameUrl)}" title="${demo?'Sample location map':'Last shared location map'}" loading="eager" referrerpolicy="origin" sandbox="allow-scripts allow-same-origin"></iframe></div><p class="cf-map-note">${escape(note)} <a href="${escape(openUrl)}" target="_blank" rel="noopener noreferrer">Open map</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></p>`;
  }
  function textSize(set={}){return ['normal','big','large'].includes(set.textSize)?set.textSize:set.xl?'big':'normal';}
  function textScale(set={}){return {normal:16/22,big:1.14,large:1.28}[textSize(set)];}
  function textSizePicker(set={}){const selected=textSize(set);return `<div class="cf-text-size" role="radiogroup" aria-label="Text size" data-text-size>${['normal','big','large'].map((id,i)=>`<button type="button" role="radio" aria-checked="${selected===id}" tabindex="${selected===id?'0':'-1'}" data-a="textsize" data-v="${id}" style="font-size:${16+i*2}px">${id[0].toUpperCase()+id.slice(1)}</button>`).join('')}</div><p class="cf-note">Applies to KinPhone text on the phone.</p>`;}
  if(typeof document!=='undefined')document.addEventListener('keydown',event=>{const item=event.target.closest?.('[data-text-size] [role="radio"]');if(!item||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;event.preventDefault();const items=[...item.parentElement.querySelectorAll('[role="radio"]')],index=items.indexOf(item),next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+items.length)%items.length;const value=items[next].dataset.v;items[next].click();document.querySelector(`[data-text-size] [data-v="${value}"]`)?.focus();});
  const api={seniorActivityHtml,textSize,textScale,textSizePicker,mapUrl,mapHtml,section,rememberSections,restoreSections,events,summaryHtml,alertTestHtml,checkinsHtml,health,healthHtml,nextChange,rulesHtml,escape,routineEditor,editRoutine,CORE,CATALOG,KNOWN,min,defaults,names,normalise,active,effective};
  root.KinChild=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
