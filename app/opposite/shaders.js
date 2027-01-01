// What runs on the graphics chip. Everything is drawn in one go, straight to the screen, so
// there's little that can differ from phone to phone. Light is added up as it would be in
// the room: the sun through the window (with a shadow map), the sky through the window as a
// bright rectangle, one bounce off wherever the sun lands, and lamps with shadows.

// How things move. Slats turn with the dial, and furniture goes through the floor. Each room
// is drawn by itself, and uSet says which place on the dial it's at.
const MOTION = `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUV;
layout(location=3) in vec4 aTint;
layout(location=4) in vec4 aMat;
layout(location=5) in vec4 aKind;
layout(location=6) in vec3 aPivot;
uniform mat4 uModel;
uniform vec4 uDial; // from, to, how far along, seconds
uniform float uWind;
uniform float uSet;
uniform vec2 uWay; // the door that the dial is on, in the room's own measure
uniform float uLow; // what's below this has gone through the floor
float soft(float x){ x=clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
vec3 spin(vec3 v,float axis,float a){
  float c=cos(a),s=sin(a);
  if(axis<.5) return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);
  if(axis<1.5) return vec3(c*v.x+s*v.z,v.y,c*v.z-s*v.x);
  return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);
}
float lateAt(vec2 p){ return min(1.,distance(p,uWay)/6.3); }
float act(inout vec3 p,inout vec3 n){
  float cut=1.,kind=aKind.x;
  bool rest=uDial.x==uDial.y; float shown=mod(uDial.x,3.);
  if(kind>.5&&kind<1.5){
    // At rest only the face that shows is drawn: the others meet it at its edges, and would
    // show there as thin lines.
    float t=rest?0.:soft((uDial.z-lateAt(aPivot.xz)*.6)/.4);
    if((t<=0.||t>=1.)&&abs(uSet-(t<=0.?shown:mod(uDial.y,3.)))>.5){ p=vec3(0.,-60.,0.); return -1.; }
    if(!rest){ float a=2.0943951*(mix(uDial.x,uDial.y,t)-uSet); p=aPivot+spin(p-aPivot,aKind.z,a); n=spin(n,aKind.z,a); }
  }else if(kind>1.5&&kind<2.5){
    float here=0.,late=lateAt(vec2((aKind.y/255.-.5)*4.,aKind.z/255.*5.));
    if(rest) here=abs(uSet-shown)<.5?1.:0.;
    else if(abs(uSet-mod(uDial.y,3.))<.5) here=soft((uDial.z-.42-late*.3)/.28);
    else if(abs(uSet-shown)<.5) here=1.-soft((uDial.z-late*.16)/.26);
    p.y+=aPivot.y*(1.-here);
    cut=aPivot.y<0.?p.y+.02:aPivot.z-p.y;
    if(here<=0.){ p=vec3(0.,-60.,0.); cut=-1.; }
  }
  float free=kind>1.5?aPivot.x*uWind:0.; // how far this corner can stir
  if(free>0.){
    p.z+=free*(sin(uDial.w*1.1+p.x*3.1)*.6+sin(uDial.w*2.3+p.x*5.+p.y*1.7)*.4);
    p.x+=free*.3*sin(uDial.w*.9+p.y*1.3);
  }
  return cut;
}`;

const SKY = `
uniform vec3 uZenith,uHorizon,uGlow,uSunDir;
vec3 skyOf(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uHorizon,uZenith,1.-exp(-h*3.));
  vec2 flat2=normalize(uSunDir.xz),way=d.xz/max(length(d.xz),.001);
  float g=max(dot(way,flat2),0.);
  return c+uGlow*(pow(g,4.)*.8+.12*g)*exp(-h*4.5);
}`;

