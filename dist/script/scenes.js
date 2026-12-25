// Decorative illustrations only. Game state stays in the engine.
(() => {
  const box = document.getElementById('scene'), body = document.body;
  const [back, layer] = box.querySelectorAll('canvas');
  const ctx = layer.getContext('2d'), art = new Image();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true, frame, last = 0, scene, w, h, dx, dy, scale;
  const strips = [[0,310],[314,624],[628,937],[941,1254]];
  const plates = new Image();
  const names = [
    ['Room','Pièce'],['Forest','Forêt'],['Village','Village'],['Path','Sentier'],
    ['Visitor','Visiteur'],['Nomad','Nomade'],['Beast','Bête'],['Raider','Pillard'],
    ['Underground','Sous terre'],['Ruins','Ruines'],['Starship','Vaisseau'],['Fabricator','Fabricateur']
  ];
  const seen = new Set();
  try {
    for(const i of JSON.parse(localStorage.getItem('roomIllustrations')||'[]'))
      if(Number.isInteger(i)&&names[i]) seen.add(i);
  } catch {}
  function discover(i){
    if(seen.has(i)) return;
    seen.add(i);
    try { localStorage.setItem('roomIllustrations',JSON.stringify([...seen])); } catch {}
  }
  function picture(i) {
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const source=i<4?art:plates;
    function render(){
      const [x,y,width,height]=i<4?[0,strips[i][0],art.width,strips[i][1]-strips[i][0]]:crop(i);
      canvas.width=width;canvas.height=height;
      canvas.getContext('2d').drawImage(source,x,y,width,height,0,0,width,height);
    }
    if(source.naturalWidth) render(); else source.addEventListener('load',render,{once:true});
    return canvas;
  }
  window.ArtBook={
    illustrate(i,panel){
      discover(i);
      const img=picture(i);
      img.className='eventArt';
      panel.querySelector('#description').before(img);
    },
    impact(target){
      if(!target || reduced.matches || body.classList.contains('still'))return;
      const art=target.closest('.eventPanel')?.querySelector('.eventArt');
      const hit=target.id==='enemy';
      if(hit) art?.animate?.([{filter:'brightness(1.45)'},{filter:'brightness(1)'}],{duration:240});
      target.querySelector('.label')?.animate?.([{transform:'translateX(0)'},{transform:'translateX('+(hit?7:-7)+'px)',color:'#c04928'},{transform:'translateX(0)'}],{duration:220});
    },
    gain(resources){
      if(!box.clientWidth)return;
      const labels=Object.entries(resources).filter(([,n])=>n>0).map(([key,n])=>'+'+n+' '+_(key));
      if(!labels.length)return;
      box.querySelector('.gain')?.remove();
      const node=document.createElement('span');
      node.className='gain';node.textContent=labels.join(' · ');
      box.append(node);
      setTimeout(()=>node.remove(),1950);
    },
    album(root){
      if(body.classList.contains('plain')||!seen.size)return;
      const list=document.createElement('div'),preview=document.createElement('div');
      list.className='album';preview.className='albumPreview';
      for(const i of [...seen].reverse()){
        const button=document.createElement('button');
        button.append(picture(i),names[i][lang==='fr'?1:0]);
        button.setAttribute('aria-pressed','false');
        button.onclick=()=>{
          const open=button.getAttribute('aria-pressed')!=='true';
          for(const b of list.children)b.setAttribute('aria-pressed','false');
          button.setAttribute('aria-pressed',String(open));
          preview.replaceChildren();
          if(open)preview.append(picture(i));
        };
        list.append(button);
      }
      root.append(list,preview);
    }
  };
  function crop(i){
    return [i%2*627+3,Math.round(Math.floor((i-4)/2)*313.5)+3,621,307];
  }
  function machines(t){
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    if(scene===10){
      for(const [x,y,r] of [[.79,.32,.085],[.73,.56,.105]]){
        const radius=h*r*(1.7+.22*Math.sin(t*3));
        const cx=dx+x*(w-2*dx),cy=y*h;
        const g=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
        g.addColorStop(0,'#62daffb0');g.addColorStop(1,'#1368fc00');
        dot(cx,cy,radius,g);
      }
    } else {
      for(let j=0;j<26;j++){
        const p=(t*1.6+j*.618)%1;
        ctx.globalAlpha=1-p;
        dot(dx+.37*(w-2*dx)+p*Math.cos(j*5)*h*.38,h*(.64-Math.sin(j*3)*p*.43+p*p*.52),1.2,'#ffbc42');
      }
    }
    ctx.restore();
  }
  function refresh() {
    cancelAnimationFrame(frame);
    w = box.clientWidth;
    h = box.clientHeight;
    if (!art.naturalWidth || !visible || document.hidden || !w || !h) return;
    const view = body.dataset.view;
    const next = view==='ship'?10:view==='fabricator'?11:view === 'outside' ? (body.dataset.settled === '1' ? 2 : 1) : view === 'path' ? 3 : 0;
    if(next>=10 && !plates.naturalWidth)return;
    discover(next);
    if (next !== scene) {
      box.classList.remove('enter');
      void box.offsetWidth;
      box.classList.add('enter');
      scene = next;
    }
    const dpr = Math.min(devicePixelRatio,2);
    for (const c of [back,layer]) {
      c.width = Math.round(w*dpr);
      c.height = Math.round(h*dpr);
      c.getContext('2d').scale(dpr,dpr);
    }
    const [left,top,sw,height]=scene>=10?crop(scene):[0,strips[scene][0],art.width,strips[scene][1]-strips[scene][0]];
    scale = h/height;
    const width = Math.max(w,sw*scale);
    dx = (w-width)*(scene===3 ? .24 : scene===1 ? .6 : .5);
    dy = 0;
    back.getContext('2d').drawImage(scene>=10?plates:art,left,top,sw,height,dx,dy,width,h);
    last = -100;
    paint(performance.now());
  }
  function dot(x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
  }
  const sheets=[];
  let renderer;
  function hearth(t,level) {
    if(renderer===undefined){
      try {renderer=createHearth(box,art,refresh)} catch(error){console.warn(error);renderer=null}
    }
    if(renderer?.draw(t,level,w,h,dx)){
      ctx.save();ctx.translate(dx+644*(w-2*dx)/1254,h*.88);sparks(t,level);ctx.restore();return;
    }

    // Add the baked shader's light to the original pixels on non-WebGL devices.
    if(!sheets[level]){
      const image=sheets[level]=new Image();
      image.onload=refresh;
      image.src='img/embers'+level+'.webp';
    }
    const sheet=sheets[level],sw=(w-2*dx)/1254;
    ctx.save();
    ctx.translate(dx+644*sw,275*scale);
    if(sheet.naturalWidth){
      const k=Math.floor(t*24)%48;
      ctx.drawImage(art,524,126,240,176,-120*sw,-149*scale,240*sw,176*scale);
      ctx.globalCompositeOperation='lighter';
      ctx.drawImage(sheet,k%8*240,Math.floor(k/8)*176,240,176,-120*sw,-149*scale,240*sw,176*scale);
    }
    const radius=h*.8;
    const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
    glow.addColorStop(0,'#ff802000');glow.addColorStop(.48,'#ff802024');glow.addColorStop(1,'#ff802000');
    ctx.globalAlpha=level*.24*(.87+.1*Math.sin(t*9));
    ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,2*radius,2*radius);
    sparks(t,level);ctx.restore();
  }
  function sparks(t,level){
    const size=h*(.025+.047*level);
    for(let i=0;i<level*3;i++){
      const p=(i*.618+t*(.39+i*.013))%1;
      ctx.globalAlpha=1-p;
      dot(Math.sin(i*84+p*5)*h*.068,-size*p*1.95,.35+h*.0018*(i%3+1),'#ffac42');
    }
  }
  function paint(now) {
    const level=Number(body.dataset.fire)||0;
    if(now-last>=(scene===0 && level && renderer ? 30 : 40)){
      last=now;
      const t=now/1000;
      ctx.clearRect(0,0,w,h);
      if(!scene && level) hearth(t,level); else renderer?.hide();
      if(scene>=10) machines(t);
      if(scene===2) {
        for (const chimney of [.25,.537,.71]) for(let k=0;k<11;k++){
          const p=(t*.25+k/11)%1;
          dot(dx+chimney*(w-2*dx)+p*h*.12+3*Math.sin(t+p*7),h*(.37-p*.37),h*(.017+p*.065),'rgba(220,225,231,'+(.08*(1-p))+')');
        }
      }
      if(scene<3 || scene===10) for(let i=0;i<(scene?78:16);i++){
        const p=(i*.754877+t*(.06+.015*(i%6)))%1;
        const x=((i*.618+t*.012)%1)*w+Math.sin(t+i)*6;
        dot(x,p*h,.5+i%4*.32,scene?'#f5fbffad':'#ffe6bc55');
      }
      if(scene===3) for(let i=0;i<5;i++){
        const x=(((t*.037+i*.023)%1)*1.2-.1)*w,y=h*(.22+.055*Math.sin(t+i*3));
        const wing=Math.sin(t*5+i)*3;
        ctx.strokeStyle='#192334';ctx.beginPath();ctx.moveTo(x-5,y-wing);
        ctx.quadraticCurveTo(x-2,y-2,x,y+1);ctx.quadraticCurveTo(x+2,y-2,x+5,y-wing);ctx.stroke();
      }
    }
    if(!reduced.matches && !body.classList.contains('still')) frame=requestAnimationFrame(paint);
  }
  new MutationObserver(refresh).observe(body,{attributes:true,attributeFilter:['class','data-fire','data-settled','data-view']});
  new ResizeObserver(refresh).observe(box);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(box);
  reduced.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  plates.onload=refresh;
  plates.src='img/events.webp';
  art.onload=refresh;
  art.onerror=()=>{box.hidden=true};
  art.src='img/scenes.webp';
})();
