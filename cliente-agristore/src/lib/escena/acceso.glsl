#version 300 es
precision highp float;out vec4 o;
// Escenas de acceso. E: 0 = plántula de la portada, 1 = vivero, 2 = regadera. M = 1 en celular (franja arriba).
// F es la foto; P, la planta recortada (0) o la máscara de la foto (1 y 2); B, las plantas lejanas (0).
uniform sampler2D F,P,B;uniform vec2 R,pq,rosa,suelo,foco,eje;uniform float t,D,M,E,Z;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.15;}
// ráfaga que cruza de izquierda a derecha; nunca baja a cero: siempre hay algo de brisa
float raf(float x){float s=t*.34-x*.6;return .12+pow(.5+.5*sin(s*3.6),3.)*.72+pow(.5+.5*sin(s*2.17+1.3),4.)*.5;}
vec4 mata(sampler2D T,vec2 p,vec2 pi,float s,float fase,float k){
 vec2 q=(p-pi)/s;float h=clamp(-q.y,0.,1.1),g=raf(pi.x/R.x);
 float dob=(g*.060-.016+.010*sin(t*1.9+fase)+.005*sin(t*3.3+fase*2.))*k;q.x-=dob*h*h*1.25;q.y-=dob*dob*h*1.5;
 float l=abs(q.x),z=smoothstep(.02,.30,l)*l,iz=step(q.x,0.);
 float al=mix(sin(t*2.0+1.9+fase)*.030+g*.055*sin(t*4.6+2.+fase),sin(t*2.3+fase)*.032+g*.062*sin(t*5.1+fase),iz)-g*.045*(1.-2.*iz);
 q.y+=al*z*k*1.5;q.x+=al*z*.35*(1.-2.*iz)*k;vec2 uv=q+pq;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(0);vec4 c=texture(T,uv);
 c.rgb*=1.+(al*1.6+g*.05)*smoothstep(.05,.3,l);return c;}
// cubre el recuadro sin deformar; Z acerca y foco dice qué punto queda al centro
vec2 cubre(vec2 p){float a=max(R.x,R.y)*Z;return (p-R*.5)/a+clamp(foco,.5*R/a,1.-.5*R/a);}
vec3 hero(vec2 p,vec2 u){float hor=M>.5?.80:.80,g=raf(u.x);vec2 pie=vec2(R.x*(M>.5?.5:.565),R.y*(M>.5?1.30:.826));float s=M>.5?R.y*1.36:min(R.x*.98,R.y*.86);
 float sue=smoothstep(hor-.10,hor+.02,u.y),lej=smoothstep(26.,170.,length((p-pie)*vec2(1.,1.6)));vec2 d=vec2(0);
 d.x+=sue*lej*(g*9.+sin(p.x*.021+p.y*.05-t*2.4)*2.8*(.4+g)+sin(p.x*.06-t*3.7)*1.2);d.y+=sue*lej*(sin(p.x*.017-t*2.)*1.8*(.3+g));
 d+=(1.-sue)*vec2(sin(t*.55+u.y*5.)*16.+g*20.,sin(t*.42+u.x*4.)*9.);vec2 q=(p-d)/R;float an=R.x/R.y*.5625*1.1,kf=min(1.,.76/an);an*=kf;
 vec3 c=texture(F,clamp(vec2(.60+(q.x-.5)*an,hor+(q.y-hor)*kf),.002,.998)).rgb;c*=1.+sue*lej*(g-.45)*.30;
 for(int i=0;i<6;i++){float f=float(i);vec3 a=i==0?vec3(.20,-.050,.34):i==1?vec3(.36,-.075,.24):i==2?vec3(.92,-.050,.34):i==3?vec3(.06,-.075,.22):i==4?vec3(.78,-.080,.22):vec3(.50,-.085,.17);
  vec4 m=mata(B,p,vec2(a.x*R.x,(hor+.065+a.y)*R.y),R.y*a.z*.95,f*2.4,1.9);float w=m.a*(.66-.05*f);vec3 k=m.a>.001?m.rgb/m.a:vec3(0);c=mix(c,mix(k*vec3(.62,.95,.84),vec3(.62,.84,.74),.40),w*.85);}
 return c;}
