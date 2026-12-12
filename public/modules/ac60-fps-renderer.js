const WHITE=[1,1,1];
// Perspective renderer for the walkable workshop. Dimensions and reference
// points come from the same model used on the electrical workbench.
import {makeModel,applyAc60Pose} from './ac60-machine.js';
import {cabinetParts} from './ac60-inspect.js';

const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const ORIGIN=[0,0,0],NEAR=.055,FAR=44;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(n=>n/d);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const SUN=normalize([-.50,.90,-.46]);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));

export function fpsProjection(pose,w,h){
  const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),p=Math.cos(pose.pitch),t=Math.sin(pose.pitch);
  const eye=[pose.x,pose.y,pose.z],forward=[s*p,t,-c*p],right=[c,0,s],up=[-s*t,p,c*t];
  // Keep the walking view comfortable on tall phones as well as wide screens.
  const fy=1/Math.tan((w<h?75:65)*Math.PI/360),fx=fy*h/w;
  const rz=(FAR+NEAR)/(FAR-NEAR),tz=-2*FAR*NEAR/(FAR-NEAR);
  const matrix=new Float32Array(16);
  for(let i=0;i<3;i++){
    matrix[i*4]=right[i]*fx;matrix[i*4+1]=up[i]*fy;
    matrix[i*4+2]=forward[i]*rz;matrix[i*4+3]=forward[i];
  }
  matrix[12]=-dot(eye,right)*fx;matrix[13]=-dot(eye,up)*fy;
  matrix[14]=tz-dot(eye,forward)*rz;matrix[15]=-dot(eye,forward);
  function local(v){
    const x=v[0]-eye[0],y=v[1]-eye[1],z=v[2]-eye[2];
    return [x*right[0]+y*right[1]+z*right[2],x*up[0]+y*up[1]+z*up[2],x*forward[0]+y*forward[1]+z*forward[2]];
  }
  function project(v){
    const [x,y,depth]=local(v);
    if(depth<NEAR)return {x:-1,y:-1,depth,visible:false};
    const u=x*fx/depth,vv=y*fy/depth;
    return {x:(1+u)*w/2,y:(1-vv)*h/2,depth,visible:depth<FAR&&Math.abs(u)<1&&Math.abs(vv)<1};
  }
  return {matrix,eye,forward,right,up,w,h,local,fx,fy,project};
}

function lightSpace(rowZ=0){
  const x=normalize(cross([0,1,0],SUN)),y=cross(SUN,x),center=[0,.8,rowZ];
  const m=new Float32Array(16);
  for(let i=0;i<3;i++){m[i*4]=x[i]/8;m[i*4+1]=y[i]/6;m[i*4+2]=-SUN[i]/8;}
  m[12]=-dot(center,x)/8;m[13]=-dot(center,y)/6;m[14]=dot(center,SUN)/8;m[15]=1;
  return m;
}

function board(sign){
  const kind=sign.kind||'',p=sign.p||sign.center;
  const normal=sign.normal||[Math.sin(sign.yaw||0),0,Math.cos(sign.yaw||0)];
  const right=normalize(cross([0,1,0],normal)),up=normalize(cross(normal,right));
  const width=sign.width,height=sign.height;
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,y])=>
    p.map((v,i)=>v+normal[i]*.002+right[i]*x*width/2+up[i]*y*height/2));
  const view=document.createElement('canvas');
  view.width=512;view.height=clamp(2**Math.round(Math.log2(512*height/width)),32,512);
  const a=view.getContext('2d'),w=view.width,h=view.height;
  const bg=sign.bg??(/hazard|warning/.test(kind)?'#efb945':/plate|device|machine/.test(kind)?'#226666':'#f2e7cb');
  const fg=sign.fg??(/plate|device|machine/.test(kind)?'#fff5da':'#234a49');
  a.fillStyle=bg;a.fillRect(0,0,w,h);
  const txt=String(sign.text??''),lines=txt.split('\n'),sub=sign.sub;
  const inset=Math.min(w*.05,h*.14),available=w-inset*2;
  const row=(h-2*inset)/(lines.length+(sub ? .56 : 0));
  function put(line,y,cap,weight){
    let size=Math.max(9,Math.floor(cap));a.font=weight+' '+size+'px Arial, sans-serif';
    const measured=a.measureText(line).width;
    if(measured>available){size=Math.max(5,Math.floor(size*available/measured));a.font=weight+' '+size+'px Arial, sans-serif';}
    a.fillStyle=fg;a.textAlign='center';a.textBaseline='middle';a.fillText(line,w/2,y);
  }
  lines.forEach((l,i)=>put(l,inset+row*(i+.54),row*.87,'bold'));
  if(sub)put(sub,inset+row*(lines.length+.30),row*.38,'500');
  sign.paint?.(a,w,h);
  return {view,corners,p,normal,group:sign.visibleGroup,visible:true};
}

