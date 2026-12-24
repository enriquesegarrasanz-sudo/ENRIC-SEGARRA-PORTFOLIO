window.figurasES=function(T){
// Enric y Floki. Figuras de taller. Los perfiles se describen en milímetros de maqueta.
const {PI,sin,cos,sqrt,exp,abs,max,min}=Math,tau=2*PI,V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c);
const rand=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
const paraCycles=false
const clay=new Map()
function mat(kind='barro'){
 if(!clay.has(kind)){
  const [roughness,metalness]=({piel:[.61,0],parpado:[.59,0],lagrimal:[.26,0],trufa:[.37,0],boca:[.46,0],canela:[.7,0],plata:[.81,0],cejas:[.81,0],bigote:[.8,0],barba:[.86,0],barro:[.64,0],lino:[.92,0],pelo:[.74,.01],iris:[.235,0],laton:[.3,.74],goma:[.52,0]})[kind]
  let m=new T.MeshStandardMaterial({roughness,metalness,vertexColors:true});m.name=kind;clay.set(kind,m)
 }
 return clay.get(kind)
}
function group(parent,name,p=[0,0,0],rot=[0,0,0]){
 let g=new T.Group();g.name=name;g.position.set(...p);g.rotation.set(...rot);parent?.add(g);return g
}
function surface(p,geo,color,kind='barro'){
 const attr=geo.attributes.position,cols=[]
 for(let i=0;i<attr.count;i++){
  const c=typeof color==='function'?color(attr.getX(i),attr.getY(i),attr.getZ(i),i):C(color)
  cols.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 let o=new T.Mesh(geo,mat(kind));p.add(o);return o
}
function oval(p,c,xyz,r,rot=[0,0,0],kind='barro',n=24){
 n=Math.max(8,Math.ceil(n*.58));let o=surface(p,new T.SphereGeometry(1,n,Math.ceil(n*.66)),c,kind)
 o.position.set(...xyz);o.scale.set(...r);if(rot.length)o.rotation.set(...rot);return o
}
function patch(p,col,kind,rows,cols,fn,wrap=true,flip=false){
 let v=[],f=[],w=cols+(wrap?0:1)
 for(let j=0;j<=rows;j++)for(let i=0;i<w;i++){
  v.push(...fn(j/rows,i/cols))
  if(j===rows||i===cols)continue
  let a=j*w+i,b=j*w+(i+1)%w,c=a+w,d=b+w
  f.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]))
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(f);g.computeVertexNormals()
 // Las dos filas de cada párpado convergen en los lagrimales. Conservar ahí la normal lateral.
 const nm=g.attributes.normal
 for(let i=0;i<nm.count;i++){
  if(nm.getX(i)||nm.getY(i)||nm.getZ(i))continue
  const j=i%w===w-1?i-1:i+1
  nm.setXYZ(i,nm.getX(j),nm.getY(j),nm.getZ(j))
 }
 return surface(p,g,col,kind)
}
function interp(keys,t){
 let n=keys.length-1, i=min(n-1,Math.floor(t*n)), f=t*n-i
 let a=keys[max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[min(n,i+2)]
 return b.map((val,k)=>val+f*.5*((c[k]-a[k])+f*((2*a[k]-5*val+4*c[k]-d[k])+f*(-a[k]+3*val-3*c[k]+d[k]))))
}
function loft(p,col,rings,kind='barro',n=36,deform=null,steps=4){
 steps=Math.min(3,steps);n=Math.max(10,Math.ceil(n*.55));let keys=rings.map(([y,w,d,z=0,x=0])=>[y,w,d,z,x]);
 return patch(p,col,kind,(rings.length-1)*steps,n,(t,u)=>{
  let [y,w,d,z,x]=interp(keys,t),a=u*tau,s=sin(a),c=cos(a)
  let r=[x+s*max(.01,w),y,z+c*max(.01,d)]
  return deform?deform(...r,s,c,t,a):r
 })
}
// Mechas, ribetes y extremidades con sección ovalada variable, de raíz a punta.
function sweep(p,col,keys,kind='barro',n=12,orient=[0,0,1],steps=4){
 n=Math.max(6,Math.ceil(n*.6));steps=Math.min(2,steps);let k=keys.map(([x,y,z,rx,ry=rx])=>[x,y,z,rx,ry]),parts=(k.length-1)*steps
 let axes=[],f=V(...orient)
 for(let j=0;j<=parts;j++){
  let t=j/parts,l=interp(k,t)
  let d=V(...interp(k,min(1,t+.0001))).sub(V(...interp(k,max(0,t-.0001)))).normalize()
  if(abs(d.dot(f))>.999)f=abs(d.x)>.95?V(0,1,0):V(1,0,0)
  let a=V().crossVectors(d,f).normalize();f=V().crossVectors(a,d).normalize()
  axes.push([l,a,f])
 }
 return patch(p,col,kind,parts,n,(t,u)=>{
  let [l,a,b]=axes[Math.round(t*parts)]
  return V(...l).addScaledVector(a,sin(u*tau)*max(.01,l[3])).addScaledVector(b,cos(u*tau)*max(.01,l[4])).toArray()
 })
}
function wire(p,col,pts,r=2,kind='barro',closed=false){
 let curve=new T.CatmullRomCurve3(pts.map(k=>V(...k)),closed)
 return surface(p,new T.TubeGeometry(curve,max(8,pts.length*2),r,6,closed),col,kind)
}
function loop(p,col,x,y,z,w,d,r,rot=0,kind='lino'){
 let pts=Array.from({length:28},(_,i)=>[x+w*sin(tau*i/28),y+rot*cos(tau*i/28),z+d*cos(tau*i/28)])
 return wire(p,col,pts,r,kind,true)
}
// Conservar la distancia a la boca, el relieve de la nariz y las manchas de Floki al simplificar la malla.
function detalleVisita(root,rig){
 const clamp=t=>max(0,min(1,t)),sq=t=>t*t,G=(x,w)=>exp(-sq(x/w)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
 function edit(key,fn,normal=false){
  const ob=root.getObjectByName(key)
  if(!ob)return
  const geo=ob.geometry
  const {color,position}=geo.attributes
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i),c=C().fromBufferAttribute(color,i)
   const result=fn(x,y,z,c)
   if(result)position.setXYZ(i,...result)
   color.setXYZ(i,clamp(c.r),clamp(c.g),clamp(c.b))
  }
  if(normal)geo.computeVertexNormals()
 }
 if(rig.arms){
  for(const kind of ['piel','barba','bigote','boca']){
   edit('cabeza_'+kind,(x,y,z,c)=>{
    const u=abs(x),s=Math.sign(x),f=smooth((z+10)/105)
    const nose=smooth((z-118)/25)*G(y+11.5,22)*G(u,31)
    const tip=smooth((z-143)/18)*G(y+10,16)*G(u,19)
    const wing=G(u-23.9,10.81)*G(y+11,10.91)*smooth((z-121)/18)
    const mouth=smooth((-y-13)/34)*smooth((y+137)/58)*f*smooth((103-u)/45)
    const lip=G(y+57,12.6)*G(u,36)*f
    const fold=G(u-39+.44*(y+26),5.7)*G(y+35,26)*f
    const cheek=G(u-66,31)*G(y+9,26)*f
    if(kind==='piel'){
     c.lerp(C('#ad6453'),.15*cheek+.11*G(u-49,38)*G(y-28,28)*f)
     c.lerp(C('#c68262'),.22*nose)
     c.multiplyScalar(1.096+.148*tip+.062*cheek-.086*fold+.038*sin(.25*x+.16*y)*f)
     c.r*=.994;c.g*=1.078;c.b*=1.152
    }
    if(kind==='barba'){
     const grain=.25*sin(.32*x+.077*y+sin(x*.078))+.43*cos(x*.17-y*.041)
     c.multiplyScalar(1+.188*grain-.24*G(u-28,11)*G(y+93,21)*f+.084*G(u,31)*G(y+107,31)*f)
     x+=2.11*grain*G(y+112,28)*f
     y-=2.68*grain*G(y+124,34)*f
    }
    if(kind==='bigote'){
     y+=.62*sin(x*.31+y*.12)-1.44*G(y+49,13)*G(x,36)
     c.multiplyScalar(.92+.119*sin(.32*x+.07*y))
    }
    return [x+(.047*x-.79)*nose-.66*tip+s*(3.32*wing+1.23*cheek)+.042*x*lip-.021*x*smooth((-y-54)/55),
     y-4.58*tip-1.45*nose-1.27*wing-(7.65+.74*cos((x-5)*.068)+.72*sin(.043*x))*mouth-1.04*lip+(.66*cos(.068*(x-5))+.58*sin(.073*x)+.27*cos(.198*(x-2))+.82*sin(.043*x)+.52*sin(.156*x))*G(y+62,14)*G(x,46)*f,
     z+.67*nose+2.67*tip+1.99*wing+2.41*lip-1.53*fold+1.5*cheek]
   },kind==='piel')
  }
  for(const s of [-1,1]){
   const tag='mirada_Enric_'+(s<0?'I':'D')+'_'
   for(const kind of ['iris','piel','lagrimal','parpado']){
    edit(tag+kind,(x,y,z,c)=>{
     const ext=G(y+.6,8.5)*smooth((s*x-6)/17)
     const a=G(y-4.9,5.7)*G(x,19)
     if(kind==='iris'){
      c.multiplyScalar(1-.43*smooth((abs(x)-6)/7))
      c.r*=.868;c.g*=.952;c.b*=1.085
      c.lerp(C('#d5e6f4'),.31*G(x+4.4,1.9)*G(y-1.24,1.43))
     }
     if(kind==='parpado'||kind==='lagrimal')c.multiplyScalar(1.095)
     const lower=G(y+5.24,6.18)*G(x,17)
     const outside=G(x*s-20,6.28)*G(y+1,7.17)
     const inner=G(x*s+21,5.91)*G(y+1,6.51)
     return [x+s*(.923*inner-.67*outside),y-(s<0?2.36:.73)*ext-(s<0?.36:1.04)*a-1.12*lower+1.23*outside-.5*inner,z+.236*lower]
    })
   }
   edit('ceja_'+s+'_cejas',(x,y,z,c)=>{
    c.multiplyScalar(.94+.157*sin(x*.71-y*.77))
    return [x-1.59*s*G(x*s+22,13),y-.88*G(x,13)+.24*G(x*s+21,9),z+1.48*G(x*s+21,13)]
   })
  }
 }else{
  edit('cabeza_floki_pelo',(x,y,z,c)=>{
   const u=abs(x),s=Math.sign(x),f=smooth((z-60)/43),front=smooth((z-79)/31)
   const edge=sin(.44*x+.12*y)+.59*cos(.71*x+.27*y)
   const stripe=G(y-42,18.43)*smooth((u+edge-11)/8)*smooth((32-u)/8)*front*smooth((154-z)/19)
   const brow=G(u-34+.79*edge,10.2)*G(y-56-.52*(u-32)-1.5*s,11.44)*f
   const high=smooth((y-102)/45)*smooth((105-z)/54)
   const spot=G(x-17+edge,5.27)*G(z-244,16)*smooth((y+27)/11)
   const patch=G(u-106,7.23)*G(y-12+1.1*(u-106),16.7)*smooth((z-19)/37)
   const cap=smooth((y-109)/28)*smooth((81.1-z+2.18*edge+.022*u*u)/23)
   c.lerp(C('#13151c'),clamp(.97*stripe+1.093*cap+.733*spot))
   const dark=smooth((u-70)/20)*smooth((59-y)/31)*smooth((y+64)/49)*smooth((z-12)/32)
   c.lerp(C('#12131b'),clamp(.77*dark))
   c.lerp(C('#d3c3a6'),clamp(.964*brow+.887*patch))
   const crown=smooth((y-86)/71)*smooth((128-z)/87)*G(x,103)
   c.multiplyScalar(1+.026*sin(.44*y+.18*x+1.3*sin(x*.327))+.018*cos(x*.31-z*.09+1.64*cos(.42*y)))
   const lip=G(y+63+.14*(z-152),12.8)*smooth((z-123)/34)*smooth((231-z)/42)*smooth((u-24)/11)
   return [x+s*4.86*lip,y-6.64*lip-12.72*crown,z+2.01*lip+2.33*crown]
  })
  for(const s of [-1,1]){
   const ear=root.getObjectByName('oreja_'+s)
   ear.position.set(s*93.6,s<0?69.6:75.1,-31)
   ear.scale.set(.962,.927,1.185)
   edit(ear.name+'_pelo',(x,y,z,c)=>{
    const tip=G(s*x-43,12.5)*G(y+19+.63*(s*x-46),23.8)*smooth((z+49)/24)
    c.lerp(C('#96958f'),clamp(tip*(.57+.23*cos(x*.21-y*.56+z*.12))))
    c.lerp(C('#1f2026'),.37*G(y+13,26))
   })
   edit('mirada_Floki_'+(s<0?'I':'D')+'_iris',(x,y,z,c)=>{
    c.r*=1.123;c.g*=1.34;c.b*=1.395
   })
  }
  rig.tongue.scale.set(.92,.856,.924)
  edit('lengua_boca',(x,y,z,c)=>{
   const tilt=smooth((z-21)/35)*smooth((8-y)/41)
   c.multiplyScalar(.971+.037*sin(.36*y+.43*x))
   return [x+tilt*(-4.61+.058*x),y+tilt*(2.62+.06*x),z]
  })
 }
}

