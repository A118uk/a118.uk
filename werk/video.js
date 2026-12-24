'use strict';

const track = document.querySelector('audio');
const play = document.querySelector('button');
const screenCanvas = document.querySelector('canvas');
const ctx = screenCanvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const yellow = '#f4fa41', pink = '#ff468c', mint = '#46ffe3', paper = '#fff8ed', ink = '#150e20';
const brush = 'edoregular, sans-serif';
const block = 'gobold-blocky-regular-webfont';
const digital = 'digital-7-italic';
const lyricFaces = [block, 'blocked-off', 'stamp', 'wrong-delivery'];
const fonts = [
  ...lyricFaces, digital, 'acidic', 'appendix', 'ballad-of-dwight-frye',
  'bleeding-cowboys', 'blockheads', 'doctor-glitch', 'freakshow', 'graphik-arts',
  'highvoltage-rough', 'hood-army-stencil', 'octin-spraypaint-a-rg', 'openbrush',
  'panic', 'plane-crash', 'roughage', 'sectar', 'sketch-block', 'timelessblocks',
  'top-secret', 'webrush', 'amanzinggrafiti'
];

// Load in parallel while the title is up. Never hold the audio for a font.
const ready = new Set();
for (const name of fonts) {
  const font = new FontFace(name, 'url("fonts/' + name + '.woff2") format("woff2")');
  font.load().then(() => {
    document.fonts.add(font);
    ready.add(name);
  }).catch(() => console.warn('Unavailable WERK font:', name));
}

