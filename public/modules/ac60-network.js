// Shared by the AC60 model and the passive workshop fixtures. Ideal conductors
// are collapsed first, then each connected resistive island is solved separately.
export function networkBuilder(nodes){
  const group=new Map(nodes.map(n=>[n,n])), resistors=[];
  function root(id){
    if(!group.has(id))throw Error('Nœud absent du réseau : '+id);
    while(group.get(id)!==id)id=group.get(id);
    return id;
  }
  const join=(a,b)=>{group.set(root(a),root(b));};
  function resistor(a,b,r,electronic=false){
    if(r===0)join(a,b);
    else if(r>0&&Number.isFinite(r))resistors.push([a,b,r,electronic]);
  }

  function finish(){
    const total=solveNetwork(nodes,root,resistors);
    // DC equivalents used to estimate operating potentials are not ohmmeter
    // values. Compare with the passive circuit only when it is actually probed.
    let passive;
    function ohms(a,b){
      const value=total.resistance(a,b);
      if(!value||!Number.isFinite(value)||!resistors.some(r=>r[3]))return value;
      passive??=solveNetwork(nodes,root,resistors.filter(r=>!r[3]));
      const supported=passive.resistance(a,b);
      return Math.abs(value-supported)<1e-6?value:NaN;
    }
    return {...total,root,ohms};
  }
  return {join,resistor,finish};
}

function solveNetwork(nodes,root,resistors){
  const graph=new Map([...new Set(nodes.map(root))].map(n=>[n,new Map()]));
  for (const [a,b,r] of resistors) {
    const x=root(a),y=root(b);
    if(x===y) continue;
    for (const [i,j] of [[x,y],[y,x]]) graph.get(i).set(j,(graph.get(i).get(j)||0)+1/r);
  }
  function component(node) {
    const set=new Set([node]);
    for (const n of set) for(const to of graph.get(n).keys()) set.add(to);
    return [...set];
  }
  // Nodal analysis on one resistive island. Boundary values describe
  // real/imaginary AC components, or the one-volt ohmmeter test source.
  function solve(island,boundary) {
    const unknown=island.filter(n=>!boundary.has(n)), indices=new Map(unknown.map((n,i)=>[n,i]));
    const width=unknown.length;
    const matrix=unknown.map(n=>{
      const row=Array(width+1).fill(0);
      for(const [to,g] of graph.get(n)) {
        row[indices.get(n)]+=g;
        if (boundary.has(to)) row[width]+=g*boundary.get(to);
        else row[indices.get(to)]-=g;
      }
      return row;
    });
    for(let i=0;i<width;i++) {
      const pivot=matrix[i][i];
      for(let j=i;j<=width;j++) matrix[i][j]/=pivot;
      for(let k=0;k<width;k++) if(k!==i && matrix[k][i]) {
        const factor=matrix[k][i];
        for(let j=i;j<=width;j++) matrix[k][j]-=factor*matrix[i][j];
      }
    }
    const solved=new Map(boundary);
    unknown.forEach((n,i)=>solved.set(n,matrix[i][width]));
    return solved;
  }
  function resistance(a,b) {
    if(a===b) return 0;
    const island=component(a);
    if(!island.includes(b)) return Infinity;
    const v=solve(island,new Map([[a,1],[b,0]]));
    let current=0;
    for(const [to,g] of graph.get(a)) current+=(1-v.get(to))*g;
    return current>1e-12?1/current:Infinity;
  }
  return {graph,component,solve,resistance};
}
