const root = document.documentElement;
const toggle = document.querySelector('#theme');

const copyButton = document.querySelector('#copy-email');
const copyStatus = document.querySelector('#copy-status');
const email = document.querySelector('.email');
if (navigator.clipboard?.writeText) {
  let resetStatus;
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    clearTimeout(resetStatus);
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copyStatus.textContent = 'Email copied';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(email);
      copyStatus.textContent = 'Address selected. Use Copy to save it.';
    }
    resetStatus = setTimeout(() => { copyStatus.textContent = ''; }, 4000);
  });
}

function setTheme(theme) {
  root.dataset.theme = theme;
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
}

setTheme(root.dataset.theme);
toggle.hidden = false;
toggle.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try {
    localStorage.setItem('aditya-theme', root.dataset.theme);
  } catch { /* The switch still works for this visit. */ }
});

const motion = document.querySelector('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const globe = document.querySelector('#globe');
const network = document.querySelector('#network');
const art = document.querySelector('.art');
const word = document.querySelector('.typing span');
const transcript = document.querySelector('.transcript');
const roles = [word.textContent, 'Voice AI Developer', 'Computer Vision Engineer', 'Open Source Contributor'];
const lines = [transcript.textContent, '11:30 AM or 2 PM?', '11:30 works for me.', 'What name should I use?'];
let paused = false;
try { paused = localStorage.getItem('aditya-paused') === 'yes'; } catch {}
let globeVisible=true;
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{ globeVisible=entry.isIntersecting; }).observe(globe);
}
const pointer = { x:-1000, y:-1000 };
let width, height, diameter, frame, last = 0, elapsed = 0;
let introStart = null;
if (root.classList.contains('welcome') && root.dataset.theme==='dark') {
  art.classList.add('entering');
  introStart = performance.now() + 720;
  setTimeout(()=>art.classList.remove('entering'),2350);
}
let nodes = [];
const random = Math.random;
const dots = Array.from({length:210}, (_, i) => {
  const y = 1 - (i + .5) / 105;
  const radius = Math.sqrt(1 - y * y);
  return {y, radius, phase:i * 2.399963};
});