// Draw without replacement. Cache the choice across frames and pause/resume.
const choices = new Map();
let deck = [];
function werkFace(cue) {
  if (choices.has(cue)) return choices.get(cue);
  if (!deck.length) {
    deck = [...ready];
    for (let i=deck.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    if (deck.length>1 && deck.at(-1)===lastFace) deck.unshift(deck.pop());
  }
  lastFace = deck.pop() || brush;
  choices.set(cue,lastFace);
  return lastFace;
}
let lastFace = brush;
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
function type(word, y, size, color, face = brush, max = width * .86, outline = 0) {
  const custom = face !== brush && face !== 'sans-serif';
  if (custom && !ready.has(face)) face = brush;
  if (face === 'plane-crash') word = word.toLowerCase();
  ctx.font = size + 'px ' + face;
  ctx.textAlign = 'center';
  const m = ctx.measureText(word);
  let baseline = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  if (custom) {
    // Distressed capitals often extend far outside their advance widths.
    const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const sy = size*.74 / Math.max(h,1);
    const sx = Math.min(sy*1.18,max/Math.max(w,1));
    ctx.save();
    ctx.translate(0,y);
    ctx.scale(sx,sy);
    ctx.translate((m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,0);
    baseline -= y;
    max = m.width+1;
    ctx.lineJoin = 'round';
  }
  if (outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = outline;
    ctx.strokeText(word, 0, baseline, max);
  } else {
    ctx.fillStyle = color;
    ctx.fillText(word, 0, baseline, max);
  }
  if (custom) ctx.restore();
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

function classicLogo(age, index, word = 'WERK') {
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

// Each WERK has its own pose. Use the absolute beat so the second refrain
// doesn't repeat the choreography of the first.
// Keep the many simultaneous outline echoes inexpensive.
const echoesFaces = [block, 'doctor-glitch', 'sectar', 'openbrush', 'wrong-delivery'];
const inks = [yellow,pink,mint,paper];
const poses = [
  // horizontal and vertical offset, rotation in degrees, relative size
  [0,0,-6,1], [-.17,-.19,14,.64], [.12,.16,-19,.79], [0,0,7,1.05],
  [.18,-.11,26,.62], [-.11,.15,-9,.88], [0,0,-31,.95], [0,-.20,4,.76],
  [-.14,0,-23,.76], [.12,.15,16,.8], [0,0,0,1.08], [0,0,34,.86]
];

function echoes(n, power, age) {
  const drift = motion*age;
  const direction = n%2 ? 1 : -1;
  if (beat<108 || (beat>=168 && beat<189)) {
    // Alternating rows slide like a printing press.
    group(0,0,direction*.13,1,()=>{
      for(let row=-3;row<=3;row++) {
        const x = (row%2 ? 1 : -1)*direction*(drift*210-90);
        group(x,row*207,0,1,()=>{
          type('WERK  WERK  WERK',0,224,inks[(n+row+4)%4]+'68',block,width*1.6,3);
        });
      }
    });
  } else if (beat<240) {
    // A tunnel of progressively rotated outlines.
    for(let i=0;i<5+Math.floor(power*4);i++) {
      const r = i+drift;
      group(0,0,direction*(r*.17+drift*.28),.38+r*.19,()=>{
        type('WERK',0,354,inks[(n+i)%4]+'8a',echoesFaces[n%echoesFaces.length],930,4);
      });
    }
  } else {
    // The last run piles up off-centre stamps around the lead word.
    const count = beat<256 ? 6 : beat<273 ? 10 : 15;
    for(let i=0;i<count;i++) {
      const seed = n*41+i;
      const angle = tau*(i/count+direction*drift*.065);
      const radius = .31+.18*noise(seed)+drift*.06;
      const x = Math.cos(angle)*width*radius, y = Math.sin(angle)*height*radius;
      group(x,y,(noise(seed+71)-.5)*2+direction*drift*.32,.5+noise(seed+17),()=>{
        type('WERK',0,144,inks[(n+i)%4]+(i%3 ? 'a8' : 'bc'),echoesFaces[(i+n)%echoesFaces.length],420,i%3 ? 3 : 0);
      });
    }
  }
}

function logo(age, index, word = 'WERK') {
  if(!motion || beat<1.5 || word!=='WERK' || (beat>=15 && beat<18)) {
    return classicLogo(age,index,word);
  }
  const n = beat<32 ? index : Math.floor(beat);
  const power = beat<32 ? .20+beat*.007 : beat<128 ? .53 : beat<224 ? .69 : beat<256 ? .84 : 1;
  const last = beat>=276;
  const punch = hit(age);
  const side = n%2 ? 1 : -1;
  const pose = poses[n%poses.length];
  const face = last ? brush : werkFace(n);
  const color = last ? yellow : inks[n%4];
  const shadow = last ? pink : inks[(n+1)%4];
  const split = !last && beat>=108 && n%4===2;
  const stamp = !last && n%4===1;
  const roll = (pose[2]+side*power*(punch*17-age*6))*Math.PI/180;
  const angle = last ? -.06-punch*.24 : roll*(.48+power);
  const x = last ? 0 : pose[0]*width*(.65+power*.35);
  const y = last ? 0 : pose[1]*height*(.65+power*.35);
  const size = last ? 1 : .48 + pose[3]*.5;

  if(beat<32) {
    dial(342+kick*56,mint,beat*.12);
    for(const s of [-1,1]) {
      group(-x*.7,s*height*.31-y*.4,-angle*.6,1,()=>{
        type('WERK',0,193,shadow+'99',face,width*.66,3);
      });
    }
  } else if(!last || age<.8) {
    ctx.save();
    if(last) ctx.globalAlpha *= clamp(1-age/.8);
    echoes(n,power,age);
    ctx.restore();
  }

  // Fit the rotated lead word into the available space in either orientation.
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  const span = split ? 550 : 400;
  const fit = Math.min((width*.87-2*Math.abs(x))/(1000*c+span*s),
    (height*.87-2*Math.abs(y))/(1000*s+span*c),1.86);
  const scale = fit*size*(.94+.10*punch);
  group(x,y,angle,scale,()=>{
    if(stamp) {
      box(-505,-177,1030,400,shadow);
      box(-520,-198,1030,400,color);
      type('WERK',0,393,ink,face,959);
    } else if(split) {
      for(let i=0;i<4;i++) {
        const sign = i%2 ? 1 : -1;
        const jitter = noise(n*4+i+Math.floor(age*12))-.5;
        group((i-1.5)*251,sign*(64+42*punch)+jitter*36,sign*.14+jitter*.24,1,()=>{
          type(word[i],0,351,ink,face,245,33);
          type(word[i],0,351,inks[(n+i)%4],face,245);
        });
      }
    } else {
      const depth = 2+Math.floor(power*6);
      for(let i=depth;i>0;i--) {
        group(side*i*(5+9*punch),i*7,0,1,()=>{
          type(word,0,440,i%2 ? shadow : ink,face,984);
        });
      }
      type(word,0,440,ink,face,984,18);
      type(word,0,440,color,face,984);
    }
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
  const label = lyricFaces[(i+(second ? 1 : 0))%lyricFaces.length];
  const lower = a >= 2 && floor ? floor : next;
  const accent = color === pink ? yellow : pink;
  const size = Math.min(width*.25,342);
  group(0,0,-.045*side,1, () => {
    for(let j = -4; j <= 4; j++) {
      box(-width, j*112, width*2, 2, color+'33');
    }
    if (a >= 1) {
      if (second) for(let j=1; j<=3 && a>=1+j*.5; j++) {
        type(lower,120+j*82,size,accent+'77',label,width*.82,3);
      }
      box(-width, -8, width*2, size*.85, color);
      type(lower,size*.4,size,ink,label,width*.82);
    }
    group(-side*width*.13,-size*.48,0,1, () => {
      type(a>=2 && floor ? next : first,0,size*.85,paper,i%2 ? block : brush,width*.49);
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
  type(tick ? 'TICK' : 'CLICK',0,255+25*kick,color,digital,786);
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
    type(phrase.toUpperCase(),-172,132,paper,'blocked-off');
    if(a>=2.25) {
      group(0,91,0,.96+motion*.09*hit(a-2.25),()=>{
        type(back ? 'BACK' : i%2 ? 'THAT' : 'THIS',0,414,color,brush);
      });
      sticker(back ? '↩️' : i%2 ? '👉' : '👈',side*width*.30,-372,a-2.25,mint);
    }
  });
}

// Brass and string hits answer the vocal in the breaks.
// The orchestral phrase starts half a beat after the cut. The fourth,
// lower accent brings the dancer back down before the next three punches.
function robot(local) {
  const finale = beat>=261;
  const energy = beat<105 ? 0 : beat<113 ? .23 : beat<229 ? .46 : beat<245 ? .67 : finale ? 1 : .87;
  const phase = local%4;
  const count = Math.floor(local-.5);
  const pose = (count+4)%4;
  const age = local-.5-count;
  const stab = count<0 ? 0 : motion*hit(age*.85);
  const accent = beat<120 ? yellow : mint;
  const bar = Math.floor((finale ? beat-263 : local)/4);
  const direction = bar%2 ? -1 : 1;
  const spin = motion && (finale || (beat>=245 && phase>=3));
  const turn = spin ? clamp(finale ? (local-.12)/1.65 : (phase-3)/.98) : 0;

  if(beat<105) {
    dial(396+38*stab,pink,-beat*.1);
  } else {
    danceFloor(local,energy,stab,accent);
  }
  for(let i=0;i<16;i++) {
    group(0,0,tau*i/16+motion*energy*local*.12,1,()=>{
      box(-6,475-94*stab,12,95+255*stab+(i%3)*30,i%2 ? pink : accent);
    });
  }

  if(beat<105) {
    group(direction*motion*55*Math.sin(local*3),32+kick*22-stab*45,
      motion*.18*Math.sin(local*3)+stab*(pose-1)*.14,1+.12*stab,
      ()=>robotHead(accent,pose,stab));
    return;
  }

  // In portrait the chorus line forms a diagonal above and below the lead.
  if(beat>=229) {
    const portrait = height>width;
    for(const side of [-1,1]) {
      const x = side*width*(portrait ? .26 : .34);
      const y = portrait ? side*height*.30 : 66;
      group(x,y,-side*stab*.14,portrait ? .34 : Math.min(.44,width/3550),()=>{
        dancer(local,side,energy,pose,stab,side===1 ? yellow : pink);
      });
    }
  }

  const jump = Math.sin(turn*Math.PI);
  // Reverse the second outro flip and double the last one.
  const turns = finale && bar===2 ? 2 : 1;
  const roll = turns*direction*tau*turn*turn*(3-2*turn);
  const travel = motion*energy*Math.sin(local*Math.PI/2);
  const scale = .84+.055*stab-.18*jump;
  group(travel*100,-jump*96,roll,scale,()=>{
    dancer(local,direction,energy,pose,stab,accent);
  });
}

function danceFloor(local,energy,stab,accent) {
  const horizon = 238;
  const bottom = height/2;
  const time = local*motion;
  for(const side of [-1,1]) {
    // Sweeping cones cross on the downbeat.
    const x = side*width*.37;
    const target = side*width*(.05+.28*Math.sin(time*1.57));
    const light = ctx.createLinearGradient(0,-bottom,0,horizon);
    const hue = side<0 ? pink : mint;
    light.addColorStop(0,hue+'ae');
    light.addColorStop(1,hue+'00');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(x,-bottom);
    ctx.lineTo(target-170-stab*180,horizon);
    ctx.lineTo(target+170+stab*180,horizon);
    ctx.fill();
  }
  ctx.save();
  ctx.strokeStyle = accent+'70';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for(let i=-14;i<=14;i++) {
    ctx.moveTo(i*width/28,horizon);
    ctx.lineTo(i*width/7,bottom);
  }
  ctx.stroke();
  for(let i=0;i<8;i++) {
    const depth = ((i+time*(.65+energy))%8/8)**2;
    box(-width/2,horizon+depth*(bottom-horizon),width,3+depth*4,pink+'88');
  }
  ctx.restore();
  if(beat>=245) {
    for(let j=0;j<6;j++) {
      const depth = (j+(time%1))/6;
      group(0,0,depth*1.4+time*.2,1,()=>{
        const r = 320+depth*depth*width;
        ctx.strokeStyle = j%2 ? mint+'88' : pink+'99';
        ctx.lineWidth = 2+depth*6;
        ctx.strokeRect(-r,-r,2*r,2*r);
      });
    }
  }
}

function strut(x,y,endX,endY,color,thickness) {
  const length = Math.hypot(endX-x,endY-y);
  group(x,y,Math.atan2(endY-y,endX-x),1,()=>{
    box(-12,-thickness/2-8,length+24,thickness+16,ink,16);
    box(-6,-thickness/2,length+12,thickness,color,12);
    box(length*.38,-thickness/2,9,thickness,ink);
    box(length*.55,-thickness/2,9,thickness,ink);
  });
}

function dancer(local,direction,energy,pose,stab,accent) {
  const time = local*motion;
  const sway = direction*Math.sin(time*Math.PI);
  const step = Math.abs(sway);
  const lift = pose===3 ? -1 : 1;
  const hipX = sway*(30+34*energy);
  const hipY = 164+kick*25-step*26-lift*stab*34;
  const lean = sway*(.1+.16*energy)+direction*(pose-1)*stab*.11;

  for(const side of [-1,1]) {
    const raised = Math.max(0,side*sway);
    const x = hipX+side*57;
    const footX = side*(128+raised*energy*98);
    const footY = 380-raised*(44+energy*90);
    // Bend outwards while the planted boot stays on the floor.
    const kneeX = (x+footX)/2+side*(40+raised*50);
    const kneeY = (hipY+footY)/2-25*raised;
    strut(x,hipY,kneeX,kneeY,paper,46);
    strut(kneeX,kneeY,footX,footY,accent,52);
    box(kneeX-34,kneeY-34,68,68,ink,32);
    box(kneeX-21,kneeY-21,42,42,pink,21);
    group(footX,footY,-side*raised*.55,1,()=>{
      box(side*18-72,-24,144,73,ink,25);
      box(side*18-65,-18,130,48,pink,18);
      box(side*18-64,32,128,9,paper);
    });
  }

  group(hipX,hipY,lean,1,()=>{
    for(const side of [-1,1]) {
      // Point left, point right, both hands up, then crouch.
      const up = pose===2 || (pose!==3 && side===(pose ? direction : -direction));
      const previous = (pose+3)%4;
      const wasUp = previous===2 || (previous!==3 && side===(previous ? direction : -direction));
      const reach = motion*(up ? .64+.36*stab : wasUp ? .64*stab : 0);
      const shoulder = side*102;
      const elbowX = side*(203+energy*32);
      const elbowY = -84+64*sway*side-reach*130;
      const handX = elbowX+side*(67+reach*33);
      const handY = elbowY+103-reach*265;
      strut(shoulder,-125,elbowX,elbowY,accent,47);
      strut(elbowX,elbowY,handX,handY,paper,43);
      box(elbowX-28,elbowY-28,56,56,pink,28);
      group(handX,handY,side*(reach*.8-.32),1+.22*stab,()=>{
        if(up && motion) {
          box(-12,-96,24,84,paper,12);
          if(stab>.08) group(0,-113,time*3,stab,()=>burst(6,16,62,yellow));
        }
        box(-48,-46,96,92,ink,27);
        box(-39,-37,78,74,pink,20);
        box(-26,-9,52,18,paper,9);
      });
    }
    box(-116,-174,232,207,ink,42);
    box(-104,-164,208,186,accent,32);
    box(-87,-140,174,122,ink,21);
    group(0,-76,time*.9,.64+.42*stab,()=>burst(8,34,69,pink));
    box(-15,-91,30,30,paper,15);
    group(0,-283+kick*16-stab*21,-lean*.56+sway*.11,.52+.045*stab,
      ()=>robotHead(accent,pose,stab));
  });
}

function robotHead(accent,pose,stab) {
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
      if (stab>.32 && pose!==3) burst(5,25,64+20*stab,yellow);
      else if (pose===3 && motion) box(-57,-9,114,18,accent);
      else {
        ring(48+kick*10,accent,14);
        box(-14+18*Math.sin(beat*1.57)*motion,-14,28,28,paper,14);
      }
    });
  }
  for(let i=-8;i<=8;i++) {
    const h=22+motion*54*Math.abs(Math.sin(i*.7+beat*4))+kick*31+stab*39;
    box(i*23-7,120-h/2,14,h,pink,7);
  }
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
    type(word,0,417,color,echo ? 'stamp' : block);
    if(echo) type(pair.join('  '),270,92,paper,digital);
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
  const build = clamp((beat-193)/80);
  const shake = (2.5+high.level*11+snap.level*18+kick*4)*(1+.58*build)*clamp(277-beat);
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
    if(!play.disabled) {
      choices.clear();
      deck = [];
      lastFace = brush;
    }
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
