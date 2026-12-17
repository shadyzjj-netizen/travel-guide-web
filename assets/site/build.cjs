const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const trip=JSON.parse(read('trip.json'));
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const needed=(v,name)=>check(typeof v==='string'&&v.trim(),name);
const ids=new Set(), files=new Set();
const ready=process.argv.includes('--release');
const checkURL=u=>{if(u)check(/^https:\/\//.test(u)&&!new URL(u).username&&!new URL(u).password,'Invalid public URL')};
const country=k=>k.country??trip.country;
function directions(to,from){
 if(country(to)==='CN'){
  // AMap routing takes GCJ-02. Keep lon/lat in WGS84 for the itinerary map.
  const point=k=>[...k.amap,k.name.replaceAll(',','，')].join(',');
  const query=new URLSearchParams({to:point(to),src:'travel-guide-web',callnative:'1'});
  if(from&&country(from)==='CN'){
   query.set('from',point(from));
   const mode=to.mode||'';
   query.set('mode',/地铁|公交|巴士|轨道/.test(mode)?'bus':/骑行|单车/.test(mode)?'ride':/步行|徒步/.test(mode)?'walk':'car');
  }
  return 'https://uri.amap.com/navigation?'+query;
 }
 const query=new URLSearchParams({api:'1',destination:to.address});
 if(from)query.set('origin',from.address);
 return 'https://www.google.com/maps/dir/?'+query;
}
function asset(name){
 if(!name)return;
 check(/^[A-Za-z0-9_-]+\.(webp|jpe?g|png)$/i.test(name),'Use local image filenames only: '+name);
 const file='assets/'+name;
 check(fs.lstatSync(file).isFile()&&fs.statSync(file).size>0,'Missing asset: '+name);
 files.add(name);
}
needed(trip.city,'city');check(trip.days?.length,'days');
if(ready)check(!trip.example&&trip.covers?.length&&trip.credits,'Replace demo data; add cover and credits before publishing');
for(const file of trip.covers||[])asset(file);
if(trip.start)check(/^\d{4}-\d\d-\d\d$/.test(trip.start)&&new Date(trip.start).toISOString().slice(0,10)===trip.start,'Invalid date');
for(const [i,d] of trip.days.entries()){
 needed(d.title,'day title');needed(d.subtitle,'day summary');asset(d.photo);
 if(ready)needed(d.photo,'Day '+(i+1)+' photo');
 const main=d.stops.filter(k=>!k.optional);
 check(main.length>=2,'At least two main locations per day');
 let end='',previous;
 for(const k of d.stops){
  check(typeof k.id==='string'&&/^[a-z][a-z0-9-]*$/.test(k.id)&&!ids.has(k.id),'Unique id: '+k.id);ids.add(k.id);
  if(k.pin)check(['l','r','t','b'].includes(k.pin[0])&&k.pin.slice(1).every(Number.isFinite),k.id+' pin');
  if(k.ink)check(k.ink.every(Number.isFinite),k.id+' ink');
  needed(k.name,'place name');needed(k.address,k.name+' address');
  check(['酒店','集合点','景点','演出','餐厅','交通'].includes(k.type),k.name+' type');
  check(Number.isFinite(k.lon)&&Math.abs(k.lon)<=180&&Number.isFinite(k.lat)&&Math.abs(k.lat)<85,k.id+' coordinates');
  const region=country(k);
  check((trip.example&&!region)||(typeof region==='string'&&/^[A-Z]{2}$/.test(region)),k.id+' 请填写目的地 country（中国 CN）');
  if(region==='CN'){
   check(Array.isArray(k.amap)&&k.amap.length===2&&k.amap.every(Number.isFinite)&&Math.abs(k.amap[0])<=180&&Math.abs(k.amap[1])<=90,k.id+' 请核对高德 GCJ-02 坐标 amap: [经度, 纬度]');
   k.nav=directions(k);
  }else k.nav=k.nav||directions(k);
  delete k.routeUrl;
  checkURL(k.url);checkURL(k.nav);asset(k.photo);
  if(!['酒店','集合点','交通'].includes(k.type)){
   check(['需预订','建议预订','无需预订','待确认'].includes(k.status),k.id+' booking status');
   needed(k.story,k.id+' description');
   if(ready){needed(k.photo,k.id+' photo');needed(k.rule,k.id+' visitor information');if(k.type==='餐厅')needed(k.dish,k.id+' dishes')}
  }else check(!k.optional,'Optional entries need a detail page');
  if(k.optional)continue;
  const t=k.time?.split('–');
  check(t&&t.length<=2&&t.every(v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v))&&t[0]>=end&&t.at(-1)>=t[0],k.id+' time or overlap');
  if(end){
   k.routeUrl=directions(k,previous);
   needed(k.mode,k.id+' incoming mode');
   check(k.distance==null||Number.isFinite(k.distance)&&k.distance>=0,k.id+' metres');
   if(ready)check(k.distance!=null&&k.duration,k.id+' add incoming metres and duration');
  }
  end=t.at(-1);
  previous=k;
 }
}
const {lenses}=require('./geo.cjs');
trip.days.forEach((d,i)=>{
 const [lon,lat,span]=lenses[i];
 const r=Math.PI/180,scale=40075016.69*Math.cos(lat*r)*360/(span*2*Math.PI);
 const merc=v=>Math.asinh(Math.tan(v*r));
 check(Number.isFinite(scale)&&scale>0,'Check map span for day '+(i+1));
 for(const k of d.stops.filter(k=>!k.optional)){
  check(Math.abs((k.lon-lon)*r)*scale<170 && Math.abs(merc(k.lat)-merc(lat))*scale<166,'Off-map: '+k.id);
 }
 const file='map'+(i+1)+'.webp';
 if(d.map){
  check(d.map===file,'map file must be '+file);asset(file);
  check(read('assets/map'+(i+1)+'.json').trim()===JSON.stringify(lenses[i]),'Regenerate outdated map '+(i+1));
  needed(d.mapCredit,'Credit map provider');checkURL(d.mapSource);
 }else if(ready)check(d.schematic===true,'Provide a real basemap or confirm schematic with user');
});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const safe=v=>typeof v==='string'?esc(v):Array.isArray(v)?v.map(safe):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,safe(x)])):v;
const script='const trip='+JSON.stringify(safe(trip))+', lenses='+JSON.stringify(lenses)+';\n'+read('map.js')+'\n'+read('app.js');
new vm.Script(script);
const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>'+esc(trip.city)+' · 旅行手册</title><style>'+read('style.css')+'</style></head><body><main id="app"></main><dialog id="dialog"></dialog><div id="toast" role="status"></div><script>'+script+'</script></body></html>';
const out=path.resolve('dist');
for(const dir of [out,path.join(out,'assets')]){
 if(!fs.existsSync(dir))fs.mkdirSync(dir);
 check(fs.lstatSync(dir).isDirectory(),'Unsafe output folder');
}
for(const name of fs.readdirSync(out))check(['index.html','assets'].includes(name),'Review unexpected dist file '+name);
for(const name of fs.readdirSync(out+'/assets'))check(files.has(name),'Move stale file out of dist/assets: '+name);
for(const name of ['index.html',...[...files].map(n=>'assets/'+n)]){
 const file=out+'/'+name;
 check(!fs.existsSync(file)||fs.lstatSync(file).isFile(),'Unsafe output path');
 if(name==='index.html')fs.writeFileSync(file,html);else fs.copyFileSync(name,file);
}
console.log('dist/index.html',trip.days.length,'days,',files.size,'images',ready?'release':'preview');
