// O que se mexe nos animais: respiram, olham para os lados, baixam a cabeça, balançam a cauda, andam e, nas aves, ciscam.
// É só desenho. A exceção é a vaca de leite, que reage ao calor. O grau vem da faixa do ITGU: 0 conforto, 1 alerta, 2 perigo, 3 emergência.
// Os sinais seguem a escala de ofegação de Mader e outros (2006): respira mais rápido de boca fechada; depois baba e estica o pescoço; por fim abre a boca e põe a língua para fora.
// Ligar cada faixa do ITGU a um grau da escala é uma ilustração, não um cálculo do modelo.
import*as T from'./three.module.min.js';
// ritmo em movimentos por minuto, abertura do flanco em metros, giro do pescoço e da cabeça em radianos, boca aberta, língua e baba de 0 a 1
const GRAU=[{r:45,a:.012,p:0,c:0,b:0,l:0,s:0},{r:75,a:.02,p:-.05,c:.06,b:0,l:0,s:0},{r:105,a:.03,p:-.2,c:.36,b:.25,l:0,s:.6},{r:135,a:.036,p:-.42,c:.6,b:1,l:1,s:1}];
// Por espécie, em metros, no corte do animal (x para a frente, y para cima).
// p1 e p2: onde o pescoço e a cabeça giram. k: em que trecho, ao longo do pescoço, o giro começa e se completa. x: idem, da cernelha para a frente. c: onde a cabeça se separa do pescoço.
// chifre: o que gira junto com a cabeça mesmo estando atrás dela. ar: centro e tamanho do flanco. perna: de onde até onde a perna balança, e quanto. cauda: a partir de que x, e de que altura.
// baixa: giro do pescoço e da cabeça para comer. corpo: meio comprimento e meia largura, para um não atravessar o outro. anda: metros por segundo.
const JEITO={
 leite:{p1:[.6,1.17],p2:[.93,1.41],k:[-.1,.2],x:[.42,.66],c:[.86,1],ar:[-.16,.92,.4,.27],perna:[.62,.06,.13],cauda:[-.985,1.3],baixa:[-.92,-.05],corpo:[1.15,.42],anda:.62},
 corte:{p1:[.6,1.17],p2:[.93,1.41],k:[-.1,.2],x:[.5,.68],c:[.84,.98],ar:[-.16,.95,.4,.27],perna:[.62,.06,.13],cauda:[-.985,1.3],baixa:[-.92,-.05],corpo:[1.15,.42],anda:.62},
 bufalo:{p1:[.58,1.08],p2:[.93,1.27],k:[-.1,.2],x:[.42,.66],c:[.86,1],chifre:'step(.5,p.x)*step(.15,abs(p.z))*smoothstep(1.32,1.37,p.y)',ar:[-.14,.88,.4,.27],perna:[.6,.06,.12],cauda:[-.985,1.24],baixa:[-.8,-.05],corpo:[1.2,.45],anda:.5},
 equino:{p1:[.5,1.25],p2:[.92,1.7],k:[-.04,.3],x:[.34,.6],c:[.86,.98],chifre:'smoothstep(1.77,1.84,p.y)',ar:[-.1,1.08,.4,.25],perna:[.74,.06,.13],cauda:[-.95,1.3],baixa:[-1.05,.1],corpo:[1.15,.4],anda:.7},
 suino:{p1:[.33,.5],p2:[.5,.52],k:[-.04,.16],x:[.24,.4],c:[.44,.56],ar:[-.05,.42,.3,.16],perna:[.28,.04,.06],cauda:[-.59,.64],baixa:[-.32,-.32],corpo:[.68,.26],anda:.4},
 ovino:{p1:[.3,.64],p2:[.45,.82],k:[-.02,.14],x:[.18,.36],c:[.4,.5],chifre:'smoothstep(.84,.88,p.y)',ar:[-.03,.55,.25,.17],perna:[.4,.04,.08],cauda:[-.52,.66],baixa:[-1.05,-.3],corpo:[.55,.26],anda:.5},
 caprino:{p1:[.32,.68],p2:[.5,.9],k:[-.02,.15],x:[.2,.38],c:[.43,.53],chifre:'smoothstep(.93,.97,p.y)',ar:[-.05,.56,.26,.15],perna:[.44,.04,.08],cauda:[-.5,.8],baixa:[-1.05,-.2],corpo:[.58,.24],anda:.55}};
