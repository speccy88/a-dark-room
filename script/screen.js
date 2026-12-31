/* A Dark Room — responsive interface. Source and modifications under MPL-2.0. */
const ScreenUI = (() => {
  const el = id => document.getElementById(id);
  const tr = (en, fr) => lang === 'fr' ? fr : en;
  const journal = tr('Journal', 'Journal');
  const settings = tr('Settings', 'Réglages');
  const saveTitle = tr('Saved game', 'Sauvegarde');
  const getPreference = key => { try {return localStorage.getItem(key)} catch {return null} };
  const setPreference = (key,val) => { try {localStorage.setItem(key,val)} catch {} };
  const ui = {history:[]};
  try {
    const previous = JSON.parse(getPreference('roomChronicle'));
    if (Array.isArray(previous)) ui.history = previous.filter(t => typeof t === 'string').slice(0,100);
  } catch {}
  ui.record = text => {
    ui.history.unshift(text);
    ui.history.length = Math.min(100,ui.history.length);
    setPreference('roomChronicle',JSON.stringify(ui.history));
    if (el('panel')?.open && el('panelName').textContent === journal) {
      const line = document.createElement('p');
      line.textContent = text;
      el('panelBody').prepend(line);
    }
  };
  ui.setView = module => {
    const view = module.panel.attr('id').replace('Panel','');
    const before = document.body.dataset.view;
    document.body.dataset.view = view;
    document.querySelectorAll('#locationSlider .location').forEach(node =>
      node.classList.toggle('current', node === module.panel[0]));
    if (before !== view) window.scrollTo(0,0);
    if (view === 'space' || view === 'world') sizeBoard();
  };
  function sizeBoard() {
    const width = Math.min(700, innerWidth - 28, Math.max(210, innerHeight - 175));
    document.body.style.setProperty('--board', width + 'px');
    document.body.style.setProperty('--ratio', width / 700);
  }
  function label(id,title,pressed) {
    const b = el(id);
    b.setAttribute('aria-label',title);
    b.title = title;
    if (pressed != null) b.setAttribute('aria-pressed', String(pressed));
  }
  function icons() {
    const audio = !!$SM.get('config.soundOn');
    label('sound', audio ? tr('Mute sound','Couper le son') : tr('Enable sound','Activer le son'), audio);
    const dark = Engine.isLightsOff();
    label('theme', dark ? tr('Light mode','Mode clair') : tr('Dark mode','Mode sombre'), dark);
  }
  function show(name,content) {
    el('panelName').textContent = name;
    el('panelBody').innerHTML = content;
    if (!el('panel').open) el('panel').showModal();
    el('panelBody').scrollTop = 0;
    el('dismiss').focus({preventScroll:true});
  }
  function close() { el('panel').close(); }
  function history() {
    show(journal, '');
    window.ArtBook?.album(el('panelBody'));
    ui.history.forEach(msg => {
      const p = document.createElement('p');
      p.textContent = msg;
      el('panelBody').appendChild(p);
    });
  }
  function options() {
    show(settings, [
      '<label class="option">'+tr('Language','Langue')+'<select id="language"></select></label>',
      '<label class="option">'+tr('Double speed','Vitesse double')+'<input type="checkbox" id="speed"></label>',
      '<label class="option">'+tr('Scene illustrations','Illustrations des lieux')+'<input type="checkbox" id="art"></label>',
      '<label class="option">'+tr('Animations','Animations')+'<input type="checkbox" id="motion"></label>',
      '<button class="option" id="manage">'+tr('Export or import save','Exporter ou importer une sauvegarde')+'</button>',
      '<button class="option" id="restart">'+tr('Restart game','Recommencer la partie')+'</button>',
      '<footer>A Dark Room · <a target="_blank" rel="noopener" href="https://www.doublespeakgames.com">Doublespeak Games</a><br>',
      '<a target="_blank" rel="noopener" href="https://github.com/doublespeakgames/adarkroom">GitHub</a> · <a href="LICENSE.md" target="_blank" rel="noopener">MPL 2.0</a> · <a href="fonts/OFL.txt" target="_blank" rel="noopener">EB Garamond</a></footer>'
    ].join(''));
    for(const [key, name] of Object.entries(langs)) {
      el('language').add(new Option(name[0].toUpperCase()+name.slice(1),key,false,key===lang));
    }
    el('language').onchange = e => {
      const u = new URL(location.href);
      u.searchParams.set('lang',e.target.value);
      Engine.saveGame();
      location.assign(u);
    };
    el('speed').checked = Engine.options.doubleTime;
    el('speed').onchange = Engine.triggerHyperMode;
    el('motion').checked = !document.body.classList.contains('still');
    el('motion').onchange = e => {
      document.body.classList.toggle('still', !e.target.checked);
      setPreference('sceneMotion',e.target.checked?'1':'0');
    };
    el('art').checked = !document.body.classList.contains('plain');
    el('art').onchange = e => {
      document.body.classList.toggle('plain',!e.target.checked);
      setPreference('showScene',e.target.checked ? '1':'0');
    };
    el('manage').onclick = saves;
    el('restart').onclick = () => { close(); if(!Events.activeEvent()) Engine.confirmDelete(); };
  }
  function saves() {
    const code = Engine.generateExport64();
    show(saveTitle, [
      '<p>',tr('Progress is saved automatically in this browser. Copy the code or download it to play on another device.',
      'La partie est sauvegardée dans ce navigateur. Copiez le code ou téléchargez-le pour jouer sur un autre appareil.'),'</p>',
      '<textarea readonly id="exportCode" aria-label="'+tr('Save code','Code de sauvegarde')+'"></textarea>',
      '<div class="choices"><button id="copy">'+tr('Copy code','Copier le code')+'</button>',
      '<button id="download">'+tr('Download','Télécharger')+'</button></div>',
      '<button class="option" id="import">'+tr('Import a save','Importer une sauvegarde')+'</button>'
    ].join(''));
    el('exportCode').value = code;
    el('exportCode').onclick = e => e.target.select();
    el('copy').onclick = async e => {
      const btn = e.target;
      try { await navigator.clipboard.writeText(code); }
      catch {
        el('exportCode').select();
        if (!document.execCommand('copy')) return;
      }
      btn.textContent = tr('Copied','Copié');
    };
    el('download').onclick = () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([code],{type:'text/plain'}));
      link.download = 'A-Dark-Room-'+new Date().toISOString().slice(0,10)+'.txt';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    el('import').onclick = restore;
  }
  function validate(code) {
    const clean = code.replace(/[\s.]/g,'');
    if(!clean.length || clean.length > 4000000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) throw Error();
    const obj = JSON.parse(Base64.decode(clean),(k,v)=>{
      if (['__proto__','constructor','prototype'].includes(k)) throw Error();
      return v;
    });
    if (!obj || !obj.features?.location?.room || !obj.stores || !obj.game?.builder ||
        ![obj.game.fire?.value,obj.game.temperature?.value].every(n=>Number.isInteger(n)&&n>=0&&n<=4)) throw Error();
    if (obj.features.location.world) {
      // jQuery's deep clone of the exploration mask drops trailing unseen cells.
      const {map,mask} = obj.game.world || {};
      const size = World.RADIUS * 2 + 1;
      if (!Array.isArray(map) || map.length !== size ||
          map.some(r=>!Array.isArray(r) || r.length !== size)) throw Error();
      if (!Array.isArray(mask) || mask.length !== size ||
          mask.some(r=>!Array.isArray(r) || r.length > size || r.some(v=>v!=null && typeof v !== 'boolean'))) throw Error();
      if (map.some(row=>row.some(t=>typeof t !== 'string'||/[<>&]/.test(t)))) throw Error();
    }
    return JSON.stringify(obj);
  }
  function restore() {
    show(tr('Import a save','Importer une sauvegarde'),[
      '<p>'+tr('Paste a save code or choose a text file. Importing replaces your current game.',
      'Collez le code ou choisissez un fichier texte. L’importation remplacera la partie actuelle.')+'</p>',
      '<textarea id="importCode" spellcheck="false" autocapitalize="off" aria-label="'+tr('Save code','Code de sauvegarde')+'"></textarea>',
      '<input type="file" id="openFile" accept=".txt,text/plain">',
      '<p id="error" role="alert"></p>',
      '<div class="choices"><button id="cancel">'+tr('Cancel','Annuler')+'</button>',
      '<button id="replace">'+tr('Replace game','Remplacer la partie')+'</button></div>'
    ].join(''));
    el('importCode').oninput = () => { el('error').textContent=''; };
    el('openFile').onchange = async e => {
      const f = e.target.files[0];
      if (f && f.size <= 4000000) el('importCode').value = await f.text();
    };
    el('cancel').onclick = saves;
    el('replace').onclick = () => {
      try {
        const json = validate(el('importCode').value);
        localStorage.setItem('gameState',json);
        Engine.replacingSave = true;
        localStorage.removeItem('roomChronicle');
        location.reload();
      } catch {
        el('error').textContent = tr('Unable to import this code. Your current game is unchanged.',
            'Impossible d’importer ce code. Votre partie actuelle est conservée.');
      }
    };
  }
  function directions() {
    const names = [tr('Left','Gauche'),tr('Up','Haut'),tr('Down','Bas'),tr('Right','Droite')];
    [37,38,40,39].forEach((which,i)=>{
      const b = document.createElement('button');
      b.setAttribute('aria-label',names[i]);
      b.innerHTML = '<svg viewBox="0 0 24 24" style="transform:rotate('+[270,0,180,90][i]+'deg)"><path d="m5 15 7-7 7 7"/></svg>';
      b.onpointerdown = e => {
        if (Engine.keyLock || Events.activeEvent()) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        Engine.keyDown({which});
      };
      b.onlostpointercapture = () => Engine.keyUp({which});
      b.onclick = e => { if(e.detail===0&&!Engine.keyLock){Engine.keyDown({which}); Engine.keyUp({which});} };
      el('directions').appendChild(b);
    });
    window.addEventListener('blur',()=>{Space.up = Space.down = Space.left = Space.right = false;});
  }
  ui.init = () => {
    document.body.classList.toggle('still',getPreference('sceneMotion')==='0');
    document.body.classList.toggle('plain',getPreference('showScene')==='0');
    el('notifications').setAttribute('aria-live','polite');
    el('journal').onclick = history;
    const refreshTitle = () => {
      const single = el('header').children.length === 1;
      if (el('location_room')) {
        el('location_room').setAttribute('role',single?'heading':'button');
        el('location_room').tabIndex=single?-1:0;
      }
    };
    new MutationObserver(refreshTitle).observe(el('header'),{childList:true});
    refreshTitle();
    label('settings',settings);
    label('dismiss',tr('Close','Fermer'));
    el('settings').onclick = options;
    el('sound').onclick = () => { Engine.toggleVolume(); icons(); };
    el('theme').onclick = () => { Engine.turnLightsOff(); icons(); };
    icons();
    el('dismiss').onclick = close;
    el('directions').setAttribute('aria-label',tr('Movement','Déplacement'));
    el('panel').onclick = e => {
      if (e.target === el('panel')) {
        const r = e.target.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
      }
    };
    for(const id of ['lightButton','stokeButton']) {
      el(id).insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2c1 5-4 6-3 11-1.8-.8-2.5-2.5-2.6-4.4C1 15 5.4 22 12 22c5.2 0 8-3.8 8-8.4 0-4-2.5-8.5-8-11.6Z"/><path d="M11 21.9c-2.3-1.3-2-4.2-.1-5.9.8-.8 1.8-2.1 1.9-3.8 4 4.6 3.7 8.3.4 9.7"/></svg>');
    }
    window.addEventListener('resize',sizeBoard);
    directions();
    document.addEventListener('keydown',e=>{
      if((e.key==='Enter' || e.key===' ') && e.target.matches('[role=button]')) {
        e.preventDefault();
        if (!e.repeat) e.target.click();
      }
    });
    const layer = new MutationObserver(()=>{
      const active = !!document.querySelector('.eventPanel');
      if(active) close();
      el('tools').inert=active;
      el('content').inert=active;
      if(el('storesContainer')) el('storesContainer').inert=active;
      el('directions').inert=active;
    });
    layer.observe(el('wrapper'),{childList:true});
    // Native scrolling and touch events coexist with taps on the map.
    let start;
    document.addEventListener('touchstart',e=>{
      if(e.target.closest('#map')) start=e.touches[0];
    },{passive:true});
    document.addEventListener('touchend',e=>{
      if(!start)return;
      const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
      start=null;
      if(Math.max(Math.abs(dx),Math.abs(dy))<20 || Engine.activeModule!==World || Engine.keyLock)return;
      e.preventDefault();
      Engine.keyDown({which:Math.abs(dx)>Math.abs(dy)?(dx<0?37:39):(dy<0?38:40)});
    },{passive:false});
  };
  return ui;
})();
