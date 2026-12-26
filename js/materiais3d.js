// Texturas do desenho 3D: madeira, concreto, cama, terra, grama e telha, desenhadas na hora, sem baixar imagem.
// Cada textura guarda claros e escuros em torno do cinza médio e multiplica a cor da peça. A medida é em metros, então não estica com a peça.
import*as T from'./three.module.min.js';
const N=512,sorte=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// risco que atravessa a borda e continua do outro lado, para a repetição não ter emenda
const emenda=(g,x,y,r,f)=>{for(const a of[-N,0,N])for(const b of[-N,0,N])if(x+a>-r&&x+a<N+r&&y+b>-r&&y+b<N+r){g.save();g.translate(x+a,y+b);f();g.restore()}};
const cz=(v,a=1)=>`rgba(${v},${v},${v},${a})`;
const mancha=(g,q,n,r0,r1,a)=>{for(let i=0;i<n;i++){const r=r0+q()*(r1-r0),c=q()<.5?0:255,s=.5+q()*.5,t=q()*3;emenda(g,q()*N,q()*N,r,()=>{g.rotate(t);g.scale(1,s);const d=g.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,cz(c,a));d.addColorStop(1,cz(c,0));g.fillStyle=d;g.fillRect(-r,-r,2*r,2*r)})}};
const grao=(g,q,n,r,a)=>{for(let i=0;i<n;i++){g.fillStyle=cz(q()<.5?0:255,a*q());const s=1+q()*r;g.fillRect(q()*N,q()*N,s,s)}};
const palha=(g,q,n,l,cores)=>{for(let i=0;i<n;i++){const t=q()*6.3,c=l*(.5+q()*.8),k=cores[Math.floor(q()*cores.length)],w=2+q()*2.5;emenda(g,q()*N,q()*N,c,()=>{g.rotate(t);g.strokeStyle='rgba(20,12,0,.32)';g.lineWidth=w;g.beginPath();g.moveTo(-c/2,2);g.lineTo(c/2,2);g.stroke();g.strokeStyle=k;g.beginPath();g.moveTo(-c/2,0);g.quadraticCurveTo(0,c*.08,c/2,0);g.stroke()})}};
const FAZ={
 // na madeira, x corre no sentido da fibra
 madeira(g,q){for(let i=0;i<230;i++){const y=q()*N,a=2+q()*5,f=1+Math.floor(q()*2),p=q()*6;g.strokeStyle=cz(q()<.62?0:255,.05+q()*.16);g.lineWidth=.8+q()*3.4;for(const b of[-N,0,N]){g.beginPath();for(let x=0;x<=N;x+=16)g.lineTo(x,y+b+a*Math.sin(x/N*6.2832*f+p));g.stroke()}}
  for(let i=0;i<4;i++){const r=9+q()*8;emenda(g,q()*N,q()*N,r*3,()=>{g.scale(1.9,1);for(let k=4;k;k--){g.strokeStyle=cz(0,.12);g.lineWidth=2;g.beginPath();g.arc(0,0,r*k/4,0,7);g.stroke()}g.fillStyle=cz(0,.4);g.beginPath();g.arc(0,0,r*.35,0,7);g.fill()})}},
 concreto(g,q){mancha(g,q,70,40,130,.1);grao(g,q,9000,2,.13);for(let i=0;i<130;i++){g.fillStyle=cz(0,.12+q()*.2);g.beginPath();g.arc(q()*N,q()*N,.8+q()*2.2,0,7);g.fill()}
  for(let i=0;i<5;i++){let x=q()*N,y=q()*N,t=q()*6;g.strokeStyle=cz(0,.2);g.lineWidth=1.1;g.beginPath();g.moveTo(x,y);for(let k=0;k<11;k++){t+=(q()-.5)*.9;x+=Math.cos(t)*13;y+=Math.sin(t)*13;g.lineTo(x,y)}g.stroke()}},
 cama(g,q){mancha(g,q,40,30,90,.14);palha(g,q,2600,46,['#a39a7c','#b8ad8b','#85795c','#aea07c','#6f654c','#94907c'])},
 terra(g,q){mancha(g,q,90,20,90,.16);grao(g,q,7000,3,.2);for(let i=0;i<150;i++){const r=2+q()*6;emenda(g,q()*N,q()*N,r*2,()=>{g.fillStyle=cz(0,.22);g.beginPath();g.ellipse(1,1.5,r,r*.7,0,0,7);g.fill();g.fillStyle=cz(170,.5);g.beginPath();g.ellipse(0,0,r,r*.7,0,0,7);g.fill()})}},
 grama(g,q){mancha(g,q,60,30,110,.13);for(let i=0;i<5200;i++){const l=7+q()*13,t=-1.57+(q()-.5)*1.5;g.strokeStyle=q()<.5?cz(0,.13+q()*.13):'rgba(236,240,150,'+(.08+q()*.16)+')';g.lineWidth=1.2+q()*1.4;const x=q()*N,y=q()*N;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(t)*l,y+Math.sin(t)*l);g.stroke()}},
 // na telha, x desce o telhado: é por onde a água escorre e mancha
 telha(g,q){mancha(g,q,46,24,100,.13);for(let i=0;i<190;i++){const y=q()*N,x=q()*N,l=70+q()*300,w=3+q()*15,c=q()<.7?0:255;for(const a of[-N,0,N]){const d=g.createLinearGradient(x+a,0,x+a+l,0);d.addColorStop(0,cz(c,0));d.addColorStop(.25,cz(c,.1));d.addColorStop(1,cz(c,0));g.fillStyle=d;g.fillRect(x+a,y,l,w)}}grao(g,q,5000,2,.12);
  for(let i=0;i<90;i++){const r=2+q()*7;emenda(g,q()*N,q()*N,r,()=>{g.fillStyle=cz(20,.13);g.beginPath();g.arc(0,0,r,0,7);g.fill()})}}};
