// Fireplace coordinates are pixels in the top 1254 x 310 illustration.
function createHearth(box, art, invalidate) {
  const canvas = document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision) return null;
  const vert=`
    attribute vec2 pos;
    varying vec2 uv;
    void main(){uv=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}`;
  const frag=`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D room;
    uniform float t,level,surge,kindle;
    float hash(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float swirl(vec2 p){
      mat2 m=mat2(1.8,1.1,-1.1,1.8);
      return .55*noise(p)+.27*noise(m*p+11.)+.13*noise(m*m*p)+.05*noise(m*m*m*p);
    }
    float stick(vec2 p,vec2 a,vec2 b){
      vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
    }
    float plume(vec2 p,float center,float width,float height,float seed){
      float y=p.y/height;
      float x=p.x-center*(1.-.18*y)-y*9.*sin(seed+3.*t-4.*y);
      float d=abs(x)/width;
      return 1.-d*d-y*(.85+.34*noise(vec2(seed,t*4.)));
    }
    void main(){
      vec2 p=vec2((uv.x-.5)*620.,uv.y*310.-35.);
      float x=p.x,y=p.y;
      float power=level*.25;
      float pulse=.78+.32*noise(vec2(t*7.,5.))+.12*noise(vec2(t*16.,1.));
      float warmth=(power+.77*surge)*pulse*kindle;
      float r=length(vec2(x,y-18.));
      float arch=1.-smoothstep(125.,139.,y+.0029*x*x);
      float mask=arch*(1.-smoothstep(87.,106.,abs(x)))*smoothstep(-10.,1.,y);
      vec2 tex=vec2(644.+x,275.-y)/1254.;
      vec3 base=texture2D(room,tex).rgb;
      vec3 c=base;
      if(mask>0.){
        vec2 flow=p*vec2(.045,.026)-vec2(0.,t*3.7);
        float bend=swirl(flow*.76+vec2(t*.76,0.))-.5;
        float f=swirl(flow*1.9+vec2(3.6*bend,t*.6));
        float fine=noise(flow*8.+f*4.);
        float lift=smoothstep(0.,105.,y);
        c=texture2D(room,tex+vec2(bend,f-.5)*.003*lift*warmth*mask).rgb;
        float ht=level<1.5?8.:level<2.5?55.:level<3.5?99.:138.;
        // A draught lifts and widens the flames from the fuel bed, even at max heat.
        ht=mix(6.,ht+surge*55.,kindle);
        float draft=surge*(1.-.45*lift);
        vec2 q=p+vec2((bend*56.+(f-.5)*16.)*(.24+lift),0.);
        float width=(.48+.44*power+.44*draft)*(.5+.5*kindle);
        float fuel=max(plume(q,-43.,15.*width,ht*.62,1.),plume(q,40.,17.*width,ht*.72,8.));
        fuel=max(fuel,plume(q,-12.,22.*width,ht*1.12,12.));
        fuel=max(fuel,plume(q,14.,15.*width,ht*.84,22.));
        float tongues=max(plume(q,-64.,13.*width,ht*.54,4.),plume(q,59.,11.*width,ht*.67,16.));
        fuel=max(fuel,tongues-2.*(1.-draft));
        float heat=fuel+(f-.52)*1.31+(fine-.5)*.14+.17*draft;
        // Foreground logs remain dark against the flame, with thin incandescent edges.
        float d=min(stick(p,vec2(-38.,-1.),vec2(14.,53.)),stick(p,vec2(7.,35.),vec2(58.,1.)));
        d=min(d,stick(p,vec2(-70.,6.),vec2(-13.,31.)));
        float occlusion=smoothstep(5.,10.,d+fine*1.6);
        float front=1.-smoothstep(8.,37.,y);
        float opacity=mix(occlusion,1.,front*.32);
        float fire=smoothstep(-.12,.16,heat)*opacity*smoothstep(0.,14.,y+5.);
        vec3 flame=mix(vec3(1.,.16,.012),vec3(1.,.63,.065),smoothstep(-.1,.52,heat));
        flame=mix(flame,vec3(1.,.98,.71),smoothstep(.36,1.12,heat));
        float coals=(1.-smoothstep(3.,15.,abs(y-3.+4.*bend)))*(1.-smoothstep(48.,81.,abs(x)));
        float charred=swirl(p*.29);
        float edge=exp(-abs(d-6.)*.62)*smoothstep(.28,.68,charred);
        c+=vec3(1.,.19,.016)*(coals*(.16+1.75*smoothstep(.4,.78,charred+.12*f))+edge*.7)*pulse*mask*(.24+.76*power+surge);
        c+=vec3(.75,.18,.015)*exp(-abs(heat)*4.)*opacity*mask*power*kindle*step(1.5,level);
        c=mix(c,flame,fire*mask*kindle*smoothstep(1.,1.8,level));
        c+=vec3(.14,.17,.22)*lift*max(0.,f-.42)*mask*(1.-power*.6);
      }
      // Warm reflected light falls off across the stone surround and floor.
      float spill=exp(-r*.011)*warmth;
      c+=vec3(1.,.37,.065)*spill*(.46+base*1.5)*(1.-.65*mask);
      c+=vec3(1.,.31,.03)*exp(-r*r*.00019)*warmth*.22;
      float a=1.-smoothstep(225.,309.,abs(x));
      gl_FragColor=vec4(c*a,a);
    }`;
  function shader(type,source){
    const s=gl.createShader(type);
    gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  let time,intensity,boost,ignition,ready=false;
  function init(){
    const prog=gl.createProgram();
    gl.attachShader(prog,shader(gl.VERTEX_SHADER,vert));
    gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,frag));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const pos=gl.getAttribLocation(prog,'pos');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,art);
    time=gl.getUniformLocation(prog,'t');intensity=gl.getUniformLocation(prog,'level');
    boost=gl.getUniformLocation(prog,'surge');ignition=gl.getUniformLocation(prog,'kindle');
    ready=true;
  }
  init();
  canvas.id='hearth';
  box.insertBefore(canvas,box.children[1]);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;canvas.hidden=true;invalidate()});
  canvas.addEventListener('webglcontextrestored',()=>{init();invalidate()});
  return {
    hide(){canvas.hidden=true},
    draw(t,level,w,h,dx,surge=0,kindle=1){
      if(!ready)return false;
      const sw=(w-2*dx)/1254, width=620*sw;
      const ratio=Math.min(2,devicePixelRatio,400/h);
      const cw=Math.round(width*ratio),ch=Math.round(h*ratio);
      if(canvas.width!==cw||canvas.height!==ch){
        canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch);
      }
      canvas.hidden=false;
      canvas.style.width=width+'px';canvas.style.left=dx+334*sw+'px';
      gl.uniform1f(time,t);gl.uniform1f(intensity,level);
      gl.uniform1f(boost,surge);gl.uniform1f(ignition,kindle);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    }
  };
}