vec4 principal(vec2 p){vec2 pie=vec2(R.x*(M>.5?.5:.565),R.y*(M>.5?1.30:.826));return mata(P,p,pie,M>.5?R.y*1.36:min(R.x*.98,R.y*.86),0.,1.12);}
vec3 foto(vec2 p,vec2 u){vec2 q=cubre(p);vec4 m=texture(P,q);float g=raf(q.x*1.1),f=m.b*6.28,al=m.r;
 // cada planta se dobla con la ráfaga y tiembla con su propia fase
 float k=E<1.5?1.:1.25;vec2 d=vec2((g*.020-.004+.0042*sin(t*2.1+f)+.0020*sin(t*4.7+f*2.))*al*al*1.2,(.0034*sin(t*2.7+f*1.7)+g*.0050*sin(t*5.2+f))*al)*k;
 if(E>1.5){float gol=.5+.5*sin(t*11.+q.x*60.);d.y+=al*.0016*gol;
  // la regadera se mece sobre su asa
  float an=.020*sin(t*1.25)+.008*sin(t*2.9);vec2 r=q-eje;d+=m.g*vec2(-r.y,r.x)*an;d.y+=m.g*.005*sin(t*1.25+1.);}
 vec3 c=texture(F,clamp(q-d,.001,.999)).rgb;c*=1.+al*(g-.35)*.20*smoothstep(.12,.26,c.g-c.b);
 if(E>1.5&&q.x>suelo.x-.16&&q.x<suelo.x+.16&&q.y>rosa.y-.08&&q.y<suelo.y+.06){ // chorros finos: salen de la roseta y caen en la tierra
  float gi=.020*sin(t*1.25);vec2 ro=rosa+vec2(-(rosa-eje).y,(rosa-eje).x)*gi;ro.y+=.005*sin(t*1.25+1.);float a=0.;
  for(int i=0;i<70;i++){float f=float(i),v=h1(vec2(f,1.7)),w=h1(vec2(f,5.1)),tt=fract(t*(1.05+.25*w)+v);vec2 s0=ro+vec2((w-.5)*.012,(v-.5)*.062);vec2 fin=suelo+vec2((h1(vec2(f,9.))-.5)*.20,(h1(vec2(f,3.))-.5)*.045);
   vec2 po=vec2(mix(s0.x,fin.x,1.-pow(1.-tt,1.35)),mix(s0.y,fin.y,tt*(.22+.78*tt)));vec2 e=(q-po)*vec2(1.,.34);float rr=.0021+.0012*w;a+=smoothstep(rr,rr*.25,length(e))*(1.-smoothstep(.93,1.,tt))*.85;
   // salpicadura al tocar la tierra
   float sp=smoothstep(.90,1.,tt);a+=smoothstep(.0016,.0004,abs(length((q-fin)*vec2(1.,2.4))-.010*sp))*sp*(1.-sp)*1.6;}
  c=mix(c,vec3(.93,.99,1.),clamp(a,0.,.86));}
 return c;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D,u=p/R;vec3 c=E<.5?hero(p,u):foto(p,u);
 // bruma, luz entre hojas y polen: movimiento constante en las tres
 vec2 e=vec2(R.x/R.y,1.);float b1=fb(vec2(u.x*1.9-t*.11,u.y*3.0+t*.02)*e),b2=fb(vec2(u.x*1.2-t*.065+9.,u.y*2.1)*e);
 float arr=E<.5?smoothstep(0.,.3,u.y)*(1.-smoothstep(.74,.88,u.y)):E<1.5?1.-smoothstep(.10,.55,u.y):.55*(1.-smoothstep(.30,.95,u.y));
 c=mix(c,vec3(.84,.95,.90),arr*(smoothstep(.36,.80,b1)*.40+smoothstep(.38,.82,b2)*.28));
 float ang=u.x*1.5+u.y*.9,ray=n2(vec2(ang*2.1-t*.22,t*.10))*.7+n2(vec2(ang*3.6+t*.16,4.+t*.05))*.3;c*=1.+(ray-.44)*(E<1.5?.46:.24);
 for(int i=0;i<16;i++){float f=float(i),v=h1(vec2(f,2.3)),w=h1(vec2(f,7.7));vec2 a=vec2(fract(v+t*(.012+.018*w)),fract(w-t*(.010+.012*v)));a.x+=.03*sin(t*.7+f*2.);
  float r=(2.+4.5*h1(vec2(f,4.)))*(M>.5?.7:1.);c+=vec3(.90,1.,.80)*smoothstep(r,0.,length((a-u)*R))*(.22+.20*sin(t*1.3+f*3.))*smoothstep(0.,.1,a.y)*(1.-smoothstep(.85,1.,a.y));}
 if(E<.5){vec4 q=principal(p);if(M<.5){vec2 b=(p-vec2(R.x*.565,R.y*.826))/R.y;c*=1.-.42*exp(-dot(b*vec2(16.,58.),b*vec2(16.,58.)));float ras=.004*n2(p*.22)+.002*n2(p*.6);q*=1.-smoothstep(-.013+ras,-.006+ras,b.y);}c=c*(1.-q.a)+q.rgb;}
 // borde de hoja: escritorio a la izquierda, celular abajo
 float a1,a2,a3,L=1./D;
 if(M<.5){float y=u.y,am=R.y*.13,arc=pow(abs(y-.46)/.54,2.1),v=7.*sin(t*.62+y*3.2)+4.*sin(t*1.13-y*5.),x0=6.+am*arc+v,x1=x0+16.+9.*sin(t*.5+y*4.)*.6+22.*(1.-arc)*.55,x2=x1+9.+5.*sin(t*.74+2.+y*3.);
  a1=smoothstep(-L,L,p.x-x0);a2=smoothstep(-L,L,p.x-x1);a3=smoothstep(-L,L,p.x-x2);}
 else{float x=u.x,arc=pow(abs(x-.56)/.56,2.1),v=2.6*sin(t*.62+x*3.2)+1.6*sin(t*1.13-x*5.),y0=R.y-5.-24.*arc+v,y1=y0-6.-5.*(1.-arc),y2=y1-4.-1.5*sin(t*.74+x*3.);
  a1=smoothstep(-L,L,y0-p.y);a2=smoothstep(-L,L,y1-p.y);a3=smoothstep(-L,L,y2-p.y);}
 vec3 borde=mix(vec3(.788,.925,.478),vec3(.110,.486,.247),a2);c=mix(borde,c,a3);c+=(h1(p+fract(t))-.5)/255.;o=vec4(c*a1,a1);}
