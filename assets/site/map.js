function projected(k){
 const {lon,lat}=k,[cx,cy,span]=lenses[day-1],rad=Math.PI/180;
 const scale=40075016.69*Math.cos(cy*rad)*360/(span*2*Math.PI);
 const y=v=>Math.asinh(Math.tan(v*rad));
 return [180+scale*(lon-cx)*rad,177-scale*(y(lat)-y(cy))].map(n=>+n.toFixed(1));
}
function legInk(start,end,k){
 const [ox=0,oy=-11,t=.64]=k.ink||[];
 const x=(start[0]+end[0])/2+ox,y=(start[1]+end[1])/2+oy;
 const dx=end[0]-start[0],dy=end[1]-start[1];
 const span=Math.hypot(dx,dy);
 if(!span)return '';
 const angle=Math.atan2(dy,dx)*180/Math.PI;
 // Scale the anchor on the route, keeping the label's offset in screen units.
 const u=Math.max(.18,Math.min(.82,((x-start[0])*dx+(y-start[1])*dy)/(span*span)));
 // A very short hop should still show a dash at both ends.
 const dash=span<20?`stroke-dasharray="${span/5} ${span/5}"`:'';
 const arrow=span<45||k.distance<=250?'':`<path class="tip" transform="rotate(${angle})" d="M6 0 -5 -5 -3 0 -5 5Z"/>`;
 return `<g class="map-leg" data-to="${k.id}" data-geometry="${[...start,...end,t,u]}">
 <path class="dash" d="M${start}L${end}" ${dash}/>
 <g class="arrow-anchor">${arrow}</g><text x="${x}" y="${y}" dy=".34em">${k.distance?measure(k):''}</text></g>`;
}
const mapViews=new Map();
function cityMap(items,active){
 const coords=items.map(projected);
 const lines=items.slice(1).map((k,i)=>legInk(coords[i],coords[i+1],k)).join('');
 const seen=new Set();
 const pins=items.map((k,i)=>{
  const key=pinKey(k);
  if(seen.has(key))return '';
  seen.add(key);
  const [x,y]=coords[i], [side=x<180?'r':'l',dx=0,dy=0]=k.pin||[];
  const on=items.some(v=>pinKey(v)===key&&active===v.id);
  const style=`left:${x/3.6}%;top:${y/3.54}%;--x:0em;--y:0em;--tx:${dx}em;--ty:${dy}em`;
  const tag=k.utility?'button':'a';
  return `<${tag} class="pin ${on?'on':''} side-${side}" ${k.utility?'':'href="#p/'+k.id+'"'} data-pin="${k.id}" aria-label="${k.name}" style="${style}">${marker(k)}<span><em>${k.name}</em></span></${tag}>`;
 }).join('');
 const d=days[day-1];
 return `<div class="atlas" role="group" aria-label="第${day}天路线图，上北下南">
 <div class="map-sheet">${d.map?'<img draggable="false" alt="" src="assets/'+d.map+'">':''}
 <svg class="track" viewBox="0 0 360 354" aria-hidden="true">${lines}</svg>${pins}</div></div>
 <div class="map-tools"><span>距离为估算值 · 点击查看详情</span>
 <button data-scale="out" aria-label="缩小地图">−</button><button data-scale="reset" aria-label="恢复全图">全图</button><button data-scale="in" aria-label="放大地图">+</button></div>
 <div class="credits">${d.map?(d.mapSource?ext(d.mapSource,d.mapCredit):d.mapCredit):'坐标示意 · 无街道底图'} · 直线仅示顺序，非导航</div>`;
}
// The SVG viewport grows with the map, but its units stay the same size.
function prepareLeg(group){
 const [x1,y1,x2,y2,t,u]=group.dataset.geometry.split(',').map(Number);
 const path=group.querySelector('.dash'),arrow=group.querySelector('.arrow-anchor'),text=group.querySelector('text');
 const at=f=>[x1+(x2-x1)*f,y1+(y2-y1)*f];
 const [ax,ay]=at(t),[lx,ly]=at(u);
 return z=>{
  path.setAttribute('d',`M${x1*z},${y1*z}L${x2*z},${y2*z}`);
  arrow.setAttribute('transform',`translate(${ax*z} ${ay*z})`);
  text.setAttribute('transform',`translate(${lx*(z-1)} ${ly*(z-1)})`);
 };
}
function bindAtlas(box){
 if(!box)return;
 const sheet=box.querySelector('.map-sheet'),tools=box.nextElementSibling;
 const track=sheet.querySelector('.track'),legs=Array.from(track.querySelectorAll('.map-leg'),prepareLeg);
 let lastZoom;
 const state=mapViews.get(day)||{z:1,x:0,y:0};
 mapViews.set(day,state);
 const limit=(v,m)=>Math.max(-m,Math.min(0,v));
 function paint(){
  state.x=limit(state.x,state.z-1);
  state.y=limit(state.y,state.z-1);
  const z=state.z;
  if(z!==lastZoom){
   sheet.style.width=sheet.style.height=100*z+'%';
   track.setAttribute('viewBox',`0 0 ${360*z} ${354*z}`);
   legs.forEach(draw=>draw(z));
   lastZoom=z;
  }
  sheet.style.transform=`translate(${100*state.x/z}%,${100*state.y/z}%)`;
  box.classList.toggle('magnified',state.z>1);
  tools.querySelector('[data-scale=in]').disabled=state.z===4;
  tools.querySelector('[data-scale=out]').disabled=state.z===1;
 }
 function move(base,z,at,to=at){
  state.z=Math.max(1,Math.min(4,z));
  for(const key of ['x','y'])state[key]=to[key]-(at[key]-base[key])*state.z/base.z;
  paint();
 }
 const center={x:.5,y:.5};
 tools.onclick=e=>{
  const op=e.target.dataset.scale;
  if(op)move({...state},op==='reset'?1:state.z*(op==='in'?1.5:1/1.5),center);
 };
 const point=(a,b=a)=>{
  const r=box.getBoundingClientRect();
  if(!Number.isFinite(a.clientX)||!Number.isFinite(a.clientY))return center;
  return {x:((a.clientX+b.clientX)/2-r.left)/r.width,y:((a.clientY+b.clientY)/2-r.top)/r.height,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 };
 let origin,base,dragged=false,mouse=false;
 const begin=(a,b)=>{origin=point(a,b);base={...state}};
 const drag=(a,b)=>{
  const pos=point(a,b);
  if(!dragged&&!b&&Math.hypot(pos.x-origin.x,pos.y-origin.y)*box.clientWidth<4)return;
  dragged=true;
  move(base,origin.d?base.z*pos.d/origin.d:base.z,origin,pos);
 };
 // Chromium trackpads expose pinch as Ctrl+wheel. Regular scrolling stays native.
 box.addEventListener('wheel',e=>{
  if(!e.ctrlKey)return;
  e.preventDefault();
  move({...state},state.z*Math.exp(-e.deltaY*.01),point(e));
 },{passive:false});
 // Safari trackpads use GestureEvent. Touchscreens use the touch pair below.
 let touching=false,gesture;
 box.addEventListener('gesturestart',e=>{
  e.preventDefault();
  if(!touching)gesture={base:{...state},at:point(e)};
 },{passive:false});
 box.addEventListener('gesturechange',e=>{
  e.preventDefault();
  if(!touching&&gesture)move(gesture.base,gesture.base.z*e.scale,gesture.at);
 },{passive:false});
 box.addEventListener('gestureend',()=>{gesture=null});
 box.addEventListener('touchstart',e=>{
  touching=true;gesture=null;
  dragged=e.touches.length>1;
  if(dragged&&e.cancelable)e.preventDefault();
  begin(...e.touches);
 },{passive:false});
 box.addEventListener('touchmove',e=>{
  if(e.touches.length===1&&state.z===1)return;
  if(e.cancelable)e.preventDefault();
  drag(...e.touches);
 },{passive:false});
 box.ontouchend=box.ontouchcancel=e=>{
  touching=e.touches.length>0;
  if(touching)begin(...e.touches);
 };
 box.onpointerdown=e=>{
  if(e.pointerType!=='mouse'||e.button!==0)return;
  dragged=false;mouse=state.z>1;begin(e);
 };
 box.onpointermove=e=>{
  if(mouse&&e.pointerType==='mouse'&&e.buttons===1){
   drag(e);
   if(dragged)box.setPointerCapture(e.pointerId);
  }
 };
 box.onpointerup=box.onpointercancel=()=>{mouse=false};
 box.ondragstart=e=>e.preventDefault();
 box.addEventListener('click',e=>{
  if(dragged&&e.detail){e.preventDefault();e.stopPropagation();dragged=false}
 },true);
 box.onfocusin=e=>{
  if(!e.target.matches('.pin:focus-visible'))return;
  const p=e.target.getBoundingClientRect(),r=box.getBoundingClientRect();
  if(p.left<r.left||p.right>r.right||p.top<r.top||p.bottom>r.bottom)
   move({...state},state.z,point({clientX:p.x+p.width/2,clientY:p.y+p.height/2}),center);
 };
 box.onkeydown=e=>{
  const dir={ArrowRight:[-.2,0],ArrowLeft:[.2,0],ArrowDown:[0,-.2],ArrowUp:[0,.2]}[e.key];
  if(dir&&state.z>1){e.preventDefault();state.x+=dir[0];state.y+=dir[1];paint()}
 };
 paint();
}
