import {copy,catalog,profile} from './content.js';
import {setupAbout} from './about.js';
import {setupNavigation} from './navigation.js';
import {setupTheme} from './theme.js';
import {setupHero} from './hero.js';
import {setupViewer} from './viewer.js';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
$('#year').textContent = new Date().getFullYear();
const scene = $('.scene'), intro = $('.intro'), slot = $('.origin'), stage = $('.stage');
const head = $('.section-head'), caption = $('.caption'), deck = $('.deck');
const projects = $('.projects'), titleBox = $('.project-title');
const cards = all('.preview'), stops = all('.stop'), rule = $('.rule'), sweep = $('.sweep');
const dialog = $('dialog'), counter = $('#counter'), artTitle = $('#active-name');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (v,lo=0,hi=1) => Math.min(hi, Math.max(lo, v));
const smooth = t => t*t*(3-2*t);
const between = (v,start,end) => smooth(clamp((v-start)/(end-start)));
const translate = (x,y) => 'translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,0)';
let lang = 'en', current = 0, isStack = true;
let H, W, inset, stageTop, stageH, shiftX, shiftY, startScale, dip, stackedLayout;
let target = 0, progress = 0, frame = 0, lastTime = 0;
const count = cards.length;
const {showToolName,dismissTools}=setupAbout({$,all});
const {navbar,menu,updateDock}=setupNavigation({$,all,showToolName});
const getLang=()=>lang;
const applyTheme=setupTheme({$,copy,reduced,getLang});
setupHero({$,reduced});
const projectNames=catalog.filter(p=>p.featured).map(p=>p.name);
let turn = null, touch = null, slide = 0;
const position = () => scrollY/H;
const inGallery = p => Math.abs(p-1)*H<=2;
function shortName(i){
  return i===0 ? 'SIATS' : copy[lang].project+' 0'+(i+1);
}
function nameOf(i){return projectNames[i] || shortName(i)}
function select(i){
  const direction = Math.sign(i-current);
  current = i;
  artTitle.textContent = nameOf(i);
  if(direction && !reduced.matches){
    artTitle.animate([{opacity:.52,transform:translate(0,direction*9)},{opacity:1,transform:'none'}],
      {duration:260,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  counter.textContent=String(i+1).padStart(2,'0')+'/'+String(count).padStart(2,'0');
}
// Reserve the tallest title in each language so the frame stays put when scrolling.
const samples=cards.map(()=>{
  const sample=document.createElement('span');
  sample.className='measure-title';
  sample.setAttribute('aria-hidden','true');
  titleBox.append(sample);
  return sample;
});
function language(code){
  lang = code==='id' ? 'id' : 'en';
  const text = copy[lang];
  document.documentElement.lang = lang;
  applyTheme();
  setupEmailLinks(text);
  const chatUrl='https://wa.me/' + profile.whatsapp + '?text='+encodeURIComponent(text.inquiry);
  all("[data-project-chat]").forEach(link=>link.href=chatUrl);
  document.title = profile.brand+' · '+text.title;
  $('meta[name=description]').content = profile.name+' · '+text.title+' · Jakarta, Indonesia';
  all('[data-t]').forEach(node=>{
    const key=node.dataset.t;
    if(key!=='profile' && key!=='experience' && key!=='intro'){
      node.textContent=text[key];
      return;
    }
    // Keep emphasis inside the translated sentence, in each language's word order.
    node.replaceChildren(...text[key].split('**').map((part,i)=>{
      if(i%2===0)return part;
      const accent=document.createElement('span');
      accent.className='bio-accent';
      accent.textContent=part;
      return accent;
    }));
  });
  all('[data-label]').forEach(node => node.setAttribute('aria-label',text[node.dataset.label]));
  all('[data-lang]').forEach(button => button.setAttribute('aria-pressed',String(lang===button.dataset.lang)));
  all('[data-project]').forEach(label => label.textContent = shortName(Number(label.dataset.project)));
  samples.forEach((sample,i)=>sample.textContent=nameOf(i));
  select(current);
}
all('[data-lang]').forEach(button => button.addEventListener('click',()=>{
  language(button.dataset.lang);
  measure();
}));

function fitGallery(){
  const css=getComputedStyle(projects);
  const space=projects.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom)-2*parseFloat(css.rowGap);
  projects.style.removeProperty('--fit');
  caption.classList.remove('multiline');
  // If a narrower preview adds a line, allow space for it too.
  let limit=Infinity;
  for(let pass=0;pass<4;pass++){
    if(titleBox.offsetHeight>parseFloat(getComputedStyle(artTitle).lineHeight)*1.5) caption.classList.add('multiline');
    const available=Math.max(0,space-head.offsetHeight-caption.offsetHeight);
    if(stage.offsetHeight<=available+1) break;
    const width=Math.max(120,available*1000/560);
    if(width>=limit) break;
    limit=width;
    projects.style.setProperty('--fit',limit+'px');
  }
}
// Only read layout after a resize or a language change. The scroll loop moves composited layers.
function measure(){
  navbar.style.setProperty('--menu-width',menu.offsetWidth+'px');
  setFront(-1);
  fitGallery();
  const a = slot.getBoundingClientRect(), b = stage.getBoundingClientRect(), c = scene.getBoundingClientRect();
  const previous = position();
  const keep = inGallery(previous);
  const resized = H && Math.abs(c.height-H)>.5;
  if(resized || turn) cancelTurn();
  H = c.height;
  updateDock();
  W = b.width;
  inset = parseFloat(getComputedStyle($('.hero')).paddingTop);
  stageTop = b.top-c.top;
  stageH = b.height;
  shiftX = a.left + a.width/2 - (b.left + b.width/2);
  shiftY = a.top + a.height/2 - (b.top + b.height/2);
  startScale = a.width/W;
  positionLifts();
  stackedLayout = Math.abs(shiftX)<W*.13;
  dip = Math.max(0,Math.min(H*(stackedLayout ? .055 : .122),H-stageTop-b.height-20));
  if(keep && resized) scrollTo({top:H,behavior:'instant'});
  target = progress = inGallery(position()) ? 1 : clamp(position());
  render();
}

function show(node,amount,y){
  node.style.opacity = amount;
  node.style.transform = translate(0,y);
  const hidden = amount < .28;
  if(node.inert!==hidden) node.inert = hidden;
}
function line(node,y,opacity){
  node.style.transform = translate(0,y);
  node.style.opacity = opacity;
}
// Offsets are fractions of the front card width. Each layer has its own angle and scale.
const fan = [
  { x: .021, y: .024, angle:  6, size:1 },
  { x:-.072, y:-.047, angle: -9, size:.966 },
  { x: .092, y:-.084, angle: 13, size:.952 },
  { x:-.006, y:-.218, angle: -3, size:.94 }
];
function duplicateCover(card,prefix){
  const image=card.cloneNode(true);
  image.removeAttribute('class');
  image.removeAttribute('style');
  image.querySelectorAll('[id]').forEach(el=>el.id=prefix+el.id);
  image.querySelectorAll('use[href^="#"]').forEach(el=>el.setAttribute('href','#'+prefix+el.getAttribute('href').slice(1)));
  return image;
}
// Keep the original hit area still, even when only a corner of the card is visible.
let hovered=-1;
const lifted=cards.map(card=>{
  const layer=duplicateCover(card,'lift-');
  layer.classList.add('lifted');
  deck.append(layer);
  return layer;
});
function positionLifts(){
  const width=W*startScale;
  lifted.forEach((layer,i)=>{
    const pose=fan[i];
    const rest=translate(shiftX+pose.x*width,shiftY+pose.y*width)+' rotate('+pose.angle+'deg) scale('+(startScale*pose.size)+')';
    const raised=translate(shiftX+pose.x*width*.38,shiftY+width*(pose.y*.4-.066))+' rotate('+(pose.angle*.16)+'deg) scale('+(startScale*1.065)+')';
    layer.style.setProperty('--rest',rest);
    layer.style.setProperty('--raised',reduced.matches ? rest : raised);
  });
}
function setFront(i){
  if(hovered===i) return;
  if(hovered>=0){
    cards[hovered].classList.remove('covered');
    lifted[hovered].classList.remove('front');
  }
  hovered=i;
  if(i>=0){
    cards[i].classList.add('covered');
    lifted[i].classList.add('front');
  }
}
document.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch'||event.buttons||dialog.open||!deck.classList.contains('interactive')){
    setFront(-1);
    return;
  }
  const hit=event.target.closest('.preview,.lifted');
  const i=cards.indexOf(hit);
  setFront(i<0 ? lifted.indexOf(hit) : i);
},{passive:true});
document.addEventListener('pointerout',event=>{if(!event.relatedTarget)setFront(-1)});
document.addEventListener('pointercancel',()=>setFront(-1));
addEventListener('blur',()=>setFront(-1));
function unfold(t){
  const grow = between(t,.04,.98);
  const travel = between(t,.06,.85);
  const x = shiftX*(1-travel);
  const y = shiftY*(1-travel) + Math.sin(travel*Math.PI)*dip;
  const scale = startScale + (1-startScale)*grow;
  cards.forEach((card,i)=>{
    const pose = fan[i];
    const spread = 1-(i===0 ? grow : between(t,.04*i,.76+.045*i));
    const unit = W*startScale*spread;
    const s = scale*(1-(1-pose.size)*spread);
    const rot = pose.angle*spread;
    const returning = i>0 && i===slide && t>.75;
    card.style.zIndex = returning ? cards.length+1 : cards.length-i;
    card.style.opacity = i===0 ? 1 : returning ? between(t,.75,1) : 1-between(t,.38,.84);
    card.style.transform = translate(x+pose.x*unit,y+pose.y*unit)+' rotate('+rot+'deg) scale('+s+')';
  });
}
function exchange(base,amount){
  for(let i=0;i<cards.length;i++){
    const card = cards[i], active = i===base, incoming = i===base+1;
    card.style.zIndex = i+1;
    card.style.opacity = active ? 1-.25*amount : incoming && amount>0 ? 1 : 0;
    if(active) card.style.transform = translate(0,-amount*.16*stageH)+' scale('+(1+.025*amount)+')';
    if(incoming) card.style.transform = translate(0,(1-amount)*stageH);
  }
  line(sweep, stageTop+stageH*(1-amount), Math.sin(Math.PI*amount));
  if(!turn && base!==current) select(base);
}
function render(){
  const p = reduced.matches ? Math.round(progress) : progress;
  const first = clamp(p);
  const interactive=first<.03 && target<.03 && !dialog.open;
  deck.classList.toggle('interactive',interactive);
  if(!interactive)setFront(-1);
  const label = between(first,.47,.93);
  const opening = 1-between(first,.025,stackedLayout ? .38 : .46);
  intro.classList.toggle('intro-visible',opening>.55);
  $('.studio-meta').style.opacity=opening;
  show(intro,opening,-(1-opening)*Math.min(125,H*.18));
  show(head,label,(1-label)*26);
  const actions = between(first,.70,.98);
  show(caption,actions,(1-actions)*34);
  const bottom = H-(H>680 ? Math.min(.065*H,56) : 0);
  line(rule, bottom-(bottom-inset)*between(first,.01,1),1);
  const stack = p < 1;
  if(stack!==isStack){
    deck.classList.toggle('sliding',!stack);
    deck.classList.toggle('stacked',stack);
    isStack = stack;
  }
  if(stack){
    unfold(first);
    const labelIndex=first>.875 ? Math.round(slide) : 0;
    if(!turn && current!==labelIndex) select(labelIndex);
    sweep.style.opacity = 0;
  }else{
    const base = Math.floor(slide);
    exchange(base,slide-base);
  }
}

