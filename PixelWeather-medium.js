// Pixel Weather — Scriptable (iPhone / iPad)
// Weather data: Météo-France AROME / ARPEGE via Open-Meteo.
// https://open-meteo.com/en/docs/meteofrance-api | Personal, non-commercial API use.
// LOCATION: set a fallback coordinate only if desired. No default location.
const FALLBACK = null; // e.g. { latitude: 0, longitude: 0 }
const fm=FileManager.local();
const locPath=fm.joinPath(fm.cacheDirectory(),"PixelWeather-location.json");
let pos=null, lastKnown=false;
try{
  Location.setAccuracyToKilometer();
  const task=Location.current();
  pos=config.runsInWidget
    ? await Promise.race([task,new Promise(resolve=>Timer.schedule(5000,false,()=>resolve(null)))])
    : await task;
  if(pos&&Number.isFinite(pos.latitude)&&Number.isFinite(pos.longitude)){
    pos={latitude:Math.round(pos.latitude*100)/100,longitude:Math.round(pos.longitude*100)/100};
    fm.writeString(locPath,JSON.stringify({pos,at:Date.now()}));
  } else pos=null;
}catch(_){pos=null;}
if(!pos){
  try{
    const old=JSON.parse(fm.readString(locPath));
    if(Date.now()-old.at<6*3600000){pos=old.pos;lastKnown=true;}
  }catch(_){}
}
if(!pos&&FALLBACK){pos=FALLBACK;lastKnown=true;}
const lat=pos?.latitude,lon=pos?.longitude;
const atlasPath = fm.joinPath(fm.documentsDirectory(),"PixelWeather-medium-atlas.png");
const cachePath = fm.joinPath(fm.cacheDirectory(),"PixelWeather-forecast.json");
const cream = "#FFF3D1", muted = "#B7D4D4";

if (!fm.fileExists(atlasPath) && !config.runsInWidget) {
  const img = await Photos.fromLibrary();
  if (img) fm.writeImage(atlasPath,img);
}

// Split the atlas in the app, never in the widget.
const tilePath = n => fm.joinPath(fm.documentsDirectory(),"PixelWeather-medium-tile-"+n+".png");

if(!config.runsInWidget && fm.fileExists(atlasPath) &&
  Array.from({length:9},(_,n)=>n).some(n=>!fm.fileExists(tilePath(n)))){
  const atlas=fm.readImage(atlasPath);
  const tw=atlas.size.width/3, th=atlas.size.height/3;
  for(let n=0;n<9;n++){
    const part=new DrawContext();
    part.size=new Size(Math.round(tw),Math.round(th));
    part.opaque=true;part.respectScreenScale=false;
    part.drawImageAtPoint(atlas,new Point(-(n%3)*tw,-Math.floor(n/3)*th));
    fm.writeImage(tilePath(n),part.getImage());
  }
}
let data, offline = false;
try {
  if(!pos) throw Error("Location unavailable");
  const req = new Request("https://api.open-meteo.com/v1/meteofrance?latitude="+lat+
    "&longitude="+lon+"&hourly=temperature_2m,weather_code,is_day"+
    "&forecast_days=2&timezone=auto");
  req.timeoutInterval=12;
  data=await req.loadJSON();
  if(!data.hourly?.time) throw Error("Météo indisponible");
  fm.writeString(cachePath,JSON.stringify({lat,lon,data}));
} catch(e) {
  offline=true;
  try {const saved=JSON.parse(fm.readString(cachePath));
    if(pos&&saved.lat===lat&&saved.lon===lon)data=saved.data;
  } catch(_) {}
}