// Connect nearby points. Depth keeps the front and back of the sphere separate.
function connect(ctx, points, distance, sphere) {
  for (let i=0; i<points.length; i++) {
    const a=points[i];
    for (let j=i+1; j<points.length; j++) {
      const b=points[j];
      const dx=a.x-b.x, dy=a.y-b.y, dz=a.z-b.z;
      const d=dx*dx+dy*dy+dz*dz;
      if (d >= distance*distance) continue;
      ctx.globalAlpha=(1-d/(distance*distance)) * (sphere ? .72 : .38);
      ctx.strokeStyle=a.color;
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    ctx.globalAlpha=a.alpha;
    ctx.fillStyle=a.color;
    ctx.beginPath();
    ctx.arc(a.x,a.y,a.size,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha=1;
}

function draw(dt) {
  const bg = network.getContext('2d');
  bg.clearRect(0,0,width,height);
  for (const p of nodes) {
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    if (p.x<0 || p.x>width) p.vx*=-1;
    if (p.y<0 || p.y>height) p.vy*=-1;
    p.x=Math.max(0,Math.min(width,p.x));
    p.y=Math.max(0,Math.min(height,p.y));
  }
  const points = nodes.concat({...pointer, z:0, size:3, alpha:1, color:'#72f6ff'});
  connect(bg,points,Math.min(170,Math.max(115,width*.135)),false);
  if (!globeVisible && dt) return;
  const ctx=globe.getContext('2d');
  ctx.clearRect(0,0,diameter,diameter);
  // The opening orbit unfolds into the same sphere used for idle rotation.
  const progress=introStart == null ? 1 : Math.max(0,Math.min(1,(performance.now()-introStart)/1050));
  const orbit=(1-progress)**3;
  const r=diameter*.449*(1-.24*orbit);
  const sphere=dots.map(({y,radius,phase})=>{
    const angle=phase+elapsed*.00016-orbit*(1.7+y*.65);
    const ring=radius+(1-radius)*orbit;
    const z=ring*Math.sin(angle);
    const x=ring*Math.cos(angle);
    y=y*(1-orbit)+z*.26*orbit;
    return {x:diameter/2+r*(x*.94-y*.34), y:diameter/2+r*(y*.94+x*.34),
      z:r*z, size:1.45+z*.85, alpha:.64+.33*z, color:x>.16?'#51dfff':'#a38eff'};
  });
  connect(ctx,sphere,r*(.345-.24*orbit),true);
}

function resize() {
  width=innerWidth;
  height=innerHeight;
  diameter=globe.clientWidth;
  const density=Math.min(devicePixelRatio, 1.6);
  for (const [el,w,h] of [[network,width,height],[globe,diameter,diameter]]) {
    el.width=w*density;
    el.height=h*density;
    el.getContext('2d').setTransform(density,0,0,density,0,0);
  }
  const count=Math.min(120,Math.ceil(width*height/11700));
  nodes=Array.from({length:count},()=>({
    x:random()*width,y:random()*height,z:0,vx:(random()-.5)*.042,vy:(random()-.5)*.042,
    size:1+random()*2.2, alpha:.36+random()*.45, color:random()<.72?'#8775ff':'#42c9ff'
  }));
  if (diameter) draw(0);
}

function type() {
  const cycle=elapsed%4100;
  const phrase=roles[Math.floor(elapsed/4100)%roles.length];
  const count=cycle<2900 ? Math.ceil(cycle/49) : Math.max(0,phrase.length-Math.floor((cycle-2900)/43));
  const value=phrase.slice(0,count);
  if (word.textContent!==value) word.textContent=value;
  const line=lines[Math.floor(elapsed/3300)%lines.length];
  if (transcript.textContent!==line) transcript.textContent=line;
}

function tick(now) {
  const dt=Math.min(70,now-last);
  if (dt>=33) {
    last=now;
    elapsed+=dt;
    draw(dt);
    type();
  }
  frame=requestAnimationFrame(tick);
}

function syncMotion() {
  cancelAnimationFrame(frame);
  root.toggleAttribute('data-paused',paused);
  motion.hidden=reduced.matches;
  motion.title=paused?'Play animations':'Pause animations';
  motion.setAttribute('aria-label',motion.title);
  word.textContent=roles[0];
  transcript.textContent=lines[0];
  if (root.dataset.theme==='light' || document.hidden) return;
  if (paused || reduced.matches) introStart=null;
  resize();
  if (!paused && !reduced.matches) frame=requestAnimationFrame(tick);
}

motion.addEventListener('click',()=>{
  paused=!paused;
  try { localStorage.setItem('aditya-paused',paused?'yes':'no'); } catch {}
  syncMotion();
});
toggle.addEventListener('click',syncMotion);
reduced.addEventListener('change',syncMotion);
document.addEventListener('visibilitychange',syncMotion);
window.addEventListener('resize',resize);
window.addEventListener('pointermove', e=>{
  if (paused || reduced.matches || root.dataset.theme==='light') return;
  pointer.x=e.clientX;
  pointer.y=e.clientY;
  art.style.setProperty('--dx',(e.clientX/width-.5)*18+'px');
  art.style.setProperty('--dy',(e.clientY/height-.5)*14+'px');
});
document.addEventListener('pointerleave',()=>{
  pointer.x=-1000;
  art.style.removeProperty('--dx');
  art.style.removeProperty('--dy');
});
window.addEventListener('click', e=>{
  if (paused || reduced.matches || root.dataset.theme==='light' || e.target.closest('a,button,summary')) return;
  for (const p of nodes) {
    const x=p.x-e.clientX, y=p.y-e.clientY;
    const d=Math.hypot(x,y);
    if (d>0 && d<185) {
      const speed=.035;
      p.vx=x/d*speed;
      p.vy=y/d*speed;
    }
  }
});

document.querySelectorAll('.wave i').forEach((el,i)=>el.style.setProperty('--delay',-(i%11)*.14+'s'));
document.querySelectorAll('.console code span').forEach((el,i)=>el.style.setProperty('--step',i));
const navLinks=[...document.querySelectorAll('nav a')];
const progress=document.querySelector('.progress');
function updateScroll() {
  const range=root.scrollHeight-innerHeight;
  progress.style.setProperty('--progress',range>0?scrollY/range:0);
  const active=navLinks.filter(link=>document.querySelector(link.hash).getBoundingClientRect().top<innerHeight*.43).pop();
  for(const link of navLinks) {
    if(link===active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll',updateScroll,{passive:true});
addEventListener('resize',updateScroll);
updateScroll();
if ('IntersectionObserver' in window) {
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.isIntersecting) {
      entry.target.classList.remove('waiting');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.section-head,article,.pr,.credential,#about > div,#skills li,.journey li,footer .wrap').forEach((el,i)=>{
    el.classList.add('reveal','waiting');
    const order=el.closest('.journey') ? [...el.parentElement.children].indexOf(el) : i%3;
    el.style.setProperty('--stagger',order*65+'ms');
    observer.observe(el);
  });
}
syncMotion();

// A scripted example, isolated from the receptionist and its calendar.
const sample = document.querySelector('#booking-example');
const launch = document.querySelector('#try-ava');
const replies = document.querySelector('#responses');
if (typeof sample.showModal === 'function') {
  launch.hidden = false;
  const times = ['11:30 AM', '2:00 PM'];
  function scene(caller, ava, actions) {
    sample.querySelector('#caller').textContent = caller;
    sample.querySelector('#ava').textContent = ava;
    replies.replaceChildren();
    for (const [label, next] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => next(label));
      replies.append(button);
    }
    if (sample.open) replies.firstElementChild.focus();
  }
  function start() {
    scene('A haircut on Monday, between 11 and 2?', 'I have 11:30 AM and 2:00 PM. Which works for you?',
      [[times[0], choose], [times[1], choose], ['Pehla wala', label => choose(times[0], label)]]);
  }
  function choose(time, reply = time) {
    scene(reply, time + ' works. What first name should I use?',
      [['Aman', name => review(name, time, name)], ['Priya', name => review(name, time, name)]]);
  }
  function review(name, time, reply) {
    const other = times.find(t => t !== time);
    scene(reply, 'Haircut for ' + name + ' on Monday at ' + time + '. Shall I confirm?',
      [['Confirm booking', label => scene(label, 'In this example, ' + name + ' is booked for Monday at ' + time + '.', [['Start over', start]])],
       ['Switch to ' + other, label => review(name, other, label)],
       ['Cancel', label => scene(label, 'Request cleared. Nothing was booked.', [['Start over', start]])]]);
  }
  launch.addEventListener('click', () => {
    start();
    sample.showModal();
  });
  sample.addEventListener('close', () => launch.focus());
}
