#version 300 es
precision highp float;out vec4 o;
// Foto con brisa: P es su máscara (rojo = altura de la hoja, azul = fase) y C la capa recortada.
// El cielo se prolonga hacia arriba con el propio borde de la imagen.
uniform sampler2D F,P,C;uniform vec2 R,des;uniform float t,D,an,A,borde,bruma,fza,capa;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.1+7.)*.3+n2(p*4.3+3.)*.15;}
float raf(float x){float s=t*.34-x*.6;return .12+pow(.5+.5*sin(s*3.6),3.)*.72+pow(.5+.5*sin(s*2.17+1.3),4.)*.5;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D,u=p/R;
 // des = esquina de la foto en pixeles; an = ancho de la foto en pixeles
 vec2 q=(p-des)/vec2(an,an/A);vec4 m=texture(P,clamp(q,.002,.998));float g=raf(u.x*1.1),f=capa>.5?m.b*6.28:9.*n2(q*vec2(11.,6.)),al=m.r*step(0.,q.y);
 vec2 d=vec2((g*.020-.004+.0042*sin(t*2.1+f)+.0020*sin(t*4.7+f*2.))*al*al*1.2,((.0034*sin(t*2.7+f*1.7)+g*.0050*sin(t*5.2+f))*al)*A)*fza;
 float lo=7.*smoothstep(-.05,.02,max(max(-q.y,q.y-1.),max(-q.x,q.x-1.)))*(1.-step(.03,al));vec3 c=textureLod(F,clamp(q-d,.002,.998),max(lo,log2(max(1.,float(textureSize(F,0).x)/(an*D))))).rgb;float ver=smoothstep(.12,.26,c.g-c.b)*al;if(capa<.5)c*=1.+(g-.35)*.20*ver;else{ver=0.;c=textureLod(F,clamp(q,.002,.998),max(7.*smoothstep(-.05,.02,max(max(-q.y,q.y-1.),max(-q.x,q.x-1.))),log2(max(1.,float(textureSize(F,0).x)/(an*D))))).rgb;}
 vec2 e=vec2(R.x/R.y,1.);float b1=fb(vec2(u.x*1.9-t*.11,u.y*3.+t*.02)*e),b2=fb(vec2(u.x*1.2-t*.065+9.,u.y*2.1)*e);
 c=mix(c,vec3(.86,.96,.91),bruma*(1.-smoothstep(.15,.75,u.y))*(smoothstep(.36,.80,b1)*.34+smoothstep(.38,.82,b2)*.26));
 float ang=u.x*1.5*e.x*.7+u.y*.9,ray=n2(vec2(ang*2.1-t*.22,t*.10))*.7+n2(vec2(ang*3.6+t*.16,4.+t*.05))*.3;c*=1.+(ray-.44)*mix(.12,.30,smoothstep(.02,.4,ver));if(capa>.5){vec2 k=q-d;vec4 h=k.x<0.||k.y<0.||k.x>1.||k.y>1.?vec4(0):texture(C,k);c=c*(1.-h.a)+h.rgb*(1.+(g-.35)*.20*al);}
 for(int i=0;i<18;i++){float f=float(i),v=h1(vec2(f,2.3)),w=h1(vec2(f,7.7));vec2 a=vec2(fract(v+t*(.010+.015*w)),fract(w-t*(.010+.012*v)));a.x+=.03*sin(t*.7+f*2.);
  float r=(1.8+3.6*h1(vec2(f,4.)))*min(1.,R.x/900.+.35);c+=vec3(.90,1.,.80)*smoothstep(r,0.,length((a-u)*R))*(.20+.18*sin(t*1.3+f*3.))*smoothstep(0.,.1,a.y)*(1.-smoothstep(.8,1.,a.y));}
 float a1=1.;if(borde>.5){float L=1./D,x=u.x,k=min(1.,R.x/900.+.25),arc=pow(abs(x-.56)/.56,2.1),v=(5.*sin(t*.62+x*3.2)+3.*sin(t*1.13-x*5.))*k,y0=R.y-9.*k-62.*k*arc+v,y1=y0-(9.+10.*(1.-arc))*k,y2=y1-(7.+3.*sin(t*.74+x*3.))*k;
  a1=smoothstep(-L,L,y0-p.y);float a2=smoothstep(-L,L,y1-p.y),a3=smoothstep(-L,L,y2-p.y);c=mix(mix(vec3(.788,.925,.478),vec3(.110,.486,.247),a2),c,a3);}
 c+=(h1(p+fract(t))-.5)/255.;o=vec4(c*a1,a1);}
