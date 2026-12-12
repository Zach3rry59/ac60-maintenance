// Accessoires du prêt. Même géométrie dans la mousse du coffret et dans le gant.
import {rounded} from './ac60-tool-models.js';

function loop(g,x,y,w,h,z,r,c,turn=0){
  let last;
  for(let i=0;i<=16;i++){
    const t=i*Math.PI/8,dx=w*Math.cos(t);
    const p=[x+dx*Math.cos(turn),y+h*Math.sin(t),z+dx*Math.sin(turn)];
    if(last)g.rod(last,p,r,c);
    last=p;
  }
}
export function cone(g){
  rounded(g,0,.005,0,.147,.019,.119,.006,'243844');
  g.cyl([0,.012,0],[0,.019,0],.067,'e45717',20);
  for(const [a,b,color] of [[0,.22,'fc681c'],[.22,.39,'fff3d4'],[.39,.62,'fc681c'],[.62,.81,'fff3d4'],[.81,1,'fc681c']]){
    const p=(u,t)=>[(.06-.044*u)*Math.cos(t),.019+.149*u,(.06-.044*u)*Math.sin(t)];
    for(let i=0;i<16;i++){
      const lo=i*Math.PI/8,hi=(i+1)*Math.PI/8;
      g.face([p(a,lo),p(b,lo),p(b,hi),p(a,hi)],color);
    }
  }
  g.cyl([0,.168,0],[0,.172,0],.018,'b6440d',16);
  g.cyl([0,.17,0],[0,.173,0],.009,'311e14',16);
}
export function chain(g){
  for(let i=-1;i<5;i++){
    const odd=i%2!==0;
    loop(g,Math.sin(i*.94)*.014,.149-i*.046,.022,.035,0,.006,odd?'f5cc47':'3c5664',odd?.81:-.23);
  }
}
export function tag(g,warning=false){
  const w=warning?.19:.084,h=warning?.126:.134;
  const color=warning?'ffc330':'d6392d',ink='1e2934';
  rounded(g,0,.075,0,w,h,.014,.006,color);
  rounded(g,0,.075,.008,w-.008,h-.008,.003,.004,warning?ink:'fff5dc');
  rounded(g,0,.075,.011,w-.014,h-.014,.002,.003,color);
  if(warning){
    for(let i=-3;i<=3;i++)for(const y of [.029,.12]){
      const x=i*.023;
      g.face([[x-.01,y-.007,.013],[x+.002,y-.007,.013],[x+.01,y+.007,.013],[x-.002,y+.007,.013]],ink);
    }
    g.face([[-.036,.045,.013],[.036,.045,.013],[0,.108,.013]],ink);
    g.box(0,.079,.014,.007,.023,.002,color);g.box(0,.059,.014,.007,.007,.002,color);
  }else{
    loop(g,0,.168,.029,.045,0,.002,'34353a');
    g.cyl([0,.124,.012],[0,.124,.016],.009,'e1c172',10);
    g.cyl([0,.124,.016],[0,.124,.017],.005,'152330',10);
    for(const i of [-1,1])g.rod([-.018,.088+i*.018,.015],[.018,.088-i*.018,.015],.004,'fff9da');
    g.box(0,.04,.013,.062,.023,.002,'fff5dc');
    g.box(-.005,.041,.015,.04,.003,.001,'182431');
  }
}
export function keyRing(g){
  loop(g,-.013,.028,.043,.027,.008,.003,'b6c8ca');
  g.cyl([-.036,.034,-.01],[-.036,.034,.002],.022,'96b5c3',12);
  g.cyl([-.036,.034,.002],[-.036,.034,.004],.014,'cfe6eb',12);
  g.box(-.036,.079,0,.015,.072,.008,'c0d5da');
  for(const i of [1,2,4])g.box(-.046,.12-i*.007,0,.007,.005,.008,'8cabb3');
}
export function label(g,air){
  const c=air?'0787bd':'cf3b28',white='fffadf';
  g.box(0,.084,.026,.057,.024,.002,c);
  if(air){
    for(let i=-1;i<2;i++)g.rod([-.014,.084+i*.006,.028],[.011-i*.003,.084+i*.006,.028],.0015,white);
  }else{
    g.face([[.002,.086,.028],[.007,.094,.028],[.001,.094,.028],[-.005,.083,.028]],white);
    g.face([[-.005,.083,.028],[-.001,.083,.028],[-.004,.074,.028],[.005,.086,.028]],white);
  }
}
export function dial(g){
  rounded(g,0,.001,.038,.015,.045,.009,.005,'4d606d');
  g.box(0,.013,.043,.005,.014,.003,'ffca49');
}
export function plugs(g){
  for(const side of [-1,1]){
    const color=side===1?'1b252e':'cb392b';
    g.cyl([side*.023,-.067,.035],[side*.023,-.067,.053],.007,color,10);
    let p=[side*.023,-.067,.053];
    for(let k=1;k<=12;k++){
      const t=k*Math.PI/12;
      const next=[side*(.047-.024*Math.cos(t)),-.067-.091*Math.sin(t),.027+.026*Math.cos(t)];
      g.rod(p,next,.0028,color);
      p=next;
    }
  }
  for(const x of [-.018,0,.018])g.box(x,.049,.032,.011,.002,.001,'365247');
}