// Native scroll and the free-form entrance keep the original damping.
function animate(now){
  const dt = clamp(now-lastTime,1,48);
  lastTime = now;
  const delta = target-progress;
  const tau = Math.abs(delta)>1 ? 58 : 87;
  progress += delta*(1-Math.exp(-dt/tau));
  if(Math.abs(target-progress)*H < .24) progress=target;
  render();
  frame = progress===target ? 0 : requestAnimationFrame(animate);
}
function onScroll(){
  if(scrollY>0)deck.classList.remove('entering');
  updateDock();
  // Recentring the card and changing slides are part of one gesture.
  if(turn && scrollY>=turn.minY) return;
  const value = inGallery(position()) ? 1 : clamp(position());
  if(value===target) return;
  if(turn && value<1) cancelTurn();
  if(value<.75 && value<target) slide=0;
  target=value;
  if(reduced.matches){progress=target; render(); return}
  if(!frame){
    lastTime=performance.now()-8;
    frame=requestAnimationFrame(animate);
  }
}
// The gallery occupies a single screen. Only the preview changes on a project step.
function cancelTurn(){
  if(turn){
    cancelAnimationFrame(turn.frame);
    slide=current;
  }
  turn=null;
}
function goToProject(to){
  if(turn){
    turn.queued=to;
    return;
  }
  cancelAnimationFrame(frame);
  frame=0;
  const from=slide, entrance=progress, start=performance.now();
  const duration=reduced.matches ? 0 : 480;
  const settle=reduced.matches ? 0 : Math.min(105,(1-entrance)*450);
  const ease=t=>1-(1-t)**3;
  target=1;
  turn={to,frame:0,queued:null,minY:Math.min(scrollY,H)-2};
  select(to);
  alignGallery();
  function tick(time){
    const elapsed=time-start;
    const t=duration ? clamp((elapsed-settle)/duration) : 1;
    progress=elapsed<settle ? entrance+(1-entrance)*ease(clamp(elapsed/settle)) : 1;
    slide=from+(to-from)*ease(t);
    render();
    if(t<1){turn.frame=requestAnimationFrame(tick);return}
    const queued=turn.queued;
    turn=null;
    if(queued!==null && queued!==to) goToProject(queued);
    else onScroll();
  }
  if(duration) turn.frame=requestAnimationFrame(tick);
  else tick(start);
}
function stepFor(dir){
  const step=(turn?.to ?? slide)+dir;
  return step>=0 && step<count ? step : null;
}
function overPreview(point){
  const box=stage.getBoundingClientRect();
  return point.clientX>=box.left && point.clientX<=box.right &&
         point.clientY>=box.top && point.clientY<=box.bottom;
}
// Accept a step as soon as the project heading and counter are visible.
const nearGallery=()=>position()>=.70 && scrollY-H<stageTop+stageH*.5;
function alignGallery(){
  if(!inGallery(position()))scrollTo({top:H,behavior:reduced.matches ? 'instant' : 'smooth'});
}
let lastWheel=-Infinity, wheelDir=0, claimed=false, entering=false;
let lastDelta=0, peakDelta=0, gestureStart=0;
function wheel(event){
  if(dialog.open || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
     (!event.deltaY && !event.deltaX)) return;
  // All gutters, titles and controls keep the browser's native page scrolling.
  if(!overPreview(event)){
    claimed=false;
    lastWheel=-Infinity;
    return;
  }
  const horizontal=Math.abs(event.deltaX)>Math.abs(event.deltaY);
  const delta=(horizontal ? event.deltaX : event.deltaY)*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? H : 1);
  const dir=Math.sign(delta), magnitude=Math.abs(delta), now=performance.now();
  // Trackpad momentum tapers off. A fresh push after the tail is a new swipe.
  const renewed=now-gestureStart>135 && lastDelta<peakDelta*.48 && magnitude>Math.max(5,lastDelta*1.8);
  if(now-lastWheel>115 || (dir!==wheelDir && magnitude>=2) || renewed){
    claimed=false;
    entering=!nearGallery();
    gestureStart=now;
    peakDelta=0;
    wheelDir=dir;
  }
  peakDelta=Math.max(peakDelta,magnitude);
  lastDelta=magnitude;
  lastWheel=now;
  if(claimed){if(event.cancelable)event.preventDefault();return}
  if(entering || !nearGallery()){
    // Keep the original journey from the hero to SIATS on its own gesture.
    if(!horizontal && (H-scrollY)*dir>=-2 && Math.abs(H-scrollY)<=magnitude+2 && event.cancelable){
      event.preventDefault();
      claimed=true;
      alignGallery();
    }
    return;
  }
  const step=stepFor(dir);
  if(step===null && !turn) return;
  if(event.cancelable)event.preventDefault();
  claimed=true;
  if(step!==null)goToProject(step);
}
addEventListener('wheel',wheel,{passive:false});
addEventListener('keydown',event=>{
  if(event.key==='Escape')dismissTools();
  if(event.key==='Tab')showToolName(null);
  if(dialog.open || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
    event.target.closest('input,textarea,select,[contenteditable]')) return;
  if(event.key===' ' && event.target.closest('a,button')) return;
  const dir=({ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1,' ':event.shiftKey?-1:1})[event.key];
  if(!dir){
    if(event.key==='Home' || event.key==='End') cancelTurn();
    return;
  }
  if(!inGallery(position()))return;
  const step=stepFor(dir);
  if(step===null && !turn) return;
  event.preventDefault();
  if(!event.repeat && step!==null)goToProject(step);
});
addEventListener('touchstart',event=>{
  const finger=event.touches[0];
  touch=!dialog.open && event.touches.length===1 && nearGallery() && overPreview(finger)
    ? {x:finger.clientX,y:finger.clientY,used:false} : null;
},{passive:true});
function handleSwipe(finger,event){
  if(!touch || !finger || dialog.open)return;
  const dy=touch.y-finger.clientY, dx=touch.x-finger.clientX;
  const delta=Math.abs(dx)>Math.abs(dy) ? dx : dy;
  if(!delta)return;
  const step=stepFor(Math.sign(delta));
  if(!touch.used && step===null && !turn)return;
  if(event?.cancelable)event.preventDefault();
  if(touch.used || Math.abs(delta)<7)return;
  touch.used=true;
  if(step!==null)goToProject(step);
}
addEventListener('touchmove',event=>{
  if(event.touches.length===1)handleSwipe(event.touches[0],event);
  else touch=null;
},{passive:false});
addEventListener('touchend',event=>{
  if(touch && !touch.used)handleSwipe(event?.changedTouches?.[0]);
  touch=null;
},{passive:true});
addEventListener('touchcancel',()=>{touch=null},{passive:true});
// All project links target the same section, with a distinct slide for each hash.
function followProject(hash){
  const index=stops.findIndex(stop=>'#'+stop.id===hash);
  if(index<0)return;
  cancelTurn();
  slide=index;
  render();
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');
  if(!link)return;
  cancelTurn();
  claimed=false;
  lastWheel=-Infinity;
  followProject(link.hash);
},true);
addEventListener('hashchange',()=>followProject(location.hash));
setupViewer({$,all,dialog,deck,cards,lifted,reduced,duplicateCover,setFront,copy,catalog,getLang,getCurrent:()=>current,isTurning:()=>turn,cancelTurn,render});
if(!reduced.matches && !scrollY && (!location.hash || location.hash==='#beranda')){
  deck.classList.add('entering');
  cards[0].addEventListener('animationend',event=>{
    if(event.animationName==='cardEnter')deck.classList.remove('entering');
  });
}
language(lang);
measure();
document.fonts?.ready.then(()=>{measure()});
followProject(location.hash);
addEventListener('scroll',onScroll,{passive:true});
if('ResizeObserver' in window) new ResizeObserver(measure).observe(scene);
else addEventListener('resize',measure);
addEventListener('pageshow',measure);
reduced.addEventListener('change',measure);

function setupEmailLinks(text) {
  const links = all('[data-email-link]');
  if (!links.length) return;
  // iPadOS can report a Mac user agent even with a keyboard attached.
  const useNativeMail = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk\//i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
  const subject = encodeURIComponent(text.emailSubject);
  const body = encodeURIComponent(text.inquiry);
  const href = useNativeMail
    ? 'mailto:' + profile.email + '?subject=' + subject + '&body=' + body
    : 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(profile.email) + '&su=' + subject + '&body=' + body;
  for (const link of links) {
    link.href = href;
    if (!useNativeMail) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
  }
}