const FINISH = `
uniform vec4 uFrame; // wide, high, seconds, exposure
uniform float uFade;
float speck(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec4 finish(vec3 c){
  c*=uFrame.w;
  c=max(c,0.);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); // filmic
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(vec3(l),c,.96);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  vec2 q=gl_FragCoord.xy/uFrame.xy-.5;
  c*=1.-dot(q,q)*.5;
  c+=(speck(gl_FragCoord.xy+fract(uFrame.z)*137.)-.5)*.022;
  return vec4(c*uFade,1.);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
precision highp sampler2DArrayShadow;
precision mediump sampler2DArray;
`;

export const SOLID_VS = `${HEAD}${MOTION}
uniform mat4 uView;
out vec3 vP; out vec3 vN; out vec2 vUV; out vec4 vTint; flat out vec4 vMat; out float vCut;
void main(){
  vec3 p=aPos,n=aNorm;
  vCut=act(p,n);
  vec4 w=uModel*vec4(p,1.);
  vCut=min(vCut,w.y-uLow);
  vP=w.xyz; vN=mat3(uModel)*n; vUV=aUV;
  vTint=vec4(pow(aTint.rgb,vec3(2.2)),aTint.a);
  vMat=vec4(aMat.x,aMat.yz/255.,aMat.w);
  gl_Position=uView*w;
}`;

export const SHADOW_VS = `${HEAD}${MOTION}
uniform mat4 uView;
out float vCut;
void main(){ vec3 p=aPos,n=aNorm; vCut=act(p,n); vec4 w=uModel*vec4(p,1.); vCut=min(vCut,w.y-uLow); gl_Position=uView*w; }`;
export const SHADOW_FS = `${HEAD}
in float vCut;
void main(){ if(vCut<0.) discard; }`;

// Lamps that are carried. They're near whoever's looking, or a long way off, so there are no
// shadows to be seen from them.
const CARRIED = `
uniform vec4 uHand[2]; // where, and how bright
const vec3 FLAME=vec3(1.,.62,.27);
vec3 carried(vec3 p,vec3 n,float open){
  vec3 c=vec3(0.);
  for(int i=0;i<2;i++){
    if(uHand[i].w<=0.) continue;
    vec3 t=uHand[i].xyz-p; float t2=dot(t,t);
    c+=FLAME*uHand[i].w*clamp(dot(n,t)/sqrt(t2)*.8+.2,0.,1.)*(.35+.65*open)/(t2+1.3);
  }
  return c;
}
vec3 glint(vec3 p,vec3 r,float gloss){
  vec3 c=vec3(0.);
  for(int i=0;i<2;i++){
    if(uHand[i].w<=0.) continue;
    vec3 t=uHand[i].xyz-p; float far=dot(t,r),wide=.07+(1.-gloss)*max(far,0.)*.3;
    if(far>0.) c+=FLAME*uHand[i].w*.4*smoothstep(wide*1.4,wide*.4,length(t-r*far))/(1.+(1.-gloss)*far*5.);
  }
  return c;
}`;

// What the two rooms have in common with the glass in them.
const ROOMS = `
uniform vec3 uEye;
uniform vec3 uAt[2]; // where each room is: the middle of its window, at the floor
uniform vec3 uPane[2]; // its window's middle, half its height, and how much light it lets in
uniform int uK; // which room this is in, or 2 for whichever's nearer
uniform vec3 uSkyIn;
uniform vec3 uFill[2];
uniform vec4 uLamp[2]; // where, and how wide the bulb is
uniform vec3 uLampCol[2];
const float HALF=.76;
int roomOf(vec3 p){ return uK<2?uK:distance(p.xy,uAt[0].xy)<distance(p.xy,uAt[1].xy)?0:1; }
// What a shiny thing sees when it looks along r: the room, its window, its lamps.
vec3 mirror(vec3 p,vec3 r,int k,float gloss){
  vec3 c=uFill[k]*mix(vec3(.35,.28,.22),vec3(.9,.87,.8),smoothstep(-.5,.6,r.y));
  if(r.z<-.02){
    float t=(-.05-p.z)/r.z;
    vec2 at=abs((p+r*t).xy-uAt[k].xy-vec2(0.,uPane[k].x)),PANE=vec2(HALF,uPane[k].y);
    float blur=.03+(1.-gloss)*t*.4;
    vec2 in2=smoothstep(PANE+blur,PANE-blur,at);
    vec2 bars=smoothstep(.02,.02+blur,at); // the bar up the middle
    c+=uSkyIn*uPane[k].z*1.5*in2.x*in2.y*mix(1.,bars.x,.5);
  }
  for(int i=0;i<2;i++){
    if(uLampCol[i].r<=0.||i!=k) continue;
    vec3 to=uLamp[i].xyz-p; float far=dot(to,r);
    if(far<0.) continue;
    float miss=length(to-r*far),wide=uLamp[i].w+(1.-gloss)*far*.34;
    c+=uLampCol[i]*.55*smoothstep(wide*1.3,wide*.5,miss)/(1.+(1.-gloss)*far*6.);
  }
  return c;
}`;

