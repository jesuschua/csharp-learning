import { allocateFood } from './foodAllocation'

type Elements = {
 dish: HTMLCanvasElement;
 state: HTMLElement;
 clock: HTMLElement;
 remaining: HTMLElement;
 legend: HTMLElement;
 toggle: HTMLButtonElement;
 reset: HTMLButtonElement;
 pace: HTMLSelectElement;
 options: HTMLDetailsElement;
 spores: HTMLButtonElement;
 feed: HTMLButtonElement;
 save: HTMLButtonElement;
 strains: HTMLInputElement;
 density: HTMLInputElement;
 patches: HTMLInputElement;
 nutrient: HTMLSelectElement;
 behaviour: HTMLSelectElement;
};

type Colony = {
 id: number; s: number; reserve: number; live: number; x: number; y: number;
 p: string[]; cells: Set<number>; fed: number; hunger: number; dead: number; meal: number;
 feeds: [Patch, number][]; strongest: number; sustained: boolean;
 img: HTMLCanvasElement | null; g: CanvasRenderingContext2D | null;
 l: number; top: number; right: number; bottom: number;
};
type Patch = {
 x: number; y: number; full: number; left: number; taken: number[];
 contacts: Map<Colony, number>; first: number | null; at: number | null;
};
type Tip = {
 col: Colony; x: number; y: number; a: number; s: number; p: string[];
 w: number; bend: number; age: number; angle: number; pull: number;
 turn: number; priority: number; chance: number; blocked: boolean;
};

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
 const result = canvas.getContext('2d');
 if (!result) throw new Error('Canvas 2D context is unavailable');
 return result;
}

