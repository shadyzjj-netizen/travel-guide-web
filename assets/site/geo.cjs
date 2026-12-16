// North-up Web Mercator; the basemap and the interactive layer use the same lens.
const trip=require('./trip.json');
const rad=Math.PI/180,merc=y=>Math.asinh(Math.tan(y*rad))/rad;
const lenses=trip.days.map(day=>{
 if(day.lens)return day.lens;
 const pts=day.stops.filter(k=>!k.optional),xs=pts.map(k=>k.lon),ys=pts.map(k=>merc(k.lat));
 const min=Math.min(...xs),max=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys);
 const lat=Math.atan(Math.sinh((lo+hi)/2*rad))/rad;
 const scale=40075016.69*Math.cos(lat*rad);
 const span=Math.max(650,Math.ceil(Math.max(max-min,(hi-lo)*360/354)*scale/360*1.42));
 return [(min+max)/2,lat,span,Math.max(0,Math.min(14,Math.floor(Math.log2(3*scale/span))))];
});
module.exports={lenses};