const n=v=>Number.isInteger(v)?v+'.':String(v),vec=a=>`vec${a.length}(${a.map(n)})`;
const GIRA='vec2 gira(vec2 p,vec2 o,float a){float c=cos(a),s=sin(a);p-=o;return o+vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\n';
const QUATRO=k=>{const j=JEITO[k],D=[j.p2[0]-j.p1[0],j.p2[1]-j.p1[1]],l=Math.hypot(...D);return`uniform vec4 uV;uniform vec4 uC; // uV: respiração, pescoço, cabeça, boca. uC: fase do passo, força do passo, cabeça para o lado, cauda
${GIRA}void vivo(inout vec3 p,inout vec3 n){
 vec2 r=(p.xy-${vec(j.ar.slice(0,2))})/${vec(j.ar.slice(2))};float f=exp(-dot(r,r));p.z+=sign(p.z)*f*uV.x*min(1.,abs(p.z)*8.);p.y-=f*uV.x*.35*step(p.y,.8);
 float t=step(${n(j.cauda[0])},p.x),q=smoothstep(${n(j.perna[0])},${n(j.perna[1])},p.y)*t,o=uC.x+(p.z>0.?0.:3.1416)+(p.x>0.?0.:3.1416);p.x+=q*uC.y*sin(o);p.y+=q*uC.y*.45*max(0.,cos(o));
 p.z+=(1.-t)*smoothstep(${n(j.cauda[1])},${n(+(j.cauda[1]*.45).toFixed(3))},p.y)*uC.w;
${k=='leite'?' vec2 e=vec2(.66,-.75),b=vec2(-.75,-.66),h=p.xy-vec2(.98,1.46);float s=dot(h,e),d=dot(h,b);p.xy+=b*uV.w*.055*smoothstep(.0,.05,d)*smoothstep(.16,.42,s)*step(1.,p.x);\n':''} float c=smoothstep(${j.c.map(n)},p.x)${j.chifre?`,x=${j.chifre}`:''},k=smoothstep(${j.k.map(n)},dot(p.xy-${vec(j.p1)},${vec(D.map(v=>+(v/l).toFixed(3)))}))*smoothstep(${j.x.map(n)},p.x);
${j.chifre?' c=max(c,x);k=max(k,x);\n':''} p.xy=gira(p.xy,${vec(j.p2)},uV.z*c);p.xy=gira(p.xy,${vec(j.p1)},uV.y*k);p.xz=gira(p.xz,vec2(${n(j.p1[0])},0.),uC.z*k);
 n.xy=gira(n.xy,vec2(0.),uV.z*c+uV.y*k);n.xz=gira(n.xz,vec2(0.),uC.z*k);
}
`};
// Aves: cada uma repete anda um trecho em curva, para, e cisca ou olha em volta. A placa de vídeo faz a conta, então o lote inteiro custa o mesmo que uma ave.
// aF: fase, ritmo, raio da volta (negativo: para o outro lado, 0: não sai do lugar), deitada. uB: quanto o bico desce, e com que frequência
const AVE=lote=>`${lote?'attribute':'uniform'} vec4 aF;uniform float uT;uniform vec2 uB;
${GIRA}float sorte(float n){return fract(sin(n*12.9898)*43758.5453);}
void vivo(inout vec3 p,inout vec3 n){
 float t=uT*aF.y+aF.x,i=floor(t),f=t-i,h=sorte(i+floor(aF.x*97.)),R=abs(aF.z),v=aF.z<0.?-1.:1.,em=aF.w;
 float a=smoothstep(0.,.42,f),anda=R>.001&&f<.42?sin(f/.42*3.1416):0.,b=step(h,uB.y)*smoothstep(.45,.54,f)*(1.-smoothstep(.9,.99,f))*uB.x*(.8+.2*sin(uT*9.+aF.x*40.))*(1.-em);
 float pe=1.-smoothstep(.07,.115,p.y),corpo=smoothstep(.085,.125,p.y),k=smoothstep(-.01,.05,dot(p.xy-vec2(.08,.245),vec2(.45,.89)))*smoothstep(.03,.07,p.x);
 p.x+=pe*sign(p.z)*sin(a*25.13)*.035*anda;p.y+=corpo*.008*abs(sin(a*25.13))*anda;p.y=mix(p.y,max(p.y-.075,min(p.y,.004)),em);
 float o=(sorte(i*1.7+aF.x)-.5)*1.5*smoothstep(.45,.52,f)*(1.-smoothstep(.93,.99,f))*(1.-step(h,uB.y)*.8);
 p.xz=gira(p.xz,vec2(.08,0.),o*k);p.xy=gira(p.xy,vec2(.08,.245),-1.5*b*k);p.xy=gira(p.xy,vec2(0.,.11),-.5*b*corpo);n.xy=gira(n.xy,vec2(0.),-1.5*b*k-.5*b*corpo);
 float g=v*(i+a)*1.5*step(.001,R);p.xz=gira(p.xz,vec2(0.),g)+v*R*vec2(sin(g),-cos(g));n.xz=gira(n.xz,vec2(0.),g);
}
`;
const poeVivo=(m,u,chave,glsl,normal)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=glsl+s.vertexShader;
  s.vertexShader=normal?s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec3 pV=position;vivo(pV,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=pV;')
   :s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position,nV=vec3(0.,1.,0.);vivo(transformed,nV);')};m.customProgramCacheKey=()=>chave+normal;return m};
const veste=(o,u,chave,glsl)=>{o.material=poeVivo(new T.MeshLambertMaterial({color:'#fff',vertexColors:true}),u,chave,glsl,true);o.customDepthMaterial=poeVivo(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),u,chave,glsl,false);return()=>{o.material.dispose();o.customDepthMaterial.dispose()}};
const LING=new T.MeshLambertMaterial({color:'#e07a86'}),BOCA=new T.MeshLambertMaterial({color:'#4a1c1f'}),BABA=new T.MeshLambertMaterial({color:'#ffffff',transparent:true,opacity:.75});
const lingua=(()=>{const g=new T.SphereGeometry(1,14,10);g.scale(.034,.1,.03);g.translate(0,-.085,0);return g})(),boca=new T.SphereGeometry(1,14,10),fio=new T.CylinderGeometry(.006,.003,1,6).translate(0,-.5,0);
const gira=(o,a)=>new T.Matrix4().makeTranslation(o[0],o[1],0).multiply(new T.Matrix4().makeRotationZ(a)).multiply(new T.Matrix4().makeTranslation(-o[0],-o[1],0));
// g: grupo do animal, com o corpo primeiro. Devolve quem mexe nele. A pose pedida fica em v.quer: pescoço, cabeça e olhar para o lado.
export function vive(g,k,fase=0){
 const j=JEITO[k],u={uV:{value:new T.Vector4()},uC:{value:new T.Vector4()}},fim=veste(g.children[0],u,k,QUATRO(k));let boquinha=null;
 if(k=='leite'){const cab=new T.Group();cab.matrixAutoUpdate=false;g.add(cab);
  const B=new T.Mesh(boca,BOCA),L=new T.Mesh(lingua,LING),S=new T.Group();B.position.set(1.318,1.036,0);B.rotation.z=.72;L.position.set(1.33,1.02,0);cab.add(B,L,S);
  for(const[z,h]of[[.022,.2],[-.02,.13],[.004,.27]]){const f=new T.Mesh(fio,BABA);f.position.set(1.325,1.0,z);f.scale.y=h;S.add(f)}
  boquinha=(at,r)=>{const p=u.uV.value.y,c=u.uV.value.z,y=u.uC.value.z;cab.matrix.makeTranslation(j.p1[0],0,0).multiply(new T.Matrix4().makeRotationY(-y)).multiply(new T.Matrix4().makeTranslation(-j.p1[0],0,0)).multiply(gira(j.p1,p)).multiply(gira(j.p2,c));
   // no espaço da cabeça já girada, a gravidade muda de lado: língua e baba pendem na vertical
   const pr=-(p+c);B.visible=at.b>.35;B.scale.set(.03,.016+.02*at.b,.045);L.visible=at.l>.08;L.scale.set(1,Math.max(.05,at.l*(.95+.12*r)),1);L.rotation.z=pr+.25;S.visible=at.s>.3;S.children.forEach((f,i)=>{f.rotation.z=pr;f.visible=at.s>.3+i*.3})}}
 let at={...GRAU[0]},t=fase*2.1,q={p:0,c:0,y:0};const porte=j.ar[2]/.4;
 const v={g,k,j,grau:0,passo:fase,anda:0,quer:{p:0,c:0,y:0},
  // d: segundos desde o último quadro. Com d=0, vai direto para a pose final
  mexe(d){const alvo=GRAU[v.grau],e=d?1-Math.exp(-d*2.2):1;for(const i in at)at[i]+=(alvo[i]-at[i])*e;for(const i in q)q[i]+=(v.quer[i]-q[i])*(d?1-Math.exp(-d*(i=='y'?3:2.6)):1);t+=d*at.r/60*6.2832;v.passo+=d*j.anda/j.perna[2]*1.15;
   const r=d?Math.sin(t+fase):.4,arfa=at.b*r,come=Math.min(1,-q.p*2)*(d?Math.sin(t*2.3)*.035:0);u.uV.value.set((at.a*r+at.a*.4)*porte,at.p+at.b*.018*r+q.p,at.c+at.b*.03*r+q.c+come,at.b*(.85+.15*r));
   u.uC.value.set(v.passo,v.anda*j.perna[2],q.y,d?(Math.sin(t*.55+fase)+.6*Math.sin(t*.21+fase*3))*.13*porte:0);boquinha?.(at,r)},
  fim};
 v.mexe(0);return v}
