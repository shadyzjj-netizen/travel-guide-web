const $=s=>document.querySelector(s),app=$('#app'),dialog=$('#dialog');
const paths={
 resthouse:'M4 21V4h16v17M2 21h20M9 21v-5h6v5M8 8h2m4 0h2m-8 4h2m4 0h2',
 train:'M8 3h8q4 0 4 4v8q0 3-4 3H8q-4 0-4-3V7q0-4 4-4ZM4 11h16M12 3v8M8 14.5h.5m7 0h.5M8 18l-3 4m11-4 3 4M7 21h10',
 arrow:'M5 19 19 5M5 5h14v14',go:'M3 12h18m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',down:'m5 9 7 7 7-7',
 map:'M1 5 8 2l8 3 7-3v17l-7 3-8-3-7 3zm7-3v17m8-14v17',
 fork:'M3 2v6q0 3 4 3t4-3V2M7 2v20M18 14v8M18 14C12 14 15 2 19 2V14Z',
 ticket:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM16 8v1m0 3v1m0 3v.2',
 sight:'M2 9 12 3l10 6H2zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
 show:'M9 17V5l12-3v12M9 9l12-3M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0m12-3a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0',
 rest:'M3 7h15v6a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7zM18 8q8 3 0 7M7 2v2m5-2v2',
 share:'M4 10v11h16V10M12 15V2m-5 5 5-5 5 5',pin:'M12 22S4 15 4 10a8 8 0 0 1 16 0c0 5-8 12-8 12zm3-12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
 copy:'M8 8h13v14H8zM4 16H2V2h13v2'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const sun=`<svg class="sun" aria-hidden="true" viewBox="0 0 60 60"><path d="M31 19C45 18 45 40 30 41S16 19 31 19ZM29 12 28 2M39 14 45 4M46 20 56 15M48 29 59 30M46 38 56 44M39 45 44 55M28 47 26 58M19 43 10 53M13 35 2 38M13 25 2 21M19 17 11 9"/></svg>`;
const days=trip.days,food='餐厅',must='需预订',free='无需预订',rooms='酒店',sight='景点';
const numbers=days.map((d,i)=>i+1);
const num=n=>String(n).padStart(2,'0');
function dayName(d){
 if(!trip.start)return '第 '+d+' 天';
 const dt=new Date(trip.start);dt.setUTCDate(dt.getUTCDate()+d-1);
 return num(dt.getUTCMonth()+1)+'.'+num(dt.getUTCDate())+' 周'+'日一二三四五六'[dt.getUTCDay()];
}
const date=d=>trip.start?dayName(d).split(' ')[0]:'D'+d;
const range=trip.start?trip.start+' 起 · '+days.length+' 天':days.length+' 天';
paths.meeting=paths.pin;
const types={'酒店':'resthouse','集合点':'meeting','交通':'train','餐厅':'fork','景点':'sight','演出':'show'};
days.forEach((d,i)=>{
 let n=0;
 for(const k of d.stops){
  k.day=i+1;
  k.utility=['酒店','集合点','交通'].includes(k.type);
  if(!k.optional&&k.type===sight)k.number=++n;
 }
});
const all=days.flatMap(d=>d.stops),places=Object.fromEntries(all.map(k=>[k.id,k]));
const stops=()=>days[day-1].stops.filter(k=>!k.optional);
const img=(pic,alt)=>pic?`<img loading="lazy" src="assets/${pic}" alt="${alt}">`:'';
const image=k=>img(k.photo,k.name);
const covers=trip.covers||[];
let slide=0,route='',params,day=1,last='days',filters={food:'food',tickets:'tickets'},scrolls={},returnTo='',toastTimer;
const current=()=>location.hash.slice(1)||'home';
const url=(r,o={})=>r+(Object.keys(o).length?'?'+new URLSearchParams(o):'');
const ext=(u,label,cls='')=>`<a href="${u}" target="_blank" rel="noopener noreferrer" class="${cls}">${label} ${icon('arrow')}</a>`;
function cover(){
 const name=trip.display||trip.city;
 const size=Math.min(19,145/name.length);
 return `<section class="cover"><picture>${img(covers[slide],trip.city)}</picture><div class="wrap"><h1 style="--size:${size}vw">${name}</h1><a href="#days">立即开启 ${icon('go')}</a></div></section>`;
}
const mast=()=>`<header><a href="#home">${trip.city}</a><span>${range}</span></header>`;
const nav=active=>`<nav aria-label="主菜单">${[[last,'map','行程'],[filters.food,'fork','餐厅'],[filters.tickets,'ticket','门票']].map(([r,i,l],j)=>`<a href="#${r}" ${active===j?'aria-current="page"':''}>${icon(i)}${l}</a>`).join('')}</nav>`;
const topbar=(r,l)=>`<div class="bar"><a href="#${r}">${icon('back')} ${l}</a><button data-share>${icon('share')} 分享</button></div>`;
const foot=`<footer>${trip.example?'示例排版 · 非真实路线<br>':''}当地时间 · ${trip.checked?'核对日期 '+trip.checked:'日期与营业时间待核实'}<br>${trip.credits||''}</footer>`;
function overview(){return mast()+`<div class="title"><h1>${days.length} 天行程</h1>${sun}</div><div class="days" style="--count:${days.length}">${days.map(({title:t,subtitle:sub,photo},i)=>`<a class="day" href="#d${i+1}">${img(photo,sub)}<div class="date"><b>${num(i+1)}</b><span>${dayName(i+1)}</span></div><div class="topic"><h2>${t}</h2><span>${sub}</span></div>${icon('arrow')}</a>`).join('')}</div><div class="bar end"><span>${range}</span><button data-share>${icon('share')} 分享行程</button></div>`+foot+nav(0)}

const tags=k=>`<div class="tags"><span class="${k.status===must?'red':''}">${k.status}</span>${k.gratis?'<span>免费</span>':''}${k.optional?'<span>备选</span>':''}</div>`;
const at=k=>date(k.day)+'　'+(k.time||'备选');
const catalog=k=>k.type===food?'food':'tickets';
function tabs(which){
 let d=Number(params.get('date')),only=params.has('must'),isDay=which==='day';
 const link=i=>isDay?'d'+i:url(which,{...(i?{date:i}:{}),...(only?{must:1}:{})});
 return `<div class="tabs">${[0,...numbers].slice(+isDay).map(i=>`<a href="#${link(i)}" ${(isDay?day:d)===i?'aria-current="date"':''}>${i?date(i):'全部'}</a>`).join('')}</div>`;
}
function list(){
 const isFood=route==='food',d=Number(params.get('date')),only=params.has('must');
 const items=all.filter(k=>!k.utility&&catalog(k)===route&&(!d||k.day===d)&&(!only||k.status===must));
 const group=(l,set)=>set.length?`<h2 class="group">${l}</h2><div class="grid">${set.map(k=>`<a class="card" href="#p/${k.id}">${image(k)}<div><small>${at(k)}</small><h3>${k.name}</h3><p>${k.style||k.local||k.address}</p>${tags(k)}</div>${icon('arrow')}</a>`).join('')}</div>`:'';
 return mast()+`<div class="title"><h1>${isFood?'餐厅指南':'门票与演出'}</h1>${icon(isFood?'fork':'ticket')}</div>${tabs(route)}<div class="bar"><span>${items.length} 处${isFood?' · 含备选餐厅'.repeat(+items.some(k=>k.optional)):' · 含免费地点'.repeat(+items.some(k=>k.gratis))}</span>${isFood?'':`<a class="check" role="checkbox" aria-checked="${only}" href="#${url(route,{...(d?{date:d}:{}),...(!only?{must:1}:{})})}">只看需预订</a>`}<button data-share>${icon('share')} 分享</button></div>`+
 numbers.map(i=>group(dayName(i)+'　'+days[i-1].title,items.filter(k=>!k.optional&&k.day===i))).join('')+group(isFood?'备用餐厅':'可选行程',items.filter(k=>k.optional))+foot+nav(isFood?1:2)
}

const unescapeText=t=>{const el=document.createElement('textarea');el.innerHTML=t;return el.value};
const gps=k=>k.nav||'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(unescapeText(k.address));
const measure=k=>k.distance==null?'待核实':k.distance>=1000?+(k.distance/1000).toFixed(2)+'km':k.distance+'m';
const travelInfo=k=>[k.mode,k.distance===0?'同址':k.distance==null?'距离待核实':'约 '+measure(k),k.duration].filter(Boolean).join(' · ');
function detail(k){
 const f=k.type===food,back=returnTo||filters[catalog(k)],label=/^d\d/.test(back)?'当天行程':f?'餐厅指南':'门票与演出';
 const items=days[k.day-1].stops.filter(x=>!x.optional),i=items.indexOf(k);
 const leg=(s,title)=>s?`<section class="transfer"><h3>${title}</h3><p>${travelInfo(s)}</p><p>${s.transit||''}</p></section>`:'';
 const travel=k.optional?(k.transit||''):leg(items[i-1]&&k,'从'+items[i-1]?.name+'出发')+leg(items[i+1],'前往'+items[i+1]?.name);
 return topbar(back,label)+`<article class="detail"><div><figure>${image(k)}<figcaption>${k.caption||''}</figcaption></figure></div><div>
 <div class="meta">${icon(types[k.type])} ${at(k)}</div><h1>${k.name}</h1><p class="local">${k.local||''}</p>${tags(k)}
 <p class="lead">${k.story}</p><div class="actions">${ext(gps(k),'导航到这里','line')}${k.url?ext(k.url,k.action||'查看官网','solid'):''}</div>
 ${k.dish?'<h3>可以这样点</h3><p>'+k.dish+'</p>':''}
 <h3>${f?'订位提醒':'参观提示'}</h3><p>${k.rule||'请以官方当日安排为准'}</p>
 <section class="address"><h3>地址与集合点</h3><button data-copy="${k.id}">${k.address} ${icon('copy')}</button><p>${k.meet||''}</p></section>
 ${travel}<a class="inline" href="#d${k.day}${k.optional?'':'?stop='+k.id}">查看第${k.day}天行程 ${icon('go')}</a></div></article>`+foot+nav(f?1:2);
}
const pinKey=k=>k.utility?k.lon+','+k.lat:k.id;
const marker=k=>`<b class="mark ${types[k.type]}" aria-hidden="true">${k.number||icon(types[k.type])}</b>`;
function transport(from,k){
 const href='https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(unescapeText(from.address))+'&destination='+encodeURIComponent(unescapeText(k.address));
 return `<div class="leg">${ext(href,travelInfo(k),'leglink')}</div>`;
}
function item(k,i,active,items){
 const t=types[k.type],open=active===k.id;
 const time=k.time;
 const more=k.type===food?'菜单与订位':k.status===free?'地点详情':'详情与预订';
 const info=k.meet?'集合 · '+k.meet:k.address;
 const label=k.type===food?(k.role||'用餐'):k.role||k.type;
 const summary=`${marker(k)}<span class="meta">${time}　${label}</span>${k.utility?icon('down'):''}
 <strong>${k.name}</strong>${k.utility?'':tags(k)}
 ${!open&&!k.utility?`<span class="blurb">${k.intro||k.story}</span>`:''}`;
 const brief=open?`<div class="brief">${image(k)}<div>${k.type===rooms?`<b>${k.name}</b>`:''}<p>${info}</p>${items[i+1]?`<p>下一段 · ${travelInfo(items[i+1])}</p>`:''}</div></div>`:'';
 const toggle=`data-open="${k.id}" aria-expanded="${open}"`;
 const body=k.utility
  ?`<button class="summary" ${toggle}>${summary}</button>${brief}`
  :`<a class="stop-detail" href="#p/${k.id}"><div class="summary">${summary}</div>${brief}</a>
    <button class="stop-toggle" ${toggle} aria-label="${open?'收起':'展开'}${k.name}的行程摘要">${icon('down')}</button>`;
 return `${i?transport(items[i-1],k):''}<section id="s-${k.id}" class="stop ${t} ${k.utility?'utility':''} ${open?'chosen':''}">
 ${body}
 ${open?`<div class="expand">
 <div class="quick"><button data-focus="${k.id}">${icon('map')} 在图上看</button>${ext(gps(k),'导航到这里')}
 ${k.utility?'':`<a href="#p/${k.id}">${more} ${icon('go')}</a>`}</div></div>`:''}</section>`;
}

function itinerary(){
 const items=stops(),info=days[day-1],active=params.get('stop'),lastDay=day===days.length;
 const alt=info.stops.filter(k=>k.optional);
 return topbar('days','全部行程')+tabs('day')+`<div class="headline"><b>${num(day)}</b><div><h1>${info.title}</h1><p>${dayName(day)}　${items[0].time.slice(0,5)} — ${items.at(-1).time.slice(-5)}</p></div>${sun}</div>
 <div class="journey"><aside><div id="map"><div class="route-head">${icon(types[items[0].type])}${items[0].name}</div>${cityMap(items,active)}</div></aside>
 <div><h2 class="group">${info.subtitle}</h2>${info.note?'<p class="warn">'+info.note+'</p>':''}
 ${items.map((k,i)=>item(k,i,active,items)).join('')}
 ${alt.map(k=>'<a class="line" href="#p/'+k.id+'">备选 · '+k.name+'</a>').join('')}
 ${info.quest?'<div class="quest">'+sun+'<p>'+info.quest+'</p></div>':''}
 <a class="line" href="#${lastDay?'days':'d'+(day+1)}">${lastDay?'回到行程总览':'下一天 · '+days[day].title} ${icon('go')}</a></div></div>`+foot+nav(0);
}
let previous='';
history.scrollRestoration='manual';
const startPage=new URLSearchParams(location.search).get('page');
if(startPage) history.replaceState(null,'',location.pathname+(location.hash||'#'+startPage));
function render(keep=false){
 const [r,q]=current().split('?'),id=r.split('/')[1],k=places[id];
 const search=new URLSearchParams(q),sel=search.get('stop'),dt=Number(search.get('date'));
 const hash=url(r,{...(numbers.includes(dt)?{date:dt}:{}),...(search.has('must')?{must:1}:{}),...(Object.hasOwn(places,sel)?{stop:sel}:{})});
 route=r;params=new URLSearchParams(hash.split('?')[1]);
 if(!keep&&previous) scrolls[previous]=scrollY;
 let content,title=trip.city+'旅行手册',focus=false;
 if(r==='home'){content=cover()}
 else if(/^d[1-9]\d*$/.test(r)&&numbers.includes(+r.slice(1))){
 day=+r.slice(1);last=hash;title=days[day-1].title;content=itinerary();focus=params.get('stop');
 }else if(['food','tickets'].includes(r)){
 filters[r]=hash;title=r==='food'?'餐厅指南':'门票与演出';content=list();
 }else if(r.startsWith('p/')&&Object.hasOwn(places,id)&&!k.utility){
 if(!keep)returnTo=/^(d\d+|food|tickets)(\?|$)/.test(previous)?previous:'';
 title=k.name;content=detail(k);
 }else{last='days';content=overview();title='行程总览'}
 document.title=unescapeText(title+' · '+trip.city);
 app.className=r==='home'?'':'paper';app.innerHTML=content;bindAtlas($('.atlas'));
 const tab=$('.tabs [aria-current]');if(tab)tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.offsetLeft;
 previous=hash;
 if(!keep){
 if(focus&&stops().some(x=>x.id===focus)&&scrolls[hash]==null)jump('s-'+focus);
 else scrollTo(0,scrolls[hash]||0);
 }
}
function jump(id){document.getElementById(id)?.scrollIntoView({block:'start'})}
function update(k,v){
 if(v)params.set(k,v);else params.delete(k);
 history.replaceState(null,'','#'+url(route,Object.fromEntries(params)));render(true);
}
function toast(msg){$('#toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',2900)}
function manual(value,heading){
 dialog.innerHTML=`<h2>${heading}</h2><textarea readonly></textarea><button class="solid">关闭</button>`;
 dialog.querySelector('textarea').value=value;dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal();dialog.querySelector('textarea').select();
}
async function copy(value,msg){
 try{await navigator.clipboard.writeText(value);toast(msg)}
 catch{manual(value,'长按或选中复制')}
}
async function share(){
 const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 if(local)return toast('本地预览 · 发布后即可分享链接');
 const shareUrl=new URL(location.href);shareUrl.searchParams.set('page',current());
 if(navigator.share){try{await navigator.share({title:document.title,url:shareUrl.href});return}catch(e){if(e.name==='AbortError')return}}
 copy(shareUrl.href,'已复制当前页面链接');
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('share' in d)share();
 if(d.copy)copy(unescapeText(places[d.copy].address),'已复制当地地址');
 if(d.open||d.pin){
 const id=d.open||d.pin,el=document.getElementById('s-'+id),y=el.getBoundingClientRect().top;
 update('stop',d.open&&params.get('stop')===id?null:id);
 const section=document.getElementById('s-'+id);
 if(d.pin)jump('s-'+id);
 else {
   scrollBy(0,section.getBoundingClientRect().top-y);
   const rect=section.getBoundingClientRect(),bottom=$('nav').getBoundingClientRect().top-12;
   if(params.has('stop')&&rect.bottom>bottom)scrollBy(0,Math.max(0,Math.min(rect.top-68,rect.bottom-bottom)));
 }
 document.querySelector('[data-open="'+id+'"]').focus({preventScroll:true});
 }
 if(d.focus){
  const pin=document.querySelector('.atlas [data-pin="'+d.focus+'"]')||document.querySelector('.atlas .pin.on');
  pin.closest('.atlas').nextElementSibling.querySelector('[data-scale=reset]').click();pin.closest('.atlas').scrollIntoView({block:'center'});pin.focus({preventScroll:true})
 }
});
let startX=0;
app.addEventListener('touchstart',e=>startX=e.touches[0].clientX,{passive:true});
app.addEventListener('touchend',e=>{
 const dx=e.changedTouches[0].clientX-startX;
 if(route==='home'&&covers.length>1&&Math.abs(dx)>60){slide=(slide+(dx<0?1:-1)+covers.length)%covers.length;render(true)}
},{passive:true});
window.addEventListener('hashchange',()=>render());
app.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.style.visibility='hidden'},true);
render();