export const ROOM_FS = `${HEAD}${FINISH}
in vec3 vP; in vec3 vN; in vec2 vUV; in vec4 vTint; flat in vec4 vMat; in float vCut;
out vec4 oCol;
uniform sampler2DArray uPaint;
uniform sampler2DShadow uSunMap;
uniform sampler2DArrayShadow uLampMap;
uniform mat4 uSunView;
uniform vec3 uSunDir,uSunCol;
uniform vec3 uSideCol[2];
uniform vec4 uShape[2]; // how far down and up the shade lets light out, and the glow of its sides
uniform vec4 uBounce[2];
uniform vec3 uBounceCol[2];
uniform float uMist;
${ROOMS}${CARRIED}
float sunAt(vec3 p,float slack){
  vec4 q=uSunView*vec4(p,1.);
  vec3 s=q.xyz*.5+.5; s.z-=slack;
  return texture(uSunMap,s);
}
float sunSoft(vec3 p){
  vec4 q=uSunView*vec4(p,1.);
  vec3 s=q.xyz*.5+.5; s.z-=.0011;
  float a=speck(gl_FragCoord.xy)*6.283,o=0.;
  vec2 d=vec2(cos(a),sin(a))*.0017;
  o+=texture(uSunMap,vec3(s.xy+d,s.z));
  o+=texture(uSunMap,vec3(s.xy-d,s.z));
  o+=texture(uSunMap,vec3(s.xy+vec2(-d.y,d.x)*.6,s.z));
  o+=texture(uSunMap,vec3(s.xy+vec2(d.y,-d.x)*.6,s.z));
  return o*.25;
}
// Each lamp has six views of what's round it, side by side in one picture.
float lampAt(int i,vec3 p,vec3 n){
  vec3 d=p+n*.03-uLamp[i].xyz,a=abs(d);
  float m; vec2 q; float face;
  if(a.x>=a.y&&a.x>=a.z){ m=a.x; face=d.x>0.?0.:1.; q=vec2(d.x>0.?-d.z:d.z,d.y); }
  else if(a.y>=a.z){ m=a.y; face=d.y>0.?2.:3.; q=vec2(d.x,d.y>0.?-d.z:d.z); }
  else { m=a.z; face=d.z>0.?4.:5.; q=vec2(d.z>0.?d.x:-d.x,d.y); }
  vec2 uv=clamp(q/m*.5+.5,.004,.996);
  const float N=.06,F=9.;
  float z=(F+N)/(F-N)*.5+.5-F*N/((F-N)*m);
  vec2 cell=vec2(mod(face,3.),floor(face/3.));
  float t=speck(gl_FragCoord.xy+7.)*6.283; vec2 o=vec2(cos(t),sin(t))*.0035;
  float s=0.;
  for(int j=0;j<4;j++){ vec2 e=clamp(uv+(j==0?o:j==1?-o:j==2?vec2(-o.y,o.x):vec2(o.y,-o.x)),.004,.996); s+=texture(uLampMap,vec4((cell+e)/vec2(3.,2.),float(i),z-.0006)); }
  return s*.25;
}
// How much of a look goes through the sun from a window. Slid along the sunlight to the
// window, the look is a straight line there, so its length between the bars is exact.
void within(float from,float by,float lo,float hi,inout vec2 t){
  float d=1./(abs(by)<1e-5?1e-5:by); vec2 h=(vec2(lo,hi)-from)*d;
  t=vec2(max(t.x,min(h.x,h.y)),min(t.y,max(h.x,h.y)));
}
float beam(vec3 ray,float away,int k){
  if(uPane[k].z<=0.) return 0.;
  vec2 t=vec2(0.,away);
  within(uEye.x,ray.x,uAt[k].x-2.,uAt[k].x+2.,t);
  within(uEye.y,ray.y,uAt[k].y,uAt[k].y+3.1,t);
  within(uEye.z,ray.z,0.,5.,t);
  if(t.y<=t.x) return 0.;
  vec2 m=uSunDir.xy/uSunDir.z,q=uEye.xy-uEye.z*m-uAt[k].xy-vec2(0.,uPane[k].x),d=ray.xy-ray.z*m;
  within(q.x,d.x,-.715,.715,t);
  within(q.y,d.y,.07-uPane[k].y,uPane[k].y-.045,t);
  float sum=max(t.y-t.x,0.);
  for(int i=-1;i<2&&sum>0.;i++){
    vec2 a=t,b=t; float w=i==0?.032:.012;
    within(q.x,d.x,float(i)*.38-w,float(i)*.38+w,a);
    within(q.y,d.y,float(i)*.58-.012,float(i)*.58+.012,b);
    sum-=max(a.y-a.x,0.)+max(b.y-b.x,0.);
  }
  return max(sum,0.);
}
void main(){
  if(vCut<0.) discard;
  vec3 v=uEye-vP; float away=length(v); v/=away;
  vec3 n=normalize(vN); if(dot(n,v)<0.) n=-n;
  int k=roomOf(vP);
  vec4 paint=texture(uPaint,vec3(vUV,vMat.x));
  vec3 alb=paint.rgb*vTint.rgb;
  float open=pow(vTint.a,1.35),gloss=vMat.y*paint.a,kind=vMat.w;
  bool metal=kind>.5&&kind<1.5,cloth=kind>1.5&&kind<2.5;

  // The sky, as a bright rectangle in the wall.
  vec3 to=uAt[k]+vec3(0.,uPane[k].x,-.1)-vP; float d2=dot(to,to); vec3 l=to/sqrt(d2);
  float face=max(-l.z,0.),area=4.*HALF*uPane[k].y;
  float wrap=clamp(dot(n,l)*.8+.2,0.,1.);
  vec3 lit=uSkyIn*uPane[k].z*wrap*area*(face*.85+.15)/(3.14*d2+area)*mix(open,1.,.3);
  if(vP.z<.02) lit+=uSkyIn*.5*clamp(-n.z*.5+.5,0.,1.)*(vP.z<-.02?1.:0.);
  lit+=uFill[k]*open*(.72+.28*n.y);
  // Where the sun lands lights the rest of the room a little.
  vec3 b=uBounce[k].xyz-vP; float b2=dot(b,b);
  lit+=uBounceCol[k]*clamp(dot(n,b)/sqrt(b2)*.6+.4,0.,1.)/(1.+b2*.55)*open;
  // The sun.
  float facing=dot(n,uSunDir);
  if(uSunCol.r>0.){
    float s=cloth?sunAt(vP+uSunDir*.05,.001):facing>0.?sunSoft(vP+n*.012):0.;
    lit+=uSunCol*s*(cloth?.34+.3*abs(facing):max(facing,0.));
  }
  vec3 shine=vec3(0.);
  vec3 r=reflect(-v,n);
  for(int i=0;i<2;i++){
    if(uLampCol[i].r<=0.) continue;
    vec3 t=uLamp[i].xyz-vP; float t2=dot(t,t); vec3 m=t/sqrt(t2);
    float s=lampAt(i,vP,n);
    float beam=max(smoothstep(uShape[i].x-.1,uShape[i].x+.1,m.y),smoothstep(uShape[i].y-.1,uShape[i].y+.1,-m.y));
    vec3 from=mix(uSideCol[i],uLampCol[i],beam);
    float ndl=cloth?.5+.3*abs(dot(n,m)):clamp(dot(n,m)*.92+.08,0.,1.);
    lit+=from*ndl*s/(t2+.12);
    if(i==k) lit+=uLampCol[i]*.045*open; // off the walls
  }
  lit+=carried(vP,n,open);
  float ndv=max(dot(n,v),0.);
  float edge=pow(1.-ndv,5.);
  vec3 col;
  if(metal){ col=alb*((mirror(vP,r,k,gloss)+glint(vP,r,gloss))*(.8+.5*edge)*mix(open,1.,.4)*1.25+lit*.3); }
  else{
    col=alb*lit;
    if(gloss>.02) col+=(mirror(vP,r,k,gloss)+glint(vP,r,gloss))*(.035+.6*edge)*gloss*mix(open,1.,.5);
  }
  if(vMat.z>0.) col+=alb*vMat.z*(kind>2.5?vec3(1.):uLampCol[k]*.9+uSideCol[k]*.4)*6.;

  // The air: sunbeams, and a halo round a lamp.
  vec3 ray=-v;
  if(uSunCol.r>0.&&uMist>0.){
    float look=max(dot(ray,uSunDir),0.);
    col+=uSunCol*uMist*(beam(ray,away,0)+beam(ray,away,1))*(.55+2.4*look*look*look);
  }
  for(int i=0;i<2;i++){
    if(uLampCol[i].r<=0.) continue;
    vec3 q=uEye-uLamp[i].xyz; float bq=dot(q,ray),h=sqrt(max(dot(q,q)-bq*bq,.004));
    float air=(atan((away+bq)/h)-atan(bq/h))/h;
    if(i==k||uEye.z>-1.) col+=(uLampCol[i]*.7+uSideCol[i]*.3)*min(air,9.)*.0042;
  }
  oCol=finish(col);
}`;

