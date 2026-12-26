// Near-field weather, projected into the painted landscape. All coordinates
// are relative to the source crop, including on narrow portrait displays.
const atmosphere = (() => {
  const {sin,cos,PI}=Math;
  const wrap=(v,n)=>v-n*Math.floor(v/n);
  let seed=377;
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  // A single air current with slower cross-valley gusts and local eddies.
  const wind=t=>.63+.25*sin(t*.83)+.18*sin(t*1.67+.4)+.08*sin(t*2.31);
  const drift=t=>.63*t-.25/.83*cos(t*.83)-.18/1.67*cos(t*1.67+.4)-.08/2.31*cos(t*2.31);
  const field=Array.from({length:480},(_,i)=>{
    const z=i<250?.2+random()*.23:i<445?.45+random()*.36:.9+random()*.38;
    return {z,x:random(),y:random(),phase:random()*PI*2,speed:random()*.38+.84,alpha:.48+random()*.49};
  });
  function sprite(size,paint){
    const a=document.createElement('canvas');
    a.width=a.height=size;
    const c=a.getContext('2d');
    c.translate(size/2,size/2);c.scale(size/2,size/2);
    paint(c);return a;
  }
  function radial(c,stops){
    const g=c.createRadialGradient(0,0,0,0,0,1);
    for(const [p,color] of stops)g.addColorStop(p,color);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
  }
  const flake=sprite(36,c=>radial(c,[[0,'#fff'],[.31,'#f8fcfffa'],[.63,'#e6f5ffae'],[1,'#d0eaff00']]));
  const soft=sprite(40,c=>radial(c,[[0,'#f7fcffbc'],[.35,'#f2fcff87'],[.76,'#d2e9ff37'],[1,'#e1f4ff00']]));
  const ember=sprite(128,c=>radial(c,[[0,'#ffdc95'],[.2,'#ffab53bb'],[.5,'#ff8c314d'],[1,'#ff602000']]));
  const blue=sprite(96,c=>radial(c,[[0,'#c0eaff'],[.31,'#52c8ffa1'],[1,'#198aff00']]));
  const wisps=[];
  function wisp(i){
    if(!wisps.length){
      for(let n=0;n<5;n++)wisps.push(sprite(96,c=>{
        // Overlapping lobes give each eddy an irregular, translucent edge.
        for(let j=0;j<52;j++){
          const a=random()*PI*2,r=random()*.71,d=.13+random()*.31;
          c.save();c.translate(r*cos(a),r*sin(a));c.scale(d,d);
          radial(c,[[0,'#e2e8f279'],[.53,'#c9d7e142'],[1,'#c9d7e100']]);c.restore();
        }
      }));
    }
    return wisps[i%wisps.length];
  }
  const sources=[[272,34,66,17],[656,154,98,11],[875,136,90,10],[1018,102,108,13]];
  const lights=[[192,189,88,89,1],[375,205,43,52,1],[506,186,38,47,4],[602,206,34,35,8],
    [682,214,29,26,11],[856,182,24,23,14],[984,200,39,45,16],[1051,202,41,47,16],
    [510,282,122,23,4],[977,239,86,15,16],[627,235,98,17,8],[259,292,137,27,1]];
  function smoke(c,t){
    for(const [x,y,height,r] of sources){
      for(let i=0;i<26;i++){
        const p=wrap(t*(.32+.00008*x)+i/26,1);
        const age=p*2;
        const radius=r*(.62+2.1*p);
        const bend=(drift(t)-drift(t-age))*.45+.17*p;
        const left=x+height*bend*Math.min(1,p*2.5)+p*r*(sin(i*42+t*2)+sin(10*p-t*3+x)*.62);
        c.save();c.translate(left,y-p*height);c.rotate(i*.71+p*2.3);
        c.globalAlpha=.157*(1-p*p)*Math.min(1,.65+p*6);
        c.drawImage(wisp(i),-radius,-radius,2*radius,2*radius);
        c.restore();
      }
    }
  }
  function fallback(c,scene,t,width,height){
    c.save();
    if(scene!==11){
      c.fillStyle=scene===2?'#0b19494a':scene===3?'#696c8d18':'#07205124';
      c.fillRect(0,0,width,height);
    }
    c.globalCompositeOperation='screen';
    if(scene===2){
      for(const [x,y,rx,ry,k] of lights){
        const flicker=.76+.18*sin(k+1.7*t)+.11*sin(k*2+t*4.7)+.07*sin(t*13+k);
        c.globalAlpha=flicker*(y>230?.44:.54);
        c.drawImage(ember,x-rx,y-ry,2*rx,2*ry);
      }
      c.globalCompositeOperation='source-over';
      smoke(c,t);
    }else if(scene===1||scene===3){
      const sun=scene===3;
      c.globalAlpha=.34+.09*sin(.86*t);
      c.drawImage(sun?ember:blue,sun?441:735,sun?-81:-66,sun?353:230,sun?260:190);
      for(let j=0;j<7;j++){
        c.globalAlpha=.105+.027*sin(t*.45+j);
        c.drawImage(wisp(j),wrap(t*13+j*297,1740)-480,(sun?131:101)+17*sin(j),490,116);
      }
    }else if(scene===10){
      c.globalAlpha=.42+.16*cos(2.9*t);
      c.drawImage(blue,358,219,153,35);
    }else if(scene===11){
      c.globalAlpha=.44+.14*sin(t*17)+.13*sin(t*36);
      c.drawImage(ember,142,138,186,120);
      c.globalAlpha=.53;c.drawImage(blue,273,65+wrap(t*55,155),222,11);
    }
    c.restore();
  }
  function snow(c,scene,t,width,height,gpu){
    const current=drift(t),gust=wind(t);
    const path=scene===3;
    const count=path?68:field.length;
    c.save();
    for(let i=0;i<count;i++){
      const {z,x,y,phase,speed,alpha}=field[i];
      if((gpu && !path && z<.36) || (scene===10 && i%5<2))continue;
      const flutter=sin(t*1.7+phase);
      const fall=(22+z*83)*speed;
      const y0=path?height*.53:-14;
      const py=y0+wrap(y*height+fall*t*(path?.16:1)+3*flutter,height-y0+14);
      const px=wrap(x*width+fall*current*(path?3.8:.87)+z*17*sin(t*1.16+phase)+7*sin(py*.03+t+phase),width+40)-20;
      const r=(.7+z*z*2.68)*(1+.14*sin(t*3+phase));
      const near=z>.9;
      const size=near?r*1.74:r;
      c.globalAlpha=alpha*(path?.46:.47+z*.36);
      if(near||path){
        c.save();c.translate(px,py);c.rotate(path?1.34:-Math.atan(gust+.23*flutter));
        c.drawImage(soft,-size,-size*1.32,size*2,size*2.64);
        c.restore();
      }else{
        c.drawImage(flake,px-r,py-r*1.18,2*r,r*2.36);
      }
    }
    c.restore();
  }
  return {wind,fallback,snow};
})();