function finish(root,rig){
 // Fusionar por articulación y acabado mantiene ligeras las escenas de visita.
 let joints=[]
 root.traverse(g=>{if(g.isGroup&&g!==root)joints.push(g)})
 for(let g of [root,...joints]){
  let parts=new Map()
  for(let o of [...g.children]){
   if(!o.isMesh)continue
   let m=o.material
   if(!parts.has(m))parts.set(m,{p:[],n:[],c:[],f:[]})
   let {p,n,c,f}=parts.get(m);o.updateMatrix()
   let a=o.geometry.applyMatrix4(o.matrix),j=p.length/3
   for(let id of a.index.array)f.push(id+j)
   for(let [tab,key] of [[p,'position'],[n,'normal'],[c,'color']])for(let x of a.attributes[key].array)tab.push(x)
   g.remove(o)
  }
  for(let [m,{p,n,c,f}] of parts){
   let geo=new T.BufferGeometry()
   for(let [tab,key] of [[p,'position'],[n,'normal'],[c,'color']])geo.setAttribute(key,new T.Float32BufferAttribute(tab,3))
   geo.setIndex(f);let o=new T.Mesh(geo,m);o.name=g.name+'_'+m.name;g.add(o)
  }
 }
 detalleVisita(root,rig)
 root.scale.setScalar(.001)
 root.userData.rig={...rig,joints,action:'Reposo'}
 return root
}
const skin='#c38c6a',light='#cf9170',sun='#c98462',shade='#9b6049',beard='#e4e0d4',argent='#bdc0bd',hair='#acb3b4',ink='#242936',ochre='#b07840',coal='#232837',cream='#f3eee1',truffle='#332422';
const fleck=(base,tint,amp,seed=1)=>(x,y,z)=>{
 let t=sin(x*.037+y*.029+z*.035+sin(x*.066-z*.048))+sin(y*.048-z*.026+sin(y*.067+x*.07)*1.3)*.65+sin(x*.15+z*.174-y*.156+seed)*.39+sin(y*.28-x*.22-z*.19)*.22
 let f=max(0,min(1,(t-.48)*1.5))
 return C(base).lerp(C(tint),amp*f).multiplyScalar(.98+sin(z*.10-y*.07)*.02)
}
const shirt=fleck('#53677f','#d7c3a0',.63),shorts=fleck('#a69780','#4d6176',.55)
// FIN_HERRAMIENTAS
// Las referencias de frente y de perfil comparten un único relieve, en mm.
// Enric. Secciones transversales de la frente, órbita, nariz y barbilla.
// 100 unidades entre pupilas. Las cotas comparten el eje de las fotos de estudio.
function enricHead(rig){
 const h=rig.head, rng=rand(3887)
 h.scale.set(.847,.834,.854)
 const clamp=t=>max(0,min(1,t)),sq=t=>t*t,G=(x,w)=>exp(-sq(x/w)),smooth=t=>clamp(t)**2*(3-2*clamp(t)),mix=(a,b,t)=>a+(b-a)*t
 function cubic(row,x){
  let j=0
  while(j<row.length-2 && x>row[j+1][0])j++
  let a=row[max(0,j-1)],b=row[j],c=row[j+1],d=row[min(row.length-1,j+2)],L=c[0]-b[0],t=clamp((x-b[0])/L)
  return b.slice(1).map((v,i)=>{let k=i+1
   const left=(c[k]-a[k])/(c[0]-a[0]),right=(d[k]-b[k])/(d[0]-b[0])
   return mix(v,c[k],smooth(t))+L*t*(1-t)*((1-t)*left-t*right)
  })
 }
 // y, semiancho, occipital, frontal, mejilla lateral bajo el arco cigomático
 const perfil=[
 [-149,.45,54,54],[-145,33,12,100],[-136,53,-14,120],[-123,76,-47,132],[-105,92,-76,137],[-89,102,-91,136],
 [-69,111,-112,132],[-45,117,-134,128],[-24,120,-145,124],[0,122,-154,121],[21,123,-163,119],[43,120,-168,121],
 [64,120.5,-170,127],[85,122,-172,126],[111,121,-168,122],[135,117,-161,114],[157,108,-151,103],
 [176,98,-137,89],[191,84,-120,70],[207,55,-98,40],[214,27,-66,12],[216,9,-38,-14],[216.4,.15,-26,-26]]
 // Distancias a la cámara en los meridianos de la cara. Preservar el quiebro del dorso nasal y la punta descendida.
 const X=[0,8,16,24,31,38,50,64,76,90,103]
 const profile=[
 [-103,139,138,137,134,131,127,120,105,87,57,14],
 [ -81,135,134,133,131,129,125,118,107,94,71,41],
 [ -69,143,142,140,135,132,128,119,109,96,77,52],
 [ -57,140,140,139,135,131,127,119,108,97,80,56],
 [ -43,137,138,135,132,128,125,118,110,99,83,60],
 [ -32,137,137,134,131,127,123,118,111,101,85,62],
 [ -26,140,137,133,131,127,122,117,112,102,86,63],
 [ -22,148,139,132,135,130,122,117,112,103,87,64],
 [ -18,158,150,135,143,135,122,117,113,104,88,65],
 [ -14,164,159,144,148,139,122,117,113,105,89,66],
 [  -9,166,163,153,150,140,123,117,114,106,91,67],
 [  -4,165,161,153,147,138,124,118,115,107,92,68],
 [   1,162,158,148,140,132,123,118,116,108,93,69],
 [   8,156,151,140,128,121,118,118,117,109,94,70],
 [  16,149,144,133,121,116,115,115,115,109,94,70],
 [  24,142,138,128,117,113,111,111,111,107,93,69],
 [  34,134,132,125,116,112,110,108,108,105,90,66],
 [  41,132,130,125,115,111,108,107,106,103,87,62],
 [  48,132,131,125,116,111,109,109,107,103,87,61],
 [  54,133,132,129,122,116,114,114,111,105,88,62],
 [  61,134,133,132,130,125,121,119,116,109,92,64],
 [  69,133,133,132,131,128,125,121,117,111,95,67],
 [  80,129,129,128,127,125,123,119,115,108,94,68],
 [  95,127,126,126,125,124,122,118,113,105,91,67],
 [ 111,124,124,123,122,121,119,115,110,102,88,64],
 [ 131,117,117,116,115,114,112,108,102,94,79,56],
 [ 154,105,105,104,102,101,98,94,87,77,59,25],
 [ 177,88,88,87,85,83,80,75,65,50,19,-15]]
 const section=y=>cubic(perfil,y)
 // Se reutiliza cada corte para todo el paralelo de la malla.
 let lastY=null,Z=[]
 function corte(y){
  if(lastY!==y){
   let z=cubic(profile,y);Z=[[-X[1],z[1]],...X.map((x,k)=>[x,z[k]])];lastY=y
  }
  return Z
 }
 const mouth=x=>-56.2-3.68*sq((x-2)/42)-.76*sin(x*.073)-.45*cos((x-2)*.198)
 const wing=(u,y)=>u-34+4.8*sq((y+10)/12)
 const fold=y=>33-.59*(y+16)-.0047*sq(y+20)
 const wr=(x,j)=>91+9.9*j+2.7*sin(x*.05-.48+j*.49)+2.2*sin(x*.076+2.7-.41*j)+1.4*sq(x/51)+.43*sin(x*.34+j)
 function creases(x,y){
  let u=abs(x),s=x<0?-1:1,dx=(u-49)/25
  const p=(a,b,w,d)=>G(u-a,w)*G(y-b,d)
  let r=1.1*sin(x*.048+.84)*G(y-3,102)-2.3*p(90,-33,22,25)-.74*p(20,-2,3,10)
  // Vuelta del ala, tabique y comisuras. La esquina interna del ojo cae más hacia el puente.
  r-=4.6*G(wing(u,y),2.65)*G(y+10,11)+2.7*p(23,2,7.3,1.9)
  r+=2.7*p(24,-9,10,7.6)+2.35*p(68,4,36,22)
  r+=1.17*p(7,-13,7.3,7.2)-1.04*p(18,-7,3.8,13)
  r+=G(y+36,23)*(2.1*G(u-fold(y)-11,8.5)-3.4*G(u-fold(y),3.7))
  r-=G(u-43,6.6)*G(y+61,9)*2.8
  let d=y-mouth(x)
  r+=G(x,32)*(3.1*G(d-4.1,3.8)+3.6*G(d+5.9,5.1)-2.4*G(d,1.4))
  r-=1.4*p(0,-38,3.6,8.3)
  if(y>6&&y<85){
   // Arruga por encima del párpado superior, bolsas inferiores y patas de gallo.
   let arc=54.4+(s>0?1.1:-1.6)-7*sq(dx)+1.1*dx
   let bottom=19.8+9*sq(dx)+1.2*dx+1.5*sin(2.5*dx+.62*s)
   let env=G(dx,1.01)
   r+=env*(2.1*G(y-arc-5,4.7)-1.53*G(y-arc,1.8)+1.35*G(y-arc+4.3,3.9)+1.44*G(y-bottom-4.9,6.8)-.88*G(y-bottom,2.36))
   r-=G(u-83,13)*(.86*G(y-38+.19*(u-76),1.25)+.69*G(y-35+.45*(u-76),1.22)+.73*G(y-41-.13*(u-76),1.44))
  }
  if(y>48){
   for(let j=0;j<6;j++){
    let w=wr(x,j)
    r+=G(x+7*cos(j),66)*(1-.105*j)*(.28*G(y-w-2.2,2.9)-.37*G(y-w,1.34))
   }
   r-=1.41*G(u-10-.09*(y-62)-sin(y*.19+s),2.57)*G(y-77,16)
   r+=.89*G(x+19.6,1.8)*G(y-107.2,1.6)+.82*G(x-25,1.8)*G(y-131,2.1)
  }
  return r
 }
 // Leve desviación hacia la izquierda del tabique. Modelar el interior de las narinas con una concavidad real.
 function surfacePoint(x,y,w,b,f,co){
  let z=(f+b)*.5+(f-b)*.5*co
  if(co<.04||y<-126||y>184)return [x,y,z]
  const u=abs(x),fade=smooth((co-.12)/.40)*smooth((y+126)/35)*smooth((184-y)/29)
  let g=u<=103?cubic(corte(y),u)[0]:corte(y).at(-1)[1]-(u-103)*(2.34+.048*(u-103))
  z=mix(z,g+creases(x,y),fade)
  const tip=G(y+13,18)*G(u,37)
  let n=u-16.5,v=y+17.6-2.64*n/9+.037*sq(n)
  let hole=sqrt(sq(n/8.6)+sq(v/3.68)),inside=smooth((1.09-hole)/.75)
  z+=-7.5*inside+.88*G(hole-1.09,.31)
  y+=2.9*inside-2.83*G(u,10)*G(y+18,7)+.33*tip*x/16
  return [x-1.28*tip,y,z]
 }
 function skinZ(x,y){
  let [w,b,f]=section(y),co=sqrt(max(0,1-sq(x/w)))
  return surfacePoint(x,y,w,b,f,co)[2]
 }
 function globe(y,a){
  let [w,b,f]=section(y)
  return surfacePoint(w*sin(a),y,w,b,f,cos(a))
 }
 function tone(x,y,z){
  const u=abs(x),front=smooth((z+2)/90),p=(a,b,w,d)=>G(u-a,w)*G(y-b,d)*front
  let c=C('#b77b5c').lerp(C('#d99b76'),.62*p(65,1,39,34)+.5*p(0,90,90,70))
   .lerp(C('#c36551'),.43*p(11,-12,31,19)+.23*p(76,-6,32,28))
   .lerp(C('#794637'),.653*p(51,41,38,23)+.34*p(22,43,20,20))
   .lerp(C('#534034'),.31*p(48,66,34,8.52))
   .lerp(C('#974937'),.42*p(18,-22,14,7))
  let v=y-mouth(x)
  c.lerp(C(v>0?'#ab5e51':'#c77d69'),smooth((11.3-abs(v))/5.2)*smooth((49-u)/14)*front)
  c.lerp(C('#70352b'),.7*p(42,-60,8,9))
  c.lerp(C('#873e29'),.43*G(x+19.6,1.53)*G(y-107.2,1.46)*front)
  c.lerp(C('#ab6754'),.54*G(x-25,1.6)*G(y-131,2)*front)
  let m=.018*sin(x*.72+y*.687+3*cos(y*.28))+.018*cos(x*.39-y*.36+sin(x*.48))+.018*sin(y*.21+cos(x*.14))
  if(y>72)for(let i=0;i<6;i++)m-=(.045-i*.004)*G(x,68)*G(y-wr(x,i),1.42)
  let socket=.19*p(49,39,37,21)+.17*p(19,42,15,12)+.12*p(50,22,25,11)
  let aging=.27*G(u-10-.09*(y-62)-sin(y*.19+Math.sign(x)),2.5)*G(y-77,16)+.28*G(wing(u,y),2.7)*G(y+10,11)
  for(let i=0;i<3;i++)aging+=.24*G(u-85,15)*G(y-41+i*3+(.26*i-.12)*(u-75)-.55*sin(u*.42),1.35)
  aging+=.32*G(y+34,25)*G(u-fold(y),3.7)
  const dx=(u-49)/25,side=Math.sign(x)
  aging+=.119*G(u-49,24)*G(y-19.8-9*sq(dx)-1.2*dx-1.5*sin(2.5*dx+.62*side),2.23)
  aging+=.32*G(u-50,22)*G(y-54.4-(x>0?1.1:-1.6)+7*sq(dx)-1.1*dx,2.1)
  aging+=.115*G(u-78,20)*G(y-14-.66*(u-72),2.8)+.123*G(u-33,19)*G(y-33+.43*(u-24),3.7)
  aging+=.155*G(u-57,26)*G(y+38-(u-55)*.32,2.4)
  return c.multiplyScalar(.99+m-(socket+aging*front))
 }
 const NE=paraCycles?412:205,ME=paraCycles?486:254
 function grid(j,k){
  let t=j/NE,a=tau*(k/ME-.5)
  let y=cubic([[0,-148.99],[.153,-76],[.276,-35],[.433,0],[.64,67],[.819,133],[.952,204],[1,216.39]],t)[0]
  return [y,a-.45*sin(a)-.077*sin(2*a)]
 }
 patch(h,(x,y,z,i)=>{
  let c=tone(x,y,z)
  if(y<-4&&y>-27&&abs(x)<36&&z>100){
   let [Y,A]=grid(Math.floor(i/ME),i%ME),X=abs(section(Y)[0]*sin(A))
   let n=X-16.5,d=Math.hypot(n/8.93,(Y+17.6-2.64*n/9+.037*sq(n))/4.1)
   c.lerp(C('#7f3629'),smooth((1.07-d)/.62))
  }
  return c
 },'piel',NE,ME,(t,u)=>globe(...grid(t*NE,u*ME)))
 function stroke(p,c,kind,fn,r,n=13,w=6){
  const pts=Array.from({length:n},(_,i)=>{let t=i/(n-1);return [...fn(t),.012+r*sin(t*PI)**.56]})
  sweep(p,c,pts,kind,w,[0,0,1],1)
 }


 // Párpado caído, lagrimal, bolsa y pliegue superior. Guiar cada lado con su propio arco.
 for(let s of [-1,1]){
  const cx=s*(s>0?49.6:50.5),cy=41.4+(s>0?.5:-.45)
  const eye=group(h,'mirada_Enric'+(s<0?'_I':'_D'),[cx,cy,0])
  rig.eyes.push(eye)
  // Meridianos del lagrimal a la sien. Superior, inferior y ambos pliegues.
  const knots=(s<0?[
   [27.2,30.6,34.2,38.2,42.4,46.8,51.4,56.6,62.2,67.8,73.4],
   [40.0,41.4,43.2,44.7,45.68,45.91,45.56,44.5,42.5,40.5,38.1],
   [40.0,37.58,35.9,34.8,33.9,33.3,33.16,33.54,34.59,36.1,38.1],
   [44.8,46.3,48.9,50.9,51.9,52.8,53.0,52.7,51.7,49.5,45.3],
   [34.7,30.6,25.9,23.3,21.6,20.2,19.5,19.8,22.4,27.7,32.1]
  ]:[
   [26.3,31.7,36.7,41.7,46.6,51.2,55.8,60.1,64.1,68.1,72.1],
   [40,42.1,44.62,46.23,46.8,46.85,46.3,45.25,43.9,42.12,39.7],
   [40,37.7,36.23,35.2,34.64,34.45,34.62,35.1,35.92,37.42,39.7],
   [47.1,51.3,54.1,55.75,56.73,56.84,55.88,54.9,52.9,50.9,46.6],
   [33.0,27.8,23.9,21.2,20.6,19.4,19.4,19.8,22.3,25.5,31.4]
  ])
  const rim=knots[0].map((x,i)=>knots.map(line=>line[i]))
  const ey=(u,v)=>{
   let [X,top,bot]=interp(rim,(u+1)*.5)
   let x=s*X-cx,y=mix(bot,top,.5+.5*v),dx=x*s/23.4
   let z=115.94-3.77*dx-6.53*sq(dx)-.022*sq(y-cy)+1.91*G(dx,.456)
   let end=smooth((abs(u)-.83)/.17)
   if(end>0)z=mix(z,skinZ(x+cx,y)+.35,end)
   return [x,y-cy,z]
  }
  const R=paraCycles?54:25,S=paraCycles?156:80
  patch(eye,(x,y,z)=>{
    let dx=x+s*.48,dy=y-.09,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
    let iris=C('#38231b').lerp(C('#98613a'),clamp(.44-.042*dy+.25*sin(49*a+sin(d*1.6))+.14*cos(84*a)+.11*sin(26*a-.5*d)))
    iris.lerp(C('#281d1b'),smooth((d-7.9)/1.62)).lerp(C('#100e0e'),smooth((4.78-d)/.63))
    let white=C('#bbb2a4').lerp(C('#a46053'),.7*smooth((abs(x)-11)/12)).lerp(C('#83382c'),smooth((-x*s-17)/3))
    return iris.lerp(white,smooth((d-9.16)/.82)).multiplyScalar(1-.38*smooth((y+.1)/5.7)).lerp(C('#efe9dc'),.95*G(x+3.35,1.53)*G(y-2.26,1.46))
  },'iris',R,S,(t,u)=>ey(2*u-1,2*t-1),false,s<0)
  for(let up of [1,-1]){
   const line=u=>ey(u,up)
   let A=paraCycles?20:11,B=paraCycles?92:39
   function lid(t,u){
    let [x,y,z]=line(u),edge=max(0,1-u*u)**.49
    let d=interp(rim,(u+1)*.5)[up>0?3:4]-cy-y
    let X=x+t*t*s*u*(3.45+4*edge),Y=y+d*t
    let dest=skinZ(cx+X,Y+cy),base=skinZ(cx+x,y+cy)
    let Z=(z-base+.14)*(1-smooth(t*1.17))
    if(up<0)Z+=edge*(.43*sin(PI*t)-.38*G(t-.28,.146)+.62*G(t-.54,.27))
    else Z+=edge*(1.9*sin(PI*t)-1.1*G(t-.84,.12))
    Z=(Z+.025)*smooth((1-abs(u))/.176)-.17*smooth((t-.85)/.15)
    return [X,Y,dest+Z]
   }
   patch(eye,(x,y,z,i)=>{
    let k=Math.floor(i/(B+1))/A,c=tone(x+cx,y+cy,z)
    let lip=C(up>0?'#482a22':'#b97665').lerp(up>0?C('#ae725a'):C('#b57962'),smooth(k*3.1))
    let gate=smooth((1-abs((i%(B+1))/B*2-1))/.155)
    return lip.lerp(c,max(1-gate,smooth(k*1.48-.285))).multiplyScalar(up>0?1-.26*G(k-.84,.145)*gate:1-.095*G(k-.32,.173)*gate)
   },'parpado',A,B,(t,k)=>lid(t,2*k-1),false,s*up<0)
   stroke(eye,up>0?'#42281f':'#a5776a',up>0?'piel':'lagrimal',t=>line(t*2-1),up>0?.84:.295,38)
   for(let j=0;j<(up>0?52:24);j++){
    let u=-.87+1.8*rng(),[x,y,z]=line(u),w=.55+rng()*.52
    stroke(eye,up>0?'#563d33':'#936454','piel',t=>[x+s*(1.9+u*1.45)*t*w,y+up*w*(3.28*t*t-1.6*t),z+(up>0?3.7:2.34)*w*t],(up>0?.143:.093)*w,5,4)
   }
  }
  if(!paraCycles)for(const [x,y,r] of [[-3.2,2.4,1.08],[2.6,-1.7,.42]]){
   oval(eye,'#faeee0',[x,y,ey(x/(s*23.4),.28)[2]+.16],[r,r*.87,.32],[],'iris',12)
  }
  let br=group(h,'ceja_'+s,[s*51,s>0?69:67,0]);rig.brows.push(br)
  function brow(u,v){
   let x=s*(16.6+75*u)
   let base=64.7+.88*s+2.12*sin(PI*u)-8.92*u**2.91+.57*s*sin(PI*1.4*u)-.89*sin(9*u+s)
   let y=base+v*(.38+6.92*sin(PI*u)**.58*(1.06-.32*u))+1.29*G(u-.86,.2)-1.12*G(u-.02,.13)+.82*sin(u*15+v*3+s)
   return [x-s*51,y-br.position.y,skinZ(x,y)+.13+1.6*(1-sq(v))*sin(PI*u)]
  }
  patch(br,(x,y,z,i)=>C('#453b34').lerp(C('#8c847a'),.22+.12*cos(i*.76)),'cejas',13,39,(t,k)=>brow(k,2*t-1),false,s<0)
  if(!paraCycles)for(let j=0;j<82;j++){
   let k=rng()*.813,v=2.06*rng()-.89,d=.034+rng()*.127
   stroke(br,['#534942','#302b2a','#72695d','#413735','#a7a197'][j%5],'cejas',t=>{
    let [x,y,z]=brow(k+d*t,v+t*(.5-k)*1.48)
    return [x,y+(2.31+.81*cos(k*44))*sin(t*PI)+t*.85,z+.35+sin(t*PI)*1.46]
   },.097+rng()*.24,6,4)
  }
  const ear=group(h,'pabellon_'+s,[s*117,0,-34],[.24,.86*s,-s*.145])
  oval(ear,'#bf8465',[s*6,2,0],[22,51,13],[],'piel')
  oval(ear,'#ae624e',[s*10,8,7.4],[15.2,33.4,6],[],'piel')
  oval(ear,'#854932',[s*5,4,12.4],[10.7,18,3],[],'piel')
  sweep(ear,'#cd9272',[[-s*5,16,10,.5],[-s*8,35,10,4.2],[-s*1,48,9,5.2],[s*13,50,5,5],[s*26,36,3,4.8],[s*25,19,5,4.6],[s*20,0,7,4.3],[s*16,-21,9,4],[s*7,-39,6,.1]],'piel')
  sweep(ear,'#c58061',[[s*11,-22,13,1],[s*15,1,14,3],[s*11,21,14,4],[s*2,28,12,.3]],'piel')
  sweep(ear,'#b67c5e',[[-s*9,8,7,3],[-s*6,7,11,7],[-s*3,0,13,7.3],[-s*6,-15,11,6],[-s*8,-23,8,1]],'piel',17)
  sweep(ear,'#bb8061',[[s*6,-20,11,1],[s*7,-13,15,3.8],[s*13,-11,11,3],[s*16,-16,9,1]],'piel')
 }
 // Labio apenas entreabierto, estrecho hacia las comisuras.
 patch(h,(x,y,z)=>C('#521e1a').lerp(C('#98473c'),.45*sq(x/45)),'boca',9,66,(t,k)=>{
  let x=88*k-42,y=mouth(x)+(2*t-1)*(1.26-.76*sq(2*k-1)+.26*sin(x*.13))
  return [x,y,skinZ(x,y)+.31]
 },false)


 // Peinado para visualización interactiva: sombreado sobre una base continua y hebras finas en el borde.
 function velvet(o,fn,str=.81){
  const n=o.geometry.attributes.normal,v=o.geometry.attributes.position
  for(let i=0;i<n.count;i++){
   let a=V().fromBufferAttribute(n,i)
   let b=fn(v.getX(i),v.getY(i),v.getZ(i)).normalize()
   a.lerp(b,str).normalize()
   n.setXYZ(i,a.x,a.y,a.z)
  }
  return o
 }
 const hairNormal=(x,y,z)=>V(x/117,(y-88)/122,(z+22)/128)
 const beardNormal=(x,y,z)=>V(x/110,min(0,(y+75)/84),(z+13)/135)
 function scatter(t,u){
  let a=(u-.5)*tau,d=abs(a)
  let start=184-28*G(d-.84,.41)-122*smooth((d-.85)/.55)-116*smooth((d-1.39)/.81)+2.25*sin(14*a)-2.46*cos(7*a+.8)
  let y=start+(216.37-start)*sin(t*PI*.5),[x,_,z]=globe(y,a)
  let tuft=cos(a*46+3.1*t+cos(13*a+t*7))+cos(a*23+sin(a*16)+t*7)*.74
  let m=(5.6+.77*tuft)*smooth(t*7)-.84*G(t,.056)
  return [x+sin(a)*m*(1-t),y+smooth(t*5)*(6.45+5.4*G(a,.55)*sin(t*PI)**2)-.76*G(t,.07),z+cos(a)*m*(1-t)-3*t]
 }
 const nc=220
 velvet(patch(h,(x,y,z,i)=>{
  let t=Math.floor(i/nc)/50,a=i%nc*tau/nc,ph=sin(a*75+t*14+cos(t*6+31*a))+cos(a*34+t*5+sin(a*18+t*9))
  let c=C('#83817e').lerp(C('#dadbd9'),clamp(.37+.18*t+.1*ph+.08*sin(.81*x+.41*y+sin(z*.54))))
  return c.lerp(tone(x,y,z),.94*(1-smooth(t*7)))
 },'plata',50,nc,scatter),hairNormal,.53)
 // Una hebra es una cinta curvada que comparte la normal con la masa de pelo.
 function strand(kind,c,n,fn,norm){
  velvet(patch(h,c,kind,n,1,(t,k)=>fn(t,(k-.5)*(.08+sin(PI*t)**.63)),false),norm,.9)
 }
 for(let i=0;i<496;i+=3){
  let a=rng(),k=rng()*.57,L=.09+.22*rng(),w=.00077+rng()*.00136
  strand('plata',['#c7c9c7','#dadad5','#a0a0a0','#b9bab7','#e4e6e3'][i%5],5,(t,s)=>{
   let [x,y,z]=scatter(k+t*L,a+.023*t*sin(a*tau)+s*w+.002*sin(6*t))
   let d=.6+1.6*sin(t*PI)
   return [x+sin((a-.5)*tau)*d,y+sin(t*PI)*1.6,z+cos((a-.5)*tau)*d]
  },hairNormal)
 }
 function beard(t,u){
  let a=(u*2-1)*1.83,d=abs(a)
  let top=-70.2-9*G(d-.24,.106)+28*smooth((d-.275)/.217)+43*smooth((d-.61)/.60)+50*smooth((d-1.17)/.23)-66*smooth((d-1.53)/.29)+1.4*sin(23*a)
  let y=-148.84+(top+148.84)*t,[x,_,z]=globe(y,a)
  let f=smooth((1-t)*5)*smooth((1.83-d)*5)
  let w=(2.7+6*G(y+122,35)+.61*sin(46*a+5*t+sin(17*a))+.47*cos(a*71-11*t))*f
  return [x+sin(a)*w,y-(12+1.67*sin(a*22))*sq(1-t)*smooth(t*8)-10*G(t,.14),z+cos(a)*w+.48]
 }
 const nb=258
 velvet(patch(h,(x,y,z,i)=>{
  let t=Math.floor(i/(nb+1))/66,a=(i%(nb+1)/nb-.5)*3.66
  let q=.59-.0019*y+.16*sin(a*102+5*t+sin(32*a))+ .086*cos(a*58-6*t+sin(t*16+a*54))+.088*sin(y*.28+.64*x)-.00235*abs(x)
  let c=C('#867368').lerp(C('#d8d8d6'),clamp(q))
  return c.lerp(tone(x,y,z),.93*smooth((t-.72)/.28))
 },'barba',66,nb,beard,false),beardNormal,.56)
 for(let i=0;i<760;i+=3){
  let k=.12+rng()*.89,u=rng()*.93+.035,du=.022*(rng()-.5),L=.09+.20*rng(),w=.0012+rng()*.00269
  strand('barba',['#cfceca','#c1c0bf','#bbb8b4','#edede9','#afaead','#d3d4d2'][i%6],6,(t,s)=>{
   let v=u-du*t+.003*sin(5*t+k*35)-s*w,[x,y,z]=beard(max(.012,k-t*L),v),q=.19+1.45*sin(t*PI)
   return [x+sin(3.66*(v-.5))*q,y-1.3*t,z+q*cos(3.66*(v-.5))]
  },beardNormal)
 }
 // Pelos blancos cortos en la transición del labio y la mejilla.
 for(let i=0;i<502;i+=3){
  const side=i%2?-1:1,central=i<311
  let x=side*(central?rng()*41:37+43*rng())
  let y=central?-67.26+sin(x*.38)*1.12-rng()*16.1:-50.8+.72*(abs(x)-37)-rng()*34.2
  const w=.273+.39*rng(),L=(central?4.7:5.7)+rng()*9.92
  const dx=side*(rng()*4-2.7),v=rng()
  const tint=C(['#aaa59e','#c3c0bd','#c6c4be','#cabfb4','#a7a5a2','#c5b7ad'][i%6])
  tint.lerp(tone(x,y,skinZ(x,y)),central?.26:.48)
  strand('barba',()=>tint,4,(t,s)=>{
   let a=x+t*dx+.62*sin(t*4.67+v*6.28)-s*w,b=y-L*t
   return [a,b,skinZ(a,b)+.16+1.55*sin(t*PI)+.37*v]
  },beardNormal)
 }
 for(let s of [-1,1]){
  function tash(k,t){
   let x=s*(.02+42*k+t*(13*k+2.6*sin(k*PI))),y=-23-17*sq(k)-t*(28+12*sq(k))+1.4*sin(PI*k)+1.3*sin(24*k+t)
   return [x,y,skinZ(x,y)+.51+sin(t*PI*.89)*5.34+cos(k*31+t*3)*.51]
  }
  velvet(patch(h,(x,y,z,i)=>{
   let t=Math.floor(i/60)/22
   return C('#66584f').lerp(C('#c9c7c3'),.52+.19*cos(x*1.3-y*.25)).lerp(tone(x,y,z),.69*G(t,.163))
  },'bigote',22,59,(v,u)=>tash(u,v),false,s>0),beardNormal,.49)
  for(let i=0;i<185;i+=3){
   let k=rng(),l=.7+.409*rng(),w=.006+.010*rng()
   strand('bigote',['#aba69f','#dadad6','#95897f','#80786f','#c4c4bf'][i%5],6,(t,side)=>{
    let [x,y,z]=tash(k+.007*sin(6*t+i*.45)-side*s*w,t*l)
    return [x,y,z+.38+1.6*sin(PI*t)]
   },beardNormal)
  }
 }
}