// Panes in the two rooms and the door between them.
export const PANE_FS = `${HEAD}${FINISH}${SKY}
in vec3 vP; in vec3 vN; in vec2 vUV; in vec4 vTint; flat in vec4 vMat; in float vCut;
out vec4 oCol;
${ROOMS}
void main(){
  vec3 v=normalize(uEye-vP),n=normalize(vN); if(dot(n,v)<0.) n=-n;
  n=normalize(n+vec3(sin(vP.y*9.+vP.x*4.),cos(vP.z*7.+vP.x*8.),sin(vP.y*6.+vP.z*5.))*.006); // old glass
  float f=.03+.9*pow(1.-max(dot(n,v),0.),5.);
  vec3 r=reflect(-v,n);
  vec3 c=vP.z<.3&&uEye.z<vP.z?skyOf(r):mirror(vP+r*.02,r,roomOf(uEye),.96);
  vec4 o=finish(c*f*1.4);
  oCol=vec4(o.rgb*uFade,min(1.,f*.8+.02));
}`;

// The square, the two fronts and the houses beside them.
export const OUT_FS = `${HEAD}${FINISH}${SKY}
in vec3 vP; in vec3 vN; in vec2 vUV; in vec4 vTint; flat in vec4 vMat; in float vCut;
out vec4 oCol;
uniform vec3 uEye,uSunCol;
uniform sampler2DArray uPaint;
uniform vec4 uPost[6];
uniform vec3 uPostCol;
uniform float uHaze,uWet;
${CARRIED}
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 v=uEye-vP; float away=length(v); v/=away;
  vec3 n=normalize(vN); if(dot(n,v)<0.) n=-n;
  vec4 paint=texture(uPaint,vec3(vUV,vMat.x));
  vec3 alb=paint.rgb*vTint.rgb;
  float open=vTint.a*vTint.a;
  vec3 lit=mix(uHorizon*.45,uZenith,n.y*.5+.5)*(.45+.55*open)*.8;
  lit+=uGlow*(.24*clamp(dot(n,normalize(vec3(uSunDir.x,.15,uSunDir.z)))*.7+.3,0.,1.))*open;
  lit+=uSunCol*max(dot(n,uSunDir),0.)*.3*open;
  float gloss=vMat.y*paint.a;
  vec3 r=reflect(-v,n);
  vec3 wet=vec3(0.);
  for(int i=0;i<6;i++){
    if(uPostCol.r<=0.) break;
    vec3 t=uPost[i].xyz-vP; float t2=dot(t,t);
    lit+=uPostCol*uPost[i].w*clamp(dot(n,t)/sqrt(t2)*.85+.15,0.,1.)*open/(t2*.8+1.5);
    if(gloss>.3){ float f=dot(t,r),m=length(t-r*f); wet+=uPostCol*uPost[i].w*.5*step(0.,f)*pow(smoothstep(.7+f*.22,0.,m),2.)/(1.+f*.2); }
  }
  lit+=carried(vP,n,open);
  vec3 col=alb*lit;
  if(vMat.w>3.5) col+=alb*vMat.z*6.; // a flame, whatever else is lit
  else if(vMat.w>2.5) col+=alb*vMat.z*uPostCol*1.5;
  if(gloss>.02){
    float edge=pow(1.-max(dot(n,v),0.),4.);
    col+=(skyOf(r)*.5*(1.-uWet)+wet*1.2)*gloss*(.05+.75*edge);
  }
  float far=1.-exp(-away*uHaze);
  col=mix(col,skyOf(normalize(vec3(-v.x,.03,-v.z)))*.8,far);
  for(int i=0;i<6;i++){ // halos
    if(uPostCol.r<=0.) break;
    vec3 q=uEye-uPost[i].xyz; float b=-dot(q,v),h=sqrt(max(dot(q,q)-b*b,.02));
    col+=uPostCol*uPost[i].w*(atan((away+b)/h)-atan(b/h))/h*.0035;
  }
  oCol=finish(col);
  // After rain. What's under the ground is the square upside down, so wherever it's wet it
  // only has to be let through.
  if(uWet>0.&&n.y>.9){
    vec2 q=vP.xz;
    float pool=smoothstep(.42,.6,noise(q*.35)*.6+noise(q*.9+4.)*.28+noise(q*2.6)*.12);
    float mirror=mix(.16*paint.a,1.,pool)*(.1+.85*pow(1.-max(dot(n,v),0.),2.5))*step(.3,vMat.y);
    oCol.a=1.-uWet*clamp(mirror,0.,.92);
  }
}`;

