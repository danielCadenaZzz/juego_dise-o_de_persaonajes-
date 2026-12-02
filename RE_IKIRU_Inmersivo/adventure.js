(() => {
'use strict';
const $=id=>document.getElementById(id),canvas=$('world'),ctx=canvas.getContext('2d');
const T=32,MW=52,MH=36,W=MW*T,H=MH*T,store='reikiru-exposicion-v1';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let code=String(window.RE_IKIRU_CONFIG?.codigo||''),saveOK=true;
try{code=localStorage.getItem(store)||code;}catch{saveOK=false;}if(!/^\d{2,8}$/.test(code))code='';
let phase='title',scene='desert',time=0,last=0,width=1280,height=720,scale=1,camX=0,camY=0;
let stairOpen=0;let revealTime=0,revealNotes=0;let awakened=0,freed=false,equipped=false,transformPulse=0,opening=0,toastTimer=0;
let attackClock=0,attackCooldown=0,invincible=0,flash=0,dialogIndex=0,dialogKind='intro';
let sound=window.RE_IKIRU_CONFIG?.sonidoInicial!==false,audio,musicNext=0,musicStep=0;
let master,musicBus,fxBus,delay,feedback,windSource,windGain,audioScene='';
let route=[],routeClock=0,transition=null,checkpoint={scene:'desert',x:210,y:950};
const keys=new Set(),held=new Set(),effects=[],journal=new Set();let hits=new Set(),enemies=[];
const player={x:210,y:950,hp:5,face:'up',walk:0},guide={x:210,y:910};
const boundChest={x:350,y:690},chest={x:640,y:235};
const statue={x:820,y:345},sealedChest={x:1300,y:430};
const exitDesert={x:1510,y:260},mazeGate={x:1530,y:855};
let enemyDrop=null,sealOpen=false,transitionTitle='',musicVolume=.45,footstep=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const active=()=>['explore','battle','follow','ready'].includes(phase);
const paused=()=>$('settings').open||$('confirm-restart').open||$('journal').open||$('letter').open||$('pause-menu').open;
const defeated=()=>enemies.filter(e=>e.dead).length;
const alive=()=>enemies.filter(e=>e.scene===scene&&!e.dead);
let dialogueFull='',dialogueReveal=0,dialogueElapsed=0;const footprints=[];let discoveryTimer=0,dashTime=0,dashCooldown=0,lastMusicMood='';let stamina=100,sprintRest=0,sprintExhausted=false,skillCooldown=0;const waves=[];const nameStone={x:250,y:840};
let hasFinalKey=false,helpReturn='battle',helpElapsed=0;const helpSeen=new Set();const finalKey={x:830,y:455};
const projectiles=[],runes=new Set(),noticed=new Set();
const bossMonuments=[{key:'bossDoke',scene:'desert',x:1180,y:470,name:'DŌKE',kind:'jester',color:'#b5b056'},{key:'bossKawait',scene:'desert',x:940,y:835,name:'KAWAIT',kind:'sloth',color:'#96a55e'},{key:'bossTon',scene:'ruins',x:570,y:610,name:'TON',kind:'bound',color:'#a1adb8'},{key:'bossEvil',scene:'ruins',x:1360,y:880,name:'RE IKIRU',kind:'throne',color:'#be6553'}];
const clueData={
bossDoke:{title:'La sonrisa entre los hilos',author:'DŌKE · EL ENGAÑO',sig:'card',color:'#77702f',kind:'stone',text:"Un bufón tallado en piedra. Sus hilos terminan en un naipe.\n«En el circo de Dōke, hasta una sonrisa puede ser una trampa»."},
bossKawait:{title:'El peso del descanso',author:'KAWAIT · EL SOPOR',sig:'claw',color:'#5b6938',kind:'stone',text:"Hojas de piedra cubren tres garras.\n«Kawait te invita a descansar… hasta que olvides cómo despertar»."},
bossTon:{title:'Alguien al otro lado',author:'TON · EL VACÍO',sig:'chain',color:'#506271',kind:'stone',text:"Las cadenas sostienen una figura con el pecho vacío.\nGuide baja la voz: «Es Ton. No sé si está dormido… o si ya se cansó de pedir ayuda»."},
bossEvil:{title:'El rostro que te espera',author:'RE IKIRU · EL REFLEJO',sig:'mask',color:'#8b3437',kind:'stone',text:"Reconoces tu rostro en la piedra, pero no su sonrisa.\n«RE Ikiru te espera abajo», murmura Guide. «Parecerte a él no significa que debas ser como él»."},

nameStone:{title:'Un nombre entre la arena',author:'IKIRU',sig:'sun',color:'#9a653d',kind:'stone',text:"IKIRU.\nLo dices en voz baja. Por un instante, ya no te sientes un extraño.\nUna marca en la piedra señala el cofre encadenado al norte."},
card:{title:'La última baza',author:'DŌKE',sig:'card',color:'#776a2e',text:"«Vaya… aún tienes fuerzas para buscar respuestas.\nLa estatua del disco violeta guarda mi próxima jugada. Está en el centro de las ruinas. Gira el disco… si quieres seguir»."},
statue:{title:'El relieve del custodio',author:'INSCRIPCIÓN ANTIGUA',sig:'flame',color:'#766383',kind:'stone',text:"Apoyas la mano en el disco. La piedra cede con un suspiro.\nA tu derecha, el cerrojo de un cofre responde. Dentro espera el sello del portal."},
seal:{title:'La ley del umbral',author:'GUARDIANES DEL UMBRAL',sig:'chain',color:'#746786',kind:'stone',text:"El sello cabe en tu mano. Al tocarlo, el portal responde con una luz tenue.\nEstá abajo a la derecha. Acércate y pulsa E: todavía queda camino por compartir."},
root:{title:'Bajo las raíces',author:'KAWAIT',sig:'claw',color:'#5b6938',text:"«Descansa, Ikiru. Las raíces pueden guardar tus pasos… y tus ganas de marcharte»."},
chain:{title:'Lo que sigue atado',author:'TON',sig:'chain',color:'#4b5e70',text:"«Si escuchas mis cadenas, aún sigo aquí. No dejes entrar a la llama roja»."},
red:{title:'Te estaba esperando',author:'EVIL IKIRU',sig:'mask',color:'#8b3437',text:"«Yo también seguí esa luz. Sigue bajando, Ikiru. Te estoy esperando»."},
memory:{title:'Una letra conocida',author:'IKIRU',sig:'sun',color:'#a0502a',text:"«Si mañana no recuerdo quién soy, que al menos recuerde esto: hubo alguien que se quedó a mi lado»."},
guideLetter:{title:'La última inscripción',author:'CUSTODIOS DEL SANTUARIO',sig:'flame',color:'#73569a',kind:'stone',text:"El camino continúa fuera de este mundo.\nNo todo lo que permanece cerrado quiere ser olvidado. Lleva contigo lo que encuentres."}
};
const hiddenLetters=[
 {key:'memory',scene:'desert',x:130,y:550,kind:'urn',label:'Examinar la vasija rota'},
 {key:'root',scene:'desert',x:940,y:960,kind:'roots',label:'Buscar entre las raíces'},
 {key:'chain',scene:'ruins',x:1190,y:340,kind:'chain',label:'Examinar el pilar encadenado'},
 {key:'red',scene:'ruins',x:1460,y:1030,kind:'brazier',label:'Revisar las cenizas'},
 {key:'guideLetter',scene:'sanctuary',x:480,y:680,kind:'urn',label:'Examinar la ofrenda violeta'}
];
const traps=[{scene:'desert',x:740,y:810,offset:0},{scene:'ruins',x:880,y:570,offset:1},{scene:'ruins',x:1250,y:800,offset:2}];
const backRuins={x:150,y:1020},backMaze=cellBack();function cellBack(){return {x:96,y:992};}

const dialogue={intro:[
 'Ikiru… todavía recuerdas tu nombre. Soy Guide. Llevaba tanto tiempo entre estas cadenas que casi había olvidado cómo era hablar con alguien.',
 'No tienes que recordarlo todo ahora. Bajo la arena hay alguien con tu mismo rostro. Vamos a descubrir quién es… juntos.',
 'Si necesitas defenderte, puedo ser tu espada: pulsa Q y ataca con clic izquierdo. Ese guardián lleva una carta; quizá sepa algo de este lugar. Con H puedes llamarme cuando me necesites.'
 ],arrival:[
 'Reconozco este silencio. Llegamos a mi santuario. Durante mucho tiempo pensé que no volvería a verlo.',
 'Ese cofre conserva un recuerdo que no pertenece solo a este lugar. Lo que guarda puede abrir una puerta fuera de la pantalla.',
 'Guarda lo que encuentres. Más allá de este lugar hay un recuerdo que sigue esperando tus manos. Tal vez, al abrirlo, recuerdes por qué empezaste a caminar.'
 ]};
// A larger seeded perfect maze. Put the exit at the most distant walkable cell.
const maze=Array.from({length:15},()=>Array(23).fill(1));let seed=73;
const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function carve(x,y){maze[y][x]=0;const dirs=[[2,0],[-2,0],[0,2],[0,-2]];for(let i=3;i>0;i--){const j=Math.floor(rnd()*(i+1));[dirs[i],dirs[j]]=[dirs[j],dirs[i]];}for(const [dx,dy]of dirs){const a=x+dx,b=y+dy;if(a>0&&a<22&&b>0&&b<14&&maze[b][a]){maze[y+dy/2][x+dx/2]=0;carve(a,b);}}}
carve(1,13);maze[13][0]=0;
const cell=(x,y)=>({x:96+x*64,y:160+y*64});
const mazeDistance=new Map([['1,13',0]]),mazeQueue=[[1,13]];
for(let i=0;i<mazeQueue.length;i++){const [x,y]=mazeQueue[i];for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=a+','+b;if(a>0&&a<22&&b>0&&b<14&&!maze[b][a]&&!mazeDistance.has(k)){mazeDistance.set(k,mazeDistance.get(x+','+y)+1);mazeQueue.push([a,b]);}}}
const ordered=mazeQueue.slice().sort((a,b)=>mazeDistance.get(b.join(','))-mazeDistance.get(a.join(',')));
const stairs=cell(...ordered[0]);
const deadEnds=ordered.filter(([x,y])=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>!maze[y+dy]?.[x+dx]).length===1);
const mazeClues=[{...cell(...deadEnds[1]),key:'root',symbol:'✦',color:'#aabb79'},{...cell(...deadEnds[Math.floor(deadEnds.length/2)]),key:'chain',symbol:'∞',color:'#c8c5b1'}];
const obstacles={desert:[{x:70,y:420,w:530,h:85},{x:580,y:660,w:100,h:390},{x:780,y:420,w:80,h:300},{x:990,y:120,w:90,h:400},{x:1180,y:650,w:370,h:85}],ruins:[{x:330,y:380,w:110,h:650},{x:530,y:180,w:440,h:75},{x:1040,y:590,w:110,h:430},{x:1230,y:180,w:300,h:75},{x:630,y:670,w:230,h:80}]};
function blocked(x,y){
 if(scene==='sanctuary')return x<310||x>970||y<115||y>790;
 if(scene==='maze'){
  for(const dx of [-10,10])for(const dy of [-8,8]){const a=Math.floor((x+dx-64)/64),b=Math.floor((y+dy-128)/64);if(a<0||a>=23||b<0||b>=15||maze[b][a])return true;}return false;
 }
 if(x<60||x>W-60||y<90||y>H-60)return true;
 return (obstacles[scene]||[]).some(o=>x>o.x-12&&x<o.x+o.w+12&&y>o.y-9&&y<o.y+o.h+9);
}
function move(e,dx,dy){if(!blocked(e.x+dx,e.y))e.x+=dx;if(!blocked(e.x,e.y+dy))e.y+=dy;}
function show(id,v){$(id).hidden=!v;}
function note(a,b){$('journey-title').textContent=a;$('journey-text').textContent=b;}
function goal(a,b){$('chapter').textContent=a;$('goal').textContent=b;$('pause-goal').textContent=b;}
function toast(text,duration=4){$('toast').textContent=text;toastTimer=duration;show('toast',true);}
function hud(){show('equip-guide',freed&&!['title','end','wake','descent'].includes(phase));$('equip-guide').textContent=equipped?'Q · Liberar a Guide':'Q · Equipar a Guide';$('equip-guide').setAttribute('aria-pressed',String(equipped));$('equip-guide').disabled=!active();$('hearts').textContent='♥'.repeat(player.hp)+'♡'.repeat(5-player.hp);$('enemy-count').textContent=`Hallazgos ${journal.size} / ${Object.keys(clueData).length}`;$('journal-open').textContent=`R · Recuerdos (${journal.size})`;}
function objectives(){
 if(scene==='sanctuary'){goal('05 / EL SANTUARIO',hasFinalKey?'Usa la llave en el cofre del recuerdo':'Busca la llave junto al cristal de la derecha');note('UNA CLAVE FUERA DE ESTE MUNDO','El último paso está en tus manos.');}
 else if(scene==='maze'){goal('04 / ECOS EN EL LABERINTO',runes.has('root')&&runes.has('chain')?'Encuentra las escaleras del descenso':'Activa las dos palancas · '+runes.size+' / 2');note('PIEDRA, SILENCIO Y MEMORIA','Guide señala el siguiente eco cuando está libre. Equípala si una sombra se acerca.');}
 else if(scene==='ruins'){goal('03 / LAS RUINAS DEL UMBRAL',!journal.has('statue')?'Gira el disco violeta de la estatua · E':!journal.has('seal')?'Obtén el sello del cofre de la derecha · E':'Activa el portal de abajo a la derecha · E');note('EL SANTUARIO OLVIDADO','Las inscripciones, las estatuas y los cofres también guardan pistas. Acércate y pulsa E.');}
 else if(!freed){goal('01 / EL DESPERTAR',journal.has('nameStone')?'Sigue la marca hacia el cofre encadenado':'Examina la piedra al norte');note('UN NOMBRE OLVIDADO',journal.has('nameStone')?'Ikiru. El nombre empieza a resultarte familiar.':'Una piedra sobresale entre la arena.');}
 else{goal('02 / EL PASO DE LOS GUARDIANES',!journal.has('card')?'Derrota al portador de la carta y recoge su pista':'Avanza hasta el arco del noreste');note('GUIDE: ESPÍRITU Y ESPADA','Q para transformar · clic izquierdo para atacar · E para examinar · R para releer las pistas.');}
}
function setPhase(p){phase=p;keys.clear();held.clear();show('start-screen',p==='title');show('ending',p==='end');show('objective',active());show('pause-open',!['title','end'].includes(p));show('battle-hud',!['title','end'].includes(p));show('idle-note',p==='title');show('restart',p!=='title');show('dialogue',p==='dialogue');show('journey-note',!['title','dialogue'].includes(p));show('touch-controls',active());show('dash',freed&&active());show('sprint',active());show('skill',freed&&active());show('stamina',false);show('journal-open',freed&&p!=='title');show('guide-help',freed&&active());show('prompt',false);document.body.classList.toggle('playing',p!=='title');hud();if(active())objectives();}
function collect(key){const fresh=!journal.has(key);journal.add(key);hud();objectives();routeClock=0;showLetter(key,fresh);}
function showLetter(key,fresh=false){const c=clueData[key];if(!c)return;keys.clear();held.clear();if($('journal').open)$('journal').close();$('letter').setAttribute('data-kind',c.kind==='stone'?'stone':'letter');$('letter-close').firstChild.textContent=c.kind==='stone'?'Volver al camino ':'Guardar carta ';$('letter-title').textContent=c.title;$('letter-body').textContent=c.text;$('letter-author').textContent=c.author;$('letter-kicker').textContent=c.kind==='stone'?(key==='statue'?'MECANISMO ACTIVADO':key==='seal'?'SELLO OBTENIDO':key.startsWith('boss')?'HUELLA DE UN GUARDIÁN':'ENTRE LAS RUINAS'):fresh?'CARTA ENCONTRADA':'RECUERDO GUARDADO';$('letter').style.setProperty('--ink',c.color);drawSignature(c.sig,c.color);$('letter').showModal();$('letter-close').focus();discoveryTimer=0;if(fresh)discoveryCue(c.sig);}
function closeLetter(){$('letter').close();keys.clear();held.clear();invincible=Math.max(invincible,.7);canvas.focus();}
function discoveryCue(sig){if(!sound)return;ensureAudio();const tunes={card:[293.66,311.13,440,587.33],claw:[196,246.94,293.66],chain:[174.61,164.81,220],mask:[146.83,155.56,207.65,146.83],sun:[261.63,329.63,392,523.25],flame:[349.23,440,523.25,698.46]};for(const [i,f]of (tunes[sig]||tunes.flame).entries())tone(f,audio.currentTime+i*.11,.26,.095,'triangle',fxBus);}
function activateRune(key){if(runes.has(key)){toast('Esta palanca ya está activada.');return;}runes.add(key);discoveryTimer=0;chime([330,440,660],.1);objectives();toast(runes.size===2?'Las cadenas ceden. La reja de las escaleras se está abriendo.':`Palanca de ${key==='root'?'la hoja':'la cadena'} activada · 1 / 2`,5);if(runes.size===2)chime([110,165,220,440],.15);routeClock=0;}
function openJournal(){if(!freed||$('letter').open)return;keys.clear();held.clear();$('journal-list').replaceChildren(...[...journal].map(k=>{const a=document.createElement('button');a.className='journal-card';a.textContent=clueData[k].title+' · '+clueData[k].author;a.onclick=()=>showLetter(k);return a;}));if(!journal.size){const p=document.createElement('p');p.textContent='Busca cartas en enemigos, vasijas, raíces y ruinas. Guide puede notar algo cuando pases cerca.';$('journal-list').append(p);}$('journal').showModal();}
function speak(kind){dialogKind=kind;dialogIndex=0;setPhase('dialogue');renderDialogue();chime([523,659],.12);}
function renderDialogue(){const lines=dialogue[dialogKind];dialogueFull=lines[dialogIndex];dialogueReveal=reduced?dialogueFull.length:0;dialogueElapsed=0;$('dialogue-text').textContent=reduced?dialogueFull:'';$('dialogue-count').textContent=`${String(dialogIndex+1).padStart(2,'0')} / ${String(lines.length).padStart(2,'0')}`;$('next').firstChild.textContent=dialogIndex===lines.length-1?'Seguir el viaje ':'Continuar ';$('dialogue-subtitle').textContent=dialogKind==='help'?'A TU LADO':dialogKind==='intro'?'LA LUZ ENTRE LAS RUINAS':'EL RECUERDO DEL SANTUARIO';drawDialoguePortrait();}
function updateDialogue(dt){if(phase!=='dialogue'||paused()||dialogueReveal>=dialogueFull.length)return;dialogueElapsed+=dt;dialogueReveal=Math.min(dialogueFull.length,Math.floor(dialogueElapsed*46));$('dialogue-text').textContent=dialogueFull.slice(0,dialogueReveal);}
function drawDialoguePortrait(){const g=$('dialogue-avatar').getContext('2d');g.clearRect(0,0,112,112);g.imageSmoothingEnabled=false;const rows=sprites.guide;for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const color=P[rows[y][x]];if(color){g.fillStyle=color;g.fillRect(16+x*5,13+y*5,5,5);}}}
function nearby(){
 if(freed){const m=bossMonuments.find(m=>m.scene===scene&&dist(player,m)<55);if(m)return 'monument:'+m.key;}
 if(scene==='sanctuary'&&!hasFinalKey&&dist(player,finalKey)<48)return 'finalKey';
 if(freed){const secret=hiddenLetters.find(c=>c.scene===scene&&dist(player,c)<48);if(secret)return 'letter:'+secret.key;}
 if(scene==='ruins'&&dist(player,backRuins)<45)return 'backDesert';
 if(scene==='maze'&&dist(player,backMaze)<28)return 'backRuins';
 if(scene==='desert'){if(dist(player,nameStone)<58)return 'nameStone';if(!freed&&dist(player,boundChest)<72)return 'guide';if(enemyDrop&&!journal.has('card')&&dist(player,enemyDrop)<60)return 'card';if(freed&&dist(player,exitDesert)<75)return 'ruins';}
 if(scene==='ruins'){if(dist(player,statue)<74)return 'statue';if(dist(player,sealedChest)<70)return 'seal';if(dist(player,mazeGate)<80)return 'gate';}
 if(scene==='maze'){if(dist(player,stairs)<48)return 'stairs';const c=mazeClues.find(c=>dist(player,c)<45);if(c)return c.key;}
 if(scene==='sanctuary'&&dist(player,chest)<85)return 'end';return null;
}
function travel(next,x,y,title){projectiles.length=0;waves.length=0;dashTime=0;transition={next,x,y,t:0,switched:false};transitionTitle=title;setPhase('descent');goal('EL DESCENSO',title);}
function interact(){if(paused())return;
 if(phase==='wake'){awakened=5;return;}
 if(phase==='dialogue'){if(dialogueReveal<dialogueFull.length){dialogueReveal=dialogueFull.length;$('dialogue-text').textContent=dialogueFull;return;}if(++dialogIndex<dialogue[dialogKind].length)renderDialogue();else{const next=dialogKind==='help'?helpReturn:scene==='sanctuary'?'ready':'battle';if(dialogKind==='intro')helpSeen.add('combat');setPhase(next);canvas.focus();}return;}
 if(!active())return;const n=nearby();
 if(n?.startsWith('monument:')){collect(n.slice(9));return;}
 if(n==='finalKey'){hasFinalKey=true;objectives();routeClock=0;discoveryCue('flame');guideHelp('keyFound');return;}
 if(n?.startsWith('letter:')){collect(n.slice(7));return;}
 if(n==='backDesert'){travel('desert',1450,330,'El viento vuelve a levantarse.');return;}
 if(n==='backRuins'){travel('ruins',1460,900,'Regresas a las ruinas.');return;}
 if(n==='nameStone'){collect('nameStone');return;}
 if(n==='guide'){if(!journal.has('nameStone')){toast('El cierre tiene el mismo símbolo que la piedra del sur. Examínala primero.');return;}freed=true;Object.assign(guide,boundChest);checkpoint={scene:'desert',x:350,y:740};speak('intro');}
 else if(n==='card'){collect('card');enemyDrop=null;}
 else if(n==='ruins'){if(!journal.has('card'))toast('Uno de los guardianes lleva el símbolo de este arco. Busca lo que dejó al caer.');else travel('ruins',170,950,'El viento se apaga entre las ruinas.');}
 else if(n==='statue'){if(!journal.has('statue')){sealOpen=true;effects.push({x:statue.x,y:statue.y,t:1.3,kind:'defeat'});}collect('statue');}
 else if(n==='seal'){if(!journal.has('statue'))toast('El cofre tiene una hendidura violeta. La estatua podría guardar la pieza que falta.');else collect('seal');}
 else if(n==='gate'){if(!journal.has('seal'))toast(journal.has('statue')?'Falta el sello: abre el cofre de la derecha con E.':'Gira el disco violeta de la estatua central con E. Luego abre el cofre de la derecha.');else travel('maze',160,992,'El laberinto de los ecos.');}
 else if(n==='stairs'){if(runes.size<2)toast('La reja no cede. Activa las dos palancas del laberinto con E.');else if(stairOpen<1)toast('La piedra está cediendo…');else travel('sanctuary',640,710,'Bajo la arena, una luz todavía espera.');}
 else if(scene==='maze'&&['root','chain'].includes(n))activateRune(n);
 else if(n==='end'){if(!hasFinalKey){guideHelp('key');return;}setPhase('opening');opening=0;chime([262,330,392,523],.2);}
}
function reset(){stairOpen=0;revealTime=0;revealNotes=0;$('again').disabled=false;hasFinalKey=false;helpSeen.clear();helpElapsed=0;if($('pause-menu').open)$('pause-menu').close();footprints.length=0;waves.length=0;stamina=100;sprintRest=0;sprintExhausted=false;skillCooldown=0;scene='desert';freed=false;equipped=false;sealOpen=false;awakened=0;transition=null;opening=0;enemyDrop=null;journal.clear();runes.clear();noticed.clear();projectiles.length=0;dashTime=0;dashCooldown=0;discoveryTimer=0;route=[];routeClock=0;effects.length=0;attackClock=0;attackCooldown=0;invincible=0;toastTimer=0;show('toast',false);Object.assign(player,{x:210,y:950,hp:5,face:'up',walk:0});checkpoint={scene:'desert',x:210,y:950};
 const specs=[['puppet','Portador de la carta',470,590,3,'desert','card'],['root','Raíz errante',780,290,4,'desert'],['lock','Vigía del paso',1300,330,3,'desert'],['puppet','Eco del engaño',600,480,3,'ruins'],['lock','Guardián de la estatua',920,410,4,'ruins'],['root','Raíz del umbral',1380,740,4,'ruins']];
 specs.push(['puppet','Tahúr de ceniza',880,850,3,'desert'],['root','Acechador de las raíces',1090,950,4,'desert'],['lock','Centinela del arco',1400,240,4,'desert'],['puppet','Lanzador de sellos',550,900,3,'ruins'],['root','Raíz hambrienta',960,810,4,'ruins'],['lock','Custodio del cofre',1400,430,5,'ruins'],['puppet','Guardián de las cenizas',1410,970,4,'ruins']);
 specs.push(['puppet','Explorador del engaño',500,300,3,'ruins'],['lock','Custodio del paso',710,530,4,'ruins'],['root','Raíz centinela',960,500,4,'ruins'],['puppet','Tahúr del umbral',1200,520,4,'ruins'],['lock','Vigía del sello',1480,690,4,'ruins'],['root','Acechador de piedra',900,950,4,'ruins']);
 const corridor=ordered.filter(([x,y])=>x%2===1&&y%2===1);for(const i of [8,13,18,23,28,33,38,43,48,53,58,63,68,78]){const c=cell(...corridor[Math.min(i,corridor.length-1)]);specs.push([i%3===0?'puppet':i%3===1?'lock':'root','Sombra del laberinto',c.x,c.y,i%3===2?4:3,'maze']);}
 enemies=specs.map(([kind,name,x,y,hp,area,drop],i)=>({kind,name,x,y,hp,max:hp,scene:area,drop,homeX:x,homeY:y,dead:false,hit:0,wind:0,aimX:0,aimY:0,cool:1+i*.2}));setPhase('title');updateStart();}