export function startPetriSimulation(root: HTMLElement): () => void {
const $ = <K extends keyof Elements>(id: K): Elements[K] => {
 const element = root.querySelector<Elements[K]>(`#${id}`);
 if (!element) throw new Error(`Missing Petri dish element: ${id}`);
 return element;
};
const dish=$('dish'), view=context(dish);
const paper=document.createElement('canvas');paper.width=paper.height=1800;
const base=context(paper);
let c=base;
const grace=14;
function alive(){return colonies.some(col=>!col.dead)}
// Keep each colony in a cropped transparent layer so overlapping neighbors retain their color.
function ink(col: Colony,x: number,y: number){
 const a=Math.max(0,Math.floor((x-55)/192)*192),b=Math.max(0,Math.floor((y-55)/192)*192);
 const l=Math.min(col.l??1800,a),top=Math.min(col.top??1800,b);
 const right=Math.max(col.right||0,Math.min(1800,Math.ceil((x+55)/192)*192));
 const bottom=Math.max(col.bottom||0,Math.min(1800,Math.ceil((y+55)/192)*192));
 if(l!==col.l||top!==col.top||right!==col.right||bottom!==col.bottom){
  const img=document.createElement('canvas');img.width=right-l;img.height=bottom-top;
  const g=context(img);g.translate(-l,-top);g.lineCap='round';
  if(col.img){g.drawImage(col.img,col.l,col.top);col.img.width=0}
  Object.assign(col,{img,l,top,right,bottom,g})
 }
 if(!col.g)throw new Error('Colony canvas is unavailable');
 c=col.g
}
function compose(){
 view.clearRect(0,0,1800,1800);view.drawImage(paper,0,0);showFood();
 for(const col of colonies)if(!col.dead){
  view.globalAlpha=(.68+.32*Math.min(1,col.fed/260))*(1-.72*col.hunger/grace);
  if(!col.img)throw new Error('Colony image is unavailable');
  view.drawImage(col.img,col.l,col.top)
 }
 view.globalAlpha=1
 for(const q of patches)reflect(q)
 showFoodBoundaries()
}
// A stationary light picks out raised fibers. No clock or pointer input.
function reflect(q: Patch){
 if(!q.contacts.size)return;
 const x0=floor(q.x)-80,y0=floor(q.y)-80;
 const img=view.getImageData(x0,y0,160,160),data=img.data;
 for(let j=0;j<160;j++)for(let i=0;i<160;i++){
  const x=x0+i,y=y0+j,k=index(x,y),col=colonies[roots[k]];
  if(!col||col.dead||!q.taken[col.s])continue;
  const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);
  if(d>=radius)continue;
  const idx=4*(160*j+i),red=data[idx],green=data[idx+1],blue=data[idx+2];
  const brightness=Math.max(red,green,blue);
  if(brightness<70)continue;
  const a=Math.atan2(dy,dx);
  // Follow the same folded grain as the woven tufts.
  const fold=d*.29+sin(a*5)+cos(y*.15);
  const relief=.5+.5*cos(fold-.8);
  const slope=.5-.5*cos(a-.85);
  const weight=.58*Math.min(1,col.fed/550,q.taken[col.s]/260,(radius-d)/14,(brightness-70)/110)
   *(1-col.hunger/grace)*(.18+.82*slope)*(.13+.87*relief**2);
  const phase=2.4+.062*dx-.038*dy+1.35*sin(.059*y+.7*sin(.052*x))+.72*sin(fold);
  for(let ch=0;ch<3;ch++){
   const reflectance=.5+.5*cos(phase-ch*tau/3);
   const v=data[idx+ch];
   data[idx+ch]=v+weight*((255-v)*.85*reflectance-v*.21*(1-reflectance))
  }
 }
 view.putImageData(img,x0,y0)
}
function die(col: Colony){
 col.dead=gen;col.live=0;
 base.save();base.globalAlpha=.32;base.filter='grayscale(100%)';
 if(!col.img)throw new Error('Colony image is unavailable');
 base.drawImage(col.img,col.l,col.top);base.restore();
 col.img.width=0;col.img=col.g=null;
 for(const q of patches)q.contacts.delete(col);
 for(const k of col.cells){grid[k]=-1;roots[k]=-1;counts[col.s]--}
 col.cells.clear();
}
dish.width=dish.height=1800;
const tau=Math.PI*2, cos=Math.cos,sin=Math.sin, floor=Math.floor;
let seed=71423;
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const jitter=(n: number)=>(r()-.5)*n;
const strains=[
 ['Coral','38142b','943046','d36047','ed9773','ffce98'],
 ['Verdigris','0b3031','135855','389789','8aba96','d9e3bd'],
 ['Saffron','562707','914015','d78819','ebbd4f','f5dfa4'],
 ['Iris','27163a','553272','8957a7','ba91c5','e5cfdd']
];
// Color fields span many strokes and follow each colony's own center.
function pigment(col: Colony,x: number,y: number){
 const dx=x-col.x,dy=y-col.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
 const vein=sin(x*.11+cos(y*.085))+cos(y*.17+x*.056);
 const m=[cos(d*.077+.65*vein+sin(a*4)),
  sin(x*.058+y*.034+1.35*cos(y*.05))+.20*vein,
  cos(7*a+.013*d+sin(d*.05))+.2*vein,
  sin(.054*x+cos(.09*y))+cos(.061*y+.6*vein)][col.s];
 const p=col.p;
 return m<-.52?[p[0],p[1],p[1],p[2],p[2],p[3]]:
        m>.56?[p[0],p[2],p[3],p[4],p[5],p[5]]:p
}
let patches: Patch[],colonies: Colony[],used: number[],roots: Int32Array,zone: Int32Array,placingFood=false;
const capacity=()=>500*Number($('nutrient').value);
const radius=74;
function addPatch(x: number,y: number){
 if(Math.hypot(x-900,y-900)>842-radius||patches.some(q=>Math.hypot(q.x-x,q.y-y)<radius*2+10))return false;
 const q: Patch={x,y,full:capacity(),left:capacity(),taken:[0,0,0,0],contacts:new Map(),first:null,at:null};
 const id=patches.push(q)-1;
 for(let a=floor((x-radius)/5);a<=(x+radius)/5;a++)for(let b=floor((y-radius)/5);b<=(y+radius)/5;b++){
  if(Math.hypot(a*5+2.5-x,b*5+2.5-y)>radius)continue;
  const k=b*360+a;zone[k]=id;
  if(roots[k]>=0&&!colonies[roots[k]].dead)touch(q,colonies[roots[k]])
 }
 return true
}
function touch(q: Patch,col: Colony){
 if(!q.left)return;
 q.contacts.set(col,(q.contacts.get(col)||0)+1);
 if(q.first===null){q.first=col.s;q.at=gen}
}
const maintenanceCost=(col: Colony)=>3+.005*col.cells.size+.08*col.live;
// Cover maintenance before allocating the remaining stock for growth.
function harvest(){
 for(const q of patches){
  if(!q.left)continue;
  const bids: {col: Colony; growthCapacity: number; maintenanceNeed: number}[]=[];
  for(const [col,area] of q.contacts){
   if(col.dead)continue;
   // A fed colony needs one reserve unit after maintenance to avoid starvation.
   bids.push({
    col,
    growthCapacity:Math.min(34,10*Math.sqrt(area)),
    maintenanceNeed:Math.max(0,maintenanceCost(col)+1-col.reserve)
   })
  }
  const shares=allocateFood(q.left,bids);
  let take=0;
  for(let i=0;i<bids.length;i++){
   const col=bids[i].col,share=shares[i];
   if(!share)continue;
   col.reserve+=share;col.fed+=share;col.meal+=share;col.feeds.push([q,share]);used[col.s]+=share;q.taken[col.s]+=share
   take+=share
  }
  q.left=Math.max(0,q.left-take)
 }
}
// A separate cue field diffuses through the dish. It has no nutritional value.
const sideN=91, spacing=20;
let field=new Float32Array(sideN**2),buffer=field.slice();
const nodes: [number, number][]=[];
for(let j=1;j<90;j++)for(let i=1;i<90;i++){
 const x=i*spacing,y=j*spacing;
 if((x-900)**2+(y-900)**2<842**2)nodes.push([i+j*sideN,Math.floor(y/5)*360+Math.floor(x/5)])
}
function diffuse(){
 for(let pass=0;pass<6;pass++){
  for(const [k,site] of nodes){
   const q=patches[zone[site]];
   const avg=.2*(field[k]+field[k-1]+field[k+1]+field[k-sideN]+field[k+sideN]);
   buffer[k]=Math.max(.987*avg,q&&q.left?Math.sqrt(q.left/1500):0)
  }
  const old=field;field=buffer;buffer=old
 }
}
function sample(x: number,y: number){
 x/=spacing;y/=spacing;
 const a=floor(x),b=floor(y),k=a+b*sideN,dx=x-a,dy=y-b;
 return (1-dy)*((1-dx)*field[k]+dx*field[k+1])+dy*((1-dx)*field[k+sideN]+dx*field[k+sideN+1])
}
function sense(t: Tip){
 const {x,y,a}=t;
 const gx=sample(x+16,y)-sample(x-16,y),gy=sample(x,y+16)-sample(x,y-16);
 const magnitude=Math.hypot(gx,gy);
 t.angle=Math.atan2(gy,gx);
 const cue=Math.min(1,Math.max(0,(magnitude-.002)*28));
 const alignment=.5+.5*cos(t.angle-a);
 t.pull=cue*(.1+.9*alignment**3);
 t.turn=cue*(t.col.meal>0?.12:1);
 t.col.strongest=Math.max(t.col.strongest,t.pull)
}
function showFood(){
 let left=0,full=0;
 for(const q of patches){
  left+=q.left;full+=q.full;
  if(!q.left)continue;
  const reach=radius*1.65;
  view.save();view.globalAlpha=Math.sqrt(q.left/q.full);
  const g=view.createRadialGradient(q.x,q.y,0,q.x,q.y,reach);
  g.addColorStop(0,'#e5bf8566');g.addColorStop(.42,'#d7ad743a');g.addColorStop(1,'#c89c5000');
  view.fillStyle=g;view.fillRect(q.x-reach,q.y-reach,2*reach,2*reach);
  view.restore()
 }
 $('remaining').textContent=full?Math.ceil(left/full*100)+'% food':'No food'
}
function showFoodBoundaries(){
 view.save();
 view.strokeStyle='#ffdf91cc';view.lineWidth=6;
 for(const q of patches)if(q.left>0){
  view.beginPath();view.arc(q.x,q.y,radius,0,tau);view.stroke()
 }
 view.restore()
}
let tips: Tip[],grid: Int8Array,counts: number[],gen: number,playing=false;
function dot(x: number,y: number,size: number,color: string | CanvasGradient){c.fillStyle=color;c.beginPath();c.arc(x,y,size,0,tau);c.fill()}
function line(x: number,y: number,u: number,v: number,w: number,color: string){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function wash(x: number,y: number,size: number,color: string){const g=c.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)}
function glass(){
 c.clearRect(0,0,1800,1800);
 const g=c.createRadialGradient(700,500,0,900,900,900);
 ['#203638','#0f2427','#07161c','#122d32','#314849','#0c1a21','#91a9a4','#253135'].forEach((col,i)=>g.addColorStop([0,.52,.9,.946,.956,.97,.993,1][i],col));
 dot(900,900,900,g);

}
const inside=(x: number,y: number)=>(x-900)**2+(y-900)**2<842**2;
const index=(x: number,y: number)=>floor(x/5)+360*floor(y/5);
function claim(x: number,y: number,s: number,col: Colony){
 const k=index(x,y);
 if(grid[k]<0){grid[k]=s;counts[s]++;roots[k]=col.id;col.cells.add(k);if(zone[k]>=0)touch(patches[zone[k]],col)}
}
// A separate texture seed keeps the surface fixed and leaves growth unchanged.
function grainAt(x: number,y: number){
 let h=Math.imul(floor(x*97),1597334677)^Math.imul(floor(y*113),3812015801);
 return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}
}
function spore(x: number,y: number,p: string[],s: number){
 const rand=grainAt(x,y),angle=rand()*tau;
 const edge=(a: number)=>15+2.3*sin(3*a+angle)+1.2*cos(7*a+s)+sin(13*a);
 wash(x,y,27,p[1]+'99');
 // A folded outline and a shaded, finely pitted surface.
 for(let i=0;i<110;i++){
  const a=i*tau/110,d=edge(a),u=x+cos(a)*d,v=y+.87*sin(a)*d;
  line(x,y,u,v,3,p[2]);
  const l=rand()**2*9;
  line(u,v,u+cos(a)*l,v+sin(a)*l,.6+rand(),p[3]+'88')
 }
 for(let i=0;i<360;i++){
  const a=rand()*tau,h=Math.sqrt(rand()),d=h*edge(a);
  const u=x+d*cos(a),v=y+.87*d*sin(a);
  const light=rand()-.36*h*cos(a-.8)-.25*h+.14*sin(d*1.6+sin(a*4));
  const size=i<65?1.4+rand()*2.2:.4+rand()*1.25;
  dot(u,v,size,p[light<.06?1:light<.48?2:light<.86?3:4]+'bd')
 }
}
function nap(x: number,y: number,w: number,p: string[],n: number){
 const rand=grainAt(x,y);
 for(let i=0;i<n;i++){
  const a=rand()*tau,d=w*Math.sqrt(rand()),u=x+cos(a)*d,v=y+sin(a)*d;
  const length=.6+rand()*2.4;
  line(u,v,u+length*cos(a),v+length*sin(a),.7+rand()*1.4,rand()<.64?p[1]+'9a':p[5]+'73')
 }
}
function plant(x: number,y: number,s: number){
 if(!inside(x,y)||grid[index(x,y)]>=0)return false;
 const p=strains[s].map(v=>'#'+v),n=[9,8,9,10][s];
 const col: Colony={id:colonies.length,s,reserve:360,live:n,x,y,p,cells:new Set(),fed:0,hunger:0,dead:0,meal:0,feeds:[],strongest:0,sustained:false,img:null,g:null,l:1800,top:1800,right:0,bottom:0};
 colonies.push(col);ink(col,x,y);
 claim(x,y,s,col);
 for(let i=0;i<n;i++){
  const a=tau*(i+r()*.7)/n;
  tips.push({col,x,y,a,s,p,w:1.6+r()*2,bend:jitter(.09),age:0,angle:0,pull:0,turn:0,priority:0,chance:0,blocked:false});
 }
 spore(x,y,p,s);return true
}
// Each stroke stays on the canvas as the growing tips move on.
function paint(t: Tip,u: number,v: number){
 const vigor=Math.min(1,t.col.fed/480);
 const w=(t.w*(1+1.5*vigor)+2.4*vigor+1.6*t.priority)*[1.65,.76,1.05,1.18][t.s];
 const {x,y,a,s,age}=t,p=pigment(t.col,x,y), nx=-sin(a),ny=cos(a);
 const gleam=.5+.5*cos(a*3+age*.16+x*.017);
 const shade=gleam>.74?4:gleam>.32?3:2;
 wash(u,v,w*2+9,p[2]+'28');
 line(x,y,u,v,w*1.5,p[1]+'cb');line(x,y,u,v,w,p[2]);
 line(x-ny*w*.24,y+nx*w*.24,u-ny*w*.24,v+nx*w*.24,w*.56,p[shade]);
 line(x-.22*w,y-.22*w,u-.22*w,v-.22*w,Math.max(.55,w*.14),p[5]+(gleam>.6?'81':'36'));
 const fuzz=Math.ceil([8,4,5,12][s]*(.36+1.18*vigor));
 for(let j=0;j<fuzz;j++){
  const side=r()<.5?-1:1,dir=a+side*(.4+r()*1.2),len=(3+r()**2*[22,14,16,30][s])*(.6+w*.06);
  const h=r(),xx=x+(u-x)*h,yy=y+(v-y)*h;
  const ex=xx+len*cos(dir),ey=yy+len*sin(dir);
  c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+nx*side*len*.6,yy+ny*side*len*.6,ex,ey);
  c.strokeStyle=p[r()<.33?5:3]+(j%2?'87':'52');c.lineWidth=.55+r()*.9;c.stroke();
 }
 const rnd=grainAt(u,v),scale=.54+.46*vigor;
 if(s===0){
  // Scalloped overlapping folds with dark recessed edges.
  for(const sign of [-1,1]){
   const h=(8+9*cos(age*.43)**2)*scale;
   c.beginPath();c.moveTo(x-6*cos(a),y-6*sin(a));
   c.quadraticCurveTo(x+nx*h*sign,y+ny*h*sign,u+4*cos(a),v+4*sin(a));
   c.strokeStyle=p[1]+'be';c.lineWidth=7*scale;c.stroke();
   c.strokeStyle=p[4]+'cf';c.lineWidth=4*scale;c.stroke()
  }
 }else if(s===1){
  // Paired fronds, tapering from the central spine.
  const length=(17+19*sin(.24*age)**2)*scale;
  for(const sign of [-1,1]){
   const h=a+sign*.94,L=length*(.7+.3*rnd());
   const xx=x+L*cos(h),yy=y+L*sin(h);
   line(x,y,xx,yy,2.4,p[3]+'dc');
   for(let j=1;j<5;j++){
    const f=j/5,l=9*(1-f);
    line(x+(xx-x)*f,y+(yy-y)*f,x+(xx-x)*f+l*cos(h+sign*.85),y+(yy-y)*f+l*sin(h+sign*.85),1.4,p[4]+'cf')
   }
  }
 }else if(s===2){
  // Angular, forked fans of ochre needles.
  if(age%3===0)for(let i=-3;i<=3;i++){
   const h=a+i*.30,L=scale*(18+rnd()*24);
   line(x,y,x+L*cos(h),y+L*sin(h),3.1,p[2]+'df');
   line(x,y,x+L*cos(h),y+L*sin(h),1.1,p[4]+'be')
  }
 }else{
  // Soft, dense violet down with irregular pale tips.
  wash(x,y,32*scale,p[3]+'6a');
  for(let i=0;i<24;i++){
   const h=rnd()*tau,L=(7+rnd()*28)*scale;
   line(x,y,x+cos(h)*L,y+sin(h)*L,1+rnd(),p[i%4?3:5]+'67')
  }
 }
 nap(u,v,w*.65,p,Math.ceil(w*.86))
}
const around=[1,-1,360,-360,359,-359,361,-361];
function strength(col: Colony,k: number){
 let support=0;
 for(const d of around)if(roots[k+d]===col.id)support++;
 return .17*support+Math.min(1,col.reserve/280)+Math.min(.8,col.meal/38)-col.hunger*.13
}
// A close contest forms a dark seam. Stronger growth displaces one site at a time.
function contest(col: Colony,k: number,dx: number,dy: number){
 const rival=colonies[roots[k]],x=k%360*5+2.5,y=floor(k/360)*5+2.5;
 const edge=strength(col,k)-strength(rival,k);
 if(edge<.19||col.reserve<4||r()>.22+.32*edge){
  ink(col,x,y);
  line(x-dx*3-dy*5,y-dy*3+dx*5,x-dx*3+dy*5,y-dy*3-dx*5,5,'#120e20c7');
  line(x-dx*5-dy*5,y-dy*5+dx*5,x-dx*5+dy*5,y-dy*5-dx*5,1.8,col.p[4]);
  return false
 }
 col.reserve-=2;
 rival.cells.delete(k);counts[rival.s]--;
 const q=patches[zone[k]];
 if(q&&q.contacts.has(rival)){
  const remaining=(q.contacts.get(rival) ?? 0)-1;
  if(remaining>0)q.contacts.set(rival,remaining);else q.contacts.delete(rival)
 }
 if(!rival.g)throw new Error('Rival colony canvas is unavailable');
 rival.g.clearRect(x-2.5,y-2.5,5,5);
 roots[k]=grid[k]=-1;
 return true
}
// Short overlapping fibers accumulate only along connected paths in a feeding site.
function tuft(col: Colony,k: number,q: Patch){
 const x=k%360*5+2.5,y=floor(k/360)*5+2.5,p=pigment(col,x,y);
 ink(col,x,y);
 const d=Math.hypot(x-q.x,y-q.y),a=Math.atan2(y-q.y,x-q.x);
 const ridge=.5+.5*cos(d*.29+sin(a*5)+cos(y*.15));
 wash(x,y,17,p[2]+'82');
 for(let i=0;i<13;i++){
  const h=[a+1.57+sin(i*13+k)*.4,.74+.25*sin(y*.14),a+.15*sin(i),i*2.4+k][col.s],sz=[7,10,12,5][col.s]+((k+i*3)%8);
  const u=x+sin(k+i*4)*6,v=y+cos(i*7+k)*6;
  c.beginPath();c.moveTo(u-sz*cos(h),v-sz*sin(h));
  c.quadraticCurveTo(u+5*cos(a),v+5*sin(a),u+sz*cos(h),v+sz*sin(h));
  c.lineWidth=i<4?3:1.15;
  c.strokeStyle=i<4?p[1]+'97':i===12?p[5]+'78':p[ridge>.6?4:3]+'94';c.stroke()
 }
 const band=[cos(d*.205+.35*sin(a*5)),cos(x*.084+sin(y*.064)),cos(a*8+.035*d),sin(x*.095)+cos(y*.078)][col.s];
 if(band<-.32)wash(x,y,13,col.p[1]+'ad');
 if(band>.42)wash(x,y,12,col.p[4]+'98');
 nap(x,y,10,p,29)
}
function spread(col: Colony,q: Patch,share: number,mode: string){
 const sites=[];
 for(const k of col.cells)if(patches[zone[k]]===q)sites.push(k);
 if(!sites.length)return;
 const budget=Math.floor(share*.68);
 let made=0;
 for(let j=0;j<budget*7&&made<budget&&col.reserve>=4;j++){
  const start=sites[floor(r()*sites.length)],k=start+around[floor(r()*8)];
  if(patches[zone[k]]!==q||grid[k]===col.s)continue;
  const x=k%360*5+2.5,y=floor(k/360)*5+2.5;
  if(mode==='inhibit'&&around.some(d=>grid[k+d]>=0&&grid[k+d]!==col.s))continue;
  if(grid[k]>=0){
   const angle=Math.atan2(floor(k/360)-floor(start/360),k%360-start%360);
   if(mode!=='territory'||!contest(col,k,cos(angle),sin(angle)))continue
  }
  claim(x,y,col.s,col);col.reserve-=.38;made++;tuft(col,k,q)
 }
 if(mode==='territory'&&q.contacts.size>1){
  let clashes=0;
  const offset=floor(r()*sites.length);
  for(let i=0;i<sites.length&&clashes<6&&col.reserve>=4;i++){
   const k=sites[(offset+i)%sites.length];
   const d=around.find(d=>grid[k+d]>=0&&grid[k+d]!==col.s&&patches[zone[k+d]]===q);
   if(!d)continue;
   const target=k+d,angle=Math.atan2(floor(target/360)-floor(k/360),target%360-k%360);
   clashes++;
   if(contest(col,target,cos(angle),sin(angle))){
    claim(target%360*5+2.5,floor(target/360)*5+2.5,col.s,col);tuft(col,target,q)
   }
  }
 }
 if(!made)tuft(col,sites[floor(r()*sites.length)],q)
}
function step(){
 if(!alive())return;
 const next=[],mode=$('behaviour').value;
 for(const col of colonies){col.meal=0;col.feeds=[]}
 harvest();diffuse();
 for(const col of colonies)if(!col.dead){
  col.strongest=0;
  col.reserve=Math.max(0,col.reserve-maintenanceCost(col));col.sustained=col.reserve>=1-1e-9&&col.meal>0;col.live=0
 }
 // Rotate who expands first so the oldest colony has no permanent tie advantage.
 for(let i=0;i<colonies.length;i++){
  const col=colonies[(i+gen)%colonies.length];
  for(const [q,share] of col.feeds)spread(col,q,share,mode)
 }
 for(let i=tips.length-1;i>0;i--){const j=floor(r()*(i+1));[tips[i],tips[j]]=[tips[j],tips[i]]}
 // Compare signals only within a connected colony. Break equal priorities randomly.
 for(const t of tips)sense(t);
 for(const t of tips){
  const focus=t.col.strongest*(t.col.meal>0?.15:1);
  t.priority=focus*(t.pull/(t.col.strongest||1));
  t.chance=.83*(1-.88*focus)+.89*t.priority
 }
 tips.sort((a,b)=>b.priority-a.priority);
 gen++;
 for(const t of tips){
  const {s,x,y,age}=t;
  if(t.col.reserve<1){next.push(t);continue}
  if(r()>t.chance){next.push(t);continue}
  t.bend=t.bend*.83+jitter(.058);
  t.a+=t.bend+jitter([.34,.22,.45,.28][s]);
  // Turn up the local gradient, without reading any patch coordinates.
  t.a+=.46*t.turn*sin(t.angle-t.a);
  const len=4+r()*4,u=x+cos(t.a)*len,v=y+sin(t.a)*len;
  if(!inside(u,v))continue;
  const k=index(u,v),other=grid[k];
  if(mode==='inhibit'&&[k-3,k+3,k-1080,k+1080].some(i=>grid[i]>=0&&grid[i]!==s))continue;
  if(other>=0&&other!==s&&mode!=='neutral'){
   if(mode==='inhibit')continue;
   if(!contest(t.col,k,cos(t.a),sin(t.a))){
    if(!t.blocked&&t.col.reserve>=2){
     t.blocked=true;t.a+=(r()<.5?-1:1)*1.48;t.col.reserve-=1;next.push(t)
    }
    continue
   }
  }else if(other>=0&&age>3){
   if(r()<(mode==='neutral'?.21:.51))continue
  }
  t.col.reserve-=1;ink(t.col,u,v);paint(t,u,v);claim((x+u)/2,(y+v)/2,s,t.col);claim(u,v,s,t.col);
  t.blocked=false;t.x=u;t.y=v;t.age++;t.w=Math.max(1.3,t.w*.978);
  const branchCost=5;
  const branching=(.48+.85*Math.min(1,t.col.fed/320))*(1+.8*t.priority-.55*t.col.strongest);
  if(age>1&&r()<[.13,.105,.15,.12][s]*branching&&next.length<4500&&t.col.reserve>=branchCost+1){
   t.col.reserve-=branchCost;
   const side=r()<.5?-1:1;
   next.push({...t,a:t.a+side*(.52+r()*.83),w:Math.max(1.5,t.w*.7),bend:-side*.04})
  }
  next.push(t)
 }
 for(const col of colonies)if(!col.dead){
  if(col.reserve<1&&!col.sustained){
   if(++col.hunger>grace)die(col)
  }else{
   col.hunger=0
  }
 }
 tips=next.filter(t=>!t.col.dead&&(mode==='neutral'||grid[index(t.x,t.y)]===t.s));
 for(const t of tips)if(!t.col.hunger)t.col.live++;
}
function stats(){
 compose();
 const n=alive();
 $('clock').textContent='Generation '+gen;
 $('legend').innerHTML=strains.map(([name,,,hex],s)=>{
  const all=colonies.filter(o=>o.s===s),living=all.filter(o=>!o.dead);
  if(!all.length&&s>=+$('strains').value)return '';
  const hungry=living.filter(o=>o.hunger).length;
  const status=!all.length?'—':!living.length?'Extinct':living.length+' alive'+(hungry?' · '+hungry+' starving':'');
  return '<div class="strain"><i class="swatch" style="color:#'+hex+';background:currentColor"></i>'+name+'<small class="'+(!living.length?'lost':hungry?'warn':'')+'">'+status+'</small></div>'
 }).join('');
 if(!n)playing=false;
 $('toggle').textContent=playing?'Ⅱ Pause':'▶ Start';
 $('state').textContent=!n?'Extinct':playing?(tips.length?'Running':'Resting'):'Paused'
}
function scatter(){
 for(let n=0;n<+$('density').value;n++){
  for(let tries=0;tries<100;tries++)if(plant(900+jitter(1660),900+jitter(1660),n%+$('strains').value))break
 }
 stats()
}
function reset(demo=false){
 clearTimeout(timer);playing=false;grid=new Int8Array(360*360).fill(-1);tips=[];gen=0;counts=[0,0,0,0];c=base;glass();
 field.fill(0);buffer.fill(0);patches=[];colonies=[];used=[0,0,0,0];roots=new Int32Array(grid.length).fill(-1);zone=new Int32Array(grid.length).fill(-1);
 if(!demo){
  for(let i=0;i<1000&&patches.length<+$('patches').value;i++)addPatch(900+jitter(1540),900+jitter(1540));
  return scatter()
 }
 for(const [x,y] of [[900,790],[540,555],[1080,1210],[1430,899]])addPatch(x,y);
 const points=[[755,810,1],[1040,747,0],[1040,1290,2],[450,1170,0],[515,419,2],[1420,1030,3],[897,261,3],[260,780,3],[660,1510,1],[1490,720,1]];
 for(let i=0;i<50;i++){
  points.forEach(([x,y,s],j)=>{if(i===[0,2,5,15,9,7,23,25,29,18][j])plant(x,y,s)});
  step()
 }
 stats()
}
// Fixed milliseconds per generation, independent of the dish.
const speeds=[180000,10000,3000,1500,1000];
let timer: ReturnType<typeof setTimeout>;
function schedule(){
 clearTimeout(timer);
 if(playing)timer=setTimeout(()=>{
  if(!playing)return;
  step();stats();schedule()
 },speeds[+$('pace').value-1])
}
$('toggle').onclick=()=>{playing=!playing;stats();schedule()};
const updatePace=()=>{
 const ms=speeds[+$('pace').value-1];
 $('pace').title=(ms/1000)+' seconds per generation';
 schedule()
};
$('pace').oninput=updatePace;
updatePace();
const limits=['strains','density','patches'] as const;
const clampInput=(el: HTMLInputElement)=>{el.value=String(Math.min(+el.max,Math.max(+el.min,Math.round(+el.value))))};
$('reset').onclick=()=>{for(const id of limits)clampInput($(id));reset()};
for(const id of limits){
 const el=$(id);
 el.onchange=()=>clampInput(el)
}
for(const id of ['spores','feed'] as const)$(id).onclick=()=>{
 placingFood=id==='feed';
 $('spores').setAttribute('aria-pressed',String(!placingFood));$('feed').setAttribute('aria-pressed',String(placingFood))
};
dish.onclick=e=>{
 if(!$('options').open)return;
 const b=dish.getBoundingClientRect(),x=(e.clientX-b.left)*1800/b.width,y=(e.clientY-b.top)*1800/b.height;
 if(placingFood){if(addPatch(x,y))stats();else $('state').textContent='Leave room around the patch';return}
 if(plant(x,y,floor(r()*Number($('strains').value))))stats();else $('state').textContent='Choose open space'
};
$('save').onclick=()=>{const a=document.createElement('a');a.download='petri-'+gen+'.png';a.href=dish.toDataURL();a.click()};
c.lineCap='round';reset(true);
return () => {
 playing=false;
 clearTimeout(timer);
};
}