// FIN_ROSTRO
function createFather(){
 const root=group(null,'Enric_Segarra'),body=group(root,'cuerpo'),head=group(body,'cabeza',[0,1593,34])
 const r={body,head,legs:[],arms:[],hands:[],eyes:[],brows:[]}
 const clamp=t=>max(0,min(1,t)), gauss=(x,y)=>exp(-x*x-y*y)
 // Variación de índigo, salpicaduras y zonas desgastadas de las prendas de taller.
 const noise=(x,y,z)=>{
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),fade=v=>v*v*(3-2*v)
  let a=fade(x-i),b=fade(y-j),c=fade(z-k),t=0
  for(let m=0;m<8;m++){
   const u=m&1,v=(m>>1)&1,w=m>>2
   let h=Math.imul(i+u,0x68e31da4)^Math.imul(j+v,0xb5297a4d)^Math.imul(k+w,0x1b56c4e9)
   h=Math.imul(h^(h>>>16),0x45d9f3b)
   t+=(h/2147483648)*(u?a:1-a)*(v?b:1-b)*(w?c:1-c)
  }
  return t
 }
 const mottled=(x,y,z)=>.56*noise(x/51,y/60,z/54)+.35*noise(x/21,y/19,z/18)+.29*noise(x/8,y/11,z/9)+.23*noise(x/4,y/5,z/5)
 const cloth=(x,y,z)=>{
  let n=mottled(x,y,z),f=clamp(z/60),q=.60*clamp((abs(x)-218)/90)+.25*clamp((y-1290)/100)
  q+=.76*gauss((x+110)/102,(y-864)/87)+.61*gauss((x-249)/82,(y-1370)/92)+.24*gauss((x+237)/60,(y-1270)/123)
  q+=.31*gauss((x-42)/140,(y-824)/99)+.35*gauss((x-184)/62,(y-1100)/105)
  q+=f*(1.12*gauss((x+43)/36,(y-1155)/36)+.81*gauss((x+143)/40,(y-1278)/57)+.96*gauss((x-27)/23,(y-1068)/25)+.85*gauss((x-51)/19,(y-1281)/27)+.86*gauss((x+11)/17,(y-1230)/16))
  const d=.63*n+q+.165*noise(x/6,y/12,z/8),bleach=clamp(.029+.11*d+.682*clamp((d-.53)*3.05)+.043*noise(x/7,y/11,z/9))
  const salt=.22*clamp((noise(x/3,y/4,z/5)-.48)*3.29)*clamp(.34+3.98*d)
  return C('#545e77').lerp(C('#dcdad4'),clamp(bleach+salt)).multiplyScalar(.946+n*.121)
 }
 const khaki=(x,y,z)=>{
  let n=mottled(x,y,z),d=clamp(.58+.64*noise(x/83,y/94,z/56)+.88*n)
  return C('#4a576b').lerp(C('#cfbda5'),d).multiplyScalar(.927+.14*n)
 }
 const dermis=(x,y,z)=>C(skin).lerp(C('#a56144'),clamp(.145+.15*noise(x/12,y/11,z/16)+.09*noise(x/4,y/5,z/5)))
 const crease=(p,col,pts,w,kind='lino')=>sweep(p,col,pts.map((v,i)=>[...v,(!i||i===pts.length-1)?.2:w]),kind,7,[0,0,1],3)
 const folds=(x,y,z,s,c,t,a)=>{
  let edge=abs(s)**3,waist=gauss((y-964)/85,0)
  let d=(2.9*sin(a*13+y*.014)+1.5*cos(a*22-y*.019)+1.9*sin(a*7+y*.018))*(.44+edge)
  d+=gauss((y-1025)/87,0)*(.82+.6*edge)*(2.65*cos(.78*a+y*.089+sin(5*a))+1.21*sin(.139*y-3*a))
  d+=gauss((y-1313)/81,0)*edge*3.4*cos(.09*y-4*a+.8)
  d+=waist*(4.8*sin(y*.091+x*.02)+1.5*sin(y*.19-x*.08))*(.25+edge)
  d+=4.2*cos(a*14+y*.015+cos(y*.035))*(.25+edge)*gauss((y-1210)/138,0)
  d+=edge*gauss((y-1210)/120,0)*4.5*sin(y*.07+x*.03)
  d*=clamp((1430-y)/90)
  return [x+s*d,y+clamp((1190-y)/280)*(5*sin(a*4+.7)+7*sin(a+.18))-59*max(c,0)**3*clamp((t-.75)*4)**1.85,z+c*d]
 }
 loft(body,cloth,[[832,155,113,9],[827,196,141,12],[831,207,150,15],[846,209,152,15],[896,206,149,15],[968,200,147,17],[1048,198,144,14],[1154,200,135,12],[1250,216,130,7],[1322,233,118,2],[1378,213,101,-2],[1409,149,87,1],[1424,107,82,2],[1427,95,78,2]],'lino',184,folds,12)
 wire(body,'#778092',Array.from({length:54},(_,i)=>{let a=tau*i/54;return folds(209*sin(a),843,152*cos(a)+15,sin(a),cos(a),.21,a)}),1.2,'lino',true)
 // El escote baja por delante, bajo la montura.
 loft(body,dermis,[[1336,127,99,5],[1369,118,99,2],[1414,104,89,1],[1447,87,83,1],[1506,78,82,4],[1563,87,82,5]],'barro',64,(x,y,z,s,c,t,a)=>{
  const tendon=3.18*gauss((abs(x)-41-.33*(y-1430))/7,(y-1430)/63)
  const throat=4.2*gauss(x/27,(y-1441)/26)
  return [x,y,z+max(c,0)*(tendon+throat)]
 },9)
 for(let j=0;j<2;j++)wire(body,j?'#8a8b92':'#50596e',Array.from({length:42},(_,i)=>{
  const a=tau*i/42,u=sin(a),v=cos(a),l=max(0,v)
  return [(103+j*4+10*l)*u,1426-59*l**3-6*j,2+(86+15*l+j*4)*v]
 }),j?2.16:6.25,'lino',true)
 // Ribete del cuello, suavizado para que se apoye en la garganta.
 patch(body,(x,y,z)=>cloth(x,y,z).multiplyScalar(.79),'lino',7,130,(t,k)=>{
  let a=k*tau,l=max(0,cos(a)),kz=87+14.2*l+t*4
  return [(98+12*l+t*9)*sin(a),1433-58*l**3-15*t,1+kz*cos(a)]
 },true,true)
 wire(body,'#4e586b',Array.from({length:60},(_,i)=>{
  const a=tau*i/60,l=max(0,cos(a))
  return [(98+12*l)*sin(a),1433-58*l**3,1+(87+14.2*l)*cos(a)]
 }),2.62,'lino',true)
 for(let s of [-1,1]){
  let leg=group(body,'pierna_'+s,[s*99,891,0],[0,s*.088,s*.04]);r.legs.push(leg)
  const shortsCloth=(x,y,z)=>khaki(s*101+x,y,z)
  const denim=(x,y,z,u,v,t,a)=>{
   let d=(sin(a*9+y*.013)+.46*sin(a*22)+.55*cos(y*.078+a*7))*(1.9+1.5*gauss((y+100)/42,0))
   return [x+u*d,y+3.1*cos(a*4-.44)+1.9*s*sin(a),z+v*d]
  }
  loft(leg,shortsCloth,[[-362,69,77],[-364,99,105],[-356,104,110],[-333,103,109],[-277,105,112],[-195,107,116,2],[-135,108,119,4],[-84,111,125,1],[-46,111,124],[-11,97,96],[7,81,73],[10,25,42]],'lino',88,denim,7)
  wire(leg,'#7c7265',Array.from({length:36},(_,i)=>{let a=i*tau/36;return denim(104*sin(a),-345,111*cos(a),sin(a),cos(a),0,a)}),1.22,'lino',true)
  crease(leg,'#665f58',[[s*44,-63,119],[s*76,-93,95],[s*95,-119,67],[s*106,-132,37]],1.9)
  wire(leg,'#857569',Array.from({length:36},(_,i)=>{let a=i*tau/36;return denim(108*sin(a),-212+6*cos(a+.5*s),118*cos(a)+2,sin(a),cos(a),0,a)}),1.2,'lino',true)
  let pocket=group(leg,'bolsillo_'+s,[s*93,-218,16],[0,s*1.28,-.04*s])
  const pocketCloth=(x,y,z)=>khaki(s*205+z,y-218,16-s*x)
  loft(pocket,pocketCloth,[[-78,39,2],[-74,62,11],[-53,69,16],[54,67,16],[66,67,12],[69,43,9]],'lino',36)
  loft(pocket,pocketCloth,[[21,36,6,14],[25,65,7,16],[45,69,8,15],[68,72,8,12],[72,45,5,11]],'lino',30)
  crease(pocket,'#685f57',[[-62,63,18],[-60,36,19],[0,26,23],[60,36,19],[62,63,17]],1.5)
  crease(pocket,'#877963',[[-48,22,12],[-46,-9,13],[-46,-62,12],[0,-72,11],[46,-62,11],[46,-9,13],[48,22,12]],1.1)
  oval(pocket,'#716656',[0,39,23],[5.3,5.3,2],[],'laton',12)
  let shin=leg.userData.knee=group(leg,'rodilla_'+s,[0,-369,8])
  loft(shin,dermis,[[-426,36,41,2],[-381,40,44,0],[-315,42,45,-5],[-260,50,54,-11],[-173,59,68,-19,s*3],[-108,63,72,-16,s*4],[-56,58,67,-7],[3,66,74,1],[26,68,72,-4],[91,64,59,-8]],'barro',40)
  let shoe=group(shin,'zapato_'+s,[0,-440,28])
  loft(shoe,'#222630',[[-85,49,114,26],[-83,70,146,28],[-74,75,151,29],[-59,76,151,29],[-54,74,147,25]],'goma',48)
  loop(shoe,'#373d45',0,-62,29,76,151,1.8,0,'goma')
  const vamp=[[-59,74,148,28],[-40,75,150,29],[-23,72,144,25],[-11,67,122,16],[5,62,98,-2],[27,56,71,-20],[41,49,54,-25]]
  loft(shoe,'#34414e',vamp,'goma',48,null,5)
  loop(shoe,'#212b36',0,39,-25,49,54,6,1,'goma')
  // Tejido de la pala con su cerco liso, sin cordones.
  const knit=(v,u)=>{
   const [y,w,d,z]=interp(vamp,.27+v*.54),a=(u*2-1)*(.51+.30*v)*(.74+.26*clamp(v*6))
   return [sin(a)*(w+2),y+.9,z+cos(a)*(d+2)]
  }
  patch(shoe,(x,y,z,i)=>C((Math.floor(i/33)+i%33)%2?'#101b25':'#626e7a'),'lino',38,32,knit,false)
  for(let i=0;i<2;i++){
   const pts=Array.from({length:11},(_,k)=>knit(k/10,i))
   wire(shoe,'#202937',pts,1.9,'goma')
  }
  wire(shoe,'#293744',Array.from({length:11},(_,k)=>knit(.87,k/10)),4,'goma')
  let arm=group(body,'brazo_'+s,[s*214,1326,1]);r.arms.push(arm)
  const sleeve=(x,y,z,u,v,t,a)=>{
   const d=(2.1*sin(a*11+y*.012)+2.8*sin(a*6-y*.009))*(1-t)+gauss((y+64)/56,0)*(1.96*cos(a*5+y*.104)+2.78*sin(a*3+y*.023))*(.56+.4*u*s)
   return [x+u*d,y+4.5*s*u*(1-t),z+v*d]
  }
  loft(arm,(x,y,z)=>cloth(x+s*214,1326+y,z),[[-186,54,67],[-184,86,96],[-172,87,96],[-113,83,96],[-48,82,100],[0,81,90],[37,65,78,0,-12*s],[60,37,48,0,-28*s],[74,2,2,0,-52*s]],'lino',96,sleeve,8)
  wire(arm,'#777c83',Array.from({length:34},(_,i)=>{let a=tau*i/34;return sleeve(88*sin(a),-170,97*cos(a),sin(a),cos(a),.26,a)}),1.2,'lino',true)
  loft(arm,dermis,[[-322,14,25,2,s*8],[-299,44,47,2,s*8],[-278,51,55,1,s*8],[-258,52,55,2,s*7],[-210,55,61,3,s*4],[-160,61,64],[-92,63,62]],'barro',36)
  let fore=arm.userData.fore=group(arm,'antebrazo_'+s,[s*8,-277,0])
  loft(fore,dermis,[[-269,17,21,11],[-239,33,33,10],[-207,34,36,10],[-145,42,44,9],[-75,54,60,6],[-33,55,58,3],[-6,52,54,1],[12,50,52,2],[28,44,46,2],[45,15,16]],'barro',36)
  let hand=group(fore,'mano_'+s,[0,-236,10]);r.hands.push(hand)
  loft(hand,dermis,[[-97,14,11,7],[-88,40,19,6],[-66,46,25,5],[-39,44,27,3],[-14,36,28,2],[11,29,27,2],[25,15,17,1]],'barro',28)
  for(let i=0;i<4;i++){
   let x=s*(i-1.5)*21, l=[147,155,148,132][i],w=[11,11.3,10.6,9.3][i]
   sweep(hand,dermis,[[x,-68,4,w*1.17],[x*1.02,-91,7,w],[x*1.06,-l+29,19,w*.91],[x,-l+13,30,w*.84],[x*.98,-l+4,37,w*.72],[x*.97,-l,41,.2]],'barro',12)
  }
  sweep(hand,dermis,[[-s*18,-26,4,19],[-s*39,-42,12,17],[-s*54,-61,18,14],[-s*59,-76,23,11],[-s*58,-88,27,8],[-s*56,-93,29,.2]])
 }
 // Gafas de lectura de pasta clara, ligeramente ladeadas en el escote.
 const frame=group(body,'gafas',[12,1341,135],[.06,0,.112])
 for(let s of [-1,1]){
  let x=12+s*89,y=1350+10*s
  wire(body,'#b9b6aa',[[s*53,1463,-41],[s*85,1449,10],[s*98,1414,61],[x,y+21,120],[x,y,135]],2.45,'goma')
  wire(body,'#d7cdb5',[[x,y+11,130],[x,y,135],[x-s*6,y,135]],2.1,'laton')
  const points=Array.from({length:32},(_,i)=>{
   const a=tau*i/32,sp=v=>Math.sign(v)*abs(v)**.71
   return [s*48+40*sp(cos(a)),19*sp(sin(a)),1-cos(a)**2*2]
  })
  wire(frame,'#b8b8b1',points,2.4,'goma',true)
  crease(frame,'#e1ddcd',[[s*87,8,0],[s*80,14,1],[s*55,19,3],[s*32,18,3],[s*13,14,1]],1.3,'iris')
  crease(frame,'#8d8a82',[[s*80,-13,.5],[s*58,-19,1],[s*33,-19,1],[s*16,-13,-.2]],1.3,'goma')
 }
 wire(frame,'#c7bca6',[[-10,9,0],[0,13,4],[10,9,0]],2.38,'laton')
 enricHead(r);return finish(root,r)
}