// ---- aves ----
export const RELOGIO={value:0}; // segundos de movimento, os mesmos para todas as aves
const BICO={frango:[1,.62],postura:[.62,.7]};
export function viveAve(g,k){const u={uT:RELOGIO,uB:{value:new T.Vector2(...BICO[k])},aF:{value:new T.Vector4(.31,.22,0,0)}},fim=veste(g.children[0],u,'ave',AVE(false));return{g,k,mexe(){},fim}}
// aves: uma linha [x, y, z, giro, escala, raio, deitada] para cada
export function lote(geo,k,aves,q){
 const g=geo.clone(),F=new Float32Array(aves.length*4),im=new T.InstancedMesh(g,null,aves.length),o=new T.Object3D(),u={uT:RELOGIO,uB:{value:new T.Vector2(...BICO[k])}};
 aves.forEach(([x,y,z,a,e,R=0,em=0],i)=>{o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(e);o.updateMatrix();im.setMatrixAt(i,o.matrix);F.set([q()*20,.17+q()*.12,q()<.5?-R:R,em],i*4)});
 g.setAttribute('aF',new T.InstancedBufferAttribute(F,4));const fim=veste(im,u,'lote',AVE(true));im.castShadow=im.receiveShadow=true;im.frustumCulled=false;im.fim=fim;return im}
