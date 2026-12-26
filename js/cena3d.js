// Desenho isométrico 3D do laboratório. Só desenha: recebe o cenário S e o resultado r do modelo e não faz conta de ambiência.
// Eixos em metros: x é a largura do corte (como r.x), y a altura e z o comprimento; o fundo do galpão é z negativo.
// A maquete é uma fatia de um galpão comprido: a sombra é a do galpão inteiro, por isso bate com a faixa de sol do modelo.
import*as T from'./three.module.min.js';
import{FORMAS,malha}from'./bichos3d.js';
import{veste}from'./materiais3d.js';
import{vive}from'./vaca3d.js';
import{bioma,BIOMAS,PLANTAS,planta,silhueta}from'./paisagem.js';
const EL=30*Math.PI/180,FD=9; // elevação da vista e comprimento da fatia
// Por espécie. z: plano do animal principal. corte: onde o telhado opaco começa. larg: largura mínima do terreno. sobe: altura do piso acima do chão.
// h e hc: tamanho da malha (cm) do animal principal e dos companheiros. perto: quanto a vista aproxima, em relação à vaca.
const POR={leite:{},corte:{larg:(W,b)=>W+2*b+10.5},frango:{z:-1.4,corte:-7.7,h:.55,hc:1.5,perto:.32},postura:{z:-.62,corte:-5.6,h:.55,hc:1.3,perto:.34},suino:{h:1.3,hc:2,perto:.7},ovino:{h:1.3,hc:2.2,perto:.72},caprino:{h:1.2,hc:1.9,perto:.72,sobe:1.5,larg:W=>W+8.4},equino:{perto:1.05},bufalo:{larg:(W,b)=>W+2*b+12}};
const por=k=>({z:-1.7,corte:-4.6,h:2,hc:3.6,perto:1,sobe:0,...POR[k]});
// Lugar do animal principal: onde a instalação só tem alguns lugares possíveis, vale o mais próximo da posição escolhida.
export function lugar(S,r){
 const W=S.larg,x=r.x,z=por(S.esp).z,v=x<0?-1:1;
 if(S.esp=='suino')return{x:v*Math.max(1.45,Math.min(W/2-.85,Math.abs(x))),y:0,z,lado:-v};
 if(S.esp=='equino'){const D=W/2-Math.min(4,(W-1.6)/2);return{x:v*Math.max(D+1.3,Math.min(W/2-1.3,Math.abs(x))),y:0,z,lado:-v}}
 if(S.esp=='postura'){let m=null;for(const c of fileiras(W))for(const[y,q]of[[.7,.62],[1.7,.3]])for(const l of[-1,1]){const X=c+l*q;if(y>1&&(!m||Math.abs(X-x)<Math.abs(m.x-x)))m={x:X,y,z,lado:l}}return m}
 return{x,y:0,z,lado:1}}
