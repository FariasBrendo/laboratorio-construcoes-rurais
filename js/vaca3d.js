// A vaca de leite reage ao calor. O grau vem da faixa do ITGU: 0 conforto, 1 alerta, 2 perigo, 3 emergência.
// Os sinais seguem a escala de ofegação de Mader e outros (2006): respira mais rápido de boca fechada; depois baba e estica o pescoço; por fim abre a boca e põe a língua para fora.
// Ligar cada faixa do ITGU a um grau da escala é uma ilustração, não um cálculo do modelo.
import*as T from'./three.module.min.js';
// ritmo em movimentos por minuto, abertura do flanco em metros, giro do pescoço e da cabeça em radianos, boca aberta, língua e baba de 0 a 1
const GRAU=[{r:45,a:.012,p:0,c:0,b:0,l:0,s:0},{r:75,a:.02,p:-.05,c:.06,b:0,l:0,s:0},{r:105,a:.03,p:-.2,c:.36,b:.25,l:0,s:.6},{r:135,a:.036,p:-.42,c:.6,b:1,l:1,s:1}];
const P1=[.6,1.17],P2=[.93,1.41]; // cernelha e nuca: onde o pescoço e a cabeça giram
const VIVO=`
uniform vec4 uV;uniform vec4 uC; // uV: respiração, pescoço, cabeça, boca. uC: fase do passo, força do passo
vec2 gira(vec2 p,vec2 o,float a){float c=cos(a),s=sin(a);p-=o;return o+vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void vivo(inout vec3 p,inout vec3 n){
 float f=exp(-pow((p.x+.16)/.4,2.)-pow((p.y-.92)/.27,2.));p.z+=sign(p.z)*f*uV.x*min(1.,abs(p.z)*8.);p.y-=f*uV.x*.35*step(p.y,.8);
 float q=smoothstep(.62,.06,p.y)*step(-.96,p.x);p.x+=q*uC.y*sin(uC.x+(p.z>0.?0.:3.1416)+(p.x>0.?0.:3.1416));
 vec2 e=vec2(.66,-.75),b=vec2(-.75,-.66),h=p.xy-vec2(.98,1.46);float s=dot(h,e),d=dot(h,b);p.xy+=b*uV.w*.055*smoothstep(.0,.05,d)*smoothstep(.16,.42,s)*step(1.,p.x);
 float c=smoothstep(.86,1.,p.x),k=smoothstep(.44,.86,p.x)*smoothstep(.62,.86,p.y);
 p.xy=gira(p.xy,vec2(${P2}),uV.z*c);p.xy=gira(p.xy,vec2(${P1}),uV.y*k);n.xy=gira(n.xy,vec2(0.),uV.z*c+uV.y*k);
}
`;
const poeVivo=(m,u,normal)=>{m.onBeforeCompile=s=>{s.uniforms.uV=u.uV;s.uniforms.uC=u.uC;s.vertexShader=VIVO+s.vertexShader;
  s.vertexShader=normal?s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec3 pV=position;vivo(pV,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=pV;')
   :s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position,nV=vec3(0.,1.,0.);vivo(transformed,nV);')};m.customProgramCacheKey=()=>'vaca'+normal;return m};
const LING=new T.MeshLambertMaterial({color:'#e07a86'}),BOCA=new T.MeshLambertMaterial({color:'#4a1c1f'}),BABA=new T.MeshLambertMaterial({color:'#ffffff',transparent:true,opacity:.75});
const lingua=(()=>{const g=new T.SphereGeometry(1,14,10);g.scale(.034,.1,.03);g.translate(0,-.085,0);return g})(),boca=new T.SphereGeometry(1,14,10),fio=new T.CylinderGeometry(.006,.003,1,6).translate(0,-.5,0);
// g: grupo da vaca, com o corpo primeiro e olhos e brinco depois. Devolve quem mexe nela.
export function vive(g,fase=0){
 const u={uV:{value:new T.Vector4()},uC:{value:new T.Vector4()}},corpo=g.children[0],cab=new T.Group();cab.matrixAutoUpdate=false;
 corpo.material=poeVivo(new T.MeshLambertMaterial({color:'#fff',vertexColors:true}),u,true);corpo.customDepthMaterial=poeVivo(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),u,false);
 for(const o of g.children.slice(1))cab.add(o);g.add(cab);
 const B=new T.Mesh(boca,BOCA),L=new T.Mesh(lingua,LING),S=new T.Group();B.position.set(1.318,1.036,0);B.rotation.z=.72;L.position.set(1.33,1.02,0);cab.add(B,L,S);
 for(const[z,h]of[[.022,.2],[-.02,.13],[.004,.27]]){const f=new T.Mesh(fio,BABA);f.position.set(1.325,1.0,z);f.scale.y=h;S.add(f)}
 let at={...GRAU[0]},t=fase*2.1;const A=new T.Matrix4(),C=new T.Matrix4(),em=(o,a)=>new T.Matrix4().makeTranslation(o[0],o[1],0).multiply(A.makeRotationZ(a)).multiply(C.makeTranslation(-o[0],-o[1],0));
 const v={g,grau:0,passo:0,anda:0,
  // d: segundos desde o último quadro. Com d=0, vai direto para a pose final
  mexe(d){const alvo=GRAU[v.grau],k=d?1-Math.exp(-d*2.2):1;for(const q in at)at[q]+=(alvo[q]-at[q])*k;t+=d*at.r/60*6.2832;v.passo+=d*7;
   const r=d?Math.sin(t+fase):.4,arfa=at.b*r;u.uV.value.set(at.a*r+at.a*.4,at.p+at.b*.018*r,at.c+at.b*.03*r,at.b*(.85+.15*r));u.uC.value.set(v.passo,v.anda*.13,0,0);
   cab.matrix.copy(em(P1,u.uV.value.y).multiply(em(P2,u.uV.value.z)));
   // no espaço da cabeça já girada, a gravidade muda de lado: língua e baba pendem na vertical
   const pr=-(u.uV.value.y+u.uV.value.z);B.visible=at.b>.35;B.scale.set(.03,.016+.02*at.b,.045);L.visible=at.l>.08;L.scale.set(1,Math.max(.05,at.l*(.95+.12*r)),1);L.rotation.z=pr+.25;S.visible=at.s>.3;S.children.forEach((f,i)=>{f.rotation.z=pr;f.visible=at.s>.3+i*.3});},
  fim(){corpo.material.dispose();corpo.customDepthMaterial.dispose()}};
 v.mexe(0);return v}
