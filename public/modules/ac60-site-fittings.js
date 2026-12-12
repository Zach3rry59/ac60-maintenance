import {bookLabel,restraintAt} from './ac60-site-assets.js';

// External fittings, wholly outside the cabinet. No energy line is a pick
// target. The AC60/KE50 has a motorised lift and pneumatic dogs (ERM
// D0007E2, pp. 1–2). The routing, fixtures and RM shape are illustrative.
export const siteTargets={
  pocket:[-1.48,1.886,.999,'Pochette extérieure · prendre ou ranger le dossier'],
  rack:[-1.19,.982,1.118,'Râtelier · prendre ou ranger la retenue'],
  brick:[.61,.451,1.036,'Brique · prendre ou reposer'],
  load:[-.75,.97,1.125,'Support · poser ou retirer la retenue']
};
export function siteSigns(signs,b,id){
  function label(x,y,z,w,h,text,bg,fg,visibleGroup){
    signs.push({p:[b.x+x,y,b.z+z],width:w,height:h,text,bg,fg,visibleGroup});
  }
  label(-1.48,1.783,1.006,.309,.056,'DOSSIER  /  '+String(id).padStart(2,'0'),'#155567','#fff9ed');
  label(-1.475,1.961,.994,.265,.068,bookLabel(id),'#ffedcd','#303d4e','paper'+id);
  label(-1.19,.846,1.088,.36,.065,'RÂTELIER  /  RM-'+String(id).padStart(2,'0'),'#354552','#ffe4a0');
  label(-.75,1.095,1.062,.269,.059,'RETENUE','#ffc02f','#27394b');
  label(-2.127,2.127,.596,.449,.102,'400 V  •  3P + N','#273646','#ffe29c');
  label(.52,1.841,1.022,.378,.091,'AIR   /   6 bar','#206396','#f3fbff');
}
function restraint(g,x,y,z){
  g.box(x,y,z,.328,.126,.101,'ecae1c');
  for(const d of [-1,1]){
    const a=x+d*.119;
    g.box(a,y,z+.055,.07,.111,.011,'facc38');
    for(const dy of [-.038,.038])g.rod([a,y+dy,z+.048],[a,y+dy,z+.088],.011,'85929c');
    g.rod([a,y-.04,z+.088],[a,y+.04,z+.088],.014,'24344a');
    g.rod([x+d*.039-.022,y-.05,z+.053],[x+d*.039+.022,y+.05,z+.053],.014,'394049');
  }
}
function feeds(g){
  const cable='273242',tube='2079b7';
  function line(color,r,...points){
    for(let i=1;i<points.length;i++)g.rod(points[i-1],points[i],r,color);
  }
  // Individually labelled ceiling drops, mechanically attached at both
  // ends. The workshop roof is the upstream boundary of the model.
  for(const [x,z,r,col,h] of [[-2.127,.46,.046,cable,1.922],[.363,.923,.035,tube,1.841]]){
    g.box(x,5.336,z,.33,.14,.32,'50636c');
    line(col,r,[x,5.35,z],[x,h,z]);
    for(const y of [5.24,4.14,3.04,h+.05])g.cyl([x,y-.036,z],[x,y+.036,z],r+.013,'a9b5b4',10);
  }
  g.box(-2.127,2.127,.46,.474,.134,.263,'4c5b62');
  g.box(.52,1.841,.923,.407,.115,.188,'4c5b62');
  g.box(.28,2.94,.877,.212,.04,.05,'7a898c');
  line(tube,.024,[.363,1.841,.923],[.363,1.13,.923],[.363,1.13,1.03],[.393,1.13,1.03]);
  line(tube,.019,[.71,1.13,1.03],[.77,1.13,1.03],[.77,1.38,1.03]);
  line(tube,.019,[.77,1.13,1.03],[.78,1.13,.922],[.78,.464,.922],[-1.617,.464,.922],[-1.617,.71,.96],[-1.51,.71,.96]);
  for(const z of [-.64,.64]){
    line(tube,.013,[-.6,.718,.886],[-.6,.718,z],[-.6,.588,z],[-1.34,.588,z],[-1.34,1.67,z]);
    line(tube,.013,[-.6,.588,z],[-.23,.588,z],[-.23,1.67,z]);
  }
  // Distinct conduit beneath the conveyor and a branch to the lift drive.
  g.box(-.922,.379,.891,2.286,.084,.093,'65727b');
  line(cable,.021,[-2.063,.506,.589],[-2.063,.379,.589],[-2.063,.379,.891],[.2,.379,.891],[.2,.88,.90]);
  line(cable,.021,[-1.755,.379,.891],[-1.755,.379,-.577],[-.27,.379,-.577],[-.27,.64,-.577]);
  for(const x of [-1.76,.2])g.box(x,.45,.90,.048,.125,.116,'95a4aa');
}
export function siteFittings(g){
  g.group('kitSite');
  feeds(g);
  // Document pocket on the outside of the frame, above S7.
  g.box(-1.48,1.864,.916,.364,.326,.04,'354655');
  g.box(-1.48,1.773,.997,.357,.132,.013,'1d6272');
  g.box(-1.48,1.707,.956,.357,.025,.096,'253c48');
  for(const x of [-1.654,-1.306])g.box(x,1.824,.954,.022,.251,.093,'70878c');
  for(const y of [1.73,1.976])g.box(-1.711,y,.893,.153,.032,.069,'778990');
  g.box(-1.19,.956,.973,.368,.277,.112,'47606d');
  g.box(-1.19,.887,1.038,.377,.035,.167,'7b8d92');
  g.box(-1.19,.844,1.06,.371,.086,.05,'465766');
  g.box(-.75,.978,.975,.371,.256,.153,'606e76');
  g.box(-.75,1.095,1.035,.312,.071,.047,'f1b930');
  for(const x of [-.88,-.62])g.box(x,.968,1.052,.051,.098,.019,'202d37');
  g.box(.61,.389,.952,.343,.023,.255,'71838c');
  g.group('kitBrick');g.box(.61,.45,.989,.234,.099,.122,'be6643');
  for(const x of [.544,.61,.676])g.box(x,.5,.989,.04,.003,.065,'7d3929');
  g.group('kitPaper');g.box(-1.48,1.881,.965,.302,.325,.043,'eee7cf');
  g.box(-1.48,1.881,.99,.302,.326,.006,'f0be4e');
  g.box(-1.622,1.881,.992,.021,.329,.011,'ac4932');
  g.group('kitSpare');restraint(g,-1.19,.98,1.076);
  g.group('kitChock');restraint(g,-.75,.97,1.105);
}
export function syncSite(g,inv,m){
  g.kitSite.visible=true;
  g.kitPaper.visible=inv.mounted(m,'pocket')?.kind==='book';
  g.kitBrick.visible=inv.mounted(m,'brick')?.kind==='brick';
  g.kitSpare.visible=!!restraintAt(inv,m.id,'rack');
  g.kitChock.fitted=!!restraintAt(inv,m.id);
}
