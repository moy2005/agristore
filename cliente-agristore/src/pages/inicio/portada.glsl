#version 300 es
precision highp float;out vec4 o;
// Portada: fondo, plántulas lejanas y planta en un solo lienzo, movidos por la misma brisa.
// F fondo · P planta · B plántula lejana · R tamaño · pie base del tallo · pq base en la foto
// K y ancla: recorte del fondo (igual que object-fit: cover) · rr radio de la entrada · M vertical
uniform sampler2D F,P,B;uniform vec2 R,pie,pq,K,ancla;uniform float t,ps,fp,rr,D,M;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.15;}
// ráfaga: una ola de aire que cruza de izquierda a derecha; x en 0..1
float vida(){return smoothstep(2.5,4.3,t);}
float raf(float x){float s=t*.30-x*.55;return pow(.5+.5*sin(s*3.6),3.)*.75+pow(.5+.5*sin(s*2.17+1.3),4.)*.55;}
// planta que se dobla desde el pie; cada hoja aletea por su lado
vec4 mata(sampler2D T,vec2 p,vec2 pi,float s,float fase,float k){
 vec2 q=(p-pi)/s;float h=clamp(-q.y,0.,1.1),g=raf(pi.x/R.x);
 float dob=(g*.050-.012+.007*sin(t*1.9+fase)+.004*sin(t*3.3+fase*2.))*k;q.x-=dob*h*h*1.25;q.y-=dob*dob*h*1.5;
 float l=abs(q.x),z=smoothstep(.02,.30,l)*l,iz=step(q.x,0.);
 float al=mix(sin(t*2.0+1.9+fase)*.024+g*.052*sin(t*4.6+2.+fase),sin(t*2.3+fase)*.026+g*.060*sin(t*5.1+fase),iz)-g*.045*(1.-2.*iz);
 q.y+=al*z*k*1.5;q.x+=al*z*.35*(1.-2.*iz)*k;vec2 uv=q+pq;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(0);vec4 c=texture(T,uv);
 c.rgb*=1.+(al*1.6+g*.05)*smoothstep(.05,.3,l);return c;}
float tr(float x,float a,float b,float c,float m,float f){return x<m?mix(a,b,x/m):x<f?mix(b,c,(x-m)/(f-m)):c;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D,u=p/R;float g=raf(u.x);vec3 V=vec3(11.,51.,35.)/255.;
 float sue=smoothstep(pie.y/R.y-.13,pie.y/R.y-.01,u.y),lej=smoothstep(26.,170.,length((p-pie)*vec2(1.,1.6)));
 // tapiz: se peina con la ráfaga; lo lejano se mece despacio
 vec2 d=vec2(0);d.x+=sue*lej*(g*8.+sin(p.x*.021+p.y*.05-t*2.4)*2.6*(.4+g)+sin(p.x*.06-t*3.7)*1.1);d.y+=sue*lej*(sin(p.x*.017-t*2.)*1.8*(.3+g));
 d+=(1.-sue)*vec2(sin(t*.55+u.y*5.)*16.+g*20.,sin(t*.42+u.x*4.)*9.);
 vec3 c=texture(F,clamp(ancla+((p-d)/R-ancla)*K,.002,.998)).rgb;c*=1.+sue*lej*(g-.45)*.30;
 // plántulas lejanas, desenfocadas
 for(int i=0;i<6;i++){float f=float(i);vec3 a=i==0?vec3(.52,-.035,.37):i==1?vec3(.655,-.06,.27):i==2?vec3(.955,-.045,.33):i==3?vec3(.40,-.06,.25):i==4?vec3(.865,-.07,.21):vec3(.585,-.072,.19);
  if(M>.5)a.x=(a.x-.38)*1.62;vec4 m=mata(B,p,vec2(a.x*R.x,pie.y+a.y*R.y),ps*a.z*1.5,f*2.4,1.9);float q=m.a*(.62-.05*f);vec3 k=m.a>.001?m.rgb/m.a:vec3(0);c=mix(c,mix(k*vec3(.62,.95,.84),vec3(.62,.84,.74),.40),q*.85);}
 // bruma y luz que cruzan
 vec2 e=vec2(R.x/R.y,1.);float b1=fb(vec2(u.x*2.2-t*.11,u.y*3.4+t*.02)*e),b2=fb(vec2(u.x*1.3-t*.065+9.,u.y*2.3)*e);
 float bz=smoothstep(.0,.35,u.y)*(1.-smoothstep(pie.y/R.y-.02,pie.y/R.y+.10,u.y));c=mix(c,vec3(.80,.94,.89),bz*(smoothstep(.36,.80,b1)*.46+smoothstep(.38,.82,b2)*.30));
 float ang=u.x*1.7+u.y*.8,ray=n2(vec2(ang*1.9-t*.20,t*.10))*.7+n2(vec2(ang*3.3+t*.15,4.+t*.05))*.3;c*=1.+(ray-.42)*.42*(1.-.4*sue);
 // velo de lectura
 if(M>.5){c=mix(c,V,tr(u.y,.88,.72,0.,.38,.60));c=mix(c,V,.85*(1.-smoothstep(0.,.20,1.-u.y)));}
 else{c=mix(c,V,tr(u.x,.86,.74,0.,.36,.63));c=mix(c,V,tr(1.-u.y,.85,.40,0.,.13,.25));c=mix(c,V,tr(u.y,.60,.478,0.,.09,.22));}
 float mk=1.-smoothstep(rr*.45,rr+1.,length(p-pie));vec4 s=vec4(c*mk,mk),q=mata(P,p,pie,ps,0.,1.12*vida())*fp;
 o=q+s*(1.-q.a);o.rgb+=(h1(p+fract(t))-.5)/255.*o.a;}