// FIN_ENRIC
function createDog(){
 const root=group(null,'Floki'),body=group(root,'cuerpo_floki')
 const head=group(body,'cabeza_floki',[0,680,284]), tail=group(body,'cola',[0,481,-362])
 const r={body,head,tail,legs:[],eyes:[],brows:[],ears:[]}
 const R=rand(2014166),jitter=()=>R()-.5,clamp=x=>min(1,max(0,x)),G=(x,y)=>exp(-x*x-y*y)
 const white='#edece6',snow='#f4f3ee',ivory='#d7d9d6',jet='#10121b',black='#14161f',slate='#232632',honey='#bca17e'
 const wave=(x,y,z)=>sin(x*.23+y*.119+z*.073)+.52*cos(x*.17-y*.18+z*.31)+.32*sin(x*1.14-z*.51+y*.86)
 const fur=(x,y,z)=>C(black).lerp(C(slate),clamp(.17+wave(x,y,z)*.05+.14*cos(z*.043+y*.024)))
 // Penachos cónicos, agrupados en ondas abiertas sobre el manto.
 function lock(p,col,x,y,z,dx,dy,dz,w,bx=0,by=0,bz=0){
  const d=V(dx,dy,dz),a=V(0,0,1).cross(d)
  if(a.lengthSq()<.001)a.set(1,0,0)
  a.normalize()
  const b=d.clone().cross(a).normalize(),k=.35+R()*.38
  const strand=patch(p,col,'pelo',5,4,(v,u)=>{
   let t=sin(v*PI),h=w*(.24*(1-v)+t*(1-v*.7)+.008)
   return V(x+dx*v+bx*t,y+dy*v+by*t,z+dz*v+bz*t).addScaledVector(a,h*cos(tau*u)).addScaledVector(b,h*k*sin(tau*u)).toArray()
  })
  // La iluminación del mechón continúa la del lomo o del cuello.
  const norm=strand.geometry.attributes.normal,position=strand.geometry.attributes.position
  for(let i=0;i<norm.count;i++){
   let x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const directionalNormal=p===body?
    (z>68?V(x/175,(y-472)/377,(z-182)/193):V(x/158,(y-413)/183,(z+87)/436)):
    p===head?V(x/121,(y-16)/157,z/145):p===tail?V(.46,.22,.35):
    p.name.startsWith('oreja')?V(x/57,.46,.91):p.name.startsWith('mancha')?V(Math.sign(x)*.25,.4,1):V(x/64,.1,z/102)
   const a=V().fromBufferAttribute(norm,i).lerp(directionalNormal.normalize(),.86).normalize()
   norm.setXYZ(i,a.x,a.y,a.z)
  }

 }
 // Floki. Arco cigomático ancho y caña nasal estrecha delante del stop.
 const skull=[
  [-108,.7,1,16,0,20],[-102,56,74,14,0,50],[-90,91,97,11,0,53],
  [-81,106,108,8,7,48],[-78,114,111,8,99,47],[-73,123,117,6,137,53],[-65,129,121,5,148,55],
  [-54,132,125,5,153,54],[-34,136,129,3,155,48],[-18,134,133,2,146,42],[-8,132,136,1,127,39],
  [1,130,138,0,85,33],[14,127,138,-1,42,30],[25,125,136,-2,18,29],[37,123,134,-2,6,30],
  [56,123,135,-6,3,33],[81,121,131,-9,0,35],[107,112,119,-12,0,35],
  [130,94,98,-13,0,31],[151,60,67,-11,0,31],[162,32,36,-10,0,31],[165.5,.4,.4,-8,0,31]]
 function section(y){
  let k=0
  while(k<skull.length-2&&skull[k+1][0]<y)k++
  return interp(skull,(k+clamp((y-skull[k][0])/(skull[k+1][0]-skull[k][0])))/(skull.length-1))
 }
 function face(x,y,sec=section(y),c=sqrt(max(0,1-(x/sec[1])**2))){
  let [,w,d,z,l,u]=sec,q=abs(x),h=(q-56)/26
  let snout=l*exp(-((q/u)**(2.76-.34*clamp((y+5)/27))))
  let bone=-8.4*G(h,(y-34)/16)+8.7*G(h,(y-57)/19)+5*G((q-87)/32,(y+2)/26)+3.6*G((q-31)/16,(y+57)/14)
  return z+d*c+clamp(c*2)*(snout+bone)
 }
 function markings(x,y,z){
  let v=wave(x,y,z),q=abs(x),s=Math.sign(x),a=q+.68*v
  let width=11.2+16.2*G((y-111)/42,0)+4.7*G((y-156)/29,0)+2.6*cos(y*.068)+3.6*G((y-12)/14,0)
  let blaze=clamp(.5+(width-abs(x-2.67*sin(y*.048)+2.14)-1.4*v)/6)*clamp((z+38)/20)
  let cut=-20+.32*(q-56)+5.4*sin((q-3)*.075)+v*1.6+3.4*s-6*G((q-63)/12,0)
  let muzzle=clamp(.56+(cut-y)/8)*clamp((z-68-.22*q+3*v)/13)
  let bridge=clamp((z-127+v*1.4)/14)*clamp((43-a-.08*y)/9)
  let bib=clamp((-y-91+v*2)/9)*clamp((z-15)/42)
  let m=max(blaze,muzzle,bridge,bib),f=fur(x,y,z).multiplyScalar(.69+.19*cos(.07*y+x*.012))
  const cheek=G((a-107)/7.6,(y-(14+2.7*s-(a-107)*1.21))/14)+.24*G((a-71)/14,(y-3-(a-71)*.81)/14)
  const tan=G((a-36.6-s)/10,(y-59-2.6*s-(a-37)*.6)/13)
  f.lerp(C('#d0b894'),clamp((cheek*.96+tan*1.37)*(.87+v*.11))*clamp((z-23)/31))
  f.lerp(C('#8a8172'),.45*G((a-66)/20,(y-53-(a-66)*.14)/6)*clamp((z-38)/39))
  let speck=clamp((z-228+10*v+11*G((x-19)/6,0))/39)*clamp((28-q+v*3)/8)*clamp((y+33)/13)
  let chalk=C(snow).lerp(C('#666669'),clamp(.25*v+.46)*G((x-1)/27,(z-265)/24))
  chalk.lerp(C('#2a2a2e'),speck).lerp(C('#4b4644'),.72*G((x-20)/4,(z-251+.75*(x-20))/11)*clamp((y+27)/11))
  chalk.lerp(C('#655853'),.4*G((q-41)/12,(y+54)/17)*clamp((v-1.11)*4))
  return f.lerp(chalk,m).multiplyScalar(.94+.05*v)
 }
 patch(head,markings,'pelo',paraCycles?213:138,paraCycles?270:184,(t,u)=>{
  let A=tau*(u-.5);A-=.438*sin(A)
  let sec=interp(skull,t),[y,w]=sec,c=cos(A),x=w*sin(A)
  let z=face(x,y,sec,c)
  // Una comisura sube al aproximarse a la mejilla, mientras los belfos caen en el extremo.
  y+=(14*G((z-155)/50,(y+73)/14)-3*G((z-240)/50,(y+73)/11))*clamp((z-96)/37)
  return [x,y,z]
 })
 // Parte interior, los labios negros y la barbilla. El extremo del belfo cubre los incisivos.
 sweep(head,(x,y,z)=>C('#1a1117').lerp(C('#70333b'),.8*G((y+77+.25*(z-159))/11,(z-173)/36)),
 [[0,-61,86,6,4],[0,-66,113,61,19],[0,-71,147,53,22],[0,-80,184,42,24],[0,-89,226,32,26],[0,-95,238,23,18],[0,-95,245,13,13],[0,-95,248,1,1]],'boca',42,[0,1,0])
 sweep(head,'#321a1d',[[0,-90,105,24,10],[0,-88,143,58,14],[0,-97,177,52,15],[0,-107,209,46,15],[0,-114,240,31,9],[0,-116,252,4,2]],'boca',28,[0,1,0])
 sweep(head,white,[[0,-63,65,3,3],[0,-86,105,66,23],[0,-103,146,60,18],[0,-116,194,49,13],[0,-128,230,39,12],[0,-130,249,21,10],[0,-129,254,.8,.8]],'pelo',42,[0,1,0])
 for(let s of [-1,1]){
  sweep(head,'#261621',[[s*61,-61,113,.3],[s*59,-60,139,3.2],[s*52,-63,169,2.4],[s*45,-71,195,2.1],[s*39,-77,220,2.6],[s*27,-80,237,1]],'boca',11)
  sweep(head,(x,y,z)=>C('#1d1219').lerp(C('#552d31'),.32+.18*sin(y*.143+z*.074)),[[s*62,-66,121,.3],[s*60,-79,141,3.3],[s*53,-89,173,3.5],[s*48,-99,197,4.2],[s*39,-109,223,5.08],[s*29,-115,240,4.1],[s*6,-120,252,.6]],'boca',12)
  patch(head,(x,y,z)=>C('#88444a').lerp(C('#521c29'),clamp(.35+.16*cos(.23*z)+.45*G((y+64+.24*(z-152))/3,0)+.09*sin(.09*z))),'boca',13,45,(v,t)=>{
   let z=139+90*t,upper=-56-22*t,lower=-71.3-21*t+.79*sin(z*.56)
   let x=60.1-16*t-9*t*t+1.38*sin(PI*v)-1.1*G(v,.15)+.32*sin(z*.53)
   return [s*x,lower+(upper-lower)*v,z]
  },false,s>0)
  patch(head,(x,y,z)=>C('#30171d').lerp(C('#8a3841'),.58*G((y+82)/10,(z-160)/37)),'boca',14,29,(v,k)=>{
   let t=k,z=122+113*t,x=58-16*t-9*t*t-6*sin(PI*v),down=-75-41*t,high=-51-26*t
   return [s*x,down+(high-down)*v,z]
  },false,s>0)
  for(let i=0;i<6;i++){
   let x=s*(51.65-3.17*i),y=-72.1-i*2.85,z=157+i*11.4,r=i===5?4.08:3.51,h=i===5?9.1:5.48+.85*cos(i*2.47)
   sweep(head,(X,Y,Z)=>C('#a57968').lerp(C('#dfc7a6'),clamp(.17+(y-Y)*.097)),[[x,y+5,z,1],[x,y+2,z,r,r*1.39],[x,y-2,z,r*.87,r*1.21],[x+s*.21,y-h,z-1,i===5?.73:1.4],[x+s*.24,y-h-.67,z-1.6,.03,.02]],'boca',11)
  }
 }
 r.tongue=group(head,'lengua',[0,-96,217])
 const tongue=(x,y,z)=>C('#913647').lerp(C('#c06876'),clamp((z+13)/97)).lerp(C('#782d42'),.55*G((x+1)/2.3,(z-50)/28)+.38*G((z+1)/25,0)).multiplyScalar(1+.057*wave(x,y,z))
 let tongueShell=sweep(r.tongue,tongue,[[0,5,-36,27,9],[0,2,6,34,12],[0,-1,31,32,14],[0,-5,48,30,11],[-1,-11,57,29,9],[-2,-20,63,28,8],[-3,-33,66,26,7],[-4,-43,66,21,5],[-5,-49,65,12,4],[-5,-51,65,.7,.5]],'boca',76,[0,1,0],9)
 const Tpos=tongueShell.geometry.attributes.position
 for(let i=0;i<Tpos.count;i++){
  let x=Tpos.getX(i),y=Tpos.getY(i),z=Tpos.getZ(i),w=G((x+1.4-.087*y)/2.6,(z-46)/26)
  Tpos.setXYZ(i,x,y-2.9*w*clamp((y+15)/21),z-1.6*w*clamp((z-48)/25)+.6*G((x-10)/11,(y+31)/12))
 }
 tongueShell.geometry.computeVertexNormals()
 // La trufa es pequeña y redondeada en los extremos. Ollares escotados y un surco central.
 const pit=(x,y)=>G((abs(x)-14.8)/6.7,(y+31-(abs(x)-15)*.36)/4.3)
 loft(head,(x,y,z)=>C('#11131b').lerp(C('#2a2b31'),clamp((y+41)/43)*.67+wave(x,y,z)*.055).lerp(C('#030306'),clamp(2*pit(x,y))),[
  [-52,.8,2,290],[-50,11,10,290],[-45,20,16,289],[-38,26,19,288],[-28,28.7,20.5,286],[-18,27.7,19,285],[-11,22,14,283],[-7,12,8,280],[-6,.5,1,279]],'trufa',paraCycles?116:72,
  (x,y,z,s,c)=>[x,y,z-max(0,c)*(12.8*pit(x,y)+1.9*G(x/1.49,(y+44)/11))],paraCycles?11:7)
 for(let s of [-1,1]){
  sweep(head,'#22232d',[[s*6,-34,304,.37],[s*9,-29,304.5,1.05],[s*16,-25,303,1.31],[s*22,-26,299,1.17],[s*26,-31,291,.12]],'trufa',11)
 }
 sweep(head,'#34272b',[[0,-47,295,.35],[0,-55,285,.65],[0,-67,277,.96],[0,-78,252,.98]],'boca',8)


 // Ojos almendrados con poco blanco visible. Las dos manchas son de distinta forma.
 for(const s of [-1,1]){
  const yc=s>0?36:34,xc=s*56,zc=face(xc,yc)
  const eye=group(head,'mirada_Floki'+(s<0?'_I':'_D'),[xc,yc,zc-1.42],[0,s*.45,s*(s>0?.097:.082)]);r.eyes.push(eye)
  const lens=(x,y)=>8.4-.021*x*x-.032*y*y
  const shape=(v,u,p)=>{let x=(u*2-1)*p,y=(v-.52)*p*.814*(1-(x/p)**2)**.88;return [x,y,lens(x,y)]}
  patch(eye,(x,y,z)=>{
   let a=Math.atan2(y,x),d=sqrt((x+s*.74)**2+(y-.53)**2)
   let iris=C('#382217').lerp(C('#8a552b'),clamp(.59-y*.072+.22*sin(45*a+cos(d*.91))+.12*sin(71*a)+.11*sin(26*a-.5*d)))
   iris.lerp(C('#241819'),clamp((d-9.78)/2.58)).lerp(C('#0f0c14'),clamp((7.5-d)/1.16))
   return iris.multiplyScalar(1-.48*clamp((y+.34)/5.7)).lerp(C('#f7eee3'),clamp(1.48*G((x+3.1)/1.44,(y-2.6)/1.34)))
  },'iris',paraCycles?41:22,paraCycles?89:50,(v,u)=>shape(v,u,16.9),false)
  for(let l of [-1,1]){
   let pts=Array.from({length:15},(_,i)=>[...shape(l<0?0:1,i/14,16.9),i===0||i===14?.5:l>0?1.66:1.32])
   sweep(eye,l>0?'#0c0b10':'#271d22',pts,'goma',9,[0,0,1],2)
   patch(eye,(x,y,z)=>C('#1d171b').lerp(C(slate),clamp(abs(y)/12)),'goma',7,37,(t,k)=>{
    let [x,y,z]=shape(l<0?0:1,k,16.9)
    return [x+t*(k-.5)*8,y+l*(.7+6.6*sin(k*PI))*t,z-8.3*t*t]
   },false,l<0)
  }
  if(paraCycles){
   oval(eye,'#f1e9d8',[-3.73,2.4,lens(-3.73,2.4)+.07],[1.08,.94,.33],[],'iris',12)
  }else{
   oval(eye,'#f9f2df',[-3.4,2.4,lens(-3.4,2.4)],[1.22,1.15,.42],[],'iris',12)
   oval(eye,'#dcd1bc',[4,3.7,lens(4,3.7)],[.48,.43,.24],[],'iris',9)
  }
  let by=s>0?62:58,brow=group(head,'mancha_'+s,[s*50,by,0]);r.brows.push(brow)
  for(let i=0;i<19;i++){
   let a=jitter()*17,x=(35+a)*s,y=58+a*.69+jitter()*16+2*s,z=face(x,y)
   let dx=s*(3+R()*5),dy=5+R()*6
   lock(brow,['#dac3a0','#bfa483','#e1cba5','#bea379'][i%4],x-s*50,y-by,z-1.3,dx,dy,face(x+dx,y+dy)-z,.52+R()*.86,0,0,1.44)
  }
  // Oreja plegada hacia atrás, con dos planos unidos por una vuelta clara.
  const ear=group(head,'oreja_'+s,[s*98,95,-30]);r.ears.push(ear)
  ear.scale.set(1.16,1.04,1.45)
  sweep(ear,fur,[[-s*48,-17,13,9,10],[-s*11,2,7,33,26],[s*10,3,-8,39,29],[s*23,-12,-30,37,32],[s*34,-31,-54,28,30],[s*39,-49,-70,18,24],[s*44,-62,-85,3,6]],'pelo',31,[0,1,0])
  sweep(ear,fur,[[s*6,1,7,30,29],[s*18,-19,1,32,28],[s*23,-34,-16,27,24],[s*30,-43,-34,19,15],[s*37,-49,-49,5,4]],'pelo',21,[0,1,0])
  const pad=(x,y,z)=>{
   let k=G((s*x-53)/16,(y+21+.58*(s*x-48))/25)
   return C(jet).lerp(C('#958d81'),clamp(k*(.87+.15*wave(x,y,z))))
  }
  sweep(ear,pad,[[-s*26,13,19,1,1],[-s*2,22,18,16,13],[s*22,16,5,21,19],[s*42,-5,-22,27,18],[s*54,-31,-42,21,14],[s*55,-53,-57,13,9],[s*48,-61,-67,.5,.5]],'pelo',33,[0,0,1])
  for(let i=0;i<8;i++){
   const f=R(),a=jitter()
   lock(ear,[black,jet,'#1c1e28'][i%3],s*(9+f*35+a*25),26-f*58,19-f*37,s*(26-22*f+10*a),-32-R()*13,-27-R()*18,1.5+R()*3,4*s,0,3)
  }
  for(let i=0;i<5;i++){
   const f=R(),a=jitter()
   lock(ear,['#616063','#aaa395','#c5bca8','#7c7368'][i%4],s*(29+f*22+a*9),8-f*27+a*8,13-f*24,s*(14-8*f+8*a),-13-R()*19,-14-R()*13,1+R()*2,4*s,0,4)
  }
  for(let i=0;i<(paraCycles?49:170);i++){
   const f=R(),x=s*(108+R()*19),y=43-95*f,z=face(x,y)-R()*42
   lock(head,i%4?black:slate,x,y,z,s*(12+R()*23),-44-61*R(),-18-R()*45,2.1+4*R(),s*(3+7*R()),2,6)
  }
 }
 for(let s of [-1,1])for(let i=0;i<13;i++){
  let x=s*(23+i*1.74),y=-40+8*sin(i*2.7)-i*1.89,z=face(x,y)
  let len=28+16*sin(i*1.72)
  sweep(head,i%3?'#ece7d9':'#8c7762',[[x-s,y,z,.22],[x+s*len*.42,y+1.6,z+8,.157],[x+s*len*.93,y+.41,z+9,.095],[x+s*len*1.43,y-4-i,z+1,.02]],'lino',5,[0,0,1],2)
 }
 // Detalle del contorno con cintas de cinco tramos, pegadas al origen del pelo.
 const nextHair=rand(2174096)
 for(let i=0;i<719;i+=3){
  const side=i%2?1:-1
  const sideburn=i<370,top=i>659
  const y=sideburn?45-nextHair()*87:top?116+nextHair()*30:22+nextHair()*88
  const x=sideburn?side*(section(y)[1]-nextHair()*24-5):side*(top?nextHair()*69:4+nextHair()*79)
  const z=face(x,y)
  const c0=markings(x,y,z),tint=c0.clone().multiplyScalar(.78+.36*nextHair())
  const L=nextHair(),rnd=nextHair()-.5
  const w=(.38+nextHair()*.93)*(sideburn?1.12:.51)
  const dx=side*(sideburn?11+26*L:3+6*L)+8*rnd
  const dy=sideburn?(-52-48*L)*(tint.r>.057?.41:1):(top?6:9)+7*L
  const dz=sideburn?(-24-nextHair()*39)*(tint.r>.057?.53:1):0
  const stroke=patch(head,()=>tint,'pelo',5,1,(v,u)=>{
   const ph=sin(v*PI),h=(.5-u)*2*w*(.12*(1-v)+ph*(1-.66*v)+.023)
   let a=x+dx*v+(dy<0?1:-1)*h+ph*(rnd*2.7+side*(sideburn?5.12:.4))
   let b=y+dy*v+.61*ph
   let c=sideburn?z-.7+dz*v+ph*4:face(a,b)-.11+ph*1.94
   return [a,b,c]
  },false)
  const n=stroke.geometry.attributes.normal
  const normal=V(x/121,(y-16)/157,z/145).normalize()
  for(let j=0;j<n.count;j++)n.setXYZ(j,normal.x,normal.y,normal.z)
 }

 // Lomo redondeado y falda negra larga. Los hombros entran bajo la gorguera.
 const back=[[0,422,-463,2,2],[0,426,-434,97,102],[0,419,-350,154,166],[0,421,-257,170,178],[0,437,-164,171,166],[0,444,-75,173,186],[0,440,17,180,211],[0,438,110,184,229],[0,442,207,168,219],[0,445,280,113,139],[0,447,311,2,2]]
 sweep(body,fur,back,'pelo',62,[0,1,0],5)
 for(let s of [-1,1]){
  for(let i=0;i<(paraCycles?179:255);i++){
   const t=.14+R()*.67,[,y,z,w,d]=interp(back,t),a=.32+R()*1.65
   let len=paraCycles?73+R()*85:103+R()*105,dx=49*cos(a)*s+jitter()*40,dz=-34-R()*75
   let x=w*sin(a)*s,dy=-len*sin(a)
   let tint=fur(x,y,z).multiplyScalar(.73+R()*.5)
   lock(body,()=>tint,x*.94,y+d*cos(a)*.95,z,dx,dy,dz,paraCycles?2+R()*6:3+R()*9,s*(12+R()*7),9*cos(a),jitter()*19)
  }
 }
 // Cuello de perfil inclinado, abertura del peto y capas de pelo blanco.
 const ruff=[[208,15,12,270],[252,80,74,268],[315,121,112,265],[392,158,148,245],[470,177,170,223],[552,182,193,201],[617,172,183,187],[662,141,155,181],[698,99,106,180],[714,46,46,183],[718,1,1,185]]
 const bib=(x,y,z)=>C(white).lerp(C('#a9a8a4'),clamp(.29+.086*wave(x,y,z)+.18*cos(.05*y+.056*x)+.19*sin(Math.atan2(x,z-205)*49+sin(y*.034)+x*.086)+.11*cos(Math.atan2(x,z-205)*25+y*.027)))
 loft(body,bib,ruff,'pelo',152,(x,y,z,s,c,t,a)=>{
  let d=sin(a*25+sin(a*5+t*13))*2.4+sin(a*15+t*5)*3+sin(a*37+t*8)+.8*cos(63*a+11*t)
  return [x+s*d,y+3*c,z+c*d]
 },6)
 for(let i=0;i<865;i+=3){
  let t=.26+R()*.59,[y,w,d,z]=interp(ruff,t),a=jitter()*tau,s=sin(a),c=cos(a)
  let len=(52+R()*84)*(1.02+.18*c),bend=(R()*7+9)
  let x=s*(w-9),sz=z+c*(d-9),dx=s*(12+t*14)+jitter()*45
  let dz=c*(33-17*t)-25+19*jitter()
  let tint=bib(x,y,sz).multiplyScalar(.82+.24*R())
  lock(body,()=>tint,x,y,sz,dx,-len,dz,1.75+R()*5.6,s*bend+15*jitter(),8,c*bend+8*jitter())
 }
 // Hebras exteriores de la gorguera que siguen el sentido del pelo largo del pecho.
 const roll=rand(903305)
 for(let i=0;i<629;i+=3){
  const t=.24+roll()*.52,[y,w,d,z]=interp(ruff,t),a=(roll()-.5)*4.45,s=sin(a),c=cos(a)
  let len=61+roll()*89,bend=9+roll()*14,dx=28*s+32*(roll()-.5)
  let dz=c*(31+13*roll())-19,band=.62+roll()*1.27
  let tint=bib(s*w,y,z+c*d).multiplyScalar(.88+.274*roll())
  const strand=patch(body,()=>tint,'pelo',5,1,(v,u)=>{
   let ph=sin(v*PI),h=(.5-u)*2*band*(.08*(1-v)+ph*(1-.66*v)+.022),mix=bend*ph+2.3*sin(6.7*v+a*12)
   return [s*(w-1+mix)+dx*v+h*c,y-v*len+7*ph,z+c*(d-1+mix)+dz*v-h*s]
  },false)
  const n=strand.geometry.attributes.normal
  const b=V(s,(y-463)/412,c).normalize()
  for(let j=0;j<n.count;j++)n.setXYZ(j,b.x,b.y,b.z)
 }

 for(let x of [-115,115])for(let z of [-287,185]){
  let rear=z<0,s=Math.sign(x),leg=group(body,'pata_'+r.legs.length,[x,388,z]);r.legs.push(leg)
  if(rear){
   sweep(leg,fur,[[0,164,-12,4,5],[0,109,-10,62,107],[0,10,5,85,134],[0,-68,12,79,122],[0,-130,16,66,95],[0,-187,-19,44,64],[0,-208,-59,36,35],[0,-223,-63,24,17]],'pelo',32)
   sweep(leg,(x,y,z)=>C('#c3a17a').lerp(C(white),clamp((-y-251+5*wave(x,y,z))/17)),[[0,-175,-26,34,41],[0,-205,-61,38,38],[0,-245,-66,32,31],[0,-283,-51,28,30],[0,-339,-31,30,31],[0,-357,-30,20,21]],'pelo',27)
   for(let i=0;i<60;i++){
    let a=R()*PI,u=R()
    lock(leg,black,s*67*sin(a),5-113*u,103*cos(a),s*(12+jitter()*19),-76-R()*60,-50+jitter()*56,paraCycles?R()*4+2:R()*5+3,s*8,6,6)
   }
  }else{
   // Una media crema en el antebrazo derecho como en las fotos del jardín.
   const stockings=(x,y,z)=>{
    let v=wave(x,y,z),edge=(s<0?-154:-112)+x*.19+v*7
    let c=C(white).lerp(C('#d2b88e'),s<0?.65*clamp((y+324+v*8)/39):.03)
    return c.lerp(fur(x,y,z),clamp((y-edge)/10))
   }
   loft(leg,stockings,[[-367,17,22,17],[-348,33,38,11],[-326,34,40,8],[-287,31,34,8],[-240,33,35,6],[-181,38,39,2],[-122,47,51,0],[-75,60,65,2],[-21,72,78,3],[48,75,83,4],[119,53,59,3],[167,12,13,0]],'pelo',34,null,4)
   for(let i=0;i<38;i++){
    const a=R()*PI
    lock(leg,black,s*62*sin(a),-21-66*R(),65*cos(a),s*jitter()*21,-57-42*R(),-29+jitter()*24,4+R()*10,s*7,5,4)
   }
  }
  // Patas ovaladas con dedos redondos y un arco bajo en el empeine.
  let pz=rear?-3:41
  loft(leg,ivory,[[-387,26,37,pz-6],[-381,44,61,pz-6],[-365,46,63,pz-7],[-344,43,59,pz-10],[-322,36,37,pz-19],[-314,24,24,pz-25],[-312,1,1,pz-26]],'pelo',30)
  for(let i=0;i<4;i++){
   let d=i-1.5
   oval(leg,white,[d*20,-366+abs(d)*1.8,pz+36-14*abs(d)],[19,22,39],[0,d*.12,0],'pelo',14)
  }
 }
 // La cola nace ancha, cae hacia los corvejones y termina en un pincel blanco.
 const plume=[[0,0,28,49,47],[18,10,-50,60,57],[49,-20,-136,72,72],[72,-87,-199,78,78],[112,-166,-254,83,81],[154,-231,-306,71,74],[199,-277,-350,51,57],[248,-284,-392,24,31],[282,-277,-418,.2,.3]]
 const tip=(x,y,z)=>fur(x,y,z).lerp(C(white),clamp((-z-333+(x-179)*.26+wave(x,y,z)*7)/15))
 sweep(tail,tip,plume,'pelo',36,[0,1,0],6)
 for(let i=0;i<153;i+=3){
  const f=.07+R()*.81,[x,y,z,w,d]=interp(plume,f),a=tau*R(),c=cos(a),s=sin(a)
  let px=x+s*w*.87,py=y+c*d*.75,pz=z-d*c*.42
  let tint=tip(px,py,pz)
  lock(tail,()=>tint,px,py,pz,31+R()*25+s*15,-86+66*f+23*jitter(),-27-R()*49,4+R()*12,s*17,c*15,-c*11)
 }
 return finish(root,r)
}