function start(){if(!code){openSettings();return;}if($('auto-fullscreen').checked&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});if(sound)ensureAudio();updateSound();setPhase('wake');goal('PRÓLOGO / EL DESPERTAR','Pulsa E para levantarte');note('EL DESPERTAR','Una luz revela una piedra entre la arena.');canvas.focus();}
function dash(){if(!active()||paused()||!freed||dashCooldown>0)return;dashTime=.16;dashCooldown=1.15;invincible=Math.max(invincible,.24);chime([440,330],.03);}
const facing=()=>({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[player.face]);
function attack(){if(paused()||!active()||!freed||attackCooldown>0)return;if(!equipped){toast('Pulsa Q para transformar a Guide en tu espada.');return;}attackClock=.28;attackCooldown=.4;hits=new Set();playSwordSwing();}
function damageEnemy(e,amount=1){e.hp-=amount;e.hit=.18;const d=Math.max(1,dist(player,e));move(e,(e.x-player.x)/d*15,(e.y-player.y)/d*15);effects.push({x:e.x,y:e.y-20,t:.45,kind:'hit'});playSwordImpact();if(e.hp<=0){e.dead=true;effects.push({x:e.x,y:e.y,t:1,kind:'defeat'});if(e.drop){enemyDrop={x:e.x,y:e.y};toast('El guardián dejó una carta. Acércate y pulsa E.',6);}else{const heal=defeated()%3===0;if(heal)player.hp=Math.min(5,player.hp+1);toast(heal?'Sombra disuelta · recuperaste un corazón':'Sombra disuelta',2);}hud();routeClock=0;}}
function hurt(){if(invincible>0)return;player.hp--;invincible=1.4;flash=.15;chime([130,90],.08);if(player.hp<=0){waves.length=0;projectiles.length=0;stamina=100;Object.assign(player,{x:checkpoint.x,y:checkpoint.y,hp:5});invincible=3;alive().forEach(e=>{e.x=e.homeX;e.y=e.homeY;e.hp=e.max;e.wind=0;e.cool=2;});toast('Guide te devuelve al último refugio. Conservas las pistas que encontraste.',6);}hud();}
function toggleGuide(){if(!freed||!active()||paused())return;equipped=!equipped;transformPulse=.7;attackClock=0;Object.assign(guide,{x:player.x,y:player.y-22});routeClock=0;hud();toast(equipped?'Guide se transforma en espada. El rastro se apaga.':'Guide vuelve a flotar. Sus luces señalan el camino.',3);playTransformation(equipped);canvas.focus();}
function targetForRoute(){if(!freed)return journal.has('nameStone')?boundChest:nameStone;if(scene==='desert')return !journal.has('card')?(enemyDrop||enemies.find(e=>e.drop==='card')):exitDesert;if(scene==='ruins')return !journal.has('statue')?statue:!journal.has('seal')?sealedChest:mazeGate;if(scene==='maze')return mazeClues.find(c=>['root','chain'].includes(c.key)&&!runes.has(c.key))||stairs;return hasFinalKey?chest:finalKey;}
function updateRoute(){route=[];if(equipped||!active())return;const target=targetForRoute();if(!target)return;
 const step=16,sx=Math.round(player.x/step),sy=Math.round(player.y/step),q=[[sx,sy]],parents=new Map([[sx+','+sy,null]]);let end=null;
 for(let n=0;n<q.length;n++){const [x,y]=q[n];if(Math.hypot(x*step-target.x,y*step-target.y)<25){end=[x,y];break;}for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=a+','+b;if(!parents.has(k)&&!blocked(a*step,b*step)){parents.set(k,[x,y]);q.push([a,b]);}}}
 while(end){route.unshift({x:end[0]*step,y:end[1]*step});end=parents.get(end.join(','));}
}
function ensureAudio(){if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=new A();master=audio.createGain();master.gain.value=musicVolume;master.connect(audio.destination);musicBus=audio.createGain();musicBus.connect(master);fxBus=audio.createGain();fxBus.connect(master);delay=audio.createDelay(2);delay.delayTime.value=.43;feedback=audio.createGain();feedback.gain.value=.22;musicBus.connect(delay);delay.connect(feedback);feedback.connect(delay);delay.connect(master);
 const b=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate),data=b.getChannelData(0);let brown=0;for(let i=0;i<data.length;i++){brown=(brown+(Math.random()*2-1)*.025)/1.025;data[i]=brown;}windSource=audio.createBufferSource();windSource.buffer=b;windSource.loop=true;const f=audio.createBiquadFilter();f.type='lowpass';f.frequency.value=580;windGain=audio.createGain();windGain.gain.value=.2;windSource.connect(f);f.connect(windGain);windGain.connect(musicBus);windSource.start();
 }if(sound&&audio.state==='suspended')audio.resume().catch(()=>{});}
