'use strict';

const track = document.querySelector('audio');
const play = document.querySelector('button');
const screenCanvas = document.querySelector('canvas');
const ctx = screenCanvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const yellow = '#f4fa41', pink = '#ff468c', mint = '#46ffe3', paper = '#fff8ed', ink = '#150e20';
const brush = 'edoregular, sans-serif', heavy = 'Impact, "Arial Black", sans-serif';
const mono = '"Courier New", monospace', serif = 'Georgia, serif';
const tau = Math.PI * 2;
const clamp = x => Math.min(1, Math.max(0, x));
const hit = age => age < 0 ? 0 : Math.exp(-5 * age);
let width, height, unit, beat, kick, motion;

function resize() {
  const ratio = Math.min(devicePixelRatio, 2, 2400 / Math.max(innerWidth, innerHeight));
  screenCanvas.width = Math.round(innerWidth * ratio);
  screenCanvas.height = Math.round(innerHeight * ratio);
  unit = Math.min(screenCanvas.width, screenCanvas.height) / 1000;
  width = screenCanvas.width / unit;
  height = screenCanvas.height / unit;
}

function group(x, y, rotation, scale, draw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

function box(x, y, w, h, color, r = 0) {
  ctx.fillStyle = color;
  if (!r) return ctx.fillRect(x, y, w, h);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function ring(r, color, weight) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, tau);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

// Centre the visible ink, including the irregular ascenders in Edo.
function type(word, y, size, color, face = heavy, max = width * .86, outline = 0) {
  ctx.font = (face === serif ? 'italic bold ' : face === mono ? 'bold ' : '') + size + 'px ' + face;
  ctx.textAlign = 'center';
  const m = ctx.measureText(word);
  const baseline = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  if (outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = outline;
    ctx.strokeText(word, 0, baseline, max);
  } else {
    ctx.fillStyle = color;
    ctx.fillText(word, 0, baseline, max);
  }
}

function burst(points, inner, outer, color) {
  ctx.beginPath();
  for (let i = 0; i < 2 * points; i++) {
    const a = i * Math.PI / points, r = i % 2 ? inner : outer;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function backdrop(accent) {
  box(-width/2, -height/2, width, height, ink);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 740);
  glow.addColorStop(0, accent + '38');
  glow.addColorStop(1, accent + '00');
  box(-740, -740, 1480, 1480, glow);
  for (let x = 0; x < width/2; x += 34) {
    for (let y = -height/2; y < height/2; y += 34) {
      box(x, y, 2, 2, '#ffffff30');
      box(-x, y, 2, 2, '#ffffff30');
    }
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    group(s*(width/2-54), t*(height/2-54), 0, 1, () => {
      box(-16,-1,32,2,accent);
      box(-1,-16,2,32,accent);
    });
  }
}

function dial(radius, color, phase) {
  group(0,0,phase*motion,1, () => {
    ring(radius, color + '66', 2);
    for (let i = 0; i < 60; i++) {
      ctx.rotate(tau/60);
      box(-2, radius+8, 4, i%5 ? 10 : 34, i%5 ? color+'77' : color);
    }
  });
}

function sticker(symbol, x, y, age, color) {
  group(x,y,-.14 + motion*.1*Math.sin(beat*2),1 + motion*.23*hit(age), () => {
    burst(16,132,163,ink);
    burst(16,124,152,color);
    type(symbol,0,163,paper,'sans-serif',210);
  });
}

function logo(age, index, word = 'WERK') {
  const color = index%2 ? pink : yellow;
  const other = index%2 ? yellow : pink;
  const size = Math.min(width*.37, 545);
  const punch = hit(age)*motion;
  dial(355 + 24*kick, mint, beat*.08);
  group(0,0,(index%2 ? .055 : -.065)*motion,.93+.1*punch, () => {
    for (const side of [-1,1]) {
      type(word,side*size*.64,size*.66,other+'88',brush,width*.74,3);
      group(side*width*.39,-side*324,beat*.25*motion,1,()=>burst(4,18,79,other));
    }
    group(10+18*punch,14,0,1,()=>type(word,0,size,ink,brush));
    group(-7-20*punch,7,0,1,()=>type(word,0,size,other,brush));
    type(word,0,size,color,brush);
  });
}

const verses = [
  ['WHITE','SHIRT','👔',paper], ['BLACK','SHOES','👞',pink],
  ['HOT','CUP','☕',yellow], ['BAD','NEWS','📰',pink],
  ['GREEN','LIGHT','🚦',mint], ['GLASS','DOOR','🚪',paper],
  ['GOING','UP','⬆️',yellow], ['TO THE','FOURTH','🏢',mint,'FLOOR'],
  ['BLUE','SKY','☁️','#62caff'], ['WHITE','WALLS','🧱',paper],
  ['TWO','SUGARS','🧊',mint], ['THREE','CALLS','📞',yellow],
  ['RED','LIGHT','🚦','#ff505c'], ['FRONT','DOOR','🚪',mint],
  ["KICK ’EM",'OFF','👟',pink], ['ON THE','KITCHEN','🍳',yellow,'FLOOR']
];

function verse(local, second) {
  // The final two lines enter a beat early.
  const i = Math.min(7, Math.floor((local + (local >= 23 ? 1 : 0))/4));
  const a = local - i*4 + (i>=6 ? 1 : 0);
  const [first, next, icon, color, floor] = verses[i+(second ? 8 : 0)];
  const side = i%2 ? -1 : 1;
  const lower = a >= 2 && floor ? floor : next;
  const accent = color === pink ? yellow : pink;
  const size = Math.min(width*.25,342);
  group(0,0,-.045*side,1, () => {
    for(let j = -4; j <= 4; j++) {
      box(-width, j*112, width*2, 2, color+'33');
    }
    if (a >= 1) {
      if (second) for(let j=1; j<=3 && a>=1+j*.5; j++) {
        type(lower,120+j*82,size,accent+'77',heavy,width*.82,3);
      }
      box(-width, -8, width*2, size*.85, color);
      type(lower,size*.4,size,ink,heavy,width*.82);
    }
    group(-side*width*.13,-size*.48,0,1, () => {
      type(a>=2 && floor ? next : first,0,size*.85,paper,i%2 ? serif : brush,width*.49);
    });
    sticker(icon,side*width*.30,-size*.65,a,color);
  });
  if(a>=3 && i>=4) {
    for(const s of [-1,1]) group(s*width*.4,335,0,.7+kick,()=>burst(8,14,68,accent));
  }
}

function clockFace(local) {
  const n = Math.floor(local), tick = n%4 < 2;
  const color = tick ? yellow : mint;
  dial(390,color,0);
  group(0,0,n*tau/8,1,()=>box(-8,-372,16,395,pink));
  box(-405,-104,810,208,ink);
  type(tick ? 'TICK' : 'CLICK',0,255+25*kick,color,mono,786);
  sticker(tick ? '⏱️' : '🖱️',n%2 ? 196 : -196,231,local%1,pink);
}

function little(local) {
  const i = Math.min(3, Math.floor(local/4)), a = local-i*4;
  const back = i===3, color = i%2 ? pink : yellow;
  const side = i%2 ? 1 : -1;
  if(back && a<1) {
    for(const s of [-1,1]) group(s*270,0,0,1,()=>burst(8,32,87+kick*60,mint));
    return;
  }
  const parts = back ? ['AND'] : ['A','A little','A little bit','A little bit of'];
  const phrase = parts[Math.min(parts.length-1, Math.floor(a*2))];
  group(0,0,.065*side,1, () => {
    type(phrase,-172,132,paper,serif);
    if(a>=2.25) {
      group(0,91,0,.96+motion*.09*hit(a-2.25),()=>{
        type(back ? 'BACK' : i%2 ? 'THAT' : 'THIS',0,414,color,brush);
      });
      sticker(back ? '↩️' : i%2 ? '👉' : '👈',side*width*.30,-372,a-2.25,mint);
    }
  });
}

// Brass and string hits answer the vocal in the breaks.
function robot(local) {
  const accent = beat < 120 ? yellow : mint;
  const phase = local%4;
  const stab = motion*hit(phase < 1.5 ? phase-.5 : phase < 2.5 ? phase-1.5 : phase-2.5);
  if(beat>=229 && beat<260) {
    // Perspective tunnel opens behind the last two instrumental breaks.
    for(let j=0;j<7;j++) {
      const depth = (j + (motion*local/2)%1)/7;
      group(0,0,depth*1.4,1,()=>{
        const r = 280 + depth*depth*width;
        ctx.strokeStyle = j%2 ? mint : pink;
        ctx.lineWidth = 2+depth*7;
        ctx.strokeRect(-r,-r,2*r,2*r);
      });
    }
  } else dial(405, pink, -beat*.1);
  for(let i=0;i<16;i++) {
    group(0,0,tau*i/16,1,()=>{
      box(-6,475,12,95+255*stab+(i%3)*30, i%2 ? pink : accent);
    });
  }
  group(0,32+kick*22,Math.sin(local*Math.PI/2)*.14*motion,1+.08*stab,()=>{
    box(-8,-340,16,180,paper);
    group(0,-335,beat*motion,1,()=>burst(8,27,68,pink));
    for(const side of [-1,1]) {
      box(side*305-45,-86,90,172,pink,36);
      box(side*305-25,-60,50,120,ink,21);
    }
    box(-288,-205,576,430,accent,94);
    box(-268,-185,536,390,ink,77);
    box(-231,-143,462,184,'#372140',60);
    for (const s of [-1,1]) {
      group(s*115,-52,0,1,()=>{
        if (phase>=3) box(-57,-9,114,18,accent);
        else {
          ring(48+kick*10,accent,14);
          box(-14+18*Math.sin(beat*1.57)*motion,-14,28,28,paper,14);
        }
      });
    }
    for(let i=-8;i<=8;i++) {
      const h=22+motion*54*Math.abs(Math.sin(i*.7+beat*4))+kick*31;
      box(i*23-7,120-h/2,14,h,pink,7);
    }
  });
}

function commands(local) {
  const n = Math.floor(local/4), phase = local%4;
  const pair = [['ON','OFF'],['IN','OUT'],['SIT','STAND'],['TURN','ROUND']][n%4];
  const state = Math.min(3,Math.floor(phase));
  const echo = state>=2 && (n===4 || n===5);
  const second = echo ? state%2 : Math.min(1,state);
  const color = second ? pink : mint;
  const word = pair[second];
  const pulse = motion*hit(phase%1);
  if(n%4===0) {
    box(-184,-350,368,162,color,81);
    box(second ? -169 : 37,-335,132,132,ink,66);
  }
  if(n%4===1) {
    for(const s of [-1,1]) {
      group(s*(300+75*pulse),-270,s>0 ? Math.PI : 0,1,()=>{
        type(word==='IN' ? '→' : '←',0,220,color,'sans-serif');
      });
    }
  }
  if(n%4===2) {
    for(let i=-4;i<=4;i++) {
      const h=word==='SIT' ? 65 : 190;
      box(i*65-22,-170-h,44,h,color,20);
    }
  }
  if(n%4===3) dial(387,color,local*1.5);
  group(0,n%4===3 ? 0 : 66,n%4===3 ? -.4*pulse : 0,1-.09*pulse,()=>{
    type(word,0,417,color,echo ? serif : heavy);
    if(echo) type(pair.join('  '),270,92,paper,mono);
  });
}

const intro = [.5,1.5,3,4,5.5,7,8,9.5,11,12,13.5,14.5,15,18,20,22,24,26,28,30];
const outro = [260,261,262,265,266,269,270,273,274,275,276];

function scene() {
  if(beat<32) {
    const i = intro.findLastIndex(b=>b<=beat);
    if(i<0) {
      dial(340,mint,beat);
      return;
    }
    logo(beat-intro[i],i,i===10 ? 'TIME' : i===11 ? 'TO' : 'WERK');
    return;
  }
  // The second verse and refrain repeat exactly 96 beats later.
  if(beat<97 || (beat>=128 && beat<193)) {
    const b = beat>=128 ? beat-96 : beat;
    if(b<64) verse(b-32,beat>=128);
    else if(b<72) clockFace(b-64);
    else if(b>=77.75 && b<93) little(b-77.75);
    else logo(b%1,Math.floor(b));
    return;
  }
  if(beat<128) {
    if(beat<101 || (beat>=105 && beat<108) || (beat>=113 && beat<124)) robot(beat-97);
    else logo(beat%1,Math.floor(beat));
    return;
  }
  if(beat<224) return commands(beat-193);
  if(beat<260) {
    if((beat>=229 && beat<240) || (beat>=245 && beat<256)) robot(beat-229);
    else logo(beat%1,Math.floor(beat));
    return;
  }
  const i = outro.findLastIndex(b=>b<=beat);
  const age = beat-outro[i];
  if(age>=1 && i<7) robot(age-1);
  else logo(age,i);
}

// Read the prerecorded envelopes from the same clock as the lyrics. This also
// works when opening index.html directly, without decoding the track twice.
function pulse(events, now, decay) {
  const i = events.findLastIndex(([time]) => time <= now);
  if (i < 0) return {age: Infinity, power: 0, level: 0};
  const [time, velocity] = events[i];
  const age = now - time, power = velocity / 100;
  return {age, power, level: power*Math.exp(-age/decay)};
}

// Fixed seeds keep the jitter in place on pause, resize and replay.
function noise(seed) {
  const x = Math.sin(seed*127.1+311.7)*43758.5453;
  return x-Math.floor(x);
}

function percussion(low, snap, high) {
  // Expanding bass waves and a pair of travelling banks of level bars.
  if (low.age < 420) {
    const progress = low.age/420;
    ctx.save();
    ctx.globalAlpha *= low.power*(1-progress)*.72;
    for (let i=0;i<3;i++) ring(245+progress*560+i*28,i ? mint : pink,10-i*4);
    ctx.restore();
  }
  const count = Math.floor(width/32);
  for (let i=-count;i<=count;i++) {
    const wave = Math.sin(i*.23+beat*2);
    const peak = Math.abs(Math.cos(i*.14-beat*.9));
    const length = 7+peak*(15+76*low.level)+high.level*noise(i)*112;
    for (const side of [-1,1]) {
      const y = side*(height/2-19);
      box(i*14,y,7,-side*length,wave>0 ? mint+'99' : pink+'bb');
      box(i*14,y-side*(length+7),7,side*4,yellow);
    }
  }

  // Treble sends little shards outwards, with a new trajectory for each hit.
  if (high.age < 260) {
    const p = high.age/260;
    const seed = Math.round((track.currentTime*1000-high.age)/5);
    for (let i=0;i<12+high.power*34;i++) {
      const angle = tau*noise(seed+i);
      const distance = 325 + noise(i+seed*3)*260 + p*330;
      const x = Math.cos(angle)*distance*width/1000;
      const y = Math.sin(angle)*distance*height/1000;
      group(x,y,angle+noise(seed-i)*.35,(1-p)*(.4+high.power),()=>{
        const color = [yellow,mint,pink,paper][i%4];
        if(i%6===0) burst(4,7,40,color);
        else box(0,-3,20+noise(i)*72,6,color);
      });
    }
  }
}

// Jagged clap accents stay at the margins so they can cut across the scene
// without masking the lyric in the centre.
function lightning(snap, seed) {
  if (snap.age>=235) return;
  const p = snap.age/235;
  for (const side of [-1,1]) {
    group(side*(width*.43+65*p), (noise(seed+side)-.5)*height*.45,
      side*(.2+noise(seed)*.24), (1-p*p)*(.52+snap.power*.65),()=>{
      ctx.scale(side,1);
      ctx.beginPath();
      ctx.moveTo(64,-185);
      ctx.lineTo(-88,18);
      ctx.lineTo(-15,5);
      ctx.lineTo(-65,184);
      ctx.lineTo(96,-55);
      ctx.lineTo(13,-37);
      ctx.closePath();
      ctx.lineWidth = 22;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.fillStyle = side>0 ? yellow : pink;
      ctx.fill();
      for(let i=0;i<5;i++) {
        ctx.rotate(tau/5);
        box(111,0,32+noise(seed+i)*74,9,paper);
      }
    });
  }
}

function remix(seconds) {
  const now = seconds*1000;
  const low = pulse(rhythm.bass,now,145);
  const high = pulse(rhythm.treble,now,85);
  const snap = pulse(rhythm.claps,now,92);
  const seed = Math.floor(seconds*24);
  const shake = (2.5+high.level*11+snap.level*18+kick*4)*clamp(277-beat);
  const dx = (2*noise(seed)-1)*shake;
  const dy = (2*noise(seed+35)-1)*shake;
  percussion(low,snap,high);
  group(dx,dy,dx*.0017,1+low.level*.056+kick*.012,scene);

  // Offset a few thin strips of the rendered frame on the sharpest hits.
  if(snap.level>.24 || high.level>.66) {
    ctx.save();
    ctx.resetTransform();
    ctx.globalAlpha *= .83;
    for(let i=0;i<3;i++) {
      const y = Math.floor(screenCanvas.height/2+(noise(seed+i*7)-.5)*580*unit);
      const h = Math.ceil((4+noise(seed-i)*15)*unit);
      const shift = (i%2 ? 1 : -1)*unit*(20+snap.level*82);
      ctx.drawImage(screenCanvas,0,y,screenCanvas.width,h,shift,y,screenCanvas.width,h);
    }
    ctx.restore();
  }
  lightning(snap,Math.floor(beat));
}

function render() {
  // First downbeat at 170 ms. Use the media clock so dropped frames never accumulate drift.
  const seconds = track.currentTime;
  beat = (seconds-.17)*136/60;
  motion = reduced.matches ? 0 : 1;
  kick = motion*hit(beat-Math.floor(beat));
  ctx.setTransform(unit,0,0,unit,screenCanvas.width/2,screenCanvas.height/2);
  ctx.clearRect(-width/2,-height/2,width,height);
  ctx.globalAlpha = clamp(seconds/.34)*clamp((124-seconds)/1.45);
  backdrop(Math.floor(beat/8)%2 ? pink : mint);
  if (motion) remix(seconds);
  else scene();
  ctx.globalAlpha = 1;
  if(track.paused && !track.ended) {
    box(-width/2,-height/2,width,height,'#150e20cc');
    type('▶',0,148,yellow,'sans-serif');
  }
}

let frame;
function animate() {
  render();
  if(!track.paused) frame = requestAnimationFrame(animate);
}

function finish() {
  cancelAnimationFrame(frame);
  track.pause();
  track.currentTime = 0;
  document.body.classList.remove('working');
  play.disabled = false;
  play.focus({preventScroll:true});
}

async function toggle() {
  if(!track.paused) return track.pause();
  document.querySelector('#status').textContent = '';
  try {
    if(track.error) track.load();
    await track.play();
  } catch(error) {
    if(error.name === 'AbortError') return;
    finish();
    document.querySelector('#status').textContent = 'Could not play WERK.opus in this browser.';
  }
}

track.addEventListener('playing',()=>{
  document.body.classList.add('working');
  play.disabled = true;
  screenCanvas.focus({preventScroll:true});
  screenCanvas.setAttribute('aria-label','Pause WERK');
  cancelAnimationFrame(frame);
  animate();
});
track.addEventListener('pause',()=>{
  cancelAnimationFrame(frame);
  screenCanvas.setAttribute('aria-label','Resume WERK');
  render();
});
track.addEventListener('ended',finish);
track.addEventListener('error',()=>{
  if(play.disabled) {
    finish();
    document.querySelector('#status').textContent = 'Playback interrupted. Press WERK to retry.';
  }
});
play.addEventListener('click',toggle);
screenCanvas.addEventListener('click',toggle);
document.addEventListener('keydown',event=>{
  if(event.repeat || !play.disabled) return;
  if(event.key==='Escape') finish();
  if(event.key===' ' || event.key==='Enter') {
    event.preventDefault();
    toggle();
  }
});
window.addEventListener('resize',()=>{
  resize();
  if(play.disabled) render();
});
resize();
