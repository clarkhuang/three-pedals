// Shader half of the bodywork: reads the measured sheets and says what each point of the skin is made of.
export const ARCH = [[1.225, .337, .415], [-1.225, .352, .430]]; // wheel centre z, y and the reach of the opening
export const VERT = /* glsl */`attribute float sky; varying vec3 vL; varying vec3 vLN; varying vec2 vK; varying float vSky;`;
export const VSET = /* glsl */`vL=position; vLN=normal; vK=uv; vSky=sky;`;
export const REG = /* glsl */`
uniform sampler2D kTA,kTM,kTR; uniform float kCrest; varying vec3 vL; varying vec3 vLN; varying vec2 vK; varying float vSky;
vec3 toLin(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
float shade; // fine creases and gaps, multiplies the paint
// c: colour where there is no paint. m: x paint, y glass, z lens. Throws away the wheel openings.
void skin(out vec3 c, out vec3 m){
  if(vL.z<-1.55&&vL.y<.178) discard; // nobody photographed below the diffuser's edge: end it straight
  vec3 n=normalize(vLN); c=texture2D(kTA,vK).rgb; m=texture2D(kTM,vK).rgb; shade=1.;
  { float g=dot(c,vec3(.333)), s=g<=.0031308?g*12.92:1.055*pow(g,1./2.4)-.055; shade=mix(1.,clamp(s*1.992,.35,1.6),smoothstep(.75,.95,m.x)); }
  // tiles are 1512 x 1768 px: tail colour 756, tail mask 756, then the crest pair 256
  vec2 t=vec2((.62-vL.x)/1.24,(.82-vL.y)/.62);
  if(vL.z<-1.7&&n.z<-.30&&abs(vL.x)<.60&&t.y>.02&&t.y<.98){ t.y*=.42760; c=toLin(texture2D(kTR,t).rgb); m=texture2D(kTR,t+vec2(0.,.42760)).rgb; }
  t=vec2((.05-vL.x)/.10,(kCrest+.045-vL.y)/.09);
  if(vL.z>1.4&&t.x>.02&&t.x<.98&&t.y>.02&&t.y<.98){ t=vec2(t.x*.16931,.85520+t.y*.14480); c=toLin(texture2D(kTR,t).rgb); m=texture2D(kTR,t+vec2(.16931,0.)).rgb; }
  float a=length(vL.zy-vec2(${ARCH[0][0]},${ARCH[0][1]})), b=length(vL.zy-vec2(${ARCH[1][0]},${ARCH[1][1]}));
  if(abs(vL.x)>.45&&(a<${ARCH[0][2] + .035}||b<${ARCH[1][2] + .035})&&n.y<.9&&abs(n.z)<.95){ if((a<${ARCH[0][2]}||b<${ARCH[1][2]})&&texture2D(kTM,vK,2.6).x<.08) discard; c=mix(vec3(.004),c,smoothstep(.5,.9,m.x)); m.z*=smoothstep(.5,.9,m.x); }
}`;