function tone(f,t,d,v,type='sine',bus=musicBus){if(!audio)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(bus);o.start(t);o.stop(t+d+.03);o.onended=()=>{o.disconnect();g.disconnect();};}
function chime(notes,gap=.1){if(!sound)return;ensureAudio();if(!audio)return;notes.forEach((f,i)=>tone(f,audio.currentTime+i*gap,.25,.09,'triangle',fxBus));}
function updateSound(){$('sound').textContent=`Música: ${sound?'sí':'no'}`;$('sound').setAttribute('aria-pressed',String(sound));}
function ambient(){if(!sound||document.hidden)return;if(phase==='title'){if(musicBus)musicBus.gain.setTargetAtTime(.0001,audio.currentTime,.4);return;}ensureAudio();if(!audio)return;
 const danger=active()&&!paused()&&alive().some(e=>dist(player,e)<245&&lineClear(player,e));
 const mood=danger?'battle':scene==='sanctuary'?'sanctuary':'exploration';
 musicBus.gain.setTargetAtTime(paused()||phase==='dialogue'?.32:.9,audio.currentTime,.45);
 const theme=scene+':'+mood;if(lastMusicMood!==theme){lastMusicMood=theme;musicNext=audio.currentTime+.03;musicStep=0;}
 if(audio.currentTime+.12<musicNext)return;
 const beat=mood==='battle'?.28:mood==='discovery'?.38:scene==='sanctuary'?.65:.54;
 const t=Math.max(audio.currentTime+.02,musicNext);musicNext=t+beat;const n=musicStep++;
 const base=({desert:146.83,ruins:130.81,maze:123.47,sanctuary:174.61})[scene];
 const melody=mood==='discovery'?[12,16,19,24,19,16,14,19]:mood==='battle'?[0,0,7,10,0,3,7,2]:[0,7,10,14,12,7,3,10,0,7,15,14,10,3,7,2];
 if(mood==='battle'||n%2===0){const f=base*2**(melody[(mood==='battle'?n:n/2)%melody.length]/12);if(mood==='battle')tone(f,t,.35,.055,'triangle');else fluteTone(f,t,1.5,.07);}
 if(n%8===0)for(const v of (mood==='discovery'?[0,4,7]:[0,3,7]))tone(base/2*2**(v/12),t,beat*9,.035);
 if(n%4===0)tone(base/2,t,.7,.08,'triangle');
 if(mood==='battle'){if(n%2===0)tone(n%4===0?55:88,t,.13,.16);if(n%4===2)tone(190,t,.08,.055,'triangle');}
 if(mood==='discovery'&&n%4===0)tone(base*4,t,1.6,.025);
 windGain.gain.setTargetAtTime(mood==='discovery'?.025:scene==='desert'?.15:scene==='maze'?.09:.035,t,.6);
}
function update(dt){if(document.hidden)return;time+=dt;ambient();updateDialogue(dt);updateGuideHelp(dt);if(paused())return;if(runes.size===2)stairOpen=Math.min(1,stairOpen+dt*.85);skillCooldown=Math.max(0,skillCooldown-dt);sprintRest=Math.max(0,sprintRest-dt);$('skill').disabled=skillCooldown>0;$('skill').textContent=skillCooldown>0?'Clic der. · '+Math.ceil(skillCooldown)+' s':'Clic der. · Corte lunar';discoveryTimer=Math.max(0,discoveryTimer-dt);dashTime=Math.max(0,dashTime-dt);dashCooldown=Math.max(0,dashCooldown-dt);$('dash').disabled=dashCooldown>0;$('dash').textContent=dashCooldown>0?'Recargando…':'Espacio · Esquivar';transformPulse=Math.max(0,transformPulse-dt);routeClock-=dt;if(routeClock<=0){routeClock=.8;updateRoute();}
 if(phase==='wake'){awakened+=dt;if(awakened>=5)setPhase('explore');}
 if(transition){transition.t+=dt;if(transition.t>.65&&!transition.switched){transition.switched=true;scene=transition.next;Object.assign(player,{x:transition.x,y:transition.y,face:'up',hp:5});checkpoint={scene,x:player.x,y:player.y};Object.assign(guide,{x:player.x-30,y:player.y-35});route=[];camX=clamp(player.x-width/scale/2,0,W-width/scale);camY=clamp(player.y-height/scale/2,0,H-height/scale);hud();}if(transition.t>1.5){transition=null;if(scene==='sanctuary')speak('arrival');else{setPhase('follow');toast(scene==='maze'?'Dos palancas mantienen cerradas las escaleras. Sigue mis luces.':(journal.has('seal')?'El portal sigue abierto. Puedes volver cuando quieras.':'Gira el disco violeta de la estatua central · E'),5);}}}
 attackClock=Math.max(0,attackClock-dt);attackCooldown=Math.max(0,attackCooldown-dt);invincible=Math.max(0,invincible-dt);flash=Math.max(0,flash-dt);toastTimer=Math.max(0,toastTimer-dt);if(!toastTimer)show('toast',false);footprints.forEach(f=>f.t-=dt);for(let i=footprints.length-1;i>=0;i--)if(footprints[i].t<=0)footprints.splice(i,1);effects.forEach(e=>e.t-=dt);for(let i=effects.length-1;i>=0;i--)if(effects[i].t<=0)effects.splice(i,1);
 if(active()){const has=k=>keys.has(k)||held.has(k);let dx=(has('d')||has('arrowright')?1:0)-(has('a')||has('arrowleft')?1:0),dy=(has('s')||has('arrowdown')?1:0)-(has('w')||has('arrowup')?1:0);const sprinting=(has('shift')||has('sprint'))&&(dx||dy)&&stamina>0&&!sprintExhausted&&dashTime<=0;if(sprinting){stamina=Math.max(0,stamina-dt*26);sprintRest=.7;if(stamina===0)sprintExhausted=true;}else if(sprintRest===0){stamina=Math.min(100,stamina+dt*22);if(stamina>=25)sprintExhausted=false;}show('stamina',stamina<99);$('stamina-fill').style.width=stamina+'%';
 if(dashTime>0&&!dx&&!dy){[dx,dy]=facing();}if(dx||dy){player.face=dx?(dx>0?'right':'left'):(dy>0?'down':'up');const n=Math.hypot(dx,dy),ox=player.x,oy=player.y;move(player,dx/n*dt*(dashTime>0?390:sprinting?245:155),dy/n*dt*(dashTime>0?390:sprinting?245:155));player.walk+=dt*12;footstep-=dt;if(footstep<0&&Math.hypot(ox-player.x,oy-player.y)>.1){footstep=sprinting?.21:.34;footprints.push({x:player.x,y:player.y,scene,t:6});if(footprints.length>40)footprints.shift();if(sound&&audio)tone(scene==='desert'?100:180,audio.currentTime,.07,.018,'triangle',fxBus);}}else player.walk=0;
 if(freed&&!equipped){const desired=route[Math.min(5,route.length-1)]||{x:player.x-38,y:player.y-30};guide.x+=(desired.x-guide.x)*Math.min(1,dt*3);guide.y+=(desired.y-guide.y)*Math.min(1,dt*3);}
 if(freed)for(const e of alive()){e.hit=Math.max(0,e.hit-dt);e.cool=Math.max(0,e.cool-dt);const d=dist(player,e);if(attackClock>0&&!hits.has(e)){const [fx,fy]=facing(),dot=((e.x-player.x)*fx+(e.y-player.y)*fy)/Math.max(1,d);if(d<53&&dot>-.2&&lineClear(player,e)){hits.add(e);damageEnemy(e);if(e.dead)continue;}}
 if(e.wind>0){e.wind-=dt;if(e.wind<=0){if(e.kind==='puppet'){const dd=Math.max(1,Math.hypot(e.aimX,e.aimY));projectiles.push({x:e.x,y:e.y-12,vx:e.aimX/dd*195,vy:e.aimY/dd*195,t:2.4});}else if(e.kind==='root'){if(dist(player,e)<68&&lineClear(player,e))hurt();effects.push({x:e.x,y:e.y,t:.65,kind:'roots'});}else{const dd=Math.max(1,Math.hypot(e.aimX,e.aimY));for(let j=0;j<6;j++){move(e,e.aimX/dd*8,e.aimY/dd*8);if(dist(player,e)<32&&lineClear(player,e))hurt();}effects.push({x:e.x,y:e.y,t:.35,kind:'enemy'});}e.cool=e.kind==='root'?1.2:1.0;}continue;}
 const range=e.kind==='puppet'?190:e.kind==='root'?63:100;
 if(d<range&&e.cool<=0&&lineClear(player,e)){e.wind=e.kind==='root'?.64:.55;e.aimX=player.x-e.x;e.aimY=player.y-e.y;continue;}
 if(d<245&&d>(e.kind==='puppet'?105:36)&&lineClear(player,e)){const speed=e.kind==='root'?45:e.kind==='lock'?64:68;move(e,(player.x-e.x)/d*dt*speed,(player.y-e.y)/d*dt*speed);}}
 updateWaves(dt);
 for(let i=projectiles.length-1;i>=0;i--){const p=projectiles[i];p.t-=dt;const nx=p.x+p.vx*dt,ny=p.y+p.vy*dt;if(p.t<=0||blocked(nx,ny)){projectiles.splice(i,1);continue;}p.x=nx;p.y=ny;if(Math.hypot(p.x-player.x,p.y-(player.y-16))<17){hurt();projectiles.splice(i,1);}}
 for(const t of traps)if(t.scene===scene&&(time+t.offset)%4>3.2&&dist(player,t)<24)hurt();
 if(freed&&!equipped){const c=hiddenLetters.find(c=>c.scene===scene&&!journal.has(c.key)&&!noticed.has(c.key)&&dist(player,c)<125);if(c){noticed.add(c.key);toast('Guide: «Hay algo escondido por aquí…»',3);}}
 }
 if(phase==='opening'){opening+=dt;if(opening>2.3){$('code-display').replaceChildren(...[...code].map((d,i)=>{const s=document.createElement('span');s.className='digit';s.textContent=d;s.style.setProperty('--delay',(reduced?0:.5+i*.22)+'s');return s;}));revealTime=0;revealNotes=0;$('reveal-status').textContent='El recuerdo está despertando…';$('again').disabled=true;setPhase('end');}}
 if(phase==='end'){revealTime+=dt;const count=reduced?code.length:Math.min(code.length,Math.max(0,Math.floor((revealTime-.5)/.22)+1));while(revealNotes<count){chime([523.25*Math.pow(2,revealNotes/12)],.1);revealNotes++;}if(revealTime>.8+code.length*.22&&$('again').disabled){$('again').disabled=false;$('reveal-status').textContent='Lo encontraste. Ahora, el siguiente paso está en tus manos.';chime([523.25,659.25,783.99],.09);}}
 const n=active()?nearby():null;show('prompt',!!n);$('prompt').lastElementChild.textContent=({finalKey:'Recoger la llave',nameStone:'Examinar la piedra',guide:'Liberar a Guide',card:'Recoger la carta',ruins:'Entrar en las ruinas',statue:journal.has('statue')?'Disco activado':'Girar el disco violeta',seal:'Abrir el cofre sellado',gate:journal.has('seal')?'Activar portal al laberinto':'Portal cerrado · falta el sello',root:runes.has('root')?'Palanca de la hoja activada':'Accionar palanca de la hoja',chain:runes.has('chain')?'Palanca de la cadena activada':'Accionar palanca de la cadena',stairs:runes.size<2?'Escaleras cerradas · activa 2 palancas':stairOpen<1?'La reja se está abriendo…':'Descender al santuario',end:'Abrir el cofre'})[n]||(n?.startsWith('monument:')?'Examinar la escultura':n?.startsWith('letter:')?hiddenLetters.find(c=>c.key===n.slice(7))?.label:n==='backDesert'?'Volver al desierto':n==='backRuins'?'Volver a las ruinas':'Examinar el eco');
}
function lineClear(a,b){const n=Math.ceil(dist(a,b)/10);for(let i=1;i<n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true;}
function openSettings(){keys.clear();held.clear();$('lock-code').value=code;$('settings').showModal();$('lock-code').focus();}
function updateStart(){$('start').disabled=false;$('start').textContent=code?'PLAY · Comenzar el viaje':'Configurar y jugar';}
$('start').onclick=start;$('next').onclick=interact;$('interact').onclick=interact;$('attack').onclick=attack;$('again').onclick=reset;
$('settings-open').onclick=openSettings;$('settings-close').onclick=()=>{$('settings').close();$('settings-open').focus();};
$('settings-form').onsubmit=e=>{e.preventDefault();const v=$('lock-code').value.trim();if(!/^\d{2,8}$/.test(v))return;code=v;try{localStorage.setItem(store,code);}catch{saveOK=false;}$('settings').close();updateStart();$('start').focus();};
$('storage-note').textContent=saveOK?'La clave se conserva en este navegador. Configúrala de nuevo al cambiar de equipo.':'Configura la clave en cada sesión o en config.js.';
$('restart').onclick=()=>{keys.clear();held.clear();$('confirm-restart').showModal();};$('keep-playing').onclick=()=>{$('confirm-restart').close();canvas.focus();};$('confirm-home').onclick=()=>{$('confirm-restart').close();reset();};
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=`Música: ${sound?'sí':'no'}`;$('sound').setAttribute('aria-pressed',String(sound));if(!sound&&audio)audio.suspend();else{ensureAudio();musicNext=0;ambient();}};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{$('fullscreen').textContent='Usa F11 para ampliar';}};document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('pause-menu').open){e.preventDefault();closePause();return;}if($('letter').open){if(e.key.toLowerCase()==='e'&&!e.repeat){e.preventDefault();closeLetter();}return;}if(paused()||e.target.matches('input'))return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' ','j','e','q','r','shift','c','f','h'].includes(k)&&phase!=='title'&&phase!=='end'){e.preventDefault();keys.add(k);if(!e.repeat){if(k==='h')guideHelp();if(k===' '||k==='c')dash();if(k==='f')swordSkill();if(k==='q')toggleGuide();if(k==='r')openJournal();if(k==='e')interact();if(k==='j')attack();}}if(k==='escape'&&!['title','end'].includes(phase))openPause();});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();held.clear();});document.addEventListener('visibilitychange',()=>{keys.clear();held.clear();last=0;if(audio){if(document.hidden)audio.suspend();else if(sound){audio.resume();musicNext=0;}}});
for(const [id,key] of [['up','w'],['down','s'],['left','a'],['right','d']]){$(id).onpointerdown=e=>{e.preventDefault();held.add(key);$(id).setPointerCapture(e.pointerId);};['pointerup','pointercancel','lostpointercapture'].forEach(evt=>$(id).addEventListener(evt,()=>held.delete(key)));}canvas.onpointerdown=e=>{canvas.focus();if(e.pointerType==='touch'||!active()||paused())return;if(e.button===0){e.preventDefault();attack();}else if(e.button===2){e.preventDefault();swordSkill();}};canvas.addEventListener('contextmenu',e=>e.preventDefault());

