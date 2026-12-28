const assert = require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');

let time=0,id=0,queue=new Map(),handlers={};
function at(fn,delay=16.67){ const key=++id;queue.set(key,{time:time+delay,fn});return key; }
function wait(ms){const end=time+ms;while(queue.size){const [k,v]=[...queue].sort((a,b)=>a[1].time-b[1].time)[0];if(v.time>end)break;time=v.time;queue.delete(k);v.fn(time)}time=end}
function node(...names){
  const classes=new Set(names);
  return {
    children:[], dataset:{}, style:{setProperty(key,value){this[key]=String(value)},removeProperty(key){delete this[key]}},
    clientHeight:800,offsetHeight:32,
    getBoundingClientRect:()=>({top:0,left:0,height:800,width:800}),
    classList:{
      add(...keys){keys.forEach(k=>classes.add(k))},
      remove(...keys){keys.forEach(k=>classes.delete(k))},
      contains:key=>classes.has(key),
      toggle(key,on=!classes.has(key)){if(on)classes.add(key);else classes.delete(key);return on}
    },
    setAttribute(key,value){if(key==='class'){classes.clear();this.classList.add(...value.split(/\s+/))}else this[key]=value},
    removeAttribute(key){if(key==='class')classes.clear();else if(key!=='style')delete this[key]},
    closest(selector){return selector.split(',').some(s=>classes.has(s.trim().slice(1)))?this:this.parentElement?.closest(selector)??null},
    append(...items){for(const child of items){this.children.push(child);child.parentElement=this}},
    cloneNode(deep){
      const copy=node(...classes);
      if(deep)copy.append(...this.children.map(child=>child.cloneNode(true)));
      return copy;
    },
    querySelectorAll:()=>[], addEventListener(){}, animate(){}
  };
}
const elements={},cards=Array.from({length:4},()=>node('preview')), stops=cards.map(()=>node('stop'));
stops.forEach((stop,i)=>stop.id=['proyek','berikut','proyek-3','proyek-4'][i]);
const $=selector=>elements[selector]??=node();
const deck=$('.deck');
deck.classList.add('deck','stacked');
deck.append(...cards);
const stage=$('.stage');
stage.offsetHeight=500;
stage.getBoundingClientRect=()=>({top:100,left:100,right:700,bottom:600,width:600,height:500});
const listen=(name,fn)=>handlers[name]=fn;
const reduced={matches:false,addEventListener:listen};
const mock={location:{hash:''},document:{addEventListener:listen,createElement:()=>node(),documentElement:node(),querySelector:$,querySelectorAll:k=>k==='.preview'?cards:k==='.stop'?stops:[]},addEventListener:listen,
performance:{now:()=>time},getComputedStyle:()=>({paddingTop:'94px',paddingBottom:'32px',rowGap:'16px',lineHeight:'32px'}),scrollY:800,requestAnimationFrame:fn=>at(fn),cancelAnimationFrame:id=>queue.delete(id),setTimeout:at,clearTimeout:id=>queue.delete(id),matchMedia:q=>q.includes('reduced-motion')?reduced:{matches:true,addEventListener(){}},
scrollTo:({top})=>{if(mock.scrollY!==top){mock.scrollY=top;at(()=>handlers.scroll(),1)}}};
mock.window=mock;
mock.URL=URL;
const context=vm.createContext(mock);
const moduleFor=name=>new vm.SourceTextModule(fs.readFileSync('dist/scripts/'+name,'utf8'),{context,identifier:name});
(async()=>{
const main=moduleFor('main.js');
await main.link(spec=>moduleFor(spec));
await main.evaluate();
handlers.keydown({key:'Escape',target:node()});
function wheel(deltaY,clientX=300,clientY=350){
  let blocked=false;
  handlers.wheel({cancelable:true,clientX,clientY,deltaY,deltaX:0,deltaMode:0,preventDefault:()=>blocked=true});
  return blocked;
}
function swipe(clientX,dir=1){
  let blocked=false;
  handlers.touchstart({touches:[{clientX,clientY:350}]});
  for(let j=0;j<36;j++){
    handlers.touchmove({cancelable:true,touches:[{clientX,clientY:350-dir*j*5}],preventDefault:()=>blocked=true});
    wait(22);
  }
  handlers.touchend();wait(350);
  return blocked;
}
function stop(n,task,y=800){
  assert.equal(mock.scrollY,y,task);
  assert.equal($('#counter').textContent,'0'+n+'/04',task);
  assert.deepEqual(cards.map(c=>Number(c.style.opacity)),cards.map((_,i)=>i===n-1?1:0),task);
  console.log('PASS',task);
}
function checkOutside(n){
  for(const [x,y] of [[40,350],[750,350],[300,70],[300,650]]){
    for(const delta of [130,-130]){
      assert.equal(wheel(delta,x,y),false,'Wheel outside the image must stay native');
      wait(850);
      assert.equal($('#counter').textContent,'0'+n+'/04');
    }
  }
  assert.equal(swipe(40,n===4?-1:1),false);
  stop(n,'Native scrolling outside image '+n+' on all four sides');
}
stop(1,'First project at entry');
checkOutside(1);
for(let n=0;n<60;n++){assert.ok(wheel(110*Math.pow(.93,n)));wait(16)}
wait(220);stop(2,'60 wheel events with a decaying tail');
checkOutside(2);
assert.ok(wheel(4));wait(800);stop(3,'Short wheel movement');
checkOutside(3);
mock.scrollTo({top:1600});wait(1150);
assert.equal(wheel(-120),false);wait(850);
stop(3,'About section keeps native scroll and current image',1600);
mock.scrollTo({top:800});wait(1150);stop(3,'Returning from About retains the selected image');
assert.ok(wheel(-1600));wait(820);stop(2,'Long reverse movement');
handlers.keydown({key:'ArrowUp',target:{closest:()=>null},preventDefault(){}});
wait(980);stop(1,'Keyboard up');assert.equal(wheel(-115),false);assert.equal(swipe(300,-1),false);stop(1,'Free exit before SIATS');
wait(350);
for(let i=1;i<4;i++){
  assert.ok(swipe(300));stop(i+1,'Single touch swipe to '+(i+1));
}
checkOutside(4);
assert.equal(wheel(300),false);assert.equal(swipe(300),false);stop(4,'Free exit after project 04');
assert.ok(wheel(-120));wait(40);
assert.equal(wheel(-90,40,350),false,'A gesture leaving the image is released immediately');
wait(850);stop(3,'Leaving the image during animation releases native scrolling');
$('dialog').open=true;assert.equal(wheel(-220),false);wait(1000);stop(3,'Open dialog isolates wheel');
$('dialog').open=false;wait(170);wheel(-20);wait(335);wheel(-25);wait(1600);stop(1,'Two separate gestures while animation runs');

// Simulate the hits on the original SVGs and then on the raised copies.
const lifted=deck.children.filter(el=>el.classList.contains('lifted'));
assert.equal(lifted.length,4);
function point(target,pointerType='mouse'){
  handlers.pointermove({target,pointerType,clientX:400,clientY:300});
  wait(20);
}
function checkLift(index=-1){
  const expected=cards.map((_,i)=>i===index);
  assert.deepEqual(cards.map(c=>c.classList.contains('covered')),expected,'Only the matching original is covered');
  assert.deepEqual(lifted.map(c=>c.classList.contains('front')),expected,'Only the matching clone is raised');
}
mock.scrollTo({top:0});wait(1100);
assert.ok(deck.classList.contains('interactive'));
const poses=cards.map(card=>card.style.transform);
point(cards[0],'touch');checkLift();
for(const [i,card] of cards.entries()){
  assert.equal(lifted[i].style['--rest'],poses[i]);
  assert.notEqual(lifted[i].style['--raised'],poses[i]);
  point(card);checkLift(i);
  point(lifted[i]);wait(600);checkLift(i);
  point($('.intro'));wait(600);checkLift();
  assert.deepEqual(cards.map(card=>card.style.transform),poses,'Original hover targets stay in place');
}
console.log('PASS All four previews can move forward, stay raised and return');
for(const action of ['pointerout','pointercancel','blur']){
  point(cards[1]);checkLift(1);
  handlers[action]({relatedTarget:null});checkLift();
}
console.log('PASS Leaving the window, cancellation and loss of focus reset the hover');
reduced.matches=true;handlers.change();
point(cards[3]);checkLift(3);
assert.ok(lifted.every(c=>c.style['--rest']===c.style['--raised']));
reduced.matches=false;handlers.change();checkLift();
console.log('PASS Reduced motion raises the preview in place');
for(const i of [3,2,1,0,2]){point(cards[i]);checkLift(i)}
wait(650);checkLift(2);
console.log('PASS Fast pointer changes leave just one active preview');
mock.scrollTo({top:140});wait(500);
assert.ok(!deck.classList.contains('interactive'));
checkLift();point(cards[2]);checkLift();
mock.scrollTo({top:800});wait(1100);
checkLift();stop(1,'Scrolling clears the hover and opens SIATS');

// A single short gesture should change the counter even if the page is a little off centre.
function resetFirst(y){
  mock.location.hash='#proyek';
  handlers.hashchange();
  mock.scrollTo({top:y});
  wait(950);
  assert.equal($('#counter').textContent,'01/04');
}
for(const y of [600,720,760,780,797,800,840,990]){
  resetFirst(y);
  assert.ok(wheel(1));
  assert.equal($('#counter').textContent,'02/04','Immediate wheel response at '+y);
  wait(125);
  assert.equal($('#counter').textContent,'02/04');
  assert.ok(Number(cards[1].style.opacity)>0);
  wait(540);
  stop(2,'Single 1px wheel gesture from '+y);
}
for(const [y,dx,dy,endOnly] of [[760,0,9,false],[780,0,13,false],[797,36,0,false],[800,0,45,true],[855,0,12,false]]){
  resetFirst(y);
  handlers.touchstart({touches:[{clientX:300,clientY:350}]});
  const finger={clientX:300-dx,clientY:350-dy};
  if(!endOnly)handlers.touchmove({touches:[finger],cancelable:true,preventDefault(){}});
  handlers.touchend({changedTouches:[finger]});
  assert.equal($('#counter').textContent,'02/04','Immediate swipe response at '+y);
  wait(750);stop(2,'Single swipe at '+y);
}
resetFirst(795);
assert.equal(wheel(50,40,350),false);
wait(600);
assert.equal($('#counter').textContent,'01/04');
assert.ok(wheel(35));wait(170);
for(let n=0;n<10;n++){wheel(12-n);wait(16)}
assert.equal($('#counter').textContent,'02/04');
wheel(32);wait(960);stop(3,'Fresh swipe during momentum');
resetFirst(300);
assert.ok(wheel(560));wait(50);wheel(18);wait(520);stop(1,'Entrance gesture does not skip SIATS');
assert.ok(wheel(14));wait(650);stop(2,'Next input changes project without realignment');
resetFirst(763);
reduced.matches=true;handlers.change();
assert.ok(wheel(10));stop(2,'Reduced motion changes immediately in one gesture');
})().catch(error=>{console.error(error);process.exitCode=1});
