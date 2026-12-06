'use strict';

const $ = (selector) => document.querySelector(selector);
const byId = (id) => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
function addSvg(parent, tag, attrs = {}) {
  const el = document.createElementNS(svgNS,tag);
  Object.entries(attrs).forEach(([key,value]) => el.setAttribute(key,String(value)));
  parent.appendChild(el);
  return el;
}

// Navigation and gentle transitions. Never hides the whole screen behind an intro.
const toggle = byId('menuToggle');
const nav = byId('mainNav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded','false');
  }));
}
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    });
  }, {threshold:0.06,rootMargin:'0px 0px 80px 0px'});
  reveals.forEach(el => observer.observe(el));
} else reveals.forEach(el => el.classList.add('visible'));
function updateProgress() {
  const total = document.documentElement.scrollHeight - window.innerHeight;
  byId('progress').style.width = (total > 0 ? Math.min(100,scrollY / total * 100) : 0) + '%';
}
window.addEventListener('scroll', updateProgress,{passive:true});
updateProgress();
byId('year').textContent = new Date().getFullYear();

// Hero decoration only: not real market data.
(function drawHero() {
  const svg = byId('heroCandles');
  if (!svg) return;
  for (let y=45;y<=250;y+=50) addSvg(svg,'line',{x1:14,y1:y,x2:610,y2:y,stroke:'#3a4652','stroke-width':1,opacity:.35});
  const closes=[152,157,149,161,174,167,154,140,150,142,132,144,152,159,145,139,153,148,127,116,124,111,120,106,95,108,93,86,78,98,83,69];
  const group=addSvg(svg,'g',{});
  closes.forEach((close,i)=>{
    const open=i===0?164:closes[i-1];
    const x=23+i*18.2;const hi=Math.min(open,close)-8-(i%3)*4;const lo=Math.max(open,close)+9+(i%4)*3;
    const warm=close<open;
    const line=addSvg(group,'line',{x1:x+4,y1:hi,x2:x+4,y2:lo,stroke:warm?'#d9b77c':'#657889','stroke-width':1.5});
    const rect=addSvg(group,'rect',{x:x,y:Math.min(open,close),width:8,height:Math.max(5,Math.abs(close-open)),fill:warm?'#d9b77c':'#60707e'});
    if (!reduceMotion) {line.style.opacity='0';rect.style.opacity='0';line.animate([{opacity:0},{opacity:1}],{duration:320,delay:230+i*35,fill:'forwards'});rect.animate([{opacity:0},{opacity:1}],{duration:320,delay:230+i*35,fill:'forwards'});}
  });
})();

