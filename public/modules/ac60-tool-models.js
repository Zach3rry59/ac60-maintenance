// The same physical shapes are used on the trolley, in a grip and on the machine.
const steel='d0dbe1',edge='6c838c',black='18232b',rubber='283846',gold='efa427';
export function rounded(g,x,y,z,w,h,d,r,color){
  r=Math.min(w*.49,h*.49,r);
  const pts=[];
  for(const [a,b,start] of [[1,1,0],[-1,1,90],[-1,-1,180],[1,-1,270]]){
    for(let i=0;i<4;i++){
      const angle=(start+30*i)*Math.PI/180;
      pts.push([x+(w/2-r)*a+r*Math.cos(angle),y+(h/2-r)*b+r*Math.sin(angle)]);
    }
  }
  const front=pts.map(p=>[...p,z+d/2]),back=pts.map(p=>[...p,z-d/2]);
  g.face(front,color);g.face([...back].reverse(),color);
  for(let i=0;i<pts.length;i++){
    const j=(i+1)%pts.length;g.face([back[i],back[j],front[j],front[i]],color);
  }
}
export function lockModel(g,x=0,y=0,z=0,s=1,flat=false){
  const pt=(a,b,c)=>[x+a*s,y+(flat?c:b)*s,z+(flat?-b:c)*s];
  const box=(a,b,c,w,h,d,color)=>g.box(...pt(a,b,c),w*s,(flat?d:h)*s,(flat?h:d)*s,color);
  if(flat)box(0,0,0,.088,.096,.043,'da3429');
  else rounded(g,x,y,z,.088*s,.096*s,.043*s,.008*s,'d23226');
  for(const sign of [-1,1]){
    const a=sign*.025;
    g.cyl(pt(a,.043,0),pt(a,.054,0),.012*s,'4d3937',12);
    g.cyl(pt(a,.054,0),pt(a,.095,0),.007*s,steel,12,.8);
    box(sign*.041,0,0,.009,.079,.047,'a82223');
    for(let j=0;j<7;j++)box(sign*.041,.031-j*.01,0,.011,.003,.049,'f44d35');
  }
  let prev=pt(.025,.095,0);
  for(let i=1;i<=12;i++){
    const a=i*Math.PI/12,next=pt(.025*Math.cos(a),.095+.025*Math.sin(a),0);
    g.cyl(prev,next,.0073*s,steel,10,.88);prev=next;
  }
  box(0,.002,.023,.064,.071,.003,'f7e9c8');
  box(0,.025,.025,.055,.016,.002,'b72026');
  for(const i of [-1,0,1])box(i*.013,.025,.027,.008,.003,.002,'ffeacf');
  for(const i of [0,1,2])box(-.004,-.009-i*.007,.025,.039-i*.007,.002,.002,edge);
  box(0,.008,.026,.004,.012,.003,black);
  box(0,-.001,.026,.004,.003,.003,black);
  g.cyl(pt(0,-.047,0),pt(0,-.052,0),.013*s,'c2954c',14);
  box(0,-.053,0,.005,.002,.014,black);
}
export function testUnit(g,x,y,z){
  rounded(g,x,y,z,.25,.13,.048,.016,black);
  rounded(g,x,y,z+.024,.232,.119,.018,.012,gold);
  rounded(g,x,y,z+.036,.20,.094,.014,.009,rubber);
  for(const i of [-1,1]){
    const a=x+i*.055;
    for(const [k,r,c] of [[.043,.032,steel],[.047,.027,i<0?black:'ba3126'],[.052,.018,'111920'],[.053,.009,'c88831']])
      g.cyl([a,y,z+k-.006],[a,y,z+k],r,c,16);
    for(const j of [-1,1])g.cyl([x+.11*i,y+.046*j,z+.031],[x+.11*i,y+.046*j,z+.035],.005,steel,6);
  }
  for(const i of [-1,0,1])g.box(x,y+i*.017,z+.044,.013,.008,.004,i===1?'80ce83':'506573');
}
export function testProbe(g,main,red=false){
  const body=main?gold:red?'c7342b':rubber;
  const along=(lo,hi,r,c,sides=12)=>g.cyl([0,lo,0],[0,hi,0],r,c,sides);
  along(-.086,.075,.019,black,16);
  along(-.079,.03,.021,body,16);
  for(let i=0;i<10;i++)along(-.075+i*.009,-.071+i*.009,.022,rubber);
  if(main){
    rounded(g,0,.046,0,.061,.14,.037,.014,gold);
    rounded(g,0,.056,.02,.051,.114,.008,.009,black);
    g.box(0,.089,.025,.041,.028,.004,'a1bba6');
    // Idle display. Do not indicate a reading before both probes make contact.
    for(const a of [-.01,0,.01])g.box(a,.089,.028,.007,.002,.001,black);
    for(let i=0;i<6;i++){
      g.box(-.012,.063-.008*i,.025,.012,.004,.003,i===0?'587760':'973932');
      g.box(.006,.063-.008*i,.025,.014,.0016,.003,'baccca');
    }
    g.cyl([0,.005,.019],[0,.005,.028],.009,'dc3931',12);
    for(const i of [-1,1])g.box(.029*i,.062,0,.006,.063,.041,'c98019');
  }else{
    along(.03,.113,.015,body);
    for(const i of [0,1,2])along(.075+i*.01,.078+i*.01,.016,'556473');
  }
  along(.111,.119,.032,black,20);along(.119,.124,.028,body);
  along(.124,.165,.010,main||red?'c7342b':black);
  along(.165,.173,.007,body);along(.173,.193,.0035,steel);
  along(-.105,-.082,.011,black);
  for(let i=0;i<5;i++)along(-.105+i*.004,-.103+i*.004,.012,rubber);
}
export function driverModel(g){
  for(const [a,b,r,c] of [[-.058,.07,.021,'ab2c23'],[-.05,.05,.024,'e04c2d'],[.05,.064,.029,gold],[.066,.194,.008,'e84426'],[.194,.211,.005,steel]])
    g.cyl([0,a,0],[0,b,0],r,c,14);
  for(let i=0;i<8;i++){
    const x=Math.sin(i*Math.PI/4)*.022,z=Math.cos(i*Math.PI/4)*.022;
    g.rod([x,-.042,z],[x,.038,z],.005,gold);
  }
  g.box(0,.215,0,.012,.01,.003,edge);
}
export function pliersModel(g){
  for(const d of [-1,1]){
    g.cyl([.029*d,-.068,0],[.022*d,.047,0],.014,'cf3628',12);
    g.cyl([.022*d,.041,0],[.022*d,.055,0],.021,gold,12);
    g.rod([.022*d,.052,0],[0,.091,0],.012,edge);
    g.rod([.011*d,.089,0],[.006*d,.149,0],.007,steel);
    for(let i=0;i<6;i++)g.box(.006*d,.141-i*.005,0,.009,.002,.014,edge);
  }
  g.cyl([0,.086,-.013],[0,.086,.013],.023,steel,16);
  g.cyl([0,.086,.013],[0,.086,.017],.009,edge,8);
}
export function fuseModel(g){
  g.cyl([0,-.061,0],[0,.061,0],.016,'edebda',20);
  for(const i of [-1,1]){
    g.cyl([0,i*.038,0],[0,i*.062,0],.017,steel,20,.75);
    for(const n of [.041,.059])g.cyl([0,i*n,0],[0,i*(n+.002),0],.0174,edge,16);
  }
  for(let i=0;i<5;i++)g.box(0,.019-i*.006,.016,.014,.002,.001,'336747');
}

export function meterModel(g){
  rounded(g,0,0,0,.102,.185,.049,.012,'eba32d');
  rounded(g,0,0,.024,.088,.168,.009,.009,rubber);
  g.box(0,.049,.029,.078,.037,.005,'bdd2ac');
  for(const d of [-1,1]){
    for(let i=0;i<8;i++)g.box(.051*d,.04-i*.012,0,.003,.006,.035,'b76510');
    g.cyl([d*.023,-.067,.029],[d*.023,-.067,.034],.011,d>0?black:'be3027',12);
    g.cyl([d*.023,-.067,.034],[d*.023,-.067,.036],.006,'14181e',12);
    for(const y of [-.077,.077])g.cyl([d*.035,y,.028],[d*.035,y,.031],.003,steel,6);
  }
  g.cyl([0,-.013,.029],[0,-.013,.035],.024,black,20);
  for(let i=-5;i<=5;i++){
    const a=i*.39;
    g.box(.031*Math.sin(a),.031*Math.cos(a)-.013,.03,.0025,.004,.002,i===0?'ffbc25':'ebe1cd');
  }
}