// Raio da volta de cada ave, para uma não atravessar a outra. d: folga entre elas
export function voltas(L,W,q){const R=L.map(()=>0);L.map((_,i)=>[q(),i]).sort((a,b)=>a[0]-b[0]).forEach(([s,i])=>{if(s>.72)return;let r=Math.min(.42,W/2-Math.abs(L[i][0])-.22);L.forEach((b,j)=>{if(j!=i)r=Math.min(r,Math.hypot(b[0]-L[i][0],b[2]-L[i][2])-R[j]-.27)});if(r>.1)R[i]=r});return R}
// ---- quem anda ----
// Cada animal decide o que faz: olha em volta, baixa a cabeça para comer ou anda até outro ponto livre da sua zona.
// b: {v, g, meio, larg, zona:[x0,x1,z0,z1], x, z, ry (a casa), alvo, espera}. come: tem lugar no cocho. fica: é o animal do modelo, que não sai de onde o aluno o pôs. raso: está na água.
// obst: retângulos [x0,x1,z0,z1] do cocho e de outras peças. sombra(x): diz se o lugar está fora do sol
const eixo=(x,z,ry,l)=>[-.8,0,.8].map(f=>[x+Math.cos(ry)*l*f,z-Math.sin(ry)*l*f]);
export function livre(b,outros,obst,x,z,ry){const Z=b.zona,E=eixo(x,z,ry,b.meio);
 for(const[X,Y]of E){if(Z&&(X<Z[0]+b.larg||X>Z[1]-b.larg||Y<Z[2]+b.larg||Y>Z[3]-b.larg))return false;for(const o of obst)if(X>o[0]-b.larg&&X<o[1]+b.larg&&Y>o[2]-b.larg&&Y<o[3]+b.larg)return false}
 for(const o of outros){if(o==b)continue;for(const p of[o.g.position,o.alvo])if(p)for(const[a,c]of eixo(p.x,p.z,p.ry??o.g.rotation.y,o.meio))for(const[X,Y]of E)if(Math.hypot(X-a,Y-c)<b.larg+o.larg+.1)return false}
 return true}