const P={'.':null,'o':'#281e38','r':'#ef641f','R':'#ff9c44','c':'#f1e6c9','s':'#a89eab','k':'#35303f','b':'#514458','w':'#fff5da','v':'#9b7ae0','V':'#584184','g':'#a4af63','G':'#586942','t':'#857058','T':'#ba9f72','e':'#e86170','m':'#c6bccb','d':'#3c3653'};
const sprites={ikiruBack:[
'......r.......r.','.....rRr.....rr.','....rRRr...rrr..','...rRRRrrrrrr...','..rRRRRRRrrr....','..rRRRRRRRrrr...','..rRRRRRRRrrr...','...rRRRRRrrr....','....rrrrrrr.....','.....sscs.......','...sscsssss.....','..sscsscccss....','..scsccccc cs...'.replace(' ',''),'..scsccccccs....','..kkcssccc kk...'.replace(' ',''),'...occskcco.....','...occckcco.....','...okkkkkko.....','...okkkkko......','...okk.okko.....','...okk.okko.....','..okkk.okkko....','..owww.owwwo....','..oooo.ooooo....'],ikiru:[
'......r.......r.','.....rRr.....rr.','....rRRr...rrr..','...rRRRrrrrrr...','..rRRRRRRrrr....','..rrrrrrrrrrr...','..rowwrrwworr...','...owwrrwwor....','....rrrrrrr.....','.....sccs.......','...ssccccss.....','..ssccccccss....','..scocccoccs....','..scocccoccs....','..kkcccccckk....','...occkkcco.....','...occckcco.....','...okkkkkko.....','...okkkkko......','...okk.okko.....','...okk.okko.....','..okkk.okkko....','..owww.owwwo....','..oooo.ooooo....'],
guide:['.......v........','......vV........','......Vvv.......','.......v........','.....VVVVV......','....VVvvvVV.....','...VVvvvvvVV....','...VvwwvwwvV....','...VvwwvwwvV....','....VvvvvvV.....','.....VwcwV......','...VVVwcwVVV....','..vvVVwwwVVvv...','.vv..VwwwV..vv..','..v...www....v..','.......w........'],
puppet:['.......g........','......gV........','.....gVVV.......','....gVVVVV......','....cccccc......','....cokokc......','.....cooc.......','...VVggggVV.....','..VVVggggVVV....','..koVggggVok....','.TkoVgVggVok....','.To.VVVVVV......','.To.VVoVVV......','....VV.VVV......','...kkk.kkk......','...ooo.ooo......'],
root:['.....GGGGG......','...GGggggGG.....','..GGggGgggGG....','.GGgggggggGGG...','..GttttttttG....','..ttokkkkott....','.tTokcwwckotTt..','ttTokkkkkkotTtt.','tTtokTccTkotTtt.','tTtottTTttotTtt.','tTt.otttto.tTtt.','cwc.otttto.cwc..','....tttttt......','...ttt.tttt.....','..cccc.cccc.....','..oooo.oooo.....'],
lock:['.....mmmmmm.....','....mmddddmm....','...mmdd..ddmm...','...mmd....dmm...','...mmd....ddd...','..dddddddddd....','..dmmmmmmmmd....','..dmmkekmmmd....','..dmmkekmmmd....','..dmmmkkmmmd....','..dmmmmmmmmd....','..dddddddddd....','....c....c......','...cc....cc.....','..cc......cc....','..cc......cc....']};
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function sprite(kind,x,y,size=2,flip=false,hit=false){const rows=kind==='ikiru'&&player.face==='up'&&!(phase==='wake'&&awakened<2.5)?sprites.ikiruBack:sprites[kind];ctx.save();ctx.translate(Math.round(x),Math.round(y));if(flip)ctx.scale(-1,1);for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){const color=P[rows[yy][xx]];if(color)rect((xx-8)*size+(kind==='guide'&&yy>=11&&!reduced?Math.sin(time*4+yy*.7)*1.5:0),(yy-rows.length)*size+(kind==='ikiru'&&yy>=19&&!reduced?Math.sin(player.walk+(xx<8?0:Math.PI))*2:0),size,size,hit?'#fff0c6':color);}ctx.restore();}
function shadow(x,y,w=29){ctx.fillStyle='#1613234d';ctx.beginPath();ctx.ellipse(x,y,w,7,0,0,Math.PI*2);ctx.fill();}
function tileGround(x,y){const n=(x*17+y*31)%11;rect(x*T,y*T,T,T,n<3?'#554b70':'#514769');if(n<5){rect(x*T+6,y*T+10,3,2,'#756180');rect(x*T+20,y*T+24,2,3,'#695b7c');}}
function pathTile(x,y){rect(x*T,y*T,T,T,'#9b8b9c');rect(x*T+1,y*T+1,29,13,'#b6a4af');rect(x*T+2,y*T+17,14,13,'#ad9aab');rect(x*T+18,y*T+17,12,13,'#b5a4b2');if((x+y)%4===0)rect(x*T+8,y*T+4,12,2,'#ccbbc3');}
function tree(x,y){x=x*T+16;y=y*T+24;shadow(x,y,27);rect(x-5,y-10,11,21,'#3b2b47');rect(x-3,y-8,3,17,'#826276');for(let i=0;i<3;i++){const yy=y-48+i*13,ww=19+i*10;rect(x-ww/2-3,yy,ww+6,13,'#302e49');rect(x-ww/2,yy-3,ww,12,i===0?'#8975aa':'#6b5c8c');rect(x-ww/2+3,yy-3,ww-6,3,'#9b85b5');}rect(x-20,y-4,39,5,'#443753');}
function lamp(x,y){shadow(x,y,14);rect(x-3,y-43,6,45,'#342a48');rect(x-10,y-57,20,17,'#443552');rect(x-7,y-54,14,11,'#f4d89e');rect(x-12,y-61,24,5,'#786287');if(!reduced){ctx.fillStyle='#edc58b0d';ctx.beginPath();ctx.arc(x,y-48,39,0,Math.PI*2);ctx.fill();}}
function drawChest(){const x=chest.x,y=chest.y;shadow(x,y,30);rect(x-28,y-34,56,34,'#352747');rect(x-25,y-30,50,27,'#8b65a6');rect(x-27,y-33,54,10,'#b79bc4');rect(x-21,y-33,6,31,'#efdbac');rect(x+15,y-33,6,31,'#efdbac');rect(x-25,y-16,50,4,'#ecce9d');rect(x-5,y-20,10,14,'#e9c47f');rect(x-2,y-17,4,5,'#584369');if(phase==='opening'||phase==='end'){rect(x-27,y-48,54,13,'#c2a3d4');rect(x-25,y-30,50,13,'#fff2b9');}}