function program(gl,vert,frag,locations){
  const p=gl.createProgram(),shaders=[];
  try{
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    // The position stream is also bound to location zero in the depth pass.
    gl.bindAttribLocation(p,0,'aPosition');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  }catch(e){gl.deleteProgram(p);throw e;}finally{shaders.forEach(s=>gl.deleteShader(s));}
  return {p,...Object.fromEntries(locations.map(k=>[k,k.startsWith('a')?gl.getAttribLocation(p,k):gl.getUniformLocation(p,k)]))};
}

const geometryVertex=`
attribute vec3 aPosition,aNormal,aColor;
attribute float aSheen;
uniform mat4 uCamera,uModel,uLight;
uniform vec3 uShift;
varying vec3 vN,vColor,vWorld,vShadow;
varying float vSheen;
void main(){
 vec3 world=(uModel*vec4(aPosition,1.)).xyz+uShift;
 mat3 rot=mat3(uModel);
 // Cofactor matrix gives inverse-transpose up to a common scale.
 vN=normalize(mat3(cross(rot[1],rot[2]),cross(rot[2],rot[0]),cross(rot[0],rot[1]))*aNormal);
 vColor=aColor;vSheen=aSheen;vWorld=world;vShadow=(uLight*vec4(world,1.)).xyz*.5+.5;
 gl_Position=uCamera*vec4(world,1.);
}`;
const geometryFragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN,vColor,vWorld,vShadow;
varying float vSheen;
uniform vec3 uEye,uSun,uTint;
uniform float uGlow,uHasShadow,uBays;
uniform sampler2D uMap;
uniform vec4 uWindows[3],uWindowFrames[3];
float shadowAt(vec2 offset,float bias){
 vec2 packedZ=texture2D(uMap,vShadow.xy+offset).rg;
 return step(vShadow.z-bias,dot(packedZ,vec2(1.,1./255.)));
}
float daylight(vec4 opening,vec4 frame){
 if(opening.w<.01)return 0.;
 vec3 normal=vec3(frame.z,0.,frame.w);
 float denom=dot(uSun,normal);
 if(denom>-.01)return 0.;
 float distanceToWindow=dot(opening.xyz-vWorld,normal)/denom;
 if(distanceToWindow<0.)return 0.;
 vec3 hit=vWorld+distanceToWindow*uSun-opening.xyz;
 vec2 local=vec2(dot(hit,vec3(normal.z,0.,-normal.x)),hit.y);
 float edge=min(opening.w-abs(local.x),frame.x-abs(local.y));
 float pane=fract((local.x/opening.w*.5+.5)*frame.y);
 float mullion=min(pane,1.-pane)*2.*opening.w/frame.y;
 return smoothstep(-.09,.09,edge)*mix(.4,1.,smoothstep(.0,.085,mullion))*
        mix(.55,1.,smoothstep(.009,.08,abs(local.y+frame.x*.45)));
}
void main(){
 vec3 n=normalize(vN),eye=normalize(uEye-vWorld);
 float diffuse=max(0.,dot(n,uSun)),hemi=n.y*.5+.5;
 float lit=1.;
 if(uHasShadow>.5 && vShadow.x>.002 && vShadow.y>.002 && vShadow.x<.998 && vShadow.y<.998){
   float bias=.0018+.0022*(1.-diffuse);
   vec2 px=vec2(.00085);
   lit=.25*(shadowAt(px,bias)+shadowAt(-px,bias)+shadowAt(vec2(-px.x,px.y),bias)+shadowAt(vec2(px.x,-px.y),bias));
 }
 // Cool sky fill, warm key, hard-edged shadow bands and painted rim.
 vec3 fill=mix(vec3(.43,.39,.45),vec3(.85,.95,1.10),hemi);
 float bounce=max(0.,dot(n,normalize(vec3(.56,.36,.77))));
 float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
 float edge=fresnel*smoothstep(-.4,.74,dot(n,uSun));
 float glossy=pow(max(0.,dot(n,normalize(uSun+eye))),24.)*vSheen;
 vec3 tint=vColor*uTint;
 vec3 col=tint*(fill+vec3(.25,.19,.13)*bounce+uGlow);
 col+=vec3(1.,.79,.49)*(diffuse*tint*(.12+.40*lit)+lit*(.7*glossy+.31*edge));
 col*=mix(.82,1.,lit);
 col+=bounce*vec3(.09,.064,.03)*tint;
 if(n.y>.4 && diffuse>.2){
   float sun=0.;
   for(int i=0;i<3;i++)sun=max(sun,daylight(uWindows[i],uWindowFrames[i]));
   col+=sun*lit*(.16*tint+.075)*vec3(1.,.81,.44);
 }
 if(vWorld.y<.04 && n.y>.55){
   vec2 local=vWorld.xz;
   if(uBays>.5){
     float row=clamp(floor(.5-vWorld.z/5.5),0.,floor((uBays-1.)*.5));
     float side=vWorld.x>0.&&uBays>=row*2.+2.?4.:-4.;
     local-=vec2(side,-row*5.5);
     // Sunlit roof lights broken up by the cross beams.
     vec2 cell=abs(fract(vec2((vWorld.x+vWorld.z*.52)/3.2,(vWorld.z-vWorld.x*.18)/5.5))-.5);
     float patch=(1.-smoothstep(.418,.48,cell.x))*(1.-smoothstep(.19,.28,cell.y));
     col+=vec3(.15,.102,.045)*patch*lit;
     col*=1.-.23*smoothstep(7.5,8.48,abs(vWorld.x));
   }
   vec2 aa=max(abs(local-vec2(.21,0.))-vec2(2.40,.73),vec2(0.));
   vec2 ab=max(abs(local-vec2(-2.28,.38))-vec2(.42,.30),vec2(0.));
   col*=1.-.42*exp(-min(dot(aa,aa),dot(ab,ab))*4.);
   vec2 grain=fract(floor(vWorld.xz*165.)*vec2(.06711,.005837));
   col+=.023*(fract(52.98*fract(grain.x+grain.y))-.5);
 }
 // Soft shoulder retains the roller highlights under the skylights.
 vec3 bright=max(col-.79,vec3(0.));
 col=min(col,vec3(.79))+.18*bright/(bright+.18);
 col=(col-vec3(.42)) * 1.07 + vec3(.425,.425,.45);
 float haze=smoothstep(4.,25.,distance(vWorld,uEye))*.36;
 gl_FragColor=vec4(mix(clamp(col,0.,1.),vec3(.65,.78,.85),haze),1.);
}`;

function makeGpu(gl,parts,boards){
  const geo=program(gl,geometryVertex,geometryFragment,['aNormal','aColor','aSheen','uCamera','uModel','uLight','uShift','uEye','uSun','uTint','uGlow','uBays','uMap','uHasShadow','uWindows[0]','uWindowFrames[0]']);
  const depth=program(gl,`attribute vec3 aPosition;uniform mat4 uLight,uModel;uniform vec3 uShift;
  void main(){gl_Position=uLight*vec4((uModel*vec4(aPosition,1.)).xyz+uShift,1.);}`,
  `precision highp float;void main(){float v=clamp(gl_FragCoord.z,0.,.99999);vec2 z=fract(v*vec2(1.,255.));gl_FragColor=vec4(z.x-z.y/255.,z.y,0.,1.);}`,
  ['uLight','uModel','uShift']);
  const text=program(gl,`attribute vec3 aPosition;attribute vec2 aUv;uniform mat4 uCamera;varying vec2 vUv;
    void main(){vUv=aUv;gl_Position=uCamera*vec4(aPosition,1.);}`,
    `precision mediump float;uniform sampler2D uImage;varying vec2 vUv;void main(){gl_FragColor=texture2D(uImage,vUv);}`,['aUv','uCamera','uImage']);
  const bays=parts.filter(p=>p.name==='farFrame').length;
  let shadowRow=0,light=lightSpace();
  const mesh=gl.createBuffer(),shadow=gl.createTexture(),fbo=gl.createFramebuffer(),zbuf=gl.createRenderbuffer();
  gl.bindTexture(gl.TEXTURE_2D,shadow);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  function textureSettings(filter){
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    for(const name of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,name,gl.CLAMP_TO_EDGE);
  }
  textureSettings(gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.bindRenderbuffer(gl.RENDERBUFFER,zbuf);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,1024,1024);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,zbuf);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadow,0);
  const shadowReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  function syncGeometry(){
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
    let strideSum=0;
    const streams=new Map();
    for(const part of parts){
      if(!streams.has(part.vertices)){streams.set(part.vertices,strideSum/10);strideSum+=part.vertices.length;}
      part.start=streams.get(part.vertices);part.count=part.vertices.length/10;
    }
    gl.bufferData(gl.ARRAY_BUFFER,strideSum*4,gl.STATIC_DRAW);
    for(const [vertices,start] of streams)gl.bufferSubData(gl.ARRAY_BUFFER,start*40,vertices);
  }
  syncGeometry();
  const openingData=new Float32Array(12),openingFrames=new Float32Array(12);
  parts.filter(p=>p.daylight).slice(0,3).forEach(({daylight:d},i)=>{
    openingData.set([...d.center,d.width/2],i*4);openingFrames.set([d.height/2,d.panes,d.normal[0],d.normal[2]],i*4);
  });
  gl.useProgram(geo.p);gl.uniform1f(geo.uBays,bays);gl.uniform4fv(geo['uWindows[0]'],openingData);gl.uniform4fv(geo['uWindowFrames[0]'],openingFrames);
  const signBuffer=gl.createBuffer(),quadData=[];
  const textures=boards.map(b=>{
    for(let i=0;i<4;i++)quadData.push(...b.corners[i],i%2,i<2?1:0);
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b.view);textureSettings(gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t;
  });
  gl.bindBuffer(gl.ARRAY_BUFFER,signBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(quadData),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.activeTexture(gl.TEXTURE0);
  let previousMask=0,shadowTime=-Infinity;
  function format(buffer,attributes,stride){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);let mask=0;
    for(const [idx,size,offset] of attributes){
      mask|=1<<idx;if(!(previousMask&(1<<idx)))gl.enableVertexAttribArray(idx);
      gl.vertexAttribPointer(idx,size,gl.FLOAT,false,stride,offset);
    }
    let remove=previousMask&~mask;
    for(let i=0;remove;i++,remove>>>=1)if(remove&1)gl.disableVertexAttribArray(i);
    previousMask=mask;
  }
  function geometry(p,shadowOnly,viewModel=false){
    for(const part of parts){
      if(!!part.viewModel!==viewModel||!part.visible||!part.count||(shadowOnly&&!part.caster))continue;
      gl.uniformMatrix4fv(p.uModel,false,part.matrix||ID);gl.uniform3fv(p.uShift,part.shift||ORIGIN);
      if(!shadowOnly){gl.uniform1f(p.uGlow,(part.glow||0)+(part.inspectGlow||0));gl.uniform3fv(p.uTint,part.tint||WHITE);}
      gl.drawArrays(gl.TRIANGLES,part.start,part.count);
    }
  }
  function draw(cam,now){
    if(shadowReady&&now-shadowTime>105){
      const row=bays>2?clamp(Math.round((1.85-cam.eye[2])/5.5),0,Math.floor((bays-1)/2)):0;
      if(row!==shadowRow){shadowRow=row;light=lightSpace(-5.5*row);}
      shadowTime=now;gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,1024,1024);
      gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth.p);format(mesh,[[0,3,0]],40);gl.uniformMatrix4fv(depth.uLight,false,light);
      geometry(depth,true);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clearColor(.79,.81,.76,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(geo.p);
    format(mesh,[[0,3,0],[geo.aNormal,3,12],[geo.aColor,3,24],[geo.aSheen,1,36]],40);
    gl.uniformMatrix4fv(geo.uCamera,false,cam.matrix);gl.uniformMatrix4fv(geo.uLight,false,light);
    gl.uniform3fv(geo.uEye,cam.eye);gl.uniform3fv(geo.uSun,SUN);gl.uniform1f(geo.uHasShadow,+shadowReady);
    gl.uniform1i(geo.uMap,0);gl.bindTexture(gl.TEXTURE_2D,shadow);geometry(geo,false);
    gl.useProgram(text.p);format(signBuffer,[[0,3,0],[text.aUv,2,12]],20);
    gl.uniformMatrix4fv(text.uCamera,false,cam.matrix);gl.uniform1i(text.uImage,0);
    boards.forEach((b,i)=>{
      if(!b.visible||dot(b.normal,cam.eye.map((v,k)=>v-b.p[k]))<0)return;
      gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.drawArrays(gl.TRIANGLE_STRIP,i*4,4);
    });
    // Independent camera-space depth avoids slicing a carried tool into a door.
    if(cam.viewMatrix&&parts.some(p=>p.viewModel&&p.visible)){
      gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(geo.p);
      format(mesh,[[0,3,0],[geo.aNormal,3,12],[geo.aColor,3,24],[geo.aSheen,1,36]],40);
      gl.uniformMatrix4fv(geo.uCamera,false,cam.viewMatrix);
      gl.uniform3fv(geo.uEye,ORIGIN);gl.uniform1f(geo.uHasShadow,0);
      gl.bindTexture(gl.TEXTURE_2D,shadow);geometry(geo,false,true);
    }
  }
  function destroy(){
    textures.forEach(t=>gl.deleteTexture(t));gl.deleteTexture(shadow);gl.deleteRenderbuffer(zbuf);gl.deleteFramebuffer(fbo);
    gl.deleteBuffer(mesh);gl.deleteBuffer(signBuffer);[geo,depth,text].forEach(p=>gl.deleteProgram(p.p));
  }
  return {draw,destroy,syncGeometry};
}

function transformed(v,m,shift){
  if(!m)return [v[0]+shift[0],v[1]+shift[1],v[2]+shift[2]];
  return [0,1,2].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2]+m[12+i]+shift[i]);
}

// Clip polygons crossing the eye plane before dividing by depth. This
// keeps a wall or a nearby control from flashing across the software view.
function clipNear(points){
  const clipped=[];
  let a=points.at(-1);
  for(const b of points){
    if((a[2]<NEAR)!==(b[2]<NEAR)){
      const t=(NEAR-a[2])/(b[2]-a[2]);clipped.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),NEAR]);
    }
    if(b[2]>=NEAR)clipped.push(b);
    a=b;
  }
  return clipped;
}

function makeSoftware(canvas,parts,boards){
  const ctx=canvas.getContext('2d',{alpha:false});
  const baseColor=new WeakMap();
  function color(face,n,glow,transformed){
    if(!glow&&!transformed&&baseColor.has(face))return baseColor.get(face);
    const light=Math.max(0,dot(n,SUN)),sky=(n[1]+1)*.5;
    const shade=.61+.22*sky+.29*light+glow;
    const c='rgb('+face.col.map(k=>Math.round(clamp(k*shade,0,1)*255)).join(',')+')';
    if(!glow&&!transformed)baseColor.set(face,c);return c;
  }
  function draw(cam){
    const {w,h,fx,fy}=cam,background=[],drawList=[];
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.fillStyle='#c9d0c5';ctx.fillRect(0,0,w,h);
    const screen=v=>[(1+v[0]*fx/v[2])*w/2,(1-v[1]*fy/v[2])*h/2];
    for(const part of parts){
      if(!part.visible||part.viewModel)continue;
      // The room is convex. Its broad enclosing planes go behind the
      // contents even when a wall runs very close beside the camera.
      const list=part.name==='fpsFloor'||part.name==='fpsWalls'?background:drawList;
      const m=part.matrix,s=part.shift||ORIGIN,glow=(part.glow||0)+(part.inspectGlow||0);
      for(const f of part.faces){
        const n=m?normalize([0,1,2].map(i=>m[i]*f.n[0]+m[i+4]*f.n[1]+m[i+8]*f.n[2])):f.n;
        const v=transformed(f.points[0],m,s);
        if((cam.eye[0]-v[0])*n[0]+(cam.eye[1]-v[1])*n[1]+(cam.eye[2]-v[2])*n[2]<-.001)continue;
        let corners=f.points.map(point=>cam.local(transformed(point,m,s)));
        if(corners.every(p=>p[2]<NEAR)||corners.every(p=>p[2]>FAR))continue;
        if(corners.some(p=>p[2]<NEAR))corners=clipNear(corners);
        if(corners.length<3)continue;
        const xy=corners.map(screen);
        if(xy.every(p=>p[0]<0)||xy.every(p=>p[0]>w)||xy.every(p=>p[1]<0)||xy.every(p=>p[1]>h))continue;
        list.push({xy,z:corners.reduce((sum,p)=>sum+p[2],0)/corners.length,c:color(f,n,glow,!!m)});
      }
    }
    for(const b of boards){
      if(!b.visible||dot(b.normal,cam.eye.map((v,i)=>v-b.p[i]))<=0)continue;
      const pts=b.corners.map(cam.local);if(pts.some(v=>v[2]<NEAR))continue;
      drawList.push({xy:pts.map(screen),z:cam.local(b.p)[2]-.008,board:b});
    }
    const backToFront=(a,b)=>b.z-a.z;
    background.sort(backToFront);drawList.sort(backToFront);
    for(const item of background.concat(drawList)){
      const xy=item.xy;
      if(item.board){
        const [bl,,tl,tr]=xy,im=item.board.view;
        ctx.save();ctx.transform((tr[0]-tl[0])/im.width,(tr[1]-tl[1])/im.width,(bl[0]-tl[0])/im.height,(bl[1]-tl[1])/im.height,tl[0],tl[1]);
        ctx.drawImage(im,0,0);ctx.restore();continue;
      }
      ctx.fillStyle=item.c;ctx.beginPath();ctx.moveTo(...xy[0]);
      for(let j=1;j<xy.length;j++)ctx.lineTo(...xy[j]);
      ctx.closePath();ctx.fill();
    }
  }
  return {draw,destroy(){}};
}

let cachedGeometry;
export function createFpsRenderer(canvas,{buildWorld,assembly,geometryKey,animate,signs=[],populate,quality}={}){
  const reuse=geometryKey&&cachedGeometry?.key===geometryKey;
  const parts=reuse?cachedGeometry.parts.map(p=>({...p})):assembly?makeModel(assembly).parts:makeModel(undefined,buildWorld);
  const byName=Object.fromEntries(parts.map(p=>[p.name,p]));
  // The two cabinets share their immutable meshes. Keep the references
  // identical so syncGeometry uploads the common vertices only once.
  const streams=new WeakMap();
  for(const p of parts){
    if(!reuse){
      const key=p.vertices;
      if(!streams.has(key))streams.set(key,new Float32Array(key));
      p.vertices=streams.get(key);
    }
    p.caster=p.castsShadow!==false&&!/ceiling|walls|roof|floor|architecture/i.test(p.name);
  }
  if(geometryKey&&!reuse)cachedGeometry={key:geometryKey,parts:parts.map(p=>({...p}))};
  if(!assembly){byName.pneumaticLiftOption.visible=false;byName.hydraulicLiftOption.visible=false;}
  const interior=[byName.cabinetCutaway,...cabinetParts.map(d=>byName['cabinet:'+d.id])];
  populate?.(parts,byName);
  const boards=signs.map(board);
  let gl,driver,fallback,cam=null,lastNow=-Infinity,lastSize=[0,0],disposed=false;
  let ratio=Math.min(1.7,window.devicePixelRatio||1),slowFrames=0,previousQuality;
  function startSoftware(){
    if(!fallback){
      fallback=document.createElement('canvas');fallback.className=canvas.className;
      fallback.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
      fallback.setAttribute('aria-hidden','true');canvas.after(fallback);
    }
    fallback.hidden=false;driver=makeSoftware(fallback,parts,boards);
    canvas.dataset.renderer='canvas2d';
  }
  function boot(){
    if(disposed)return;
    try{
      gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
      if(!gl)throw Error('WebGL indisponible');
      driver=makeGpu(gl,parts,boards);if(fallback)fallback.hidden=true;
      canvas.dataset.renderer='webgl';
    }catch{startSoftware();}
  }
  function lost(e){e.preventDefault();driver=null;startSoftware();}
  function restored(){driver?.destroy();boot();}
  canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);boot();
  function draw(pose,state,frame={}){
    if(disposed)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const now=performance.now(),software=canvas.dataset.renderer==='canvas2d';
    cam=fpsProjection(pose,w,h);
    if(software&&now-lastNow<60&&w===lastSize[0]&&h===lastSize[1])return;
    const profile=quality?.()||'auto';
    if(quality&&previousQuality!==profile){
      const density=window.devicePixelRatio||1;
      ratio=Math.min(density,({low:.75,medium:1,high:1.7,auto:1})[profile]||1);
      previousQuality=profile;slowFrames=0;
    }
    if(profile==='auto'&&populate&&!software&&!frame.idle&&Number.isFinite(lastNow)){
      slowFrames=now-lastNow>38?slowFrames+1:0;
      if(slowFrames>=15){ratio=Math.max(.6,ratio*.8);slowFrames=0;}
    }
    lastNow=now;lastSize=[w,h];
    const target=software?fallback:canvas,r=software?1:ratio;
    const bw=Math.max(1,Math.round(w*r)),bh=Math.max(1,Math.round(h*r));
    if(target.width!==bw||target.height!==bh){target.width=bw;target.height=bh;}
    const open=!!frame.cabinetOpen;
    if(!populate&&!assembly){
      applyAc60Pose(byName,state,open);interior.forEach(p=>p.visible=open);
      byName.cabinetShell.visible=!open;
      byName.resetCap.shift=state.heldControls?.includes('reset')?[0,0,-.026]:ORIGIN;
    }
    if(populate)cam.viewMatrix=fpsProjection({x:0,y:0,z:0,pitch:0,yaw:0},w,h).matrix;
    animate?.(byName,frame,pose,state,cam);
    for(const b of boards)b.visible=!b.group||!!byName[b.group]?.visible;
    driver?.draw(cam,now);globalThis.ac60FrameSample?.(canvas,performance.now());
  }
  function destroy(){
    disposed=true;canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
    driver?.destroy();if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();fallback?.remove();
  }
  // A workpiece shares the room's depth buffer, projection and WebGL context.
  function addAssembly(build){
    const added=makeModel(build).parts;
    for(const part of added){
      part.vertices=new Float32Array(part.vertices);
      part.caster=false;
      part.shift=[0,0,0];
      part.visible=false;
      parts.push(part);
    }
    driver?.syncGeometry?.();
    return Object.fromEntries(added.map(part=>[part.name,part]));
  }
  return {draw,destroy,addAssembly,project:v=>cam?.project(v)??{x:-1,y:-1,depth:0,visible:false},get mode(){return canvas.dataset.renderer;}};
}