const volta=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function decide(b,todos,obst,q,sombra){const v=b.v,Q=v.quer,j=v.j,p=b.g.position,s=q();b.espera=2.2+q()*4;
 if(v.grau>1){Q.p=Q.c=0;Q.y=(q()-.5)*.5;return}
 if(b.fica){if(s<.4&&b.v.k!='leite'){Q.p=j.baixa[0]*(.6+q()*.4);Q.c=j.baixa[1];Q.y=(q()-.5)*.4}else{Q.p=Q.c=0;Q.y=s<.55?0:(q()<.5?-1:1)*(.2+q()*.35)}return}
 if(b.come&&Math.hypot(b.x-p.x,b.z-p.z)>.1&&(!sombra||sombra(b.x))&&livre(b,todos,obst,b.x,b.z,b.ry)){b.alvo={x:b.x,z:b.z,ry:b.ry};Q.p=Q.c=Q.y=0;return}
 if(b.come){if(s<.8){Q.p=j.baixa[0];Q.c=j.baixa[1];Q.y=(q()-.5)*.3;b.espera+=3}else{Q.p=Q.c=0;Q.y=(q()-.5)*1.1}return}
 if(b.zona&&s<.62)for(let i=0;i<14;i++){const x=b.zona[0]+q()*(b.zona[1]-b.zona[0]),z=b.zona[2]+q()*(b.zona[3]-b.zona[2]),l=Math.hypot(x-p.x,z-p.z),r=Math.atan2(-(z-p.z),x-p.x);if(l<b.meio*.7||sombra&&!sombra(x))continue;
  const g=volta(r-b.g.rotation.y);let ok=true;for(let i=1;i<4&&ok;i++)ok=livre(b,todos,obst,p.x,p.z,b.g.rotation.y+g*i/3);for(let i=1;i<=6&&ok;i++)ok=livre(b,todos,obst,p.x+(x-p.x)*i/6,p.z+(z-p.z)*i/6,r);
  if(ok){b.alvo={x,z,ry:r};Q.p=-.06;Q.c=Q.y=0;return}}
 if(s<.82&&!b.raso){Q.p=j.baixa[0]*(.75+q()*.25);Q.c=j.baixa[1];Q.y=(q()-.5)*.5}else{Q.p=Q.c=0;Q.y=(q()<.5?-1:1)*(.25+q()*.4)}}
// Vira o corpo, caminha até o alvo e para. Devolve se saiu do lugar
export function leva(b,d){const v=b.v,g=b.g,A=b.alvo;let vai=false,vira=false;
 if(A){const X=A.x-g.position.x,Z=A.z-g.position.z,l=Math.hypot(X,Z),longe=l>.04,a=volta((longe?Math.atan2(-Z,X):A.ry)-g.rotation.y),r=d*(1.1+.5/b.meio);
  if(Math.abs(a)>.01){g.rotation.y+=Math.sign(a)*Math.min(Math.abs(a),r);vira=true}vai=longe&&Math.abs(a)<.35;if(vai){const s=Math.min(l,d*v.j.anda)/l;g.position.x+=X*s;g.position.z+=Z*s}
  if(!longe&&!vira){b.alvo=null;b.espera=.6}}
 v.anda+=((vai||vira?1:0)-v.anda)*Math.min(1,d*8);v.mexe(d);return vai||vira}
export const senta=(b,x,z,ry)=>{b.g.position.x=x;b.g.position.z=z;b.g.rotation.y=ry;b.alvo=null};