// Every other window. The rooms behind are worked out from where you look from, without
// being there: a box, a lamp, a picture on the wall and curtains.
export const WINDOW_FS = `${HEAD}${FINISH}${SKY}
in vec3 vP; in vec3 vN; in vec2 vUV; in vec4 vTint; flat in vec4 vMat; in float vCut;
out vec4 oCol;
uniform vec3 uEye,uSkyIn;
uniform vec4 uCells[90];
uniform vec3 uTown;
float roll(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){
  vec3 d=normalize(vP-uEye);
  vec3 n=vN;
  bool ours=vP.z>-uTown.x*.5;
  int id=int(vMat.x+.5)+(ours?0:45);
  vec4 cell=uCells[id];
  if(cell.a<0.) discard;
  vec3 w=ours?d:vec3(-d.x,d.y,-d.z); // as if it were our side
  vec3 o=vec3(vUV,0.); // from the middle of the window
  w.z=max(w.z,.02);
  float s=roll(float(id)+3.);
  vec3 lo=vec3(-2.,-1.5,0.),hi=vec3(2.,1.6,4.6);
  vec3 far=(mix(lo,hi,step(0.,w))-o)/w;
  float t=min(far.x,min(far.y,far.z));
  vec3 p=o+w*t;
  vec3 wall=mix(mix(vec3(.42,.34,.24),vec3(.24,.34,.33),step(.35,s)),vec3(.42,.24,.22),step(.7,s));
  vec3 face=vec3(0.,0.,-1.);
  if(t==far.x) face=vec3(-sign(w.x),0.,0.);
  if(t==far.y){ face=vec3(0.,-sign(w.y),0.); wall=w.y>0.?vec3(.62,.58,.5):vec3(.2,.12,.07); }
  if(t==far.z){ vec2 q=abs(p.xy-vec2(mix(-.9,.9,roll(float(id)+9.)),.35)); if(q.x<.46&&q.y<.34) wall*=.3; if(p.y<-.5) wall*=.55; }
  vec3 lamp=vec3(mix(-1.1,1.1,roll(float(id)+5.)),mix(-.5,.9,s),2.7),e=lamp-p;
  float e2=dot(e,e);
  vec3 lit=cell.rgb*cell.a*(clamp(dot(face,e)/sqrt(e2),0.,1.)*2.6/(e2+.35)+.14);
  vec3 near=lamp-o; float b=dot(near,w),miss=length(near-w*b);
  vec3 col=wall*(lit+uSkyIn*.05*exp(-p.z*.5));
  col+=cell.rgb*cell.a*(smoothstep(.2,.1,miss)*2.2+.05/(miss*miss+.05)*.5)*step(b,t);
  // Curtains.
  float edge=mix(.44,.66,roll(float(id)+1.));
  float fold=abs(vUV.x)-edge-.03*sin(vUV.y*2.+s*6.);
  if(fold>0.){
    float f=.62+.38*sin(vUV.x*58.+s*9.);
    vec3 dye=mix(vec3(.5,.42,.3),vec3(.42,.16,.13),step(.5,roll(float(id)+2.)));
    col=dye*f*(cell.rgb*cell.a*.62+uSkyIn*.1);
  }
  if(cell.a<.01&&roll(float(id)+7.)<.42&&vUV.y>mix(-1.3,.9,roll(float(id)+8.))) col=vec3(.5,.46,.38)*uSkyIn*.13;
  float f=.04+.9*pow(1.-abs(dot(n,d)),5.);
  vec3 r=reflect(d,n);
  col+=skyOf(r)*f*1.1;
  oCol=finish(col);
}`;

