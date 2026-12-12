import {leaks,runoff,collecting,capacity} from './hs-shelter-state.js';

// All pieces are modelled in place. The same transform moves the folded edges,
// the four visible staples and the patch of corrugated board.
const center={cover:[-1.8,1.254,7.19],floor:[-1.8,.135,7.42],wall:[-1.8,.777,8.07],roof:[-1.8,1.589,7.35]};
const names={floor:'hsLining',wall:'hsWall',cover:'hsCeiling',roof:'hsNewRoof'};
function matrix(spot,piece){
  const [x,y,z]=center[spot],u=(piece.shift||0)*.51;
  const c=piece.turn?0:1,s=piece.turn?1:0;
  if(spot==='wall')return [c,s*.65,0,0,-s*1.54,c,0,0,0,0,1,0,x+u-c*x+s*1.54*y,y-s*.65*x-c*y,0,1];
  return [c,0,-s,0,0,1,0,0,s,0,c,0,x+u-c*x-s*z,0,z+s*x-c*z,1];
}
function bucketPoint(piece){
  const [x,y,z]=piece.shift===-1?leaks.pillow:piece.shift===1?[-1.077,.324,6.83]:leaks.bed;
  return [x,y,z];
}
export function buildRepairs({group,box,cyl,line,blot,face}){
  group('hsCeiling');
  box(-1.809,1.249,7.168,1.933,.038,1.522,'ba7f46');
  box(-1.808,1.221,6.385,1.93,.115,.043,'d59655');
  for(let i=0;i<34;i++)box(-2.741+i*.056,1.243,6.359,.029,.036,.009,'704328');
  for(const x of [-2.461,-1.62,-1.142]){
    box(x,1.227,7.175,.07,.009,1.491,'93603c');
    box(x,1.208,6.358,.132,.093,.017,'bfad78');
  }
  for(const spot of ['cover','wall','floor']){
    const [x,y,z]=center[spot],front=spot==='wall'?z-.04:spot==='floor'?6.538:6.348;
    for(const side of [-1,1]){
      group('hsClip'+spot+side);
      box(x+side*.844,y,front,.101,.091,.014,'f7c16a');
      box(x+side*.844,y,front-.011,.021,.047,.01,'57392d');
    }
    group('hsSeam'+spot);
    for(let i=-5;i<=5;i++)box(x+i*.126,y,front-.025,.05,.011,.008,'e5e0c3');
  }
  // The bucket taken from Bernard's cupboard is empty space between 14 zinc strips.
  group('hsZinc');
  const rim=(i,y)=>[Math.cos(i*Math.PI/7)*(.113+.172*y),y,Math.sin(i*Math.PI/7)*(.113+.172*y)];
  for(let i=0;i<14;i++){
    const a=rim(i,0),b=rim(i+1,0),c=rim(i+1,.245),d=rim(i,.245);
    face([a,d,c,b],i%2?'9faea7':'bac2b6');face([a,b,c,d],'56655f');
    line(c,d,'d9d5bd',.009);
  }
  cyl([0,0,0],[0,.015,0],.115,'5d726a',14);
  for(const side of [-1,1])line([side*.155,.209,0],[side*.085,.121,-.124],'785c40',.008);
  line([-.085,.121,-.124],[.085,.121,-.124],'653f28',.016);
  group('hsWater');cyl([0,0,0],[0,.008,0],.132,'6398a2',14);
  group('hsLeak');
  cyl([0,0,0],[0,.063,0],.016,'aecce4',7);
  cyl([0,-.013,0],[0,.011,0],.019,'e7f6fc',7);
  group('hsSplash');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    line([.031*Math.cos(a),.019,.031*Math.sin(a)],[.066*Math.cos(a),.045,.066*Math.sin(a)],'add6df',.008);
  }
  group('hsDampPillow');
  blot(-2.318,.455,7.303,.169,.176,'7f7456');
  blot(-2.313,.458,7.304,.113,.11,'5a513f');
  // Local stain follows the quilting instead of floating above the blanket.
  group('hsDampBed');
  function quilt(i,j){
    return [-2.153+i*.21,.341+.076*Math.sin(i*.62)+.037*Math.sin(i*2.15+j*1.41)-(j===0?.146:0),6.674+j*.21];
  }
  for(let i=2;i<4;i++)for(let j=0;j<2;j++){
    const points=[quilt(i,j),quilt(i,j+1),quilt(i+1,j+1),quilt(i+1,j)];
    face(points,(i+j)%2?'243738':'203032');
    line(points[0],points[1],'56736c',.005);
  }
}
export function repairs(p,f){
  const pieces=f.pieces||{},spot=runoff(f),bucket=pieces.drip;
  const wet=f.rain!==false&&spot!=='away',fills=collecting(f);
  const pins=pieces.roof?.pins??(f.tarp||f.corners===2?3:f.corners?1:0);
  p.hsRopeLeft.visible=!!(pins&1);p.hsRopeRight.visible=!!(pins&2);
  p.hsRoof.visible=!f.tarp;
  p.hsWet.visible=wet;
  for(const [key,name] of Object.entries(names)){
    const piece=pieces[key],m=piece?matrix(key,piece):null;
    const panel=p[name];panel.matrix=m;panel.visible=!!(piece||(key==='roof'?pins:f[key]));
    panel.glow=f.workbench&&piece&&piece.id===f.edit ? .18:0;
    if(key==='roof'){
      p.hsRopeLeft.matrix=p.hsRopeRight.matrix=m;
      continue;
    }
    for(const side of [-1,1]){
      const clip=p['hsClip'+key+side];
      clip.visible=!!(piece?.pins&(side<0?1:2));clip.matrix=m;
    }
    const seam=p['hsSeam'+key];
    seam.visible=!!piece?.seam;seam.matrix=m;
  }
  p.hsZinc.visible=!!bucket;
  p.hsWater.visible=!!(bucket&&f.water);
  if(bucket){
    const [x,y,z]=p.hsZinc.shift=bucketPoint(bucket);
    p.hsWater.shift=[x,y+.018+.212*f.water/capacity,z];
  }
  p.hsDampBed.visible=wet&&spot==='bed'&&!fills;
  p.hsDampPillow.visible=wet&&spot==='pillow'&&!fills;
  const [x,y,z]=leaks[spot],bottom=y+(fills?.245:0);
  const time=f.ripple??(f.t||0)%1.374;
  const fall=(time-.79)/.584;
  p.hsLeak.visible=wet&&!f.reduced;
  p.hsSplash.visible=wet&&!f.reduced&&time<.138;
  if(wet){
    p.hsLeak.shift=[x,1.205-(1.192-bottom)*Math.max(0,fall)**2,z];
    p.hsSplash.shift=[x,bottom,z];
  }
}