function drawSword(){
 const rows=['.......V....','......Vv....','.....VvvV...','......VvV...','.......vV...','......Vv....','.....Vcv....','....VccvV...','....VccvV...','.....Vcv....','.....Vcv....','..V..VcV..V.','..vV.VcV.Vv.','...vvVcVvv..','....VVwVV...','......c.....','......V.....','......v.....','......V.....','......c.....'];
 const colors={V:'#382849',v:'#a88cde',c:'#ece3c6',w:'#fff1bc'};
 const [fx,fy]=facing(),angle=Math.atan2(fy,fx)+Math.PI/2+(attackClock>0?Math.round((-1+(1-attackClock/.28)*2)*3)/3:0);
 const ox=player.x+(player.face==='left'?-11:11),oy=player.y-22;
 // Rotate pixel coordinates, then snap back to world pixels; never rotate a smooth vector blade.
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const color=colors[rows[y][x]];if(!color)continue;const px=(x-6)*2,py=(y-16)*2,xx=px*Math.cos(angle)-py*Math.sin(angle),yy=px*Math.sin(angle)+py*Math.cos(angle);rect(Math.round((ox+xx)/2)*2,Math.round((oy+yy)/2)*2,2,2,color);}
}
function drawTrail(){if(equipped)return;for(let i=2;i<Math.min(route.length,22);i+=2){const a=route[i];ctx.globalAlpha=reduced?.8:.25+.65*Math.sin(time*3-i*.4)**2;ctx.fillStyle='#d3bcff';ctx.beginPath();ctx.moveTo(a.x,a.y-3);ctx.lineTo(a.x+3,a.y);ctx.lineTo(a.x,a.y+3);ctx.lineTo(a.x-3,a.y);ctx.fill();}ctx.globalAlpha=1;}
function pillar(x,y,h=65){shadow(x,y,23);rect(x-18,y-10,36,13,'#51454e');rect(x-11,y-h,22,h-8,'#948171');rect(x-9,y-h+4,5,h-18,'#c1ab8d');rect(x-16,y-h-7,32,12,'#bcaa8f');rect(x+2,y-h+20,2,15,'#61515a');}
function arch(x,y,lit=false){pillar(x-54,y,96);pillar(x+54,y,96);rect(x-65,y-108,130,16,'#66545f');rect(x-53,y-115,106,9,'#bba18c');rect(x-13,y-116,26,23,lit?'#b89adf':'#81738a');rect(x-6,y-111,12,12,lit?'#eee0ff':'#52475e');}
function chestAt(p,open=false){const old={...chest};Object.assign(chest,p);drawChest();if(open){rect(p.x-27,p.y-45,54,12,'#c2a3d4');rect(p.x-23,p.y-29,46,10,'#e5d0f6');}Object.assign(chest,old);}