export const SKY_VS = `${HEAD}
uniform mat3 uLook; // right, up and ahead, as long as the picture is wide and high
out vec3 vD;
void main(){ vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vD=uLook*vec3(q,1.); gl_Position=vec4(q,1.,1.); }`;
export const SKY_FS = `${HEAD}${FINISH}${SKY}
in vec3 vD; out vec4 oCol;
uniform float uStars;
uniform vec3 uSunCol;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 d=normalize(vD);
  vec3 c=skyOf(d);
  float up=max(d.y,0.);
  vec2 q=d.xz/(up+.22)*1.5+uFrame.z*.004;
  float f=noise(q)*.5+noise(q*2.1+3.)*.27+noise(q*4.3+9.)*.15+noise(q*8.7)*.08;
  float cloud=smoothstep(.47,.78,f)*smoothstep(0.,.14,up);
  float toSun=max(dot(d,uSunDir),0.);
  vec3 lit=mix(uHorizon*mix(1.15,.5,uStars),uGlow*.9+uHorizon*.7,pow(toSun,5.)*mix(.8,.45,uStars)+.06);
  c=mix(c,lit,cloud*mix(.62,.5,uStars));
  c+=uSunCol*(smoothstep(.9992,.9997,toSun)*3.+pow(toSun,90.)*.35+pow(toSun,12.)*.07)*(1.-cloud*.6);
  if(uStars>0.){
    vec2 g=vec2(atan(d.x,d.z)*60.,d.y*70.),i=floor(g); float r=h2(i);
    vec2 at=fract(g)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.7;
    c+=vec3(.9,.95,1.1)*step(.93,r)*smoothstep(.1,.0,length(at))*uStars*smoothstep(.05,.4,up)*(1.-cloud)*(.5+.5*sin(uFrame.z*(1.+r*3.)+r*90.))*.8;
  }
  oCol=finish(c);
}`;

