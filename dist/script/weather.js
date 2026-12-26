// Light and weather in the illustration's native coordinates. Wind is shared
// with the articulated branches and nearby snow rendered in the foreground.
function createWeather(box, layer, invalidate) {
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision)return null;
  const vert=`
    attribute vec2 pos;
    varying vec2 uv;
    void main(){
      uv=vec2(.5+.5*pos.x,.5-.5*pos.y);
      gl_Position=vec4(pos,0.,1.);
    }`;
  const frag=`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D art;
    uniform vec4 crop;
    uniform vec2 framing;
    uniform float scene,t,wind;
    float rand(vec2 p){
      vec3 d=fract(p.xyx*vec3(.1031,.103,.0973));
      d+=dot(d,d.zyx+31.32);
      return fract((d.x+d.y)*d.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
                 mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
    }
    float fbm(vec2 p){
      mat2 m=mat2(1.73,1.11,-1.11,1.73);
      return .56*noise(p)+.27*noise(m*p)+.12*noise(m*m*p)+.05*noise(m*m*m*p);
    }
    float lamp(vec2 p,vec2 center,vec2 size,float seed){
      vec2 q=(p-center)/size;
      float z=dot(q,q);
      if(z>28.)return 0.;
      float intensity=.72+.17*sin(seed+1.7*t)+.37*noise(vec2(seed,t*4.1))+.07*sin(t*12.+seed);
      return intensity*(.36*exp(-.68*z)+.15*exp(-.13*z));
    }
    float chimney(vec2 p,vec2 center,float height,float width){
      vec2 q=p-center;
      float u=-q.y/height;
      if(u<-.015 || u>=1. || abs(q.x)>height*1.65)return 0.;
      float seed=center.x*.32;
      float drift=wind*.65+.28+.12*sin(seed+t*1.4-u*4.);
      q.x-=height*u*drift*smoothstep(-.13,.61,u);
      float radius=width*(.51+u*2.4);
      vec2 field=vec2(q.x/width*.64+seed,q.y/width*.61+t*2.55);
      float curl=fbm(field+vec2(t*.31,0.))-.5;
      q.x-=radius*(curl*1.7+sin(seed+u*9.-t*2.3)*.22);
      float density=fbm(field*1.65+vec2(curl*3.,0.));
      float plume=exp(-1.55*q.x*q.x/(radius*radius));
      return plume*smoothstep(.05,.82,density)*smoothstep(-.015,.04,u)*(1.-smoothstep(.1,1.,u));
    }
    // Distant flakes drift past different depth planes in the valley.
    float snow(vec2 p,float spacing,float rate,float seed){
      p.x-=t*rate*.47+10.*sin(t*.73+seed)+6.*sin(p.y*.017+t*.8);
      p.y-=t*rate;
      vec2 grid=floor(p/spacing);
      float n=rand(grid+seed);
      vec2 offset=vec2(n,rand(grid+seed+101.))-.5;
      vec2 f=(fract(p/spacing)-.5-.74*offset)*spacing;
      f.x-=f.y*.28*wind;
      f.y*=.78;
      return (1.-smoothstep(.16,1.04+n*.78,length(f)))*(.14+.36*n);
    }
    void main(){
      vec2 p=vec2(uv.x*(1.-framing.x)+framing.y,uv.y)*crop.zw;
      vec2 tc=(crop.xy+clamp(p,vec2(.5),crop.zw-.5))/1254.;
      vec3 c=texture2D(art,tc).rgb;
      float sky=1.-smoothstep(0.,295.,p.y);
      if(scene<4. || scene==10.){
        float clouds=fbm((p-vec2(t*13.,0.))*vec2(.004,.009));
        c*=vec3(.83,.89,1.)+(.24*clouds-.07);
        if(scene==2.){
          c*=vec3(.86,.87,.92);
          float light=lamp(p,vec2(192,189),vec2(38,39),1.)
            +lamp(p,vec2(375,205),vec2(18,24),1.)
            +lamp(p,vec2(506,186),vec2(16,22),4.)
            +lamp(p,vec2(602,206),vec2(16,16),8.)
            +lamp(p,vec2(682,214),vec2(14,12),11.)
            +lamp(p,vec2(856,182),vec2(12,11),14.)
            +lamp(p,vec2(984,200),vec2(17,20),16.)
            +lamp(p,vec2(1051,202),vec2(19,20),16.);
          float bounce=lamp(p,vec2(510,282),vec2(78,18),4.)
            +lamp(p,vec2(977,239),vec2(49,9),16.)
            +lamp(p,vec2(627,235),vec2(55,10),8.)
            +lamp(p,vec2(259,292),vec2(91,21),1.);
          c+=vec3(1.,.51,.115)*light*(.36+.74*c)+vec3(1.,.45,.035)*bounce*c*.73;
          float smoke=chimney(p,vec2(272,34),68.,17.)+chimney(p,vec2(656,154),96.,10.)
                    +chimney(p,vec2(875,136),85.,9.)+chimney(p,vec2(1018,102),110.,12.);
          c=mix(c,vec3(.84,.87,.91),min(.67,smoke*.92));
        }else if(scene==3.){
          vec2 s=p-vec2(619.,49.);
          float beam=noise(vec2((s.x+.18*s.y)/(abs(s.y)+200.)*15.,.21*t));
          float dust=fbm(vec2(p.x*.007-t*.19,p.y*.033));
          c+=vec3(1.,.72,.39)*(sky*(.08+.16*beam)*exp(-abs(s.x)*.005)+.13*dust);
          c=mix(c,vec3(.94,.88,.8),dust*dust*.31*smoothstep(120.,245.,p.y));
        }else if(scene==1.){
          c+=vec3(.38,.64,1.)*lamp(p,vec2(850,29),vec2(80,63),5.)*.36;
          c=mix(c,vec3(.68,.77,.87),.32*clouds*exp(-abs(p.y-164.)*.025));
        }else{
          float pulse=.78+.21*cos(2.9*t)+.08*sin(19.*t);
          c+=vec3(.1,.56,1.)*pulse*(lamp(p,vec2(479.,102.),vec2(35,29),3.)
            +lamp(p,vec2(440.,174.),vec2(38,33),3.)
            +.48*lamp(p,vec2(433.,237.),vec2(68,13),3.));
        }
        if(scene!=3.){
          float flakes=snow(p,29.,23.,7.)+snow(p,47.,43.,52.);
          c=mix(c,vec3(.91,.96,1.),min(.9,flakes));
        }
      }else{
        float scan=mod(t*55.,155.)+69.;
        float holo=exp(-abs(p.y-scan)*.21)*smoothstep(213.,315.,p.x)*(1.-smoothstep(445.,509.,p.x));
        c+=vec3(.12,.72,1.)*holo*.37;
        c+=vec3(1.,.52,.13)*lamp(p,vec2(235.,197.),vec2(48,33),5.)*(.2+noise(vec2(t*17.,0.)));
      }
      gl_FragColor=vec4(c,1.);
    }`;
  let ready=false,source,uniforms;
  function init(){
    const program=gl.createProgram();
    for(const [type,text] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,text);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const pos=gl.getAttribLocation(program,'pos');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    uniforms={};
    for(const k of ['crop','framing','scene','t','wind'])uniforms[k]=gl.getUniformLocation(program,k);
    source=null;
    ready=true;
  }
  init();
  canvas.id='weather';
  box.insertBefore(canvas,layer);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;canvas.hidden=true;invalidate()});
  canvas.addEventListener('webglcontextrestored',()=>{init();invalidate()});
  return {
    hide(){canvas.hidden=true},
    draw(atlas,crop,scene,t,wind,w,h,width,dx){
      if(!ready)return false;
      if(atlas!==source){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,atlas);
        source=atlas;
      }
      const ratio=Math.min(devicePixelRatio,2,Math.sqrt(480000/(w*h)));
      const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
      if(canvas.width!==cw||canvas.height!==ch){
        canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch);
      }
      canvas.hidden=false;
      gl.uniform4fv(uniforms.crop,crop);
      gl.uniform2f(uniforms.framing,1-w/width,-dx/width);
      gl.uniform1f(uniforms.scene,scene);gl.uniform1f(uniforms.t,t);gl.uniform1f(uniforms.wind,wind);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    }
  };
}