const zone=data?.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";
const p = {};
try {
  for(const a of new Intl.DateTimeFormat("en-GB",{
    timeZone:zone,year:"numeric",month:"2-digit",
    day:"2-digit",hour:"2-digit",hourCycle:"h23"
  }).formatToParts(new Date())) p[a.type]=a.value;
} catch(_) {
  const n=new Date(), pad=x=>String(x).padStart(2,"0");
  Object.assign(p,{year:n.getFullYear(),month:pad(n.getMonth()+1),
    day:pad(n.getDate()),hour:pad(n.getHours())});
}
const date=p.year+"-"+p.month+"-"+p.day;
const h=data?.hourly;
const i=h?.time?.indexOf(date+"T"+p.hour+":00")??-1;
const valid=n=>typeof n==="number"&&Number.isFinite(n);
const t=i>=0?h.temperature_2m[i]:null;
const code=i>=0?h.weather_code?.[i]:null;
const day=i>=0?h.is_day?.[i]===1:(+p.hour>=7&&+p.hour<18);
let tile=day?1:3, desc=pos?"Weather unavailable":"Location unavailable";
if(valid(code)){
  if(code<=1){tile=day?0:2;desc=day?"Sunny":"Clear";}
  else if(code<=3){tile=day?1:3;desc=code===2?"Partly cloudy":"Cloudy";}
  else if(code===45||code===48){tile=7;desc="Fog";}
  else if([71,73,75,77,85,86].includes(code)){tile=6;desc="Snow";}
  else if(code>=95){tile=8;desc="Thunderstorm";}
  else if(code>=51){tile=day?4:5;desc="Rain";}
}
const temps=h?.time?.map((v,j)=>v.startsWith(date)?h.temperature_2m[j]:null).filter(valid)||[];
const samples=[];
if(i>=0) for(let j=2;j<=6;j+=2){
  const k=i+j;
  if(h.time[k]&&valid(h.temperature_2m[k]))
    samples.push({hour:h.time[k].slice(11,13)+"h",temp:h.temperature_2m[k]});
}

// Landscape layout — approx. 2.12:1
const W=360,H=170,S=3;
const d=new DrawContext();
d.size=new Size(W*S,H*S);
d.opaque=true;d.respectScreenScale=false;

function box(x,y,w,h,color,alpha=1){
  d.setFillColor(new Color(color,alpha));
  d.fillRect(new Rect(x*S,y*S,w*S,h*S));
}
function text(str,x,y,w,h,size,bold=false,align="left",color=cream,mono=false){
  d.setTextColor(new Color(color));
  d.setFont(mono?Font.boldMonospacedSystemFont(size*S):
    bold?Font.boldSystemFont(size*S):Font.mediumSystemFont(size*S));
  if(align==="right")d.setTextAlignedRight();
  else if(align==="center")d.setTextAlignedCenter();
  else d.setTextAlignedLeft();
  d.drawTextInRect(String(str),new Rect(x*S,y*S,w*S,h*S));
}

const ink="#102638";
box(0,0,W,H,ink);
if(fm.fileExists(tilePath(tile))){
  const art=fm.readImage(tilePath(tile));
  const scale=Math.max(W*S/art.size.width,H*S/art.size.height);
  const aw=art.size.width*scale,ah=art.size.height*scale;
  d.drawImageInRect(art,new Rect((W*S-aw)/2,(H*S-ah)/2,aw,ah));
  // Smooth gradient, no opaque panel.
  for(let x=0;x<230;x+=2){
    const opacity=.62*Math.pow(1-x/230,1.3);
    box(x,0,2,H,"#061A2A",opacity);
  }
  for(let y=139;y<H;y+=2)box(0,y,W,2,"#061A2A",.46*(y-139)/31);
}else text("Open Scriptable to import the atlas",180,64,170,45,11,true,"center");

// Date in the local forecast timezone.
let dateLabel=date;
try{
  dateLabel=new Intl.DateTimeFormat("en-GB",{
    timeZone:zone,weekday:"short",day:"numeric",month:"short"
  }).format(new Date());
}catch(_){}
dateLabel=dateLabel.charAt(0).toUpperCase()+dateLabel.slice(1);

text(dateLabel,13,10,220,35,22,true);
text(valid(t)?Math.round(t)+"°":"—",12,48,90,52,43,true,"left",cream,true);
text(desc,94,58,100,20,12,true);
if(temps.length)text("↓ "+Math.round(Math.min(...temps))+"°  ↑ "+
  Math.round(Math.max(...temps))+"°",94,79,100,17,11,false,"left",muted);

// Three forecasts at +2h, +4h, +6h.
box(14,108,151,1,"#517484",.6);
for(let n=0;n<samples.length;n++){
  const s=samples[n],x=14+n*50;
  text(Math.round(s.temp)+"°",x,114,50,21,15,true,"center",cream,true);
  text(s.hour,x,136,50,17,11,false,"center",muted);
}
if(!samples.length)text("Forecast unavailable",13,120,165,25,11,false,"left",muted);
if(offline||lastKnown)text((offline?"Cached forecast ":"")+(lastKnown?"Last location":""),185,155,165,12,8,false,"right",muted);

const widget=new ListWidget();
widget.backgroundImage=d.getImage();
widget.setPadding(0,0,0,0);
widget.refreshAfterDate=new Date(Date.now()+30*60000);
widget.url="https://open-meteo.com/en/docs/meteofrance-api";
Script.setWidget(widget);
if(!config.runsInWidget)await widget.presentMedium();
Script.complete();
