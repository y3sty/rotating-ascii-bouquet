/* Sampled 3D surfaces projected onto an ASCII grid with depth and lighting. */
const canvas = document.querySelector('#bouquet');
const ctx = canvas.getContext('2d', { alpha: false });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;
const points = [];
const palette = [[255,142,193],[249,237,242],[255,215,89],[239,78,101],[112,193,117],[140,160,143],[241,117,165]];
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
function surface(fn, nu, nv, color) {
  for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
    const u=(i+.5)/nu,v=(j+.5)/nv,p=fn(u,v);
    const du=add(fn(u+.0001,v),mul(p,-1));
    const dv=add(fn(u,v+.0001),mul(p,-1));
    const n=unit(cross(du,dv));
    points.push([...p,...n,color]);
  }
}
function ellipsoid(center, axes, color, count=30){
  surface((u,v)=>{
    const a=u*TAU,b=v*Math.PI;
    return add(center,add(mul(axes[0],Math.cos(a)*Math.sin(b)),add(mul(axes[1],Math.sin(a)*Math.sin(b)),mul(axes[2],Math.cos(b)))));
  },count,Math.round(count*.55),color);
}
function tube(from,to,r,color){
  const d=add(to,mul(from,-1)),n=unit(cross(d,[0,0,1])),b=unit(cross(d,n));
  surface((u,v)=>add(add(from,mul(d,u)),add(mul(n,r*Math.cos(v*TAU)),mul(b,r*Math.sin(v*TAU)))),75,10,color);
}
function leaf(base, direction, width){
  const side=unit(cross(direction,[0,0,1]));
  surface((u,v)=>add(add(base,mul(direction,u)),add(mul(side,Math.sin(Math.PI*u)*(v-.5)*width),[0,0,Math.sin(Math.PI*u)*.12*(1-4*(v-.5)**2)])),34,13,4);
}
function daisy(center, size, color, n, petals=10){
  const a=unit(cross([0,1,0],n)),b=unit(cross(n,a));
  for(let k=0;k<petals;k++){
    const theta=k/petals*TAU;
    const radial=add(mul(a,Math.cos(theta)),mul(b,Math.sin(theta)));
    const tangent=add(mul(a,-Math.sin(theta)),mul(b,Math.cos(theta)));
    ellipsoid(add(center,mul(radial,.31*size)),[mul(radial,.32*size),mul(tangent,.12*size),mul(n,.07*size)],color,25);
  }
  ellipsoid(add(center,mul(n,.07)),[mul(a,.17*size),mul(b,.17*size),mul(n,.11*size)],2,27);
}
function tulip(center,size,color,axis){
  const a=unit(cross([0,1,0],axis)),b=unit(cross(axis,a));
  for(let k=0;k<6;k++){
    const angle=k*TAU/6;
    surface((u,v)=>{
      const theta=angle+(v-.5)*1.5;
      const r=size*(.13+.24*Math.sin(u*Math.PI*.86));
      const height=size*(u*.8-.26+.07*Math.cos((v-.5)*TAU));
      return add(center,add(mul(axis,height),add(mul(a,r*Math.cos(theta)),mul(b,r*Math.sin(theta)))));
    },28,19,color);
  }
}
// Place blooms around the whole bouquet, with their faces pointing out and up.
const flowers=[
  [18,1.03,.91,.88,0,'d'],[63,1.05,.58,.77,2,'d'],
  [108,1.09,.86,.85,3,'t'],[153,1.02,.63,.8,1,'d'],
  [198,1.06,.88,.88,0,'d'],[243,1.08,.58,.8,2,'d'],
  [288,1.04,.81,.87,3,'t'],[333,1.08,.61,.78,1,'d'],
  [45,.49,1.62,.81,1,'d'],[165,.52,1.48,.77,0,'d'],
  [285,.5,1.57,.78,2,'d']
];
flowers.forEach(([degrees,radius,height,size,color,type],i)=>{
  const angle=degrees*Math.PI/180;
  const outward=[Math.cos(angle),0,Math.sin(angle)];
  const center=[outward[0]*radius,height,outward[2]*radius];
  const facing=unit(add(outward,[0,radius<.6?1.35:.55,0]));
  const foot=[.015*(i-5),-2.3,0];
  tube(foot,add(center,mul(facing,-.12*size)),.026,4);
  leaf(add(mul(foot,.44),mul(center,.56)),add(mul(outward,.62),[0,.37,0]),.38);
  if(type==='t')tulip(center,size,color,unit(add(facing,[0,.65,0])));
  else daisy(center,size,color,facing,9+i%3);
});
leaf([-.2,-.35,.15],[-1.03,.55,.08],.45);
leaf([.25,-.45,-.1],[1.05,.64,-.1],.48);
surface((u,v)=>{
  const a=v*TAU,r=.18+u*.84;
  return [r*Math.cos(a),-1.88+u*1.66+.09*u*Math.sin(a*5),r*.71*Math.sin(a)];
},68,160,5);
for(const sign of [-1,1]){
  surface((u,v)=>{
    const a=u*TAU;
    return [sign*(.08+.36*(1-Math.cos(a))),-1.55+.19*Math.sin(a)+(v-.5)*.075,.31+.09*Math.sin(a*2)];
  },90,6,6);
  surface((u,v)=>[sign*(.06+u*.28)+(v-.5)*.11,-1.55-u*.67,.3+.09*Math.sin(u*5)],50,6,6);
}
ellipsoid([0,-1.55,.34],[[.11,0,0],[0,.1,0],[0,0,.08]],6,20);