// Dust in a sunbeam, and steam and smoke.
export const DUST_VS = `${HEAD}
layout(location=0) in vec4 aSeed;
uniform mat4 uView,uSunView;
uniform sampler2DShadow uSunMap;
uniform vec4 uDust; // seconds, dots to a metre one metre off, how bright
uniform vec3 uSpot; // the room
uniform vec3 uEye;
out float vA;
void main(){
  float t=uDust.x;
  vec3 p=vec3(aSeed.x*3.8-1.9,mod(aSeed.y*3.1-t*.012*(.4+aSeed.w),3.1),aSeed.z*4.9+.05);
  p+=vec3(sin(t*.21+aSeed.w*40.),sin(t*.17+aSeed.x*50.),cos(t*.19+aSeed.y*30.))*.13+uSpot;
  vec3 s=(uSunView*vec4(p,1.)).xyz*.5+.5;
  float far=distance(p,uEye);
  vA=textureLod(uSunMap,vec3(s.xy,s.z-.001),0.)*uDust.z*(.35+.65*aSeed.w)*smoothstep(.15,.6,far)*(.6+.4*sin(t*1.7+aSeed.z*70.));
  gl_Position=uView*vec4(p,1.);
  gl_PointSize=clamp(uDust.y*(.005+.007*aSeed.w*aSeed.w)/max(far,.2),1.2,18.);
}`;
export const DUST_FS = `${HEAD}
in float vA; out vec4 oCol;
uniform float uFade;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vA*smoothstep(1.,.2,d)*uFade; oCol=vec4(vec3(1.,.86,.62)*a,0.); }`;

