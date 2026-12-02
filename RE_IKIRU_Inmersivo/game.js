(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('world'), ctx = canvas.getContext('2d');
  const W = 2022, H = 778, storageKey = 'reikiru-exposicion-v1';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let code = String(window.RE_IKIRU_CONFIG?.codigo || '');
  let storageWorks = true;
  try { code = localStorage.getItem(storageKey) || code; } catch { storageWorks = false; }
  if (!/^\d{2,8}$/.test(code)) code = '';
  let phase = 'title', progress = 0, guideProgress = .48, target = null;
  let dialogueIndex = 0, openingTime = 0, time = 0, previous = 0;
  let camera = 0, scale = 1, cssW = 2022, cssH = 778, moving = false, facing = 1;
  let sound = false, audio = null, lastStep = 0;
  let loaded = false;
  const keys = new Set();
  const points = [[430,708],[640,660],[870,601],[1070,555],[1248,505]];
  const intro = [
    'Ikiru… despertaste lejos de todo lo que conocías. No recuerdas cómo llegaste, pero tu historia no termina aquí.',
    'Soy Guide. Te acompañaré en este descenso. Cada territorio guarda una prueba: el engaño, la pereza, el vacío… y tu propio reflejo.',
    'No buscas volver a ser quien eras. Buscas descubrir quién puedes llegar a ser.',
    'Antes de continuar, hay un recuerdo que debemos liberar. Sígueme hasta ese cofre.'
  ];
  const chestLines = [
    'Llegamos. Este cofre guarda una clave, pero la puerta que abre está fuera de este mundo.',
    'Al otro lado de la pantalla hay una historia encerrada. Abre el cofre, recuerda sus números y libera el artbook.'
  ];
  const images = {};
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  function point(p) {
    const n = clamp(p,0,1)*(points.length-1), i = Math.min(points.length-2,Math.floor(n)), f=n-i;
    return {x:points[i][0]+(points[i+1][0]-points[i][0])*f,y:points[i][1]+(points[i+1][1]-points[i][1])*f};
  }
  function show(id, visible) { $(id).hidden = !visible; }
  function note(title,text) { $('journey-title').textContent=title; $('journey-text').textContent=text; }
  function focusWorld() { canvas.focus({preventScroll:true}); }
  function setPhase(next) {
    phase=next; keys.clear(); target=null;
    show('start-screen',next==='title'); show('ending',next==='end');
    show('objective',!['title','end'].includes(next));
    show('idle-note',next==='title'); show('restart',next!=='title');
    show('dialogue',['talk','chestTalk'].includes(next));
    show('journey-note',!['title','talk','chestTalk'].includes(next));
    show('touch-controls',!['title','end','opening'].includes(next));
    document.body.classList.toggle('playing',next!=='title');
    if(next==='explore') { $('chapter').textContent='01 / EL ENCUENTRO'; $('goal').textContent='Acércate a Guide'; note('ENCUENTRA A GUIDE','La pequeña luz violeta parece estar esperándote.'); }
    if(next==='follow') { $('chapter').textContent='02 / EL RECUERDO'; $('goal').textContent='Sigue a Guide hasta el cofre'; note('SIGUE LA LUZ','Guide te mostrará el camino. Camina hacia la derecha.'); }
    if(next==='ready') { $('chapter').textContent='03 / EL UMBRAL'; $('goal').textContent='Abre el cofre'; note('UN RECUERDO POR LIBERAR','Acércate al cofre y pulsa E para descubrir la clave.'); }
    if(next==='opening') { openingTime=0; note('EL COFRE HA RESPONDIDO','La clave comienza a revelarse…'); chime([261.63,329.63,392,523.25],.2); }
    if(next==='end') { show('prompt',false); note('CONTINÚA EN EL MUNDO REAL','Usa la clave en el candado y abre el artbook.'); $('again').focus(); }
  }
  function speak(next) { dialogueIndex=0; setPhase(next); renderDialogue(); chime([523.25,659.25],.08); }
  function renderDialogue() {
    const lines=phase==='talk'?intro:chestLines;
    $('dialogue-text').textContent=lines[dialogueIndex];
    $('dialogue-count').textContent=`${dialogueIndex+1} / ${lines.length}`;
    $('next').firstChild.textContent=dialogueIndex===lines.length-1?'Vamos ':'Continuar ';
  }
  function interact() {
    if($('settings').open || $('confirm-restart').open || !loaded) return;
    if(phase==='explore' && Math.abs(progress-guideProgress)<.115) speak('talk');
    else if(phase==='talk'||phase==='chestTalk') {
      const lines=phase==='talk'?intro:chestLines;
      if(++dialogueIndex<lines.length) { renderDialogue(); chime([440],.05); }
      else { setPhase(phase==='talk'?'follow':'ready'); focusWorld(); }
    } else if(phase==='ready' && progress>.90) setPhase('opening');
  }
  function reset() { progress=0;guideProgress=.48;openingTime=0;dialogueIndex=0;setPhase('title');$('start').focus(); }
  function start() {
    if(!loaded) return;
    if(!code) { openSettings();return; }
    progress=0;guideProgress=.48;setPhase('explore');focusWorld();
    chime([261.63,392],.12);
  }
  function openSettings() {
    keys.clear();target=null;$('lock-code').value=code;$('settings').showModal();$('lock-code').focus();
  }
  function updateStartLabel() { $('start').textContent=code?'Comenzar el viaje  →':'Configurar clave y comenzar  →'; }
  function ensureAudio() { if(!audio) { const Audio=window.AudioContext||window.webkitAudioContext;if(Audio) audio=new Audio(); } if(audio?.state==='suspended') audio.resume().catch(()=>{}); }
  function chime(notes, gap=.12) {
    if(!sound) return;ensureAudio();if(!audio)return;
    notes.forEach((frequency,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*gap;o.type='sine';o.frequency.value=frequency;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.65);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.7);});
  }
  $('start').onclick=start; $('next').onclick=interact; $('interact').onclick=interact;
  $('settings-open').onclick=openSettings; $('settings-close').onclick=()=>{$('settings').close();$('settings-open').focus();};
  $('settings-form').onsubmit=e=>{
    e.preventDefault(); const value=$('lock-code').value.trim();if(!/^\d{2,8}$/.test(value))return;
    code=value;try{localStorage.setItem(storageKey,code);}catch{storageWorks=false;}
    $('settings').close();updateStartLabel();$('start').focus();
    if(!storageWorks) $('start').textContent='Comenzar (clave guardada para esta sesión)  →';
  };
  $('storage-note').textContent=storageWorks?'La configuración se guarda en este navegador. Al cambiar de equipo, configúrala de nuevo.':'Este navegador no permite guardar la clave. Configúrala en cada sesión o en config.js.';
  $('restart').onclick=()=>{keys.clear();target=null;$('confirm-restart').showModal();};
  $('keep-playing').onclick=()=>{$('confirm-restart').close();focusWorld();};
  $('confirm-home').onclick=()=>{$('confirm-restart').close();reset();};
  $('again').onclick=reset;
  document.querySelector('.brand').onclick=e=>{e.preventDefault();if(phase==='title')return;$('restart').click();};
  $('sound').onclick=()=>{sound=!sound;$('sound').textContent=`Sonido: ${sound?'sí':'no'}`;$('sound').setAttribute('aria-pressed',String(sound));if(sound)chime([392,523.25],.15);};
  $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('app').requestFullscreen();}catch{$('fullscreen').textContent='Usa F11 para ampliar';}};
  document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';});
  window.addEventListener('keydown',e=>{
    if($('settings').open||$('confirm-restart').open||e.target.matches('input'))return;
    const k=e.key.toLowerCase();if(['arrowleft','arrowright','a','d'].includes(k)&&!['title','end'].includes(phase)){e.preventDefault();keys.add(k);target=null;}
    if((k==='e'||k===' ')&&!['title','end'].includes(phase)) {e.preventDefault();if(!e.repeat)interact();}
    if(k==='escape'&&!['title','end'].includes(phase)){$('restart').click();}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>{keys.clear();target=null;});
  document.addEventListener('visibilitychange',()=>{keys.clear();target=null;previous=0;});
  for(const [id,key] of [['left','arrowleft'],['right','arrowright']]) {
    $(id).addEventListener('pointerdown',e=>{e.preventDefault();keys.add(key);target=null;$(id).setPointerCapture(e.pointerId);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(event=>$(id).addEventListener(event,()=>keys.delete(key)));
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!['explore','follow','ready'].includes(phase))return;
    focusWorld();const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/scale+camera;
    let best=0,dist=Infinity;for(let i=0;i<=100;i++){const d=Math.abs(point(i/100).x-x);if(d<dist){dist=d;best=i/100;}}
    target=clamp(best,0,phase==='explore'?.58:1);
    if(phase==='explore'&&Math.abs(progress-guideProgress)<.115&&Math.abs(x-point(guideProgress).x)<80)interact();
    else if(phase==='ready'&&progress>.9&&Math.abs(x-1260)<100)interact();
  });
  function resize() {const r=canvas.getBoundingClientRect();cssW=r.width;cssH=r.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(cssW*dpr);canvas.height=Math.round(cssH*dpr);scale=Math.max(cssW/W,cssH/H);}
  new ResizeObserver(resize).observe(canvas);
  function update(dt) {
    moving=false;if($('settings').open||$('confirm-restart').open)return;
    if(['explore','follow','ready'].includes(phase)) {
      let dir=(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0);
      if(target!==null){if(Math.abs(progress-target)<.006)target=null;else dir=Math.sign(target-progress);}
      const old=progress;progress=clamp(progress+dir*dt*.12,0,phase==='explore'?.58:1);moving=Math.abs(progress-old)>.00001;
      if(moving){facing=dir; if(time-lastStep>.4){lastStep=time;chime([130+Math.sin(time)*10],.02);}}
    }
    if(phase==='follow') {
      const desired=clamp(progress+.16,.48,1);
      guideProgress=Math.min(desired,guideProgress+dt*.15);
      if(progress>.91&&guideProgress>.97)speak('chestTalk');
    }
    if(phase==='opening') {
      openingTime+=dt;if(openingTime>2.2){$('code-display').replaceChildren(...[...code].map(d=>{const s=document.createElement('span');s.className='digit';s.textContent=d;return s;}));$('code-display').setAttribute('aria-label',`Clave del candado: ${[...code].join(' ')}`);setPhase('end');}
    }
    const near=phase==='explore'&&Math.abs(progress-guideProgress)<.115;
    show('prompt',near||(phase==='ready'&&progress>.9));
    $('prompt').lastElementChild.textContent=near?'Hablar con Guide':'Abrir el cofre';
  }
  function ellipse(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
  function drawGuide() {
    const p=point(guideProgress), bob=reduced?0:Math.sin(time*2.5)*7;
    const width=154-30*guideProgress,height=width*500/600;
    ellipse(p.x,p.y,30,8,'#48335b30');
    ctx.save();ctx.shadowColor='#e1c8ff';ctx.shadowBlur=25;ctx.drawImage(images.guide,100,20,600,500,p.x-width/2,p.y-height-54+bob,width,height);ctx.restore();
    if(phase==='explore'){ctx.font='bold 14px Segoe UI';ctx.textAlign='center';ctx.fillStyle='#49365e';ctx.fillText('GUIDE',p.x,p.y-height-75+bob);}
  }
  function drawPlayer() {
    const p=point(progress),height=226-71*progress,width=height*980/1605;
    const bob=moving&&!reduced?Math.sin(time*13)*3:0;
    ellipse(p.x,p.y,36-10*progress,11-3*progress,'#40304340');
    ctx.save();ctx.translate(p.x,p.y+bob);ctx.scale(facing,1);ctx.rotate(moving&&!reduced?Math.sin(time*7)*.018:0);ctx.drawImage(images.ikiru,-width/2,-height,width,height);ctx.restore();
  }
  function draw() {
    const dpr=canvas.width/cssW,viewWidth=cssW/scale;
    const desired=phase==='title'?clamp(950-viewWidth*.45,0,W-viewWidth):clamp(point(progress).x-viewWidth*.42,0,W-viewWidth);
    camera+= (desired-camera)*.1;
    ctx.setTransform(dpr*scale,0,0,dpr*scale,-camera*dpr*scale,0);ctx.clearRect(camera,0,viewWidth,H);
    if(!loaded){ctx.fillStyle='#33293f';ctx.fillRect(0,0,W,H);return;}
    ctx.drawImage(images.santuario,0,0,W,H);
    const glow=ctx.createRadialGradient(1260,425,8,1260,425,150);glow.addColorStop(0,'#ffe4a047');glow.addColorStop(1,'#ffe4a000');ctx.fillStyle=glow;ctx.fillRect(1110,275,300,300);
    if(['follow','ready'].includes(phase))for(let i=1;i<11;i++){const p=point(progress+(1-progress)*i/11);ellipse(p.x,p.y,4,2,'#fff2c599');}
    for(let i=0;i<30;i++){const x=(i*137.3+time*(reduced?0:5))%W,y=220+(i*71)%470+(reduced?0:Math.sin(time+i)*8);ellipse(x,y,1.5+(i%2),1.5+(i%2),'#fff3ce80');}
    // El orden de dibujo mantiene a quien está más lejos detrás del otro.
    if(point(progress).y<point(guideProgress).y){drawPlayer();drawGuide();}else{drawGuide();drawPlayer();}
    if(phase==='opening') {
      const a=clamp(openingTime/1.4,0,1);ctx.save();ctx.globalAlpha=a;
      const light=ctx.createLinearGradient(0,90,0,465);light.addColorStop(0,'#fff4ce00');light.addColorStop(1,'#fff4cee8');ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(1110,50);ctx.lineTo(1410,50);ctx.lineTo(1310,454);ctx.lineTo(1210,454);ctx.closePath();ctx.fill();ellipse(1260,455,110,15,'#fff1bb');ctx.restore();
    }
  }
  function frame(now) {const dt=previous?Math.min((now-previous)/1000,.05):0;previous=now;time+=dt;update(dt);draw();requestAnimationFrame(frame);}
  Promise.all(['santuario','ikiru','guide'].map(name=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{images[name]=img;resolve();};img.onerror=reject;img.src=`assets/${name}.png`;}))).then(()=>{loaded=true;$('start').disabled=false;updateStartLabel();}).catch(()=>{show('load-error',true);$('start').disabled=true;});
  resize();requestAnimationFrame(frame);
})();
