// Shader half of the bodywork: reads the measured sheets and says what each point of the skin is made of.
export const ARCH = [[1.225, .337, .415], [-1.225, .352, .430]]; // wheel centre z, y and the reach of the opening
export const VERT = /* glsl */`attribute float sky; varying vec3 vL; varying vec3 vLN; varying vec2 vK; varying float vSky;`;
export const VSET = /* glsl */`vL=position; vLN=normal; vK=uv; vSky=sky;`;
export const REG = /* glsl */`
uniform sampler2D kTA,kTM,kTR,kTL; uniform float kCrest; uniform vec2 kKeep; uniform vec4 kTip; uniform float kSport; varying vec3 vL; varying vec3 vLN; varying vec2 vK; varying float vSky;
vec3 toLin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
float shade; // fine creases, multiplies the paint
float kPit; float kGap,kGl,kLa; // metres to the nearest panel gap; into the window glass; into a headlamp (tools/body/redraw.py)
// c: colour where there is no paint. m: x paint, y glass, z lens. Throws away the wheel openings.
void skin(out vec3 c, out vec3 m){
  if(vL.z<-1.55&&vL.y<.178) discard; // nobody photographed below the diffuser's edge: end it straight
  vec3 n=normalize(vLN); c=texture2D(kTA,vK).rgb; m=texture2D(kTM,vK).rgb; shade=1.; kPit=1.; { vec3 l=texture2D(kTL,vK).rgb; kGap=l.r*.020; kGl=(l.g-.50196)*.0482; kLa=(l.b-.50196)*.0482; if(vL.y<.55||vL.z<1.2) kLa=-1.; }
  { float g=dot(c,vec3(.333)), s=g<=.0031308?g*12.92:1.055*pow(g,1./2.4)-.055; shade=mix(1.,clamp(s*1.992,.35,1.6),smoothstep(.75,.95,m.x)); }
  // tiles are 1512 x 1768 px: tail colour 756, tail mask 756, then the crest pair 256. Their scale is worked out from the body, not from the jump at a tile's edge, which would draw a dashed box round it
  vec2 gx=-dFdx(vL.xy), gy=-dFdy(vL.xy), tk=vec2(1./1.24,.42760/.62), ck=vec2(1.6931,.14480/.09);
  vec2 t=vec2((.62-vL.x)/1.24,(.82-vL.y)/.62);
  if(vL.z<-1.7&&n.z<-.30&&abs(vL.x)<.60&&t.y>.02&&t.y<.98){ t.y*=.42760; c=toLin(texture2DGradEXT(kTR,t,gx*tk,gy*tk).rgb); m=texture2DGradEXT(kTR,t+vec2(0.,.42760),gx*tk,gy*tk).rgb; }
  t=vec2((.05-vL.x)/.10,(kCrest+.045-vL.y)/.09);
  if(vL.z>1.4&&t.x>.02&&t.x<.98&&t.y>.02&&t.y<.98){ t=vec2(t.x*.16931,.85520+t.y*.14480); c=toLin(texture2DGradEXT(kTR,t,gx*ck,gy*ck).rgb); m=texture2DGradEXT(kTR,t+vec2(.16931,0.),gx*ck,gy*ck).rgb; }
  if(kSport>.5&&(abs(vL.z)<1.&&vL.y<.212||vL.z>1.5&&abs(vL.x)>.787&&vL.y<.191||m.x>.4&&vL.z<-1.55&&abs(vL.x)>.57&&vL.y<.210-.0568*(vL.z+1.62))) discard; // the SportDesign blades take over here (carparts.js)
  // holes that real parts sit in: the intakes (kKeep: a black pillar that stays) and the tailpipes
  float ax=abs(vL.x); if(vL.z>1.88&&vL.y>.19&&vL.y<.45&&m.x<.5&&!(ax>kKeep.x+(kKeep.x>.4?.96*clamp(.3475-vL.y,0.,.15):0.)&&ax<kKeep.y)) discard;
  if(vL.z<-1.9&&length((vec2(ax,vL.y)-kTip.xy)/kTip.zw)<1.) discard;
  if(vL.z>1.5&&vL.y<.5&&m.x<.5&&m.z<.2){ c=vec3(.0065); if(kKeep.x>.43&&kKeep.x<1.&&ax>.44&&vL.y>.19) kPit=mix(.16,.42,smoothstep(.40,.24,vL.y)); } // the GT3's corner openings are deep. Elsewhere: black trim, not the studio's light on it
  if(vL.z>1.2&&vL.z<1.62&&vL.y<.66&&m.z>.2&&c.g<.16) c=vec3(.006); // black behind the side marker
  if(vL.z<-1.55&&vL.y>.66&&vL.y<.80&&m.z>.2){ float r=smoothstep(.0,.02,c.r-1.5*c.g); c=mix(min(c*.25,vec3(.02)),vec3(.05,.001,.002),r); if(ax<.40&&vL.y<.745&&vL.y>.705) c=toLin(texture2DGradEXT(kTR,vec2((.62-vL.x)/1.24,(.82-vL.y)/.62*.42760),gx*tk,gy*tk).rgb); m.z=.5; } // the light bar is a part of its own
  if(vL.z<-1.7&&(ax<.60&&vL.y>.640&&vL.y<.692||ax<.52&&vL.y>.7855&&vL.y<.797&&vL.z<-2.)&&m.x<.99){ m=vec3(1.,0.,0.); shade=1.; } // so is the badge
  if(vL.z<-1.0&&vL.y>.84&&m.z>.05&&m.z<.35&&c.r<1.8*c.g+.01) c=vec3(.006); // and the louvres on the engine lid
  float a=length(vL.zy-vec2(${ARCH[0][0]},${ARCH[0][1]})), b=length(vL.zy-vec2(${ARCH[1][0]},${ARCH[1][1]}));
  if(abs(vL.x)>.45&&(a<${ARCH[0][2] + .035}||b<${ARCH[1][2] + .035})&&n.y<.9&&abs(n.z)<.95){ if((a<${ARCH[0][2]}||b<${ARCH[1][2]})&&texture2D(kTM,vK,2.6).x<.08) discard; c=mix(vec3(.004),c,smoothstep(.5,.9,m.x)); m.z*=smoothstep(.5,.9,m.x); }
}`;