export const PUFF_VS = `${HEAD}
uniform mat4 uView;
uniform vec4 uFrom; // where it starts, and seconds
uniform vec4 uPuff; // how high it goes, how wide it gets, dots to a metre, how thick
out float vA; out float vT;
void main(){
  float i=float(gl_VertexID),s=fract(sin(i*7.13)*437.5),t=fract(uFrom.w*(.16+.05*s)+i/22.);
  vec3 p=uFrom.xyz+vec3(sin(t*5.+i*2.)*.16*t+t*t*.3,t,cos(t*4.+i*3.)*.12*t)*vec3(uPuff.x*.6,uPuff.x,uPuff.x*.6);
  gl_Position=uView*vec4(p,1.);
  gl_PointSize=clamp(uPuff.z*uPuff.y*(.25+t)/max(gl_Position.w,.2),1.,300.);
  vA=uPuff.w*smoothstep(0.,.12,t)*(1.-t)*(1.-t); vT=t;
}`;
export const PUFF_FS = `${HEAD}
in float vA; in float vT; out vec4 oCol;
uniform vec3 uTone; uniform float uFade;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vA*pow(max(1.-d,0.),1.5); oCol=vec4(uTone*a*uFade,a); }`;

// A soft glow in front of a lit window or a lamp.
export const HALO_VS = `${HEAD}
uniform mat4 uView;
uniform vec4 uSpot; // where, and how many dots wide a metre off
void main(){ gl_Position=uView*vec4(uSpot.xyz,1.); gl_PointSize=clamp(uSpot.w/max(gl_Position.w,.2),1.,500.); }`;
export const HALO_FS = `${HEAD}
out vec4 oCol;
uniform vec3 uTone; uniform float uFade;
void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(1.-d,0.); oCol=vec4(uTone*a*a*a*uFade,0.); }`;