// FIN_FLOKI
function act(root,action){root.userData.rig.action=action}
// Cinemática de dos segmentos para que la palma encuentre la coronilla en la pose de la pareja.
function caricia(r,t,amount,q,pet){
 const body=r.body,arm=r.arms[1],fore=arm.userData.fore,hand=r.hands[1]
 const axis=V(0,1,0),Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
 const yaw=ang=>Q(0,ang*PI/180,0)
 const base=V(0,896,0),lean=Q(.32,-.035+.185,-.315)
 const dest=base.clone().sub(V(0,891,0).applyQuaternion(lean))
 body.quaternion.slerp(lean,amount);body.position.lerp(dest,amount)
 r.head.quaternion.slerp(Q(.32,.68,-.08),amount)
 for(let i=0;i<2;i++){
  const leg=r.legs[i],s=i?1:-1
  const p=V(s*99,896,0).applyQuaternion(yaw(-2)).sub(dest).applyQuaternion(lean.clone().invert())
  leg.position.lerp(p,amount)
  leg.quaternion.slerp(lean.clone().invert().multiply(Q(0,s*.088-.035,s*.04)),amount)
 }
 // El movimiento de la cabeza se calcula con las mismas claves que en el clip de Floki.
 const tilt=Q(-.043+.03*sin(2*q)-.24*pet,.034+.11*sin(q),.061+.035*sin(2*q)+.08*pet*sin(t*6))
 const torso=Q(-pet*.04,0,0)
 const point=V(18*sin(t*5.4),156.044-2.196*cos(t*5.4),16.186+9.569*cos(t*5.4)).applyQuaternion(tilt).add(V(0,680,284)).applyQuaternion(torso)
 point.y+=-1+3*sin(2*q)+pet*9*abs(sin(t*7))
 point.applyQuaternion(yaw(-27)).add(V(715,0,83)).applyQuaternion(yaw(-9))
 const normal=V(0,1,.10).applyQuaternion(tilt).applyQuaternion(torso).applyQuaternion(yaw(-36)).normalize()
 const toward=V(.51,0,.91);toward.addScaledVector(normal,-normal.dot(toward)).normalize()
 const rotHand=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(toward.clone().cross(normal),toward.clone().negate(),normal.clone().negate())).multiply(Q(.00452,-.03704,0))
 const wrist=point.clone().sub(V(0,-66,27).applyQuaternion(rotHand))
 const shoulder=arm.position.clone().applyQuaternion(lean).add(dest)
 const AB=fore.position.length(),BC=hand.position.length()
 const dir=wrist.clone().sub(shoulder);let l=Math.min(AB+BC-2,dir.length());dir.normalize()
 const along=(AB*AB+l*l-BC*BC)/(2*l),off=sqrt(Math.max(0,AB*AB-along*along))
 const right=V(.22,.01,-1);right.addScaledVector(dir,-right.dot(dir)).normalize()
 const elbow=shoulder.clone().addScaledVector(dir,along).addScaledVector(right,off)
 const pointAt=(start,end)=>new T.Quaternion().setFromUnitVectors(start.clone().normalize(),end.normalize())
 const upper=pointAt(fore.position,elbow.clone().sub(shoulder))
 const lower=pointAt(hand.position,wrist.clone().sub(elbow)).multiply(Q(0,-.8,0))
 
 arm.quaternion.slerp(lean.clone().invert().multiply(upper),amount)
 fore.quaternion.slerp(upper.clone().invert().multiply(lower),amount)
 hand.quaternion.slerp(lower.clone().invert().multiply(rotHand),amount)
}
function updateCharacter(root,t,dt,walk=false,animate=true){
 let r=root.userData.rig,h=!!r.arms,a=r.action,cycle=t*(h?6.6:9.2)
 if(h){
  r.body.position.set(0,5,0)
  r.legs.forEach((g,i)=>{let s=i?1:-1;g.position.set(s*99,891,0);g.rotation.set(0,s*(i?.105:.185),s*(i?.029:.061))})
 }
 let e=walk?0:Math.min(1,Math.max(0,Math.min(t,3.2-t)/.52));e=e*e*(3-2*e)
 let wave=a==='Saludar'?e:0,present=a==='Presentar'?e:0,pet=a==='Caricia'?e:0,listen=a==='Escuchar'?e:0
 let q=walk?0:t*tau/6,blink=walk?0:Math.max(0,1-Math.abs(t-1.625)/.125,1-Math.abs(t-4.25)/.12)
 r.eyes.forEach(g=>g.scale.y=1-.934*blink)
 r.brows.forEach((g,i)=>g.position.y=h?(i?69+4*wave:67+3*present)+(i?1.2:-.9)*sin(2*q):i?62+5*listen:58+4*pet)
 r.body.position.y=(h?5:-1)+(walk?(h?12:8)*abs(sin(cycle)):3*sin(2*q)+pet*9*abs(sin(t*7)))
 r.body.rotation.set((walk?-.02:0)-pet*.04,walk?.04*sin(cycle):h?-.035-.15*present:0,(walk?.02*sin(cycle):h?.023:0))
 r.legs.forEach((g,i)=>{
  let phase=cycle+(h?i*PI:[0,PI,PI,0][i])
  g.rotation.x=walk?sin(phase)*(h?.36:.31):0
  if(!walk){
   g.position.y=(h?891:388)-(r.body.position.y-(h?5:-1))+sin(r.body.rotation.x)*g.position.z-sin(r.body.rotation.z)*g.position.x
  }else g.position.y=h?891:388
  if(h)g.userData.knee.rotation.x=walk?.42*max(0,sin(phase+.44)):0
 })
 if(h){
  r.head.rotation.set(.024*sin(2*q)+wave*.04*sin(t*4)+.018,-.035+.092*sin(q)-.36*present,.076+.015*cos(q)+.125*wave+.069*present)
  r.arms.forEach((g,i)=>{
   let s=i?1:-1,w=i?wave:0,p=i?0:present,u=walk?sin(cycle+i*PI):0
   g.rotation.set(-.18*u+.085-.40*w-.32*p,0,s*((i?.169:.116)+1.17*w+.48*p))
   g.userData.fore.rotation.set((i?-.176:-.205)-.39*w-.84*p+.074*u,.1*s,s*((i?-.077:-.102)+1.55*w+.53*p+.20*w*sin(t*8)))
   r.hands[i].rotation.set(.069,-s*(i?.77:1.04)*(1-w)+.88*p,s*(-.076+.14*w*sin(t*8)))
  })
  if(a==='Acariciar'){
   let f=Math.min(1,Math.max(0,Math.min(t,3.2-t)/.83));f=f*f*(3-2*f)
   caricia(r,t,f,q,e)
  }
 }else{
  r.head.rotation.set(-.043+.03*sin(2*q)-.24*pet+.046*listen,.034+.11*sin(q)-.18*listen,.061+.035*sin(2*q)-.39*listen+.08*pet*sin(t*6))
  r.tail.rotation.set(.05+.22*pet,.24*sin(5*q)+.65*pet*sin(t*11)+.16*listen*cos(t*7),.08*sin(4*q))
  r.tongue.rotation.x=.066*sin(q*9)+.22*pet*abs(sin(t*6))
  r.ears.forEach((g,i)=>g.rotation.set(i?.024:-.046,.028,(i?.05:-.034)+(i?1:-1)*(.18*listen+.125*pet*sin(11*t)+.024*sin(q*6))))
 }
}

return {createFather,createDog,act,updateCharacter}}