// Derived from the CSV: chronological balance after closed demo trades only.
(function drawBalance() {
  const history = Array.isArray(window.JC_HISTORY) ? window.JC_HISTORY : [];
  const svg=byId('balanceChart'); const wrap=byId('chartContainer'); const tip=byId('chartTooltip');
  if (!svg || !wrap || !tip || history.length<2) {
    if (wrap) wrap.textContent='No hay datos históricos para mostrar.';
    return;
  }
  const W=1000,H=370, margin={left:76,right:26,top:18,bottom:44};
  const iw=W-margin.left-margin.right,ih=H-margin.top-margin.bottom;
  const balances=history.map(d=>Number(d.balance));
  let lo=Math.min(...balances),hi=Math.max(...balances);
  const pad=(hi-lo)*.13 || 500;lo=Math.max(0,lo-pad);hi+=pad;
  const x=(i)=>margin.left+(i/(history.length-1))*iw;
  const y=(v)=>margin.top+(hi-v)/(hi-lo)*ih;
  const path=history.map((d,i)=>`${i?'L':'M'}${x(i).toFixed(2)},${y(d.balance).toFixed(2)}`).join(' ');
  const baseY=y(lo);
  const defs=addSvg(svg,'defs');const gradient=addSvg(defs,'linearGradient',{id:'balance-fill',x1:'0',y1:'0',x2:'0',y2:'1'});
  addSvg(gradient,'stop',{offset:'0%', 'stop-color':'#d9b77c','stop-opacity':'.28'});
  addSvg(gradient,'stop',{offset:'100%', 'stop-color':'#d9b77c','stop-opacity':'0'});
  for(let i=0;i<=4;i++){
    const value=lo+(hi-lo)*i/4;const yy=y(value);
    addSvg(svg,'line',{x1:margin.left,y1:yy,x2:W-margin.right,y2:yy,stroke:'#394651','stroke-width':1,opacity:.7});
    const t=addSvg(svg,'text',{x:margin.left-12,y:yy+4,'text-anchor':'end',fill:'#a9b0ba','font-size':12});t.textContent= value>=1000?'$'+Math.round(value/1000)+'k':'$'+Math.round(value);
  }
  const labels=[0,Math.round((history.length-1)*.25),Math.round((history.length-1)*.5),Math.round((history.length-1)*.75),history.length-1];
  labels.forEach(i=>{const text=addSvg(svg,'text',{x:x(i),y:H-12,'text-anchor':i===0?'start':i===history.length-1?'end':'middle',fill:'#9ca5b0','font-size':12});const date=new Date(history[i].date.replace(' ','T'));text.textContent=Number.isNaN(date.getTime())?history[i].date.slice(0,10):date.toLocaleDateString('es-CR',{day:'2-digit',month:'short'});});
  addSvg(svg,'path',{d:path+` L ${x(history.length-1)},${baseY} L ${x(0)},${baseY} Z`,fill:'url(#balance-fill)'});
  const line=addSvg(svg,'path',{d:path,fill:'none',stroke:'#d9b77c','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});
  if (!reduceMotion && typeof line.getTotalLength==='function') {
    const length=line.getTotalLength();line.style.strokeDasharray=String(length);line.style.strokeDashoffset=String(length);line.style.transition='stroke-dashoffset 1.8s cubic-bezier(.2,.7,.2,1)';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{line.style.strokeDashoffset='0';}));
  }
  const hoverLine=addSvg(svg,'line',{x1:0,y1:margin.top,x2:0,y2:baseY,stroke:'#d9b77c','stroke-dasharray':'3 4',opacity:0});
  const hoverPoint=addSvg(svg,'circle',{cx:0,cy:0,r:5,fill:'#e8c990',stroke:'#101820','stroke-width':2,opacity:0});
  const money=(v)=>'US$ '+Number(v).toLocaleString('es-CR',{minimumFractionDigits:2,maximumFractionDigits:2});
  function pointer(event){
    const bounds=svg.getBoundingClientRect();const frac=(event.clientX-bounds.left)/bounds.width;
    const index=Math.max(0,Math.min(history.length-1,Math.round((frac*W-margin.left)/iw*(history.length-1))));
    const d=history[index], xx=x(index),yy=y(d.balance);
    hoverLine.setAttribute('x1',xx);hoverLine.setAttribute('x2',xx);hoverLine.setAttribute('opacity','1');
    hoverPoint.setAttribute('cx',xx);hoverPoint.setAttribute('cy',yy);hoverPoint.setAttribute('opacity','1');
    const date=new Date(d.date.replace(' ','T'));
    tip.innerHTML='';const a=document.createElement('span');a.textContent=Number.isNaN(date.getTime())?d.date:date.toLocaleString('es-CR',{dateStyle:'medium',timeStyle:'short'});const b=document.createElement('strong');b.textContent=money(d.balance);tip.append(a,b);
    tip.hidden=false;
    tip.style.left=Math.max(8,Math.min(wrap.clientWidth-165, event.clientX-wrap.getBoundingClientRect().left+13))+'px';
    tip.style.top=Math.max(5,event.clientY-wrap.getBoundingClientRect().top-59)+'px';
  }
  svg.addEventListener('pointermove',pointer);
  svg.addEventListener('pointerleave',()=>{hoverLine.setAttribute('opacity','0');hoverPoint.setAttribute('opacity','0');tip.hidden=true;});
})();