const FEITA={};
const textura=k=>{if(FEITA[k])return FEITA[k];const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,N,N);FAZ[k](g,sorte(k.length*977+31));
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return FEITA[k]=t};
// Põe a textura k no material m. lado: quantos metros a imagem cobre. forca: 0 não aparece, 1 aparece inteira. fio: acompanha o comprimento da peça.
export function veste(m,k,lado=2,forca=.8,fio=false){
 if(fio)m.defines={...m.defines,FIO:1};
 m.onBeforeCompile=s=>{s.uniforms.txD={value:textura(k)};s.uniforms.txP={value:new T.Vector2(1/lado,forca)};
  s.vertexShader='varying vec3 vTx;varying vec3 vTn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 mat4 mTx=modelMatrix;
 #ifdef USE_INSTANCING
 mTx=mTx*instanceMatrix;
 #endif
 vec3 eTx=vec3(length(mTx[0].xyz),length(mTx[1].xyz),length(mTx[2].xyz)),pTx=position*eTx;vTn=normal;
 #ifdef FIO
 float cTx=eTx.y>=eTx.x&&eTx.y>=eTx.z?pTx.y:eTx.x>=eTx.z?pTx.x:pTx.z;vTx=vec3(cTx+dot(mTx[3].xyz,vec3(1.7,3.1,2.3)),pTx.x+pTx.y+pTx.z-cTx+dot(mTx[3].xyz,vec3(.61,.37,.83)),0.);
 #else
 vTx=pTx+mTx[3].xyz;
 #endif`);
  s.fragmentShader='uniform sampler2D txD;uniform vec2 txP;varying vec3 vTx;varying vec3 vTn;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 #ifdef FIO
 vec2 uTx=vTx.xy*vec2(.5,1.);
 #else
 vec3 aTx=abs(vTn);vec2 uTx=aTx.x>aTx.y&&aTx.x>aTx.z?vTx.zy:aTx.y>aTx.z?vTx.xz:vTx.xy;
 #endif
 // a segunda leitura, maior e deslocada, quebra a repetição
 diffuseColor.rgb*=mix(vec3(1.),texture2D(txD,uTx*txP.x).rgb*2.,txP.y)*mix(vec3(1.),texture2D(txD,uTx*txP.x*.23+.37).rgb*2.,txP.y*.45);`)};
 return m}