let width=0,height=0,columns=0,rows=0,cellWidth=0,cellHeight=0;
let depth,colors,shades,yaw=-.2,pitch=-.12,dragging=false,paused=reducedMotion.matches;
let lastX=0,lastY=0,lastTime=0,visible=true;
const chars='.,:;!+*oO#@';
function resize(){
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  width=rect.width;height=rect.height;
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  columns=Math.min(156,Math.max(58,Math.floor(width/5.4)));
  cellWidth=width/columns;cellHeight=cellWidth*1.68;rows=Math.ceil(height/cellHeight);
  depth=new Float32Array(columns*rows);colors=new Uint8Array(columns*rows);shades=new Uint8Array(columns*rows);
  ctx.font=`${cellWidth*1.62}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';
  render();
}
function render(){
  if(!width||!height)return;
  ctx.fillStyle='#08090b';ctx.fillRect(0,0,width,height);depth.fill(-Infinity);
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
  const scale=Math.min(width/3.65,height/5.15);
  for(const p of points){
    const x=p[0]*cy+p[2]*sy,z0=-p[0]*sy+p[2]*cy;
    const y=p[1]*cx-z0*sx,z=p[1]*sx+z0*cx;
    const perspective=8/(8-z);
    const col=Math.floor((width*.5+x*scale*perspective)/cellWidth);
    const row=Math.floor((height*.49-y*scale*perspective)/cellHeight);
    if(col<0||col>=columns||row<0||row>=rows)continue;
    const index=row*columns+col;
    if(z<=depth[index])continue;
    const nx=p[3]*cy+p[5]*sy,nz0=-p[3]*sy+p[5]*cy;
    const ny=p[4]*cx-nz0*sx,nz=p[4]*sx+nz0*cx;
    const light=.3+.7*Math.abs(-nx*.28+ny*.55+nz*.78);
    depth[index]=z;colors[index]=p[6];shades[index]=Math.min(10,Math.floor(light*10));
  }
  for(let c=0;c<palette.length;c++)for(let s=0;s<=10;s++){
    const brightness=.37+s*.063;
    ctx.fillStyle=`rgb(${palette[c].map(v=>Math.round(v*brightness)).join(',')})`;
    for(let index=0;index<depth.length;index++){
      if(depth[index]===-Infinity||colors[index]!==c||shades[index]!==s)continue;
      ctx.fillText(chars[s],(index%columns+.5)*cellWidth,(Math.floor(index/columns)+.5)*cellHeight);
    }
  }
}
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{
  if(!dragging)return;
  yaw+=(e.clientX-lastX)*.009;pitch=Math.max(-.65,Math.min(.6,pitch+(e.clientY-lastY)*.005));
  lastX=e.clientX;lastY=e.clientY;render();
});
function release(){dragging=false;}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
canvas.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;
  e.preventDefault();
  if(e.key===' ') paused=!paused;
  if(e.key==='ArrowLeft')yaw-=.15;if(e.key==='ArrowRight')yaw+=.15;
  if(e.key==='ArrowUp')pitch=Math.max(-.65,pitch-.1);if(e.key==='ArrowDown')pitch=Math.min(.6,pitch+.1);
  render();
});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;});
reducedMotion.addEventListener('change',e=>{paused=e.matches;});
new ResizeObserver(resize).observe(canvas);
function animate(time){
  const delta=Math.min((time-lastTime)/1000,.05);
  if(time-lastTime>=33){lastTime=time;if(visible&&!paused&&!dragging){yaw+=delta*.26;render();}}
  requestAnimationFrame(animate);
}
resize();requestAnimationFrame(animate);