const fileiras=W=>{const n=Math.max(1,Math.floor((W-1)/2.5));return Array.from({length:n},(_,i)=>(i-(n-1)/2)*W/n)};
export function cria(canvas){
 const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
 const cena=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,200),fixo=new T.Group();let obra=new T.Group(),ceu=new T.Group();cena.add(obra,ceu,fixo);
 const M=(c,o)=>new T.MeshLambertMaterial({color:c,...o});
 const MAD=veste(M('#b9824c'),'madeira',1.1,.95,true),CONC=veste(M('#d3ccbb'),'concreto',2.2,.75),ALV=veste(M('#f0e7d2'),'concreto',1.6,.4),VIDRO=M('#f0e7d2',{transparent:true,opacity:.38,depthWrite:false}),PALHA=veste(M('#d9bd80'),'cama',1.3,.85),METAL=M('#dfe5e6'),RACAO=M('#7f9a3c'),GRAMA=veste(M('#8fb552'),'grama',2.4,.7),TERRA=[veste(M('#a9784a'),'terra',2,.8),veste(M('#7d5533'),'terra',2.6,.8)],ESCURO=M('#3d4a4e'),TUFO=M('#fff');
 const CASTOR=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}); // não aparece, só faz sombra
 const PELE=M('#fff',{vertexColors:true}),OLHO=M('#0a0706'),BRINCO=M('#f2b72b');
 const caixa=new T.BoxGeometry(1,1,1);
 let parte=''; // nome da parte que está sendo montada: é o que a dica usa quando o aluno toca no desenho
 const poe=(g,m,x,y,z,s=true,p=obra)=>{const o=new T.Mesh(g,m);o.userData.p=parte;o.position.set(x,y,z);o.castShadow=s;o.receiveShadow=true;p.add(o);return o};
 const box=(w,h,d,m,x,y,z,s,p)=>{const o=poe(caixa,m,x,y,z,s,p);o.scale.set(w,h,d);return o};
 const Y1=new T.Vector3(0,1,0),viga=(a,b,l,e,m)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),o=box(l,A.distanceTo(B),e,m,0,0,0,false);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(Y1,B.sub(A).normalize());return o};
 const sorte=s=>()=>(s=(s*16807)%2147483647)/2147483647;
 // luz
 const sol=new T.DirectionalLight('#fff1d6',0),amb=new T.HemisphereLight('#fff','#b9b48f',1.7);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.radius=2.5;sol.shadow.bias=-.0004;sol.shadow.normalBias=.02;cena.add(sol,sol.target,amb);
 // sol do céu
 const DISCO=new T.MeshBasicMaterial({color:'#ffc421',transparent:true}),HALO=new T.MeshBasicMaterial({color:'#ffc421',transparent:true,depthWrite:false}),LINHA=new T.MeshBasicMaterial({color:'#1c2a33',transparent:true,opacity:.6}),ANEL=new T.MeshBasicMaterial({color:'#1c2a33',transparent:true,opacity:.28});
 const disco=new T.Mesh(new T.SphereGeometry(.55,24,16),DISCO),halo=new T.Mesh(new T.CircleGeometry(.95,32),HALO);fixo.add(disco,halo);disco.userData.p=halo.userData.p='sol';
 const FAIXA=new T.MeshBasicMaterial({color:'#ffcf3a',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),faixa=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),FAIXA);fixo.add(faixa);
 // mapa de calor: uma cor por posição na largura do galpão, estendida pelo comprimento
 const NM=48,DADO=new Uint8Array(NM*4),TMAPA=new T.DataTexture(DADO,NM,1);TMAPA.colorSpace=T.SRGBColorSpace;TMAPA.magFilter=TMAPA.minFilter=T.LinearFilter;
 const mapa3=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:TMAPA,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));mapa3.visible=false;mapa3.renderOrder=1;fixo.add(mapa3);
 // feixe: por onde o sol passa entre a mureta e o beiral, no corte onde está o animal
 const FEIXE=new T.MeshBasicMaterial({color:'#ffcf3a',transparent:true,depthWrite:false,side:T.DoubleSide}),feixe=new T.Mesh(new T.BufferGeometry(),FEIXE);feixe.renderOrder=2;fixo.add(feixe);
 const poeFeixe=(S,r,z)=>{const w=S.larg/2,X=w+S.bei,k=r.k;feixe.visible=r.dia&&r.dni>0&&k>.02;if(!feixe.visible)return;
  const em=(x,y)=>{const f=x-y*k;return f>=-w?[f,0]:[-w,y-(x+w)/k]},B=em(X,r.he),C=em(w,r.m);if(r.he-S.bei/k<=r.m){feixe.visible=false;return}
  const p=[[X,r.he],B];if(B[1]>0&&C[1]<=0)p.push([-w,0]);p.push(C,[w,r.m]);const P=[];for(let i=1;i<p.length-1;i++)for(const[x,y]of[p[0],p[i],p[i+1]])P.push(r.sg*x,y,z);feixe.geometry.dispose();feixe.geometry=new T.BufferGeometry();feixe.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3))};
 // animais
 const GB=new Map(),geoB=(k,h)=>{const c=k+h;if(!GB.has(c))GB.set(c,malha(k,h));return GB.get(c)};
 const bicho=(k,h)=>{const g=new T.Group(),F=FORMAS[k],a=parte;parte='animal';poe(geoB(k,h),PELE,0,0,0,true,g);for(const[x,y,z,r]of F.olhos)for(const s of[-1,1])poe(new T.SphereGeometry(r/100,12,8),OLHO,x/100,y/100,s*z/100,false,g);if(F.brinco)box(.07,.07,.012,BRINCO,...F.brinco.map(v=>v/100),false,g);parte=a;return g};
 const COR=new T.Color();const RAIO=new T.Raycaster();let principal=null,qual='',vivaP=null,rebanho=[],verde=[],balanco=0;
 // cobertura: telhas de barro uma a uma; as outras, chapas onduladas ou trapezoidais
 const casca=(()=>{const g=new T.CylinderGeometry(.115,.098,.425,7,1,true,0,Math.PI);g.rotateY(-Math.PI/2);return g})();
 // duas águas entre as distâncias u0 e u1 do eixo; rg é a altura em que as duas se encontram
 function aguas(S,u0,u1,rg,cor){const CORTE=por(S.esp).corte,TLH=(o)=>veste(M(cor,o),'telha',3,[.55,.8,.42,.3,.24][S.telha]);
  const tg=S.inc/100,mv=u1-u0,um=(u0+u1)/2,inc=Math.atan(tg),comp=mv/Math.cos(inc),z0=CORTE,z1=-FD-.25,L=z0-z1,rnd=sorte(5),c0=new T.Color(cor);
  for(const s of[-1,1]){
   const base=box(comp,S.telha==4?.1:.03,L,M(c0.clone().multiplyScalar(S.telha?.92:.7)),s*um,rg-tg*um+.05,(z0+z1)/2,false);base.rotation.z=-s*inc;
   // parte cortada: transparente, com o contorno
   const fan=poe(new T.PlaneGeometry(comp,.35-z0),new T.MeshBasicMaterial({color:cor,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}),s*um,rg-tg*um+.05,(.35+z0)/2,false);fan.rotation.set(-Math.PI/2,s*inc,0,'ZYX');fan.rotation.set(-Math.PI/2,0,0);fan.geometry.rotateX(-Math.PI/2);fan.rotation.set(0,0,-s*inc);fan.receiveShadow=false;fan.renderOrder=3;}
  for(const s of[-1,1]){const a=[s*u0,rg-tg*u0+.05,.35],b=[s*u1,rg-tg*u1+.05,.35];viga(a,b,.06,.06,M(cor));viga(b,[b[0],b[1],z0],.05,.05,M(cor));if(u0)viga(a,[a[0],a[1],z0],.05,.05,M(cor))}
  if(S.telha==0){const pz=.21,py=.36,nz=Math.floor(L/pz),ny=Math.ceil(comp/py),im=new T.InstancedMesh(casca,veste(M('#fff',{side:T.DoubleSide}),'telha',2.4,.6),nz*ny*2),o=new T.Object3D(),c=new T.Color(),m=new T.Matrix4();let n=0;
   for(const s of[-1,1])for(let j=0;j<ny;j++)for(let i=0;i<nz;i++){const u=u0+(j+.5)*mv/ny,ey=new T.Vector3(-s*Math.cos(inc),Math.sin(inc),0),ex=new T.Vector3(0,0,-s),ez=new T.Vector3().crossVectors(ex,ey);o.position.set(s*u,rg-tg*u+.09,z0-(i+.5)*pz);o.quaternion.setFromRotationMatrix(m.makeBasis(ex,ey,ez));o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n++,c.copy(c0).offsetHSL((rnd()-.5)*.012,-.12+(rnd()-.5)*.1,(rnd()-.5)*.07))}
   im.receiveShadow=true;im.userData.p=parte;obra.add(im)}
  else{const pe=[.177,.25,.25,.5][S.telha-1],N=Math.round(L/pe),amp=S.telha==1?.03:.035,pt=[];for(let i=0;i<N;i++)for(const[f,a]of S.telha==1?[[0,0],[.25,.7],[.5,1],[.75,.7]]:[[0,0],[.55,0],[.65,1],[.9,1]])pt.push([(i+f)*L/N,a*amp]);pt.push([L,0]);
   for(const s of[-1,1]){const P=[],I=[];pt.forEach(([z,y],i)=>{P.push(0,y,-z,comp,y,-z);if(i){const a=i*2;I.push(a-2,a-1,a,a-1,a+1,a)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const n=g.toNonIndexed();n.computeVertexNormals();const o=poe(n,TLH({side:T.DoubleSide}),s*u0,rg-tg*u0+(S.telha==4?.105:.07),z0,false);if(s<0)o.scale.x=-1;o.rotation.z=-s*inc}}
  if(!u0){const cu=poe(new T.CylinderGeometry(.13,.13,L,10,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),TLH(),0,rg+.09,(z0+z1)/2,false);cu.rotation.set(0,0,0)}}
 // o telhado, com ou sem lanternim. ul: meia abertura na cumeeira; hl: quanto o lanternim sobe
 function telhado(S,W,b,rg,cor,ul,hl){const mv=W/2+b,tg=S.inc/100,inc=Math.atan(tg);
  // quem faz a sombra é o telhado do modelo, sem espessura, sem a abertura do lanternim e comprido
  for(const s of[-1,1]){const q=poe(new T.PlaneGeometry(mv/Math.cos(inc),120).rotateX(-Math.PI/2),CASTOR,s*mv/2,rg-tg*mv/2,0);q.rotation.z=-s*inc;q.receiveShadow=false}
  parte='telha';aguas(S,ul,mv,rg,cor);parte='lanternim';if(ul)aguas(S,0,ul+.3,rg+hl,cor)}
 let K='',Kc='',v={};
 const BARRO=veste(M('#a98a62'),'terra',2.3,.75),CAMA=veste(M('#bf9a68'),'cama',1.1,.8),ACO=M('#a9b3b0'),CORT=M('#4f7f96'),CORTV=M('#4f7f96',{transparent:true,opacity:.3,depthWrite:false}),MADV=M('#b9824c',{transparent:true,opacity:.4,depthWrite:false}),ESC=veste(M('#7a5431'),'madeira',.9,.9,true),VERM=M('#c43d33'),RALO=M('#8f9a94'),FOSSO=M('#33291c'),LODO=M('#7a6340'),AGUA=M('#6fb0c4'),CINZA=veste(M('#c9c6b8'),'concreto',2,.5),GRADE=new T.LineBasicMaterial({color:'#5f6f69'}),FRENTE=M('#dfe6df',{transparent:true,opacity:.25,depthWrite:false});
 const PAR={frango:[CORT,CORTV],caprino:[MAD,MADV],ovino:[MAD,MADV]};
 const piso=(W,m,y=0)=>{parte='piso';box(W+.4,.13,FD+.3,m,0,-.065+y,-FD/2,false)};
 const mais=(k,h,x,y,z,ry=0,e=.96)=>{const g=bicho(k,h);g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(e);obra.add(g);return g};
 const cocho=(x,z,L,m=CONC,w=.76)=>{parte='cocho';for(const s of[-1,1])box(.08,.45,L,m,x+s*w/2,.225,z);for(const s of[-1,1])box(w,.45,.08,m,x,.225,z+s*L/2);box(w-.06,.36,L-.1,RACAO,x,.18,z,false)};
 const cerca=(x0,z0,x1,z1,h,n,m=MAD)=>{parte='cerca';const L=Math.hypot(x1-x0,z1-z0),k=Math.max(1,Math.round(L/1.8));for(let i=0;i<=k;i++)box(.13,h+.12,.13,ESC,x0+(x1-x0)*i/k,h/2,z0+(z1-z0)*i/k,false);for(let i=0;i<n;i++){const y=h*(i+.75)/n;viga([x0,y,z0],[x1,y,z1],.05,.13,m)}};
 // muitas aves iguais: uma malha só, repetida
 const bando=(k,h,L)=>{const im=new T.InstancedMesh(geoB(k,h),PELE,L.length),o=new T.Object3D();L.forEach(([x,y,z,a,e],i)=>{o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(e);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=im.receiveShadow=true;im.userData.p='animal';obra.add(im)};
 const linhas=P=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));obra.add(new T.LineSegments(g,GRADE))};
 // O que há dentro de cada instalação. c traz o cenário, a largura W, o beiral b, o pé-direito H, o lado da vista e o lugar l do animal principal.
 const DENTRO={
  leite({W,hc}){piso(W,CONC);const cl=Math.min(3.4,W*.3),L=FD-3.45,zm=-3.3-L/2;parte='cama';box(cl,.05,L,PALHA,-W/2+.15+cl/2,.025,zm,false);cocho(W/2-.75,zm,L);
   const antes=rebanho;rebanho=[[-W/2+Math.min(2.2,W*.2),-5.6,.25],[W/2-2.75,-7.4,0]].map(([x,z,ry],i)=>{const a=antes[i],v=vive(mais('leite',hc,a?a.g.position.x:x,.03,z,a?a.g.rotation.y:ry),i*2.4+1);v.x=x;v.ry=ry;v.grau=a?a.grau:0;v.nova=!a;v.mexe(0);if(a)a.fim();return v})},
  corte({W,b,Bx,hc}){piso(W,BARRO,.02);const a=Bx/2-.35;for(const s of[-1,1])cerca(s*a,.7,s*a,-FD-.7,1.7,5);cerca(-a,-FD-.7,a,-FD-.7,1.7,5);
   cocho(0,-6.6,.8,MAD,Math.min(5,W-1.5));const x=W/2+b;mais('corte',hc,-x-2.2,-.1,-3,.5);mais('corte',hc,x+2.1,-.1,-6.8,2.6);mais('corte',hc,-1.2,.03,-5.2,1.4);mais('corte',hc,1.4,.03,-5.1,1.7)},
  frango({W,H,l,hc,sorte:q}){piso(W,CAMA);obra.children[obra.children.length-1].userData.p='cama';parte='forro';
   // forro, parede do fundo e exaustores
   box(W-.1,.05,FD-7.7+.0,CINZA,0,H-.03,-(FD+7.7)/2,false);parte='parede';box(W,H,.12,CINZA,0,H/2,-FD-.02,false);parte='exaustor';
   const n=Math.max(3,Math.min(7,Math.floor(W/2))),R0=Math.min(.62,H*.27);for(let i=0;i<n;i++){const x=(i-(n-1)/2)*W/n,z=-FD+.1;poe(new T.CylinderGeometry(R0,R0,.1,24).rotateX(Math.PI/2),ESCURO,x,H*.5,z,false);poe(new T.TorusGeometry(R0,.05,8,24),METAL,x,H*.5,z+.06,false);for(let j=0;j<4;j++){const p=box(R0*.42,R0*.8,.02,METAL,x+Math.sin(j*1.571)*R0*.45,H*.5+Math.cos(j*1.571)*R0*.45,z+.08,false);p.rotation.z=-j*1.571}}
   parte='comedouro';for(const f of[-.62,-.2,.2,.62]){const x=f*W/2,ag=Math.abs(f)<.5;poe(new T.CylinderGeometry(.03,.03,FD-.2,6).rotateX(Math.PI/2),ag?METAL:VERM,x,.55,-FD/2,false);for(let z=-.5;z>-FD+.3;z-=ag?.6:.9)ag?box(.02,.2,.02,METAL,x,.44,z,false):(poe(new T.CylinderGeometry(.05,.19,.1,12),VERM,x,.1,z,false),box(.05,.4,.05,VERM,x,.33,z,false))}
   const L=[];for(let z=-.45;z>-FD+.5;z-=.72)for(let x=-W/2+.4;x<W/2-.3;x+=.74){const X=x+(q()-.5)*.4,Z=z+(q()-.5)*.35,a=q()*6.3;if(Math.hypot(X-l.x,Z-l.z)>.62&&q()<.86)L.push([X,.03,Z,a,.92+q()*.12])}bando('frango',hc,L)},
  postura({W,l,hc}){piso(W,CONC);const P=[],A=[],z0=-.4,z1=-FD+.35;
   for(const c of fileiras(W)){parte='gaiola';for(let i=0;i<5;i++)for(const s of[-1,1]){const z=z0-.75+(z1-z0+.75)*i/4;viga([c+s*.86,0,z],[c,2.35,z],.05,.05,ACO)}
    parte='esterco';const g=poe(new T.CylinderGeometry(.42,.7,.3,4,1).rotateY(Math.PI/4),LODO,c,.15,(z0+z1)/2,false);g.scale.z=(z0-z1)/1.1;parte='gaiola';
    for(const[y,q]of[[.7,.62],[1.7,.3]])for(const s of[-1,1]){const x=c+s*q,a=x-.28,b=x+.28,n=Math.round((z0-z1)/.46);
     box(.56,.02,z0-z1,ACO,x,y-.01,(z0+z1)/2,false);box(.12,.09,z0-z1,CINZA,x+s*.38,y+.12,(z0+z1)/2,false);
     for(const[X,Y]of[[a,y],[b,y],[a,y+.48],[b,y+.48]])P.push(X,Y,z0,X,Y,z1);for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n;P.push(a,y,z,a,y+.48,z,b,y,z,b,y+.48,z,a,y+.48,z,b,y+.48,z)}
     for(let i=0;i<n;i++){const z=z0+(z1-z0)*(i+.5)/n;if(!(i==0&&Math.abs(x-l.x)<.01&&y==l.y))A.push([x-s*.03,y,z,s>0?0:Math.PI,.95])}}}linhas(P);bando('postura',hc,A)},
  suino({W,l,hc}){piso(W,CONC);const k=.5;for(const q of[-1,1]){const g=Math.min(1.5,W/2-k),x=q*(W/2-g/2),n=Math.round(g/.11);parte='ripado';box(g,.02,FD-.1,FOSSO,x,.012,-FD/2,false);for(let i=0;i<n;i++)box(g/n-.035,.02,FD-.1,RALO,x+((i+.5)/n-.5)*g,.03,-FD/2,false);
    parte='baia';box(.1,.9,FD,ALV,q*k,.45,-FD/2);for(const z of[-3.2,-6.2,-8.95])box(W/2-k,.9,.1,CINZA,q*(W/2+k)/2,.45,z);
    parte='cocho';for(const z of[-3,-6])box(.5,.75,.5,ACO,q*(k+.35),.375,z+.55);
    let i=0;for(const z of[-1.1,-2.5,-4,-5.3,-7,-8.2])for(const f of[.3,.72]){i++;const X=q*(k+(W/2-k)*f+(i%3-1)*.2);if(z>-3&&Math.hypot(X-l.x,z-l.z)<1.7)continue;if(i%4==3)continue;mais('suino',hc,X,.035,z,i*2.1,.9+i%3*.04)}}},
  ovino({W,l,hc}){piso(W,CONC);parte='cama';box(W-.15,.05,FD-.1,CAMA,0,.025,-FD/2,false);cerca(-W/2+.1,-5,W/2-.1,-5,1.05,4);cocho(-W/2+.7,-3.3,2.2,MAD,.5);
    [[.22,-3.6,2.4],[.36,-2.9,.4],[-.05,-4.1,.2],[-.2,-6.3,.9],[.1,-7,3.4],[.3,-6.2,2],[-.32,-7.8,.1],[.15,-8.3,.6]].forEach(([f,z,a])=>{if(z<-4.5||Math.abs(f*W-l.x)>1.4||z<-3.4)mais('ovino',hc,f*W,.05,z,a)})},
  caprino({W,m,lado,l,hc}){const e=-1.5,n=Math.round(W/.2);parte='ripado';for(let i=0;i<n;i++)box(W/n-.035,.07,FD,MAD,(i+.5)/n*W-W/2,-.035,-FD/2,false);
    const sb=poe(new T.PlaneGeometry(W,120).rotateX(-Math.PI/2),CASTOR,0,-.12,0);sb.receiveShadow=false;
    for(const z of[-.1,-3,-6,-8.9]){box(W+.1,.16,.12,ESC,0,-.17,z,false);for(let i=0;i<=3;i++)box(.17,1.4,.17,ESC,(i/3-.5)*W,e+.65,z,false)}
    parte='esterco';for(const x of[-W/3,0,W/3]){const g=poe(new T.SphereGeometry(1,16,8,0,6.3,0,1.57),LODO,x,e-.12,-FD/2,false);g.scale.set(.9,.35,3.6)}
    // rampa do lado da vista, com ripas para firmar o casco
    const x0=lado*(W/2+.05),x1=lado*(W/2+3.5),z=-3;parte='rampa';viga([x0,-.05,z],[x1,e-.08,z],.06,1.2,MAD);const L=Math.hypot(3.45,1.45);for(let i=1;i<11;i++){const t=i/11;box(.05,.05,1.2,ESC,x0+(x1-x0)*t,-.05+(e+.0)*t+.02,z,false)}
    cerca(-W/2+.1,-5.5,W/2-.1,-5.5,1.05,4);cocho(-lado*(W/2-.6),-3.6,2,MAD,.45);
    [[.2,-3.4,2.6],[-.12,-4.3,.3],[.33,-4.4,.4],[-.25,-6.6,.8],[.1,-7.2,3.6],[.3,-7.9,.2]].forEach(([f,z,a])=>{if(z<-3.9||Math.abs(f*W-l.x)>1.4)mais('caprino',hc,f*W,.01,z,a)})},
  equino({W,l,hc}){piso(W,CONC);const p=Math.min(4,(W-1.6)/2),D=W/2-p;for(const q of[-1,1]){const x=q*(D+p/2);parte='cama';box(p-.1,.05,FD-.1,PALHA,x,.025,-FD/2,false);parte='baia';
     const gr=(a,b)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.16);for(let i=0;i<=n;i++)box(.022,.8,.022,ESCURO,a[0]+(b[0]-a[0])*i/n,1.9,a[1]+(b[1]-a[1])*i/n,false);viga([a[0],2.3,a[1]],[b[0],2.3,b[1]],.05,.05,ESCURO)};
     for(const z of[-4,-8]){box(p,1.5,.09,MAD,x,.75,z,false);gr([q*D,z],[q*W/2,z])}
     // frente da baia no corredor, com o vão da porta
     for(const[a,b]of[[-1.5,-4],[-5.5,-8]]){box(.09,1.5,a-b,MAD,q*D,.75,(a+b)/2,false);gr([q*D,a],[q*D,b])}for(const z of[-1.5,-4,-5.5])box(.13,2.35,.13,ESC,q*D,1.18,z,false);
     cocho(q*(W/2-.45),-7.2,.8,MAD,.5);mais('equino',hc,x,.05,-6.1,q>0?Math.PI-.3:.3);if(q!=Math.sign(l.x))mais('equino',hc,x,.05,-2.2,q>0?Math.PI-.2:.2)}},
  bufalo({W,b,lado,Bx,hc}){piso(W,CONC);const L=FD-3.9,zm=-3.7-L/2;cocho(-lado*(W/2-.75),zm,L);mais('bufalo',hc,-lado*(W/2-2.8),.03,-7,lado>0?Math.PI:0);mais('bufalo',hc,lado*W*.18,.03,-5.6,.5);
    parte='agua';const x=lado*(W/2+b+3),d=(r,m,y)=>poe(new T.CylinderGeometry(1,1,.03,48).scale(r,1,r*1.25),m,x,y,-4.5,false);d(2.75,LODO,-.115);d(2.45,AGUA,-.1);
    // dois animais na aguada: a água cobre as pernas e parte do corpo
    for(const[X,z,a]of[[x-.5,-3.4,.7],[x+.4,-5.8,2.7]]){const g=mais('bufalo',hc,X,-.92,z,a);}
    parte='cerca';const a=Bx/2-.3;for(const[p,q]of[[[-a,-FD-.7],[a,-FD-.7]],[[lado*a,.7],[lado*a,-FD-.7]]]){const n=Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/2.4);for(let i=0;i<=n;i++)box(.12,1.4,.12,ESC,p[0]+(q[0]-p[0])*i/n,.58,p[1]+(q[1]-p[1])*i/n,false);for(const y of[.3,.65,1,1.2])viga([p[0],y,p[1]],[q[0],y,q[1]],.022,.022,ACO)}}};
 function galpao(S,r,cor,az,bi){const PA=BIOMAS[bi];GRAMA.color.set(PA.grama);TERRA.forEach((m,i)=>m.color.set(PA.terra[i]));
  obra.traverse(o=>{if(o.userData.p=='arvore'&&o.geometry)o.geometry.dispose()});for(const o of obra.children){if(o.isInstancedMesh)o.dispose();if(o.geometry&&o.geometry!=caixa&&o.geometry!=casca)o.geometry.dispose()}
  cena.remove(obra);obra=new T.Group();cena.add(obra);
  const W=S.larg,b=S.bei,H=S.pd,tg=S.inc/100,rg=H+tg*W/2,ul=S.tunel?0:S.lan/2,hl=ul?Math.max(.4,.05*W):0,Bx=v.Bx,m=r.m,lado=Math.sign(az);const k_=S.esp,p=por(k_),g0=-p.sobe,CORTE=p.corte;
  // terreno em corte
  parte=k_=='corte'?'curral':'terreno';  const zc=(1-FD-1)/2,Lz=FD+2;for(const[h,y,q]of[[.4,-.32,GRAMA],[.45,-.745,TERRA[0]],[.45,-1.195,TERRA[1]]])box(Bx,h,Lz,q==GRAMA&&k_=='corte'?BARRO:q,0,y+g0,zc,false);
  const rnd=sorte(11),im=new T.InstancedMesh(new T.ConeGeometry(.024,.2,3).translate(0,.09,0),TUFO,420),o=new T.Object3D(),c=new T.Color();let n=0;
  for(let i=0;i<6000&&n<420;i++){const x=(rnd()-.5)*(Bx-.2),z=zc+(rnd()-.5)*(Lz-.2);if(Math.abs(x)<W/2+.3&&z<.25&&z>-FD-.25||k_=='corte'||k_=='bufalo'&&Math.hypot((x-lado*(W/2+b+3))/2.9,(z+4.5)/3.6)<1)continue;o.position.set(x,-.12+g0,z);o.rotation.set((rnd()-.5)*.8,rnd()*6,(rnd()-.5)*.8);o.scale.setScalar(.6+rnd()*.9);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n++,c.set(PA.tufo[n%3]))}
  im.count=n;im.receiveShadow=true;im.userData.p='terreno';obra.add(im);
  // plantas da região nos cantos do fundo, onde não encostam no beiral
  verde=[];if(k_!='corte')PLANTAS[bi].forEach((q,i)=>{const s=i==1?lado:-lado,z=i==2?-FD*.45:-FD-.45;if(!q||i==2&&(Bx-W)/2-b<2.4||s==lado&&['bufalo','caprino'].includes(k_))return;const g=planta(q,(i*.37+.3)%1);g.position.set(s*(Bx/2-.65),-.12+g0,z);g.rotation.order='ZYX';g.rotation.y=i*1.9;obra.add(g);verde.push(g)});
  const AC=k_=='frango'?ACO:MAD;
  // estrutura
  parte='pe';  for(let i=0;i<4;i++){const z=-i*FD/3;for(const s of[-1,1]){box(.16,H,.16,AC,s*W/2,H/2,z);if(m<.05)box(.3,.3,.3,ALV,s*W/2,.15,z)}
   viga([-W/2-.1,H,z],[W/2+.1,H,z],.09,.14,AC);viga([0,H,z],[0,rg-.08,z],.09,.12,AC);for(const s of[-1,1]){viga([0,H+.05,z],[s*W*.25,rg-tg*W*.25-.08,z],.08,.1,AC);viga([s*(W/2+b-.05),rg-tg*(W/2+b-.05)-.05,z],[0,rg-.05,z],.12,.1,AC)}}
  if(ul)for(let i=0;i<4;i++)for(const s of[-1,1])viga([s*ul,rg-tg*ul-.05,-i*FD/3],[s*ul,rg+hl-tg*ul+.03,-i*FD/3],.08,.08,AC);
  // terças só onde há telha
  for(const s of[-1,1])for(let i=1,k=Math.max(3,Math.round((W/2+b)/1.4));i<=k;i++){const u=ul+i/k*(W/2+b-.08-ul);box(.07,.06,CORTE+FD+.2,AC,s*u,rg-tg*u,(CORTE-FD-.2)/2,false)}
  parte=k_=='frango'?'cortina':'lateral';
  // paredes laterais; a que fica na frente da vista vira transparente quando esconde o interior
  if(m>.05)for(const s of[-1,1]){const alta=s==lado&&m>1.25;box(.14,m,FD,alta?(PAR[k_]||[,VIDRO])[1]:(PAR[k_]||[ALV])[0],s*W/2,m/2,-FD/2,false).renderOrder=alta?4:0;const q=poe(new T.PlaneGeometry(120,m),CASTOR,s*W/2,m/2,0);q.rotation.y=Math.PI/2;q.receiveShadow=false}
  if(k_!='leite'){for(const a of rebanho)a.fim();rebanho=[]}
  DENTRO[k_]({S,W,b,H,Bx,m,lado,l:lugar(S,r),hc:p.hc,sorte:sorte(23)});
  telhado(S,W,b,rg,cor,ul,hl);
  parte='ventilador';if(S.fan>0&&!S.tunel)for(const s of[-1,1]){const g=new T.Group();g.position.set(s*W*.25,H-.62,-FD/3);obra.add(g);poe(new T.TorusGeometry(.42,.035,8,28),METAL,0,0,0,false,g);poe(new T.CylinderGeometry(.09,.09,.2,14).rotateX(Math.PI/2),ESCURO,0,0,0,false,g);for(let i=0;i<5;i++){const p=box(.15,.33,.02,METAL,Math.sin(i*1.2566)*.22,Math.cos(i*1.2566)*.22,0,false,g);p.rotation.set(0,.5,-i*1.2566,'ZYX')}box(.04,.3,.04,METAL,0,.52,0,false,g)}}
 // arco do sol do dia, o anel do horizonte e a bolinha de cada hora
 function arco(pts,horas){
  for(const o of ceu.children)o.geometry.dispose();cena.remove(ceu);ceu=new T.Group();cena.add(ceu);
  if(pts.length>2)ceu.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),pts.length*2,.045,5),LINHA));
  for(const[p,g]of horas){const o=new T.Mesh(new T.SphereGeometry(g?.19:.11,10,8),LINHA);o.position.set(...p);ceu.add(o)}
  const a=new T.Mesh(new T.TorusGeometry(v.Rs,.03,4,90).rotateX(Math.PI/2),ANEL);a.position.set(0,-.12-v.p.sobe,v.zc);ceu.add(a)}
 // Com calor e sol no piso, as companheiras saem do sol. A vaca da frente fica onde o aluno a colocou, porque é dela que o modelo fala.
 function procura(S,r,grau,parada){if(!vivaP)return;const W=S.larg,e=-W/2+1.5,d=W/2-2.75,g=Math.max(0,grau);
  vivaP.grau=g;for(const v of rebanho){v.grau=g;let x=v.x;const a=Math.max(-W/2,r.x0),c=Math.min(W/2,r.x1),u=r.sg*x;
   if(g>0&&r.lit>.15&&a>-W/2+.6&&u+1.25>a&&u-1.25<c)x=Math.max(e,Math.min(d,r.sg*(a-1.45)));v.alvo=x;
   if(parada||v.nova){v.g.position.x=x;v.g.rotation.y=x==v.x?v.ry:x<v.x?Math.PI:0;v.anda=0;v.nova=false;v.mexe(0)}}
  if(parada)vivaP.mexe(0)}
 // anda até o lugar escolhido: vira o corpo, caminha e para
 function leva(d){let andou=false;for(const v of rebanho){const f=v.alvo-v.g.position.x,longe=Math.abs(f)>.04,rumo=longe?f<0?Math.PI:0:v.alvo==v.x?v.ry:v.g.rotation.y,a=rumo-v.g.rotation.y,gi=Math.min(Math.abs(a),d*2.2);
   if(Math.abs(a)>.01){v.g.rotation.y+=Math.sign(a)*gi;andou=true}const vai=longe&&Math.abs(a)<.5;if(vai){v.g.position.x+=Math.sign(f)*Math.min(Math.abs(f),d*1.1);andou=true}v.anda+=((vai||Math.abs(a)>.05?1:0)-v.anda)*Math.min(1,d*8);v.mexe(d)}return andou}
 const eixo=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
 const api={
  tem:k=>!!FORMAS[k],FD,NM,bioma,BIOMAS,silhueta,por,lugar,temPlanta:()=>verde.length>0,
  // Enquadramento: devolve a projeção usada pelas etiquetas, setas e riscos de ar. zoom vai de 0 (tudo) a 1 (animal)
  vista(S,r,w,h,az,zoom){
   const p=por(S.esp),lu=lugar(S,r),alt=FORMAS[S.esp].max[1]/100,Bx=Math.max(17,S.larg+2*S.bei+3,p.larg?p.larg(S.larg,S.bei):0),zc=-FD/2,Rs=Math.hypot(Bx/2,FD/2+1)+.35,s=Math.sin(EL),c=Math.cos(EL),am=w>=560;
   const e0=Math.min((w-(am?64:30))/(2*Rs),(h-(am?86:38))/(Rs*(1+s)+1.2+p.sobe)),cy=(Rs-(Rs*s+1.2+p.sobe))/2; // centro vertical do que aparece, em unidades da tela
   const e1=Math.min(w/5.6,h/4.3)/p.perto,k=zoom*zoom*(3-2*zoom),e=e0*(e1/e0)**k,mi=(a,b)=>a+(b-a)*k;
   const A=[0,cy/c,zc],B=[lu.x+.1*p.perto,lu.y+(alt>1?1.35:alt*.5+p.perto*.62),lu.z],t=A.map((a,i)=>mi(a,B[i])),dv=mi(am?8:4,0);
   const rv=[Math.cos(az),0,-Math.sin(az)],uv=[-Math.sin(az)*s,c,-Math.cos(az)*s],D=[Math.sin(az)*c,s,Math.cos(az)*c];
   return v={Bx,zc,Rs,e,w,h,az,t,D,dv,k,uv,p,lu,proj:(x,y,z)=>{const p=[x-t[0],y-t[1],z-t[2]];return[w/2+eixo(p,rv)*e,h/2+dv-eixo(p,uv)*e]}}},
  // um ponto do céu está escondido atrás do galpão?
  escondido(p,S){const X=S.larg/2+S.bei,Hh=S.pd+(S.inc/200-.03)*S.larg+(S.lan&&!S.tunel?Math.max(.4,.05*S.larg):0),lo=[-X,-v.p.sobe,-FD],hi=[X,Hh,0];let a=0,b=99;for(let i=0;i<3;i++){const u=(lo[i]-p[i])/v.D[i],q=(hi[i]-p[i])/v.D[i];a=Math.max(a,Math.min(u,q));b=Math.min(b,Math.max(u,q))}return a<b},
  quadro({S,r,cor,up,enc,arcoK,arcoP,horas,semFaixa,claro=up>.45,grau=-1,parada=true,mapa=null,bi='C'}){
   const{w,h,e,az,t,D,dv}=v,d=Math.min(2,window.devicePixelRatio||1);if(R.getPixelRatio()!=d)R.setPixelRatio(d);const z=R.getSize(new T.Vector2());if(z.x!=w||z.y!=h)R.setSize(w,h,false);
   const k=[bi,S.esp,S.larg,S.bei,S.pd,S.ab,S.telha,S.inc,S.lan,S.fan>0,Math.sign(az),S.esp=='postura'||S.esp=='equino'?v.lu.x:['frango','suino','ovino','caprino'].includes(S.esp)?Math.round(v.lu.x*2):0].join();if(k!=K){K=k;galpao(S,r,cor,az,bi)}
   if(arcoK+v.Rs+v.p.sobe!=Kc){Kc=arcoK+v.Rs+v.p.sobe;arco(arcoP(),horas())}
   if(qual!=S.esp){if(principal)fixo.remove(principal);principal=bicho(qual=S.esp,v.p.h);fixo.add(principal);if(vivaP)vivaP.fim();vivaP=S.esp=='leite'?vive(principal):null}principal.position.set(v.lu.x,v.lu.y+(v.lu.y?0:.05),v.lu.z);principal.rotation.y=v.lu.lado<0?Math.PI:0;
   const P=r.z.P,U=r.z.U,Lg=v.longe,on=U>.02;
   sol.intensity=on?2.6*Math.min(1,r.dni/750)*(1-.2*enc):0;sol.castShadow=on&&r.dni>0;sol.target.position.set(0,0,v.zc);sol.position.set(P*70,U*70,v.zc-Lg*70);const sc=sol.shadow.camera,q=v.Rs+.5;if(sc.right!=q){Object.assign(sc,{left:-q,right:q,top:q,bottom:-q,near:1,far:150});sc.updateProjectionMatrix()}
   // sol baixo é alaranjado; no crepúsculo a luz do céu esquenta e, à noite, fica azulada
   const bx=Math.max(0,1-U/.42);sol.color.set('#fff1d6').lerp(COR.set('#ff9a48'),bx*.85);DISCO.color.set('#ffc421').lerp(COR.set('#ff7a2e'),bx*bx);HALO.color.copy(DISCO.color);halo.scale.setScalar(1+.7*bx);
   amb.intensity=1.1+1.35*up;amb.color.set('#fff').lerp(COR.set('#ffd2ac'),Math.max(0,1-Math.abs(U-.04)/.3)*.75).lerp(COR.set('#8fa9dd'),Math.max(0,Math.min(1,(.02-U)/.2)));
   const sp=[P*v.Rs,U*v.Rs,v.zc-Lg*v.Rs];disco.visible=halo.visible=U>0;disco.position.set(...sp);halo.position.set(...sp);halo.quaternion.copy(cam.quaternion);DISCO.opacity=1-enc;HALO.opacity=.3*(1-enc);
   ceu.visible=v.k<.6;disco.visible=halo.visible=U>0&&v.k<.6;LINHA.color.set(claro?'#23352b':'#f7f1e8');ANEL.color.copy(LINHA.color);
   faixa.visible=r.lit>0&&!semFaixa;if(r.lit>0){const a=Math.max(-S.larg/2,r.x0),c=Math.min(S.larg/2,r.x1);faixa.scale.set(c-a,1,FD);faixa.position.set(r.sg*(a+c)/2,.055,-FD/2);FAIXA.opacity=.42*(1-enc*.7)}
   poeFeixe(S,r,v.lu.z-.55);FEIXE.opacity=.2*(1-enc*.7);if(semFaixa)feixe.visible=false;
   mapa3.visible=!!mapa;if(mapa){mapa.forEach((c,i)=>DADO.set([...c,255],i*4));TMAPA.needsUpdate=true;mapa3.scale.set(S.larg-.1,1,FD-.05);mapa3.position.set(0,.06,-FD/2);faixa.visible=feixe.visible=false}
   procura(S,r,grau,parada);
   const cx=w/2/e,cy=h/2/e,o=dv/e;Object.assign(cam,{left:-cx,right:cx,top:cy+o,bottom:-cy+o});cam.position.set(...t.map((q,i)=>q+D[i]*80));cam.lookAt(...t);cam.updateProjectionMatrix();cam.updateMatrixWorld();halo.quaternion.copy(cam.quaternion);R.shadowMap.needsUpdate=true;R.render(cena,cam)},
  // um quadro da vaca respirando, d segundos depois do último: não refaz a cena nem a sombra, a não ser que alguma esteja andando.
  // Com pinta=false só mexe os animais, porque a animação do dia já desenha a cena.
  // vento em m/s: inclina e balança as plantas
  vida(d,vento=0,pinta=true){balanco+=d;verde.forEach((g,i)=>{const a=Math.min(.16,vento*.022);g.rotation.z=-a*(.55+.45*Math.sin(balanco*(1.6+vento*.12)+i*2)+.15*Math.sin(balanco*4.3+i))});
   let anda=false;if(vivaP){vivaP.mexe(d);anda=leva(d)}if(!pinta)return;R.shadowMap.needsUpdate=anda;R.render(cena,cam)},
  // Parte do desenho debaixo do ponto (x, y) da tela, e o lugar dela em metros. Peças finas ganham uma folga de alguns pixels, para o dedo.
  toca(x,y){const miudas=['animal','ventilador','exaustor','cocho','comedouro','gaiola','cerca','lanternim','sol','agua','esterco','rampa'];
   const acha=(a,b)=>{RAIO.setFromCamera(new T.Vector2(a/v.w*2-1,1-b/v.h*2),cam);const h=RAIO.intersectObjects([obra,fixo],true).find(h=>h.object.userData.p&&h.object.visible&&h.object.material.colorWrite&&(!h.object.material.transparent||h.object.userData.p=='sol'));return h&&{p:h.object.userData.p,em:h.point.toArray()}};
   const a=acha(x,y);if(a&&miudas.includes(a.p))return a;for(let i=0;i<8;i++){const b=acha(x+10*Math.cos(i*.785),y+10*Math.sin(i*.785));if(b&&miudas.includes(b.p))return b}return a},
  // Onde ficam os pontos do botão Dicas
  marcas(S,r){const W=S.larg,b=S.bei,s=Math.sign(v.az),tg=S.inc/100,rg=S.pd+tg*W/2,c=v.p.corte,f=x=>rg-tg*Math.abs(x)+.12,ul=S.tunel?0:S.lan/2,L=[['telha',s*W*.27,f(W*.27),(c-FD)/2-.6],['beiral',s*(W/2+b*.75),f(W/2+b*.75),c-1],['pe',s*W/2,S.pd*.6,0],['animal',v.lu.x,v.lu.y+FORMAS[S.esp].max[1]/200,v.lu.z]];
   if(r.m>.05)L.push([S.esp=='frango'?'cortina':'lateral',s*W/2,r.m*.5,-FD*.72]);if(ul)L.push(['lanternim',0,rg+Math.max(.4,.05*W)+.1,(c-FD)/2]);
   L.push([S.esp=='caprino'?'ripado':S.esp=='frango'||S.esp=='ovino'?'cama':'piso',S.esp=='postura'||S.esp=='suino'||S.esp=='equino'?0:s*W*.12,.05,-.45]);
   if(S.tunel)L.push(['exaustor',0,S.pd*.5,-FD+.15]);else if(S.fan>0)L.push(['ventilador',-s*W*.25,S.pd-.62,-FD/3]);if(S.esp=='bufalo')L.push(['agua',s*(W/2+b+3),-.08,-4.5]);
   return L},
  info:()=>R.info.render};
 return api}