function drawPortal(p,lit,compact){const x=p.x,y=p.y,k=compact?.46:1;ctx.save();ctx.translate(x,y);ctx.scale(k,k);shadow(0,0,55);rect(-48,-5,96,10,'#aaa092');rect(-47,-95,13,92,'#49414f');rect(34,-95,13,92,'#49414f');rect(-49,-100,98,13,'#b4a3af');rect(-37,-110,74,12,'#756679');rect(-25,-117,50,8,'#c0acbd');rect(-40,-92,5,83,'#bfafba');rect(35,-92,5,83,'#bfafba');rect(-33,-90,66,87,'#211a32');if(lit){const glow=reduced?.65:.55+Math.sin(time*2)*.12;ctx.globalAlpha=glow;rect(-31,-89,62,85,'#9270bb');ctx.globalAlpha=1;for(let i=0;i<7;i++){const yy=-8-((reduced?i*12:time*18+i*12)%78);rect(-25+i*8,yy,3,6,'#ddc5ff');}ctx.strokeStyle='#e4d4fa';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-46,23,36,0,0,Math.PI*2);ctx.stroke();}rect(-6,-108,12,9,lit?'#e5d2ff':'#65596c');ctx.restore();if(dist(player,p)<170){ctx.textAlign='center';ctx.font='bold 12px monospace';ctx.fillStyle='#e9daef';ctx.fillText(lit?(compact?'E · REGRESAR':'E · CRUZAR'):'PORTAL SELLADO',x,y+24);}}
function drawLever(c){const x=c.x,y=c.y,on=runes.has(c.key);shadow(x,y,19);rect(x-20,y-8,40,12,'#39353d');rect(x-16,y-19,32,14,'#a69c97');rect(x-12,y-17,24,6,'#716971');rect(x-5,y-26,10,16,'#4b4550');ctx.strokeStyle='#c6bba7';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,y-19);ctx.lineTo(x+(on?12:-12),y-(on?29:43));ctx.stroke();rect(x+(on?6:-19),y-(on?34:48),14,9,on?'#c4d7b2':'#b69bc9');const pulse=reduced?.7:.45+.3*Math.sin(time*3);ctx.save();ctx.globalAlpha=on?1:pulse;rect(x-4,y-13,8,5,on?'#d6e8b9':'#dec6ff');ctx.restore();ctx.fillStyle='#d7d0bb';ctx.font='12px monospace';ctx.textAlign='center';ctx.fillText(c.symbol,x,y+19);}
function drawSealedStairs(){const x=stairs.x,y=stairs.y;rect(x-26,y-29,52,57,'#aaa0a0');rect(x-23,y-26,46,51,'#19141f');for(let i=0;i<7;i++)rect(x-23+i*2,y-26+i*7,46-i*4,4,['#b6a0a6','#9e8999','#837186','#6c5d72','#554b63','#42384f','#2b2538'][i]);if(stairOpen<1){ctx.save();ctx.beginPath();ctx.rect(x-24,y-27,48,54);ctx.clip();const lift=stairOpen*58;for(let i=0;i<6;i++){rect(x-23+i*9,y-27-lift,4,54,'#433d4a');rect(x-22+i*9,y-27-lift,1,54,'#beb1b9');}rect(x-24,y-17-lift,48,5,'#857785');rect(x-24,y+11-lift,48,5,'#857785');rect(x-7,y-8-lift,14,15,'#ceb992');rect(x-2,y-5-lift,4,7,'#4c4056');ctx.restore();}if(dist(player,stairs)<110){ctx.fillStyle='#e4d5e7';ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillText(runes.size<2?'CERRADO · '+runes.size+'/2':stairOpen<1?'ABRIENDO…':'E · DESCENDER',x,y-37);}}

function drawWorld(){
 const desert=scene==='desert',mazeScene=scene==='maze',sanctuary=scene==='sanctuary';
 const palette=desert?['#756353','#796858','#9c8770']:scene==='ruins'?['#605a65','#655f6b','#837b85']:mazeScene?['#4a444d','#4f4851','#72616d']:['#57506c','#5d5674','#8a7c9a'];
 const minX=Math.max(0,Math.floor(camX/T)-1),maxX=Math.min(MW,Math.ceil((camX+width/scale)/T)+1),minY=Math.max(0,Math.floor(camY/T)-3),maxY=Math.min(MH,Math.ceil((camY+height/scale)/T)+1);
 for(let y=minY;y<maxY;y++)for(let x=minX;x<maxX;x++){rect(x*T,y*T,T,T,palette[(x*17+y*31)%11<3?1:0]);if((x*7+y*13)%9===0)rect(x*T+6,y*T+17,10,2,palette[2]);}
 const draws=[];drawLivingGround();
 if(!sanctuary){for(let i=0;i<160;i++){const x=75+(i*137)%1510,y=105+(i*191)%970;if(blocked(x,y))continue;if(i%3===0){rect(x,y,12,5,'#403942');rect(x+2,y-4,7,5,palette[2]);}else if(i%3===1){ctx.strokeStyle=palette[2];ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8,y+5);ctx.lineTo(x+3,y+10);ctx.stroke();}else{rect(x,y,2,8,'#988574');rect(x+4,y+2,2,7,'#988574');}}}
 if(desert||scene==='ruins'){
  for(const o of obstacles[scene]){rect(o.x+7,o.y+10,o.w,o.h,'#332d38');rect(o.x,o.y,o.w,o.h,desert?'#57494d':'#46404e');rect(o.x+3,o.y+3,o.w-6,o.h-20,desert?'#a08a70':'#8b8090');for(let x=o.x+10;x<o.x+o.w-10;x+=40){rect(x,o.y+8,23,4,desert?'#c1a17d':'#b1a3b2');rect(x+13,o.y+25,2,18,'#675867');}for(let y=o.y+40;y<o.y+o.h-18;y+=45){const inset=8+((y*7)%17);ctx.strokeStyle=desert?'#806d60':'#695e72';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(o.x+inset,y);ctx.lineTo(o.x+o.w*.43,y+7);ctx.lineTo(o.x+o.w-inset,y-3);ctx.stroke();rect(o.x+o.w-10,y-16,7,26,desert?'#67504d':'#574a63');}for(let y=o.y+12;y<o.y+o.h-22;y+=64){rect(o.x,y,7,20,palette[0]);rect(o.x+7,y+4,8,12,desert?'#b4987b':'#a18d9f');}}
  for(const [x,y]of desert?[[100,800],[470,800],[100,330],[690,170],[930,850],[1430,530]]:[[160,600],[540,370],[700,310],[1020,300],[1220,850],[1430,600]])draws.push({y,draw:()=>pillar(x,y)});
  if(desert){draws.push({y:exitDesert.y,draw:()=>arch(exitDesert.x,exitDesert.y,journal.has('card'))});if(!freed)draws.push({y:boundChest.y,draw:()=>{chestAt(boundChest);ctx.strokeStyle='#d9cfb4';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(boundChest.x-24,boundChest.y-31);ctx.lineTo(boundChest.x+24,boundChest.y-4);ctx.moveTo(boundChest.x+24,boundChest.y-31);ctx.lineTo(boundChest.x-24,boundChest.y-4);ctx.stroke();}});
   if(enemyDrop&&!journal.has('card')){rect(enemyDrop.x-8,enemyDrop.y-16,16,21,'#eee0b5');ctx.fillStyle='#6b3251';ctx.font='16px serif';ctx.textAlign='center';ctx.fillText('♠',enemyDrop.x,enemyDrop.y);}
  }else{
   draws.push({y:statue.y,draw:()=>{const x=statue.x,y=statue.y;shadow(x,y,42);rect(x-37,y-8,74,14,'#aca0aa');rect(x-26,y-38,52,31,'#706777');ctx.fillStyle='#aca0b0';ctx.beginPath();ctx.moveTo(x-30,y-40);ctx.lineTo(x-19,y-96);ctx.lineTo(x,y-116);ctx.lineTo(x+19,y-96);ctx.lineTo(x+30,y-40);ctx.fill();rect(x-9,y-94,18,17,'#544b61');const pulse=reduced?.65:.5+.5*Math.sin(time*3);ctx.save();ctx.globalAlpha=sealOpen?.2:.18+pulse*.32;ctx.fillStyle='#cbb1ff';ctx.beginPath();ctx.arc(x,y-54,sealOpen?17:18+pulse*7,0,Math.PI*2);ctx.fill();ctx.restore();ctx.strokeStyle=sealOpen?'#d6bcff':(pulse>.5?'#f4e8ff':'#ab85d3');ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y-54,10,0,Math.PI*2);ctx.stroke();if(sealOpen)rect(x-5,y-22,10,10,'#ceb6f6');else if(dist(player,statue)<150){ctx.fillStyle='#f3e8ff';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('E · ACTIVAR',x,y-127);}}});
   draws.push({y:sealedChest.y,draw:()=>chestAt(sealedChest,journal.has('seal'))});draws.push({y:mazeGate.y,draw:()=>drawPortal(mazeGate,journal.has('seal'),false)});
  }
 }else if(mazeScene){
  for(let y=0;y<15;y++)for(let x=0;x<23;x++)if(maze[y][x]){const xx=64+x*64,yy=128+y*64;rect(xx,yy,64,64,'#302a39');rect(xx+2,yy+2,60,44,'#81707b');rect(xx+5,yy+5,54,5,'#a28a93');rect(xx+5,yy+48,54,4,'#534452');rect(xx+32,yy+13,3,17,'#62535f');}
  for(const c of mazeClues)draws.push({y:c.y,draw:()=>drawLever(c)});
  drawSealedStairs();
 }else{
  rect(310,115,660,675,'#292338');for(let y=4;y<24;y++)for(let x=10;x<30;x++)pathTile(x,y);
  for(const x of [330,930])for(const y of [230,430,630])draws.push({y,draw:()=>pillar(x,y,75)});
  for(const [x,y]of [[430,300],[850,300],[430,550],[850,550]]){ctx.fillStyle='#9e7ccf';ctx.beginPath();ctx.moveTo(x,y-64);ctx.lineTo(x+17,y-22);ctx.lineTo(x,y);ctx.lineTo(x-17,y-22);ctx.fill();rect(x-3,y-45,4,30,'#dfccff');}
  rect(544,135,192,40,'#514062');rect(560,119,160,18,'#b59acb');for(let i=0;i<6;i++)rect(590-i*4,740+i*7,100+i*8,5,'#c2adc8');draws.push({y:chest.y,draw:drawChest});
 }
 drawTrail();drawDiscoverables(draws);
 if(freed)for(const e of alive())draws.push({y:e.y,draw:()=>{shadow(e.x,e.y,22);if(e.wind>0){ctx.strokeStyle='#f89983';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,e.kind==='root'?68:22+22*(1-e.wind/.9),0,Math.PI*2);ctx.stroke();if(e.kind!=='root'){const aim=Math.atan2(e.aimY,e.aimX);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(aim)*55,e.y+Math.sin(aim)*55);ctx.stroke();}}sprite(e.kind,e.x,e.y+(reduced?0:Math.sin(time*3)*2),2,false,e.hit>0);if(dist(player,e)<220){rect(e.x-18,e.y-47,36,5,'#262131');rect(e.x-17,e.y-46,34*e.hp/e.max,3,'#df857f');}}});
 draws.push({y:player.y,draw:()=>{shadow(player.x,player.y,21);if(invincible>0&&Math.floor(time*12)%2===0)return;const bob=reduced?0:Math.abs(Math.sin(player.walk))*2;ctx.save();if(phase==='wake'&&awakened<2.5){ctx.translate(player.x,player.y-10);ctx.rotate(-Math.PI/2*(1-Math.max(0,(awakened-1.4)/1.1)));sprite('ikiru',0,0,2);}else sprite('ikiru',player.x,player.y-bob,2,player.face==='left');ctx.restore();if(equipped)drawSword();if(attackClock>0){const [fx,fy]=facing(),a=Math.atan2(fy,fx),p=1-attackClock/.28;ctx.strokeStyle='#dac5ff77';ctx.lineWidth=2;for(let i=0;i<6;i++){const aa=a-1+p*1.4+i*.18;rect(Math.round((player.x+Math.cos(aa)*35)/2)*2,Math.round((player.y-20+Math.sin(aa)*35)/2)*2,2,2,'#d6c1f0');}}}});
 drawWaves();
 if(freed&&!equipped)draws.push({y:guide.y,draw:()=>{shadow(guide.x,guide.y,14);ctx.save();ctx.translate(guide.x,guide.y-18+(reduced?0:Math.sin(time*3)*5));ctx.rotate(reduced?0:Math.sin(time*2)*.07);sprite('guide',0,0,2);ctx.restore();}});
 draws.sort((a,b)=>a.y-b.y).forEach(d=>d.draw());
 for(const p of projectiles){rect(p.x-5,p.y-7,10,14,'#e9d7af');rect(p.x-2,p.y-3,4,6,'#624774');}
 for(const e of effects){ctx.globalAlpha=Math.min(1,e.t*2);ctx.strokeStyle=e.kind==='enemy'?'#e79788':'#d4b8ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y-15,e.kind==='roots'?68:(1-e.t)*25+12,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
 if(transformPulse>0){ctx.strokeStyle='#e6d5ff';ctx.lineWidth=3;ctx.globalAlpha=transformPulse/.7;ctx.beginPath();ctx.arc(player.x,player.y-22,(.7-transformPulse)*65+8,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
 // Dust and drifting fog are screen-scale, not busy decorations over the player.
 for(let i=0;i<32;i++)rect((i*97+(reduced?0:time*6))%W,90+(i*151)%(H-160),2,2,desert?'#dac19a55':'#ccb6ee55');
 if(!reduced){ctx.fillStyle=desert?'#cfb28b09':'#d0c3e309';for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse((i*390+time*8)%(W+350)-170,240+i*150,200,19,0,0,Math.PI*2);ctx.fill();}}
 const radius=!freed?(phase==='wake'?95+Math.min(awakened,5)*23:260):mazeScene?350:600;
 const g=ctx.createRadialGradient(player.x,player.y-20,35,player.x,player.y-20,radius);g.addColorStop(0,'#0e0b1900');g.addColorStop(.6,'#0e0b1920');g.addColorStop(1,!freed?'#080710f5':mazeScene?'#0e0b19a8':'#0e0b1945');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(phase==='wake'){ctx.fillStyle='#e3d5fa';ctx.textAlign='center';ctx.font='italic 18px Georgia';ctx.fillText('… despierta …',player.x,player.y-110);}
 if(transition){const a=transition.t<.65?transition.t/.65:1-(transition.t-.65)/.85;ctx.fillStyle=`rgba(12,9,20,${clamp(a,0,1)})`;ctx.fillRect(0,0,W,H);}
}
function resize(){const r=canvas.getBoundingClientRect();width=r.width;height=r.height;const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);scale=Math.max(width/850,height/530);ctx.imageSmoothingEnabled=false;}
new ResizeObserver(resize).observe(canvas);
function draw(){const d=canvas.width/width,vw=width/scale,vh=height/scale,focus=phase==='title'?{x:300,y:800}:player;camX+=(clamp(focus.x-vw/2,0,Math.max(0,W-vw))-camX)*.12;camY+=(clamp(focus.y-vh*.55,0,Math.max(0,H-vh))-camY)*.12;ctx.setTransform(d*scale,0,0,d*scale,-Math.round(camX)*d*scale,-Math.round(camY)*d*scale);ctx.imageSmoothingEnabled=false;drawWorld();if(flash>0){ctx.fillStyle='#ff516633';ctx.fillRect(camX,camY,vw,vh);}}
function frame(now){const dt=last?Math.min(.04,(now-last)/1000):0;last=now;update(dt);draw();requestAnimationFrame(frame);}
$('equip-guide').onclick=toggleGuide;$('journal-open').onclick=openJournal;$('journal-close').onclick=()=>{$('journal').close();canvas.focus();};
$('sound').onclick=()=>{sound=!sound;updateSound();if(!sound&&audio)audio.suspend();else{ensureAudio();musicNext=0;ambient();}};
$('volume').oninput=e=>{musicVolume=Number(e.target.value)/100;if(master)master.gain.setTargetAtTime(musicVolume,audio.currentTime,.15);};

