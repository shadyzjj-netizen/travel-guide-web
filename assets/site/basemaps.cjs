// Optional build step only. Requires @mapbox/vector-tile@1.3.1, pbf@3 and sharp.
// Render OpenFreeMap's public OpenMapTiles vector data locally, not screenshots.
const {VectorTile}=require('@mapbox/vector-tile'),Pbf=require('pbf'),sharp=require('sharp');
const {execFileSync}=require('node:child_process');
const {lenses}=require('./geo.cjs');
const fs=require('node:fs');
if(!process.argv.includes('--render'))throw Error('Run with --render only after verifying map provider terms');
if(lenses.some(([lon,lat,span,z])=>!Number.isInteger(z)||z<0||z>14||!(span>0)||!(Math.abs(lon)<=180)||!(Math.abs(lat)<85)||span*2**z/(40075016.69*Math.cos(lat*Math.PI/180))>6))throw Error('Invalid or too broad map lens');
const get=url=>execFileSync('curl',['--proto','=https','--compressed','--max-time','20','--retry','2','-fsSL',url],{maxBuffer:12e6});
const template=JSON.parse(get('https://tiles.openfreemap.org/planet')).tiles[0];
if(new URL(template).hostname!=='tiles.openfreemap.org')throw Error('Check new tile provider manually');
const cache=new Map();
function tile(z,x,y){
 const url=template.replace('{z}',z).replace('{x}',x).replace('{y}',y);
 if(!cache.has(url))cache.set(url,new VectorTile(new Pbf(get(url))));
 return cache.get(url);
}
async function render([lon,lat,span,z],id){
 const n=2**z,scale=40075016.69*Math.cos(lat*Math.PI/180)/n*360/span;
 const cx=(lon+180)/360*n,cy=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*n/2;
 const groups={ground:[],green:[],minor:[],road:[],avenue:[],water:[]};
 for(let x=Math.floor(cx-180/scale);x<=Math.floor(cx+180/scale);x++){
 for(let y=Math.floor(cy-177/scale);y<=Math.floor(cy+177/scale);y++){
 const {layers}=tile(z,x,y);
 for(const layer of ['landcover','landuse','park','transportation','water']){
 const source=layers[layer];if(!source)continue;
 for(let i=0;i<source.length;i++){
 const feature=source.feature(i),c=feature.properties.class;
 if(feature.type<2)continue;
 let key;
 if(layer==='transportation'){
 if(feature.type!==2||!['motorway','trunk','primary','secondary','tertiary','minor','service','path','track','residential'].includes(c))continue;
 key=['motorway','trunk','primary','secondary'].includes(c)?'avenue':['minor','tertiary','residential'].includes(c)?'road':'minor';
 }else if(layer==='water')key='water';
 else if(layer==='park'||['grass','wood','park','forest','recreation_ground','garden','cemetery'].includes(c))key='green';
 else continue;
 const d=feature.loadGeometry().map(line=>line.map(({x:u,y:v},j)=>(j?'L':'M')+(180+(x-cx+u/feature.extent)*scale).toFixed(1)+' '+(177+(y-cy+v/feature.extent)*scale).toFixed(1)).join('')+(feature.type===3?'Z':'')).join('');
 if(d)groups[key].push(d);
 }
 }
 }}
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1062" viewBox="0 0 360 354"><rect width="360" height="354" fill="#e9e3d6"/>${Object.entries(groups).map(([key,lines])=>{
 const fill={water:'#b9d9df',green:'#c4d6b4'}[key];
 return fill?`<g fill="${fill}">${lines.map(d=>`<path d="${d}" fill-rule="evenodd"/>`).join('')}</g>`:`<path fill="none" stroke="#fffdf6" stroke-width="${({minor:.5,road:1.25,avenue:2.6}[key]||1)*(span<1600?1.35:1)}" d="${lines.join('')}"/>`
 }).join('')}</svg>`;
 console.log('map',id,groups.road.length,groups.green.length);
 if(!groups.road.length&&!groups.avenue.length)throw Error('No streets');
 await sharp(Buffer.from(svg)).webp({quality:88}).toFile('assets/map'+id+'.webp');
}
(async()=>{for(let i=0;i<lenses.length;i++){const id=i+1;if(fs.existsSync('assets/map'+id+'.webp'))throw Error('Save previous map before replacing: '+id);await render(lenses[i],id);fs.writeFileSync('assets/map'+id+'.json',JSON.stringify(lenses[i]));}})().catch(e=>{console.error(e.message);process.exitCode=1});
