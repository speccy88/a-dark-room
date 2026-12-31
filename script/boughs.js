// Snow-laden spruce branches. Positions follow the trunks in each location plate.
// Each row gives the trunk x, atmospheric depth and successive limb origins,
// signed horizontal spans and vertical drops in the illustration's space.
const drawBoughs = (() => {
  const trees = {
    1: [
      [664, .86,[127,12,10],[137,-15,12],[151,20,14],[163,-22,18]],
      [797, .87,[220,-11,11],[229,12,13],[239,-17,16]],
      [916, .69,[113,17,13],[128,-20,13],[145,24,18],[175,-31,22]],
      [592, .62,[100,15,11],[115,-21,14],[134,26,19],[152,-29,21],[175,32,22]],
      [490, .46,[51,20,14],[66,-25,19],[89,30,21],[125,39,30]],
      [996,.43,[104,21,14],[127,-26,20],[153,34,22],[174,-33,23]],
      [543, .53,[155,14,10],[169,-19,14],[184,22,14],[196,-24,16]],
      [884, .43,[137,-19,15],[155,22,16],[175,-29,24],[198,30,24],[212,-31,23]],
      [415, .15,[18,28,19],[41,-39,29],[54,43,32],[86,-49,34],
        [94,58,37],[126,60,39],[145,-61,39],[163,67,39]],
      [1108, .1,[14,-41,25],[36,52,27],[55,-57,44],[83,66,35],[94,-66,42],[131,-74,47]],
      [276,0,[52,62,40],[108,79,38]], [114,0,[-14,-103,60]]
    ],
    2: [
      [794,.78,[106,17,13],[118,-20,14],[130,22,16],[145,-25,18]],
      [832,.77,[110,-16,13],[125,17,16]],
      [1069,.55,[64,-15,13],[77,24,19]],
      [552,.4,[23,19,13],[36,-23,19],[57,29,21],[80,-34,23],[96,37,24],[116,-39,27]],
      [467,.23,[15,34,23],[46,-43,28],[56,48,31],[95,57,35]],
      [1165,.22,[6,-56,40],[22,76,36],[61,-74,46],[97,-79,46]],
      [40,0,[-8,100,69],[48,91,92],[91,64,54]]
    ],
    10:[
      [65,.45,[200,-14,12],[213,20,17],[227,-21,13]],
      [466,.38,[218,10,12],[230,-16,14],[244,17,14]],
      [604,.16,[22,-51,28],[54,-70,49],[94,-61,42],[139,-66,46],[181,-64,44]],
      [19,.04,[5,71,42],[41,60,38],[82,49,32],[137,40,25]]
    ]
  };
  const cache = new Map();
  const {sin,cos,abs} = Math;
  function build(scene) {
    let seed = 9221 + scene;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    // Paint individual needles and clumps once per section. The two wooden
    // sections then rotate independently about their joints without stretching.
    function limb(length, width, depth) {
      const pad=width*2.5+3;
      const w=Math.ceil(length+2*pad), h=Math.ceil(2*pad);
      return {pad,w,h,length,width,depth};
    }
    function paint(c,p) {
      const {length,width,depth,pad}=p;
      c.save();
      c.translate(p.sx,p.sy);c.scale(2,2);
      c.beginPath();c.rect(0,0,p.w,p.h);c.clip();c.translate(pad,pad);
      const ink=depth>.52?'#182734':scene===10?'#152435':'#0a151f';
      const leaf=depth>.52?'#263c4d':'#213244';
      const ice=scene===10?'#c4d4e5':depth>.4?'#778ea3':'#99aec7';
      const snow=scene===10?'#edf3fa':scene===2?'#c7c7cd':'#c2d1e0';
      const line=(x,y,u,v,s,color)=>{
        c.strokeStyle=color;c.lineWidth=s;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
      };
      line(-1,0,length,0,width*.29,ink);
      const n=8+Math.ceil(length*.43);
      for(let j=0;j<n;j++){
        const u=j/n,x=u*length;
        const span=width*(.52+.7*random())*(1-.47*u);
        const ax=x+span*(.35+random()),ay=span*(.35+random()*.86);
        line(x,0,ax,ay,span*.38,ink);
        for(let k=0;k<10;k++){
          const f=k*.1;
          const a=x+f*(ax-x),b=ay*f;
          const size=span*(1.46-f*.71);
          line(a,b,a+size*random()*.63,b+size*(random()-.18),size*.19+.28,random()<.68?ink:leaf);
        }
      }
      // The upper edges carry powder in broken patches. Icicles hang off
      // the larger clusters. Leave dark gaps for the needles beneath.
      const spacing=width*.54;
      for(let x=width*.25;x<length;x+=spacing*(.53+random())){
        const v=width*(1-x/length*.52)*(.48+random()*.37);
        const y=width*(.3*random()-.28);
        if(random()<.25) continue;
        const end=x+v*(.4+.47*random());
        const drop=y+v*(.1+1.35*random());
        line(x-v*.3,y,end,drop,v*.59,'#425567');
        line(x,y-v*.23,end,drop,v*.33,ice);
        line(x-v*.46,y-v*.13,end,y+v*.11,v*.33,ice);
        if(random()<.8)line(x-v*.37,y-v*.23,x+v*.35,y,.44+v*.06,snow);
        for(let k=0;k<4;k++){
          const u=x+v*(random()-.4),h=y+v*(random()-.36);
          line(u,h,u+v*random()*.41,h+v*.36,.22+random()*.85,random()>.5?ice:'#485b70');
        }
      }
      c.restore();
    }
    const branches=[];
    for(const [x,d,...limbs] of trees[scene]) {
      for(const [y,span,drop] of limbs) {
        const length=Math.hypot(span,drop), width=length*.125+1.2;
        const angle=Math.atan2(drop,abs(span));
        branches.push({
          x,y,side:Math.sign(span),angle,depth:d,length,
          root:limb(length*.54,width,d),tip:limb(length*.46,width*.81,d),
          phase:random()*6.28,period:7+random()*6
        });
      }
    }
    // Pack the sections into one texture per scene for mobile compositors.
    const parts=branches.flatMap(b=>[b.root,b.tip]).sort((a,b)=>b.h-a.h);
    const atlas=document.createElement('canvas');
    atlas.width=1024;
    let left=1,top=1,below=1;
    for(const p of parts){
      if(left+2*p.w>=atlas.width){left=1;top=below;}
      p.sx=left;p.sy=top;
      left+=2*p.w+2;below=Math.max(below,top+2*p.h+2);
    }
    atlas.height=below;
    const target=atlas.getContext('2d');
    for(const p of parts) {
      paint(target,p);
      p.sprite=atlas;
    }
    return branches;
  }
  return function drawBoughs(ctx,scene,t,wind){
    if(!trees[scene])return;
    if(!cache.has(scene)) cache.set(scene,build(scene));
    ctx.save();
    for(const b of cache.get(scene)){
      const {x,y,length,side,phase,root,tip}=b;
      const tau=t-.0021*x+.001*y;
      const gust=.52*sin(1.74*tau)+.3*sin(3.08*tau+.5)+.18*sin(4.86*tau+phase);
      const flex=wind*(1+.41*gust)+.22*gust;
      const a=b.angle-.078-side*.084*flex;
      const lag=wind*(.76*sin(2.92*tau-.7)+.24*sin(6.8*tau+phase));
      const end=b.angle+.088-side*(.19*flex+.052*lag);
      ctx.save();
      ctx.globalAlpha=.88-b.depth*.45;
      ctx.translate(x,y);
      ctx.scale(side,1);
      ctx.rotate(a);
      ctx.drawImage(root.sprite,root.sx,root.sy,root.w*2,root.h*2,-root.pad,-root.pad,root.w,root.h);
      ctx.translate(length*.54,0);
      ctx.rotate(end-a);
      ctx.drawImage(tip.sprite,tip.sx,tip.sy,tip.w*2,tip.h*2,-tip.pad,-tip.pad,tip.w,tip.h);
      ctx.restore();
      // Short powder trails start at the flexing tip, never at the trunk.
      const age=(t+phase*3)%b.period;
      if(length<30 || age>1.24 || wind<.38) continue;
      const tx=x+side*length*(.54*cos(a)+.46*cos(end));
      const ty=y+length*(.54*sin(a)+.46*sin(end));
      ctx.fillStyle='#e0eefc';
      for(let i=0;i<12;i++){
        const u=age-i*.022;
        if(u<0 || u>1)continue;
        const px=tx+u*(wind*45+sin(i*4)*17);
        const py=ty+u*u*(51+cos(i*7)*22)+u*13;
        ctx.globalAlpha=.73*(1-u)*(1-b.depth);
        ctx.beginPath();ctx.arc(px,py,.58+i%4*.31,0,6.2832);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    ctx.restore();
  };
})();