function drawDiscoverables(draws){
 for(const m of bossMonuments.filter(m=>m.scene===scene))draws.push({y:m.y,draw:()=>drawBossMonument(m)});
 if(scene==='sanctuary')draws.push({y:finalKey.y,draw:drawKeyAltar});
 if(scene==='desert')draws.push({y:nameStone.y,draw:()=>{const x=nameStone.x,y=nameStone.y;shadow(x,y,27);rect(x-27,y-7,54,12,'#554a45');rect(x-22,y-51,44,44,'#aa9475');rect(x-18,y-56,36,6,'#d0b591');rect(x-19,y-47,3,35,'#c5ab84');ctx.fillStyle='#463b3b';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('IKIRU',x,y-29);rect(x-5,y-20,10,2,journal.has('nameStone')?'#ddc29b':'#665449');rect(x+2,y-18,3,6,'#665449');}});
 for(const c of hiddenLetters.filter(c=>c.scene===scene))draws.push({y:c.y,draw:()=>{const x=c.x,y=c.y;shadow(x,y,16);if(c.kind==='roots'){rect(x-18,y-14,36,15,'#444832');rect(x-12,y-27,23,17,'#79724b');for(let i=0;i<3;i++){rect(x-23+i*18,y-5,4,17,'#91815d');rect(x-21+i*18,y+8,12,3,'#91815d');}rect(x-8,y-25,12,6,'#4e5435');}else if(c.kind==='chain'){pillar(x,y,48);for(let i=0;i<5;i++){rect(x-15+i*6,y-35+i*3,7,9,'#dad1b6');rect(x-13+i*6,y-33+i*3,3,5,'#534d5a');}}else if(c.kind==='brazier'){rect(x-17,y-13,34,9,'#302c39');rect(x-12,y-4,5,12,'#82717c');rect(x+7,y-4,5,12,'#82717c');rect(x-10,y-17,20,5,'#b6654d');}else{rect(x-13,y-22,26,22,'#86788b');rect(x-9,y-29,18,8,'#c4b097');rect(x-3,y-18,6,10,'#292735');rect(x+8,y-8,11,6,'#a89582');}
 if(!journal.has(c.key)&&dist(player,c)<150&&(reduced||Math.sin(time*3)>0)){rect(x+6,y-17,3,3,'#f9e5b3');rect(x+4,y-15,7,2,'#f9e5b3');}if(journal.has(c.key)){rect(x-5,y-3,10,3,'#ad97bd');}
 }});
 for(const p of traps.filter(t=>t.scene===scene)){const cycle=(time+p.offset)%4,color=cycle>3.2?'#d27e6a':cycle>2.3?'#c4a164':'#6c5a68';rect(p.x-20,p.y-18,40,36,'#403844');for(let i=0;i<3;i++){rect(p.x-14+i*12,p.y-12,4,24,color);}if(cycle>3.2){rect(p.x-16,p.y-28,4,20,'#e6aa85');rect(p.x+10,p.y-31,4,24,'#e6aa85');}}
 if(scene==='ruins'){rect(backRuins.x-24,backRuins.y-8,48,18,'#b79b84');rect(backRuins.x-18,backRuins.y-3,36,4,'#51434d');}
 if(scene==='maze')draws.push({y:backMaze.y,draw:()=>drawPortal(backMaze,true,true)});
 for(const p of [{scene:'desert',x:710,y:590},{scene:'ruins',x:530,y:580},{scene:'ruins',x:980,y:330},{scene:'sanctuary',x:550,y:380},{scene:'sanctuary',x:730,y:380}].filter(p=>p.scene===scene))draws.push({y:p.y,draw:()=>{rect(p.x-4,p.y-30,8,30,'#3d3546');rect(p.x-9,p.y-34,18,6,'#857285');const flick=reduced?0:Math.floor(Math.sin(time*8+p.x)*2);rect(p.x-6,p.y-45-flick,12,12+flick,scene==='sanctuary'?'#9b7dc7':'#bc6d4c');rect(p.x-3,p.y-42-flick,6,8,scene==='sanctuary'?'#e2c9ff':'#e8c18b');}});
}
function drawSignature(kind,color){const c=$('letter-seal'),g=c.getContext('2d');g.clearRect(0,0,64,64);g.imageSmoothingEnabled=false;
 const maps={claw:['..x...x...x..','..x...x...x..','.xx..xx..xx..','.xx..xx..xx..','..x...x...x..','.............','...xxxxxxx...','..xxxxxxxxx..','..xxxxxxxxx..','...xxxxxxx...','....xxxxx....'],card:['..xxxxxxxx..','..x......x..','..x..xx..x..','..x.xxxx.x..','..x.xxxx.x..','..x..xx..x..','..x..xx..x..','..x......x..','..xxxxxxxx..'],chain:['...xxxx......','..xx..xx.....','..xx..xx.....','...xxxx......','.....xx......','....xxxx.....','...xx..xx....','...xx..xx....','....xxxx.....','......xx.....','.....xxxx....'],mask:['..x......x...','..xx....xx...','..xxx..xxx...','...xxxxxxx...','...xxxxxx....','....x.xxx....','....xxxxx....','.....xxx.....','.....xxx.....'],flame:['......x......','.....xx......','....xxx......','.....xxx.....','......xx.....','.....xxx.....','...xxxxxx....','..xxxxxxxx...','...xxxxxx....','....xxxx.....','.....xx......'],sun:['......x......','..x...x...x..','...x.xxx.x...','....xxxxx....','xx.xxxxxxx.xx','....xxxxx....','...x.xxx.x...','..x...x...x..','......x......']};
 const rows=maps[kind]||maps.flame,sz=3,ox=Math.floor((64-rows[0].length*sz)/2),oy=Math.floor((64-rows.length*sz)/2);g.fillStyle=color;for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++)if(rows[y][x]==='x')g.fillRect(ox+x*sz,oy+y*sz,sz,sz);
}
$('letter-close').onclick=closeLetter;$('dash').onclick=()=>{dash();canvas.focus();};
$('letter').addEventListener('close',()=>{keys.clear();held.clear();invincible=Math.max(invincible,.7);canvas.focus();});


function drawLivingGround(){
 for(const f of footprints)if(f.scene===scene){ctx.globalAlpha=Math.max(0,f.t/6)*.3;rect(f.x-5,f.y-2,3,5,'#29222d');rect(f.x+3,f.y+1,3,5,'#29222d');}ctx.globalAlpha=1;
 const desert=scene==='desert';
 if(desert||scene==='ruins'){
  // A cracked trail, small moving tufts and wind-blown scraps make the ruins inhabited by time.
  for(let i=0;i<45;i++){const x=100+(i*173)%1460,y=170+(i*251)%850;if(blocked(x,y))continue;const bend=reduced?0:Math.round(Math.sin(time*2+i)*2);rect(x,y,2,10,'#776d50');rect(x-4+bend,y+3,2,7,'#9b8f62');rect(x+4+bend,y,2,9,'#827c55');}
  for(let i=0;i<9;i++){const x=100+(i*211+(reduced?0:time*12))%1450,y=180+(i*173)%800;if(blocked(x,y))continue;rect(x,y,6,2,desert?'#c7b08a':'#a69ba9');rect(x+4,y-2,3,2,desert?'#9e8767':'#766780');}
  // Small beetles flee nearby footsteps, remaining cosmetic and outside collision.
  for(let i=0;i<7;i++){const x=160+(i*197)%1300+(reduced?0:Math.sin(time*.6+i)*16),y=240+(i*137)%730;if(blocked(x,y))continue;const flee=Math.hypot(x-player.x,y-player.y)<95?12:0;rect(x+flee,y,5,3,'#383039');rect(x+flee-2,y+1,2,1,'#a39672');}
 }else if(scene==='sanctuary'){
  for(let i=0;i<18;i++){const x=370+(i*43)%520+(reduced?0:Math.sin(time+i)*5),y=180+(i*83)%520+(reduced?0:Math.sin(time*.7+i)*9);const a=.3+.4*Math.sin(time+i)**2;ctx.globalAlpha=a;rect(x,y,2,2,'#e5cfff');}ctx.globalAlpha=1;
 }
}
function openPause(){if(['title','end'].includes(phase)||$('letter').open||$('settings').open||$('journal').open||$('confirm-restart').open)return;keys.clear();held.clear();$('pause-menu').showModal();$('resume').focus();}
function closePause(){$('pause-menu').close();keys.clear();held.clear();canvas.focus();}
$('pause-open').onclick=openPause;$('resume').onclick=closePause;$('pause-options').onclick=openSettings;
$('settings-close').onclick=()=>{$('settings').close();($('pause-menu').open?$('pause-options'):$('settings-open')).focus();};
$('pause-menu').addEventListener('cancel',()=>{keys.clear();held.clear();canvas.focus();});


// Original retro-adventure sound design: short noise transients, bell harmonics and flute tones.
function fluteTone(f,t,d,v){tone(f,t,d,v,'sine');tone(f*2,t+.015,d*.8,v*.15,'sine');tone(f*3,t+.02,d*.65,v*.035,'sine');}
function noiseBurst(start,length,volume,frequency){if(!audio)return;const b=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate),data=b.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain();source.buffer=b;filter.type='bandpass';filter.frequency.setValueAtTime(frequency,start);filter.frequency.exponentialRampToValueAtTime(Math.max(150,frequency*.35),start+length);filter.Q.value=.7;g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(volume,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+length);source.connect(filter);filter.connect(g);g.connect(fxBus);source.start(start);source.stop(start+length+.02);source.onended=()=>{source.disconnect();filter.disconnect();g.disconnect();};}
function glideSound(from,to,t,d,vol,type='triangle'){const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(fxBus);o.start(t);o.stop(t+d+.025);o.onended=()=>{o.disconnect();g.disconnect();};}
function playSwordSwing(){if(!sound)return;ensureAudio();if(!audio)return;const t=audio.currentTime;noiseBurst(t,.16,.16,2300);glideSound(720,150,t,.15,.07);}
function playSwordImpact(){if(!sound)return;ensureAudio();if(!audio)return;const t=audio.currentTime;noiseBurst(t,.06,.12,3400);tone(1320,t,.13,.085,'triangle',fxBus);tone(1910,t,.10,.045,'sine',fxBus);}
function playTransformation(toSword){if(!sound)return;ensureAudio();if(!audio)return;const t=audio.currentTime,notes=toSword?[440,554.37,659.25,880]:[880,659.25,554.37,440];notes.forEach((n,i)=>{tone(n,t+i*.09,.24,.09,'sine',fxBus);tone(n*2,t+i*.09,.18,.025,'sine',fxBus);});noiseBurst(t,.25,.045,1400);glideSound(toSword?220:880,toSword?880:220,t,.38,.035,'sine');}
function swordSkill(){if(!freed||!active()||paused())return;if(!equipped){toast('Equipa a Guide con Q para liberar el Corte lunar.');return;}if(skillCooldown>0){toast('Guide está recuperando su luz.',1.5);return;}const [fx,fy]=facing();waves.push({x:player.x+fx*18,y:player.y+fy*18,vx:fx*280,vy:fy*280,t:.9,hit:new Set()});skillCooldown=6;attackClock=.28;attackCooldown=.35;hits=new Set();transformPulse=.35;if(sound){ensureAudio();if(audio){const t=audio.currentTime;glideSound(330,990,t,.25,.09,'sine');noiseBurst(t,.25,.15,1900);tone(660,t+.08,.3,.06,'triangle',fxBus);}}}
function updateWaves(dt){for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.t-=dt;const nx=w.x+w.vx*dt,ny=w.y+w.vy*dt;if(w.t<=0||blocked(nx,ny)){waves.splice(i,1);continue;}w.x=nx;w.y=ny;for(const e of alive())if(!w.hit.has(e)&&Math.hypot(e.x-w.x,e.y-w.y)<28&&lineClear(w,e)){w.hit.add(e);damageEnemy(e,2);}for(let j=projectiles.length-1;j>=0;j--)if(Math.hypot(projectiles[j].x-w.x,projectiles[j].y-w.y)<30)projectiles.splice(j,1);}}
function drawWaves(){for(const w of waves){const vertical=w.vy!==0;for(let i=-4;i<=4;i++){const bend=Math.round((16-i*i)/4),x=w.x+(vertical?i*4:bend*Math.sign(w.vx)),y=w.y-16+(vertical?bend*Math.sign(w.vy):i*4);rect(Math.round(x/2)*2,Math.round(y/2)*2,4,4,Math.abs(i)<3?'#ece1ff':'#ac87dd');rect(Math.round((x-w.vx*.014)/2)*2,Math.round((y-w.vy*.014)/2)*2,3,3,'#8063ae');}}}
$('skill').onclick=()=>{swordSkill();canvas.focus();};
$('sprint').onpointerdown=e=>{e.preventDefault();held.add('sprint');$('sprint').setPointerCapture(e.pointerId);};for(const evt of ['pointerup','pointercancel','lostpointercapture'])$('sprint').addEventListener(evt,()=>held.delete('sprint'));


function helpStage(){if(scene==='sanctuary')return hasFinalKey?'keyFound':'key';if(scene==='maze')return runes.size<2?'runes'+runes.size:'stairs';if(scene==='ruins')return !journal.has('statue')?'statue':!journal.has('seal')?'seal':'maze';return !journal.has('card')?(enemyDrop?'dropped':'combat'):'passage';}
const helpLines={"combat": "Estoy contigo. Q: equiparme. Clic izquierdo: atacar. Espacio: esquivar. Derrota al guardián de la carta.", "dropped": "Recoge la carta del guardián con E. Ya estamos un paso más cerca.", "passage": "Ve al arco de arriba a la derecha. Pulsa E para entrar en las ruinas. Con Q puedo mostrarte el camino.", "statue": "Busca la estatua del disco violeta, en el centro de las ruinas. Pulsa E para desbloquear el cofre.", "seal": "El cofre está a la derecha. Ábrelo con E: dentro está el sello para activar el portal.", "maze": "Ya tienes el sello. Ve al portal, abajo a la derecha, y pulsa E para entrar al laberinto.", "runes0": "Las escaleras están cerradas. Acciona las palancas de la hoja y la cadena con E. Libérame con Q y sigue mis luces.", "runes1": "Falta una palanca. Sigue mis luces; lo que encontraste no se pierde si caes.", "stairs": "Las dos palancas están activas; las escaleras se han abierto. Sigue mis luces hasta la escalera y pulsa E para bajar.", "key": "Busca la llave en el pedestal junto al cristal de la derecha. Recógela con E.", "keyFound": "Ya tienes la llave. Vuelve al cofre de arriba y ábrelo con E. Estoy contigo."};
function guideHelp(stage=helpStage()){if(!freed||!active()||paused())return;helpReturn=phase;helpSeen.add(stage);dialogue.help=[helpLines[stage]||helpLines.combat];speak('help');}
function updateGuideHelp(dt){if(!freed||!active()||paused()||transition)return;helpElapsed+=dt;const stage=helpStage();const danger=alive().some(e=>dist(player,e)<250&&lineClear(player,e));if(!helpSeen.has(stage)&&!danger&&attackClock<=0&&helpElapsed>2){helpElapsed=0;helpSeen.add(stage);toast('Guide · '+helpLines[stage],7);}}
function drawBossMonument(m){const x=m.x,y=m.y;shadow(x,y,36);rect(x-31,y-8,62,14,'#403b48');rect(x-26,y-16,52,9,'#9d8e86');
 const stone={a:'#87857e',b:'#aaa69a',c:'#ccc6b6',d:'#4b4c4a'};const palettes={jester:stone,sloth:stone,bound:stone,throne:stone};
 const art={jester:['...bb....dd....','..bbbb..dddd...','.bb..baad..dd..','c....aaaa...c..','....aaaaaa.....','....acacca.....','.....aaaa......','....dabbbd.....','...ddabbbdd....','..dd.abbb.dd...','.....abbb......','.....a.aa......','....dd.ddd.....'],sloth:['.....bbbb......','...bbbbbbbb....','..bbbaaaabbb...','.bbbaccccabbb..','..bacdcdcab....','...aacccaaa....','..aaaaccaaaa...','.aaaaaaa aaaa..'.replace(' ',''),'..ccaaaaaacc...','..cc.aaa.ccc...','..cc.aaa.ccc...','....aa.aaa.....','...ccc.cccc....'],bound:['....a....a.....','...aaa..aaa....','..aaaaaaaaaa...','...aaaaaaaa....','....aaaaaa.....','...dddddddd....','..ddaadd aadd..'.replace(' ',''),'.ccdaadd aaddcc.'.replace(' ',''),'cc.daa..aad.cc.','cc.dddddddd.cc.','....dd.dddd....','...ddd.ddddd...','..bbbb.bbbbb...'],throne:['..d........d...','..d..a..a..d...','..d.aa.aa..d...','..d.aaaaa..d...','..d.aacaa..d...','..d.aa ca..d...'.replace(' ',''),'..d..aca...d...','.dddddddddddd..','.daddddddddad..','..a.ddbbdd.a...','....bbbbbb.....','....bb.bbb.....','...ddd.dddd....']};
 const rows=art[m.kind],p=palettes[m.kind],size=4;for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){const c=p[rows[yy][xx]];if(c)rect(x+(xx-7)*size,y-68+yy*size,size,size,c);}
 rect(x-28,y-17,56,3,'#c2bbaa');rect(x-24,y-5,48,3,'#68685f');rect(x-7,y-55,2,10,'#535650');rect(x-5,y-46,6,2,'#535650');rect(x+12,y-30,7,2,'#606754');rect(x-20,y-12,8,3,'#70745d');ctx.fillStyle='#d0c8b6';ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillText(m.name,x,y+21);if(journal.has(m.key)){rect(x-3,y+26,6,2,'#b8b09b');}else if(dist(player,m)<100){rect(x-2,y-82,4,4,'#d0c8b6');}
}
function drawKeyAltar(){const x=finalKey.x,y=finalKey.y;shadow(x,y,22);rect(x-22,y-7,44,12,'#534360');rect(x-17,y-28,34,21,'#8e789e');rect(x-22,y-33,44,7,'#c6b1d1');if(!hasFinalKey){const bob=reduced?0:Math.round(Math.sin(time*3)*2);rect(x-7,y-54+bob,14,12,'#f0d9a3');rect(x-3,y-51+bob,6,5,'#5b486b');rect(x-2,y-43+bob,4,15,'#f0d9a3');rect(x+2,y-34+bob,6,3,'#f0d9a3');rect(x+2,y-40+bob,5,3,'#f0d9a3');}}
$('guide-help').onclick=()=>guideHelp();

reset();updateSound();resize();requestAnimationFrame(frame);
if(window.__REIKIRU_TEST__)window.__game={get state(){return {phase,scene,freed,equipped,enemyDrop,transition,code,dashCooldown,lastMusicMood,stamina,skillCooldown,hasFinalKey,stairOpen};},player,guide,enemies,maze,mazeClues,stairs,statue,sealedChest,boundChest,exitDesert,mazeGate,chest,journal,keys,clueData,bossMonuments,finalKey,guideHelp,helpSeen,nameStone,waves,swordSkill,playSwordSwing,playTransformation,sprites,dialogue,openPause,closePause,discoveryCue,hiddenLetters,runes,projectiles,traps,showLetter,closeLetter,activateRune,dash,blocked,lineClear,move,interact,attack,damageEnemy,update,draw,reset,start,toggleGuide,updateRoute,getRoute:()=>route,nearby,collect,travel};
})();

