export function setupViewer({$,all,dialog,deck,cards,lifted,reduced,duplicateCover,setFront,copy,catalog,getLang,getCurrent,isTurning,cancelTurn,render}) {
  const count=cards.length;
  const liveSites=Object.fromEntries(catalog.map(p=>[p.name,p.liveUrl]));
  // Overlay navigation is independent of the gallery underneath.
  let studyIndex=0,changingStudy=false;
  const collectionSize=catalog.length;
  let studyCount=count;
  const neighbor=step=>(studyIndex+step+studyCount)%studyCount;
  const studyName=i=>catalog[i].name;
  function studyText(i){
    const {category,challenge,solution,validation}=catalog[i][getLang()];
    return [category,challenge,solution,validation];
  }
  function studyImage(i,prefix){
    if(i<count)return duplicateCover(cards[i],prefix);
    const image=document.createElement('img');
    image.alt=studyName(i);
    image.loading=prefix==='thumb-'?'lazy':'eager';
    image.src='./assets/projects/'+catalog[i].cover;
    return image;
  }
  const panel=$('#case-panel'), body=$('.study-body');
  let swipeHintSeen=false, hintTimer;
  function hideSwipeHint(){
    clearTimeout(hintTimer);
    $('#case-art').classList.remove('show-swipe');
  }
  function showSwipeHint(){
    if(swipeHintSeen || !matchMedia('(max-width:799px), (hover:none), (pointer:coarse)').matches)return;
    swipeHintSeen=true;
    $('#case-art').classList.add('show-swipe');
    hintTimer=setTimeout(hideSwipeHint,2400);
  }
  let swipe=null, wheelX=0, wheelTime=-Infinity, wheelUsed=false;
  function resetSwipe(){
    swipe=null;
    body.classList.remove('swiping');
    body.style.removeProperty('transform');
  }
  function cancelSwipe(){
    const offset=swipe?.offset;
    resetSwipe();
    if(offset && !reduced.matches)body.animate(
      [{transform:'translateX('+offset+'px)'},{transform:'none'}],
      {duration:210,easing:'cubic-bezier(.22,.7,.25,1)'});
  }
  // Touchscreens expose individual contacts. Trackpads normally report wheel deltas.
  let multi=null;
  body.addEventListener('touchstart',e=>{
    const touches=Array.from(e.touches);
    if(touches.length<2 || touches.length>3 || changingStudy ||
       touches.some(t=>!body.contains(t.target) || t.target.closest('a,button,input,textarea,select'))){
      multi=null;return;
    }
    cancelSwipe();
    multi={points:touches.map(t=>({id:t.identifier,x:t.clientX,y:t.clientY})),dx:0,
      art:touches.every(t=>t.target.closest('#case-art'))};
  },{passive:true});
  body.addEventListener('touchmove',e=>{
    if(!multi)return;
    const deltas=multi.points.map(p=>{
      const t=Array.from(e.touches).find(t=>t.identifier===p.id);
      return t && {x:t.clientX-p.x,y:t.clientY-p.y};
    });
    if(deltas.some(d=>!d)){multi=null;return}
    const dx=deltas.reduce((n,d)=>n+d.x,0)/deltas.length;
    // Require parallel movement. Leave pinch zoom and vertical scrolling to the browser.
    if(deltas.some(d=>Math.abs(d.x-dx)>32 || Math.abs(d.y)>Math.max(22,Math.abs(dx)*.7))){
      multi=null;return;
    }
    multi.dx=deltas.every(d=>d.x*dx>0 && Math.abs(d.x)>12)?dx:0;
  },{passive:true});
  body.addEventListener('touchend',()=>{
    const finished=multi;
    multi=null;
    if(finished && Math.abs(finished.dx)>=44)
      navigateSlide(finished.dx<0?1:-1,finished.art);
  },{passive:true});
  body.addEventListener('touchcancel',()=>{multi=null},{passive:true});
  let pairedGallery=null;
  function navigateSlide(step,onArt,offset=0){
    if(changingStudy || !dialog.open || dialog.classList.contains('leaving'))return;
    if(onArt && pairedGallery){
      resetSwipe();
      pairedGallery(step);
    }else changeStudy(neighbor(step),step,offset);
  }
  panel.addEventListener('pointerdown',e=>{
    if(!e.isPrimary){cancelSwipe();return}
    if(e.button!==0 || changingStudy || dialog.classList.contains('leaving') ||
       !body.contains(e.target) || e.target.closest('a,button,input,textarea,select'))return;
    // Mouse drags start on the preview so text remains selectable.
    if(e.pointerType==='mouse' && !e.target.closest('#case-art'))return;
    swipe={art:!!e.target.closest('#case-art'),id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,offset:0};
    body.setPointerCapture(e.pointerId);
  });
  body.addEventListener('pointermove',e=>{
    if(!swipe || swipe.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y;
    if(!swipe.horizontal){
      if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
      if(Math.abs(dx)<Math.abs(dy)*1.4){resetSwipe();return}
      swipe.horizontal=true;
      body.classList.add('swiping');
      hideSwipeHint();
    }
    if(!reduced.matches){
      swipe.offset=56*Math.tanh(dx/150);
      body.style.transform='translateX('+swipe.offset+'px)';
    }
  });
  body.addEventListener('pointerup',e=>{
    if(!swipe || swipe.id!==e.pointerId)return;
    const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y;
    const distance=Math.abs(dx);
    const fast=distance>=28 && e.timeStamp-swipe.time<220;
    if(distance<Math.abs(dy)*1.4 || (!fast && distance<Math.min(72,body.clientWidth*.16))){
      cancelSwipe();return;
    }
    const step=dx<0?1:-1;
    navigateSlide(step,swipe.art,swipe.offset);
  });
  for(const type of ['pointercancel','lostpointercapture']){
    body.addEventListener(type,e=>{if(swipe?.id===e.pointerId)cancelSwipe()});
  }
  // Ignore trackpad momentum after the first navigation in a gesture.
  panel.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey || swipe ||
       !e.deltaX || Math.abs(e.deltaX)<Math.abs(e.deltaY)*1.25)return;
    if(e.cancelable)e.preventDefault();
    if(e.timeStamp-wheelTime>180){wheelX=0;wheelUsed=false}
    wheelTime=e.timeStamp;
    if(wheelUsed || changingStudy)return;
    wheelX+=e.deltaX*(e.deltaMode===1?16:e.deltaMode===2?body.clientWidth:1);
    if(Math.abs(wheelX)<36)return;
    wheelUsed=true;
    navigateSlide(Math.sign(wheelX),!!e.target?.closest?.('#case-art'));
  },{passive:false});
  async function changeStudy(index,direction,from=0){
    if(changingStudy || !dialog.open || dialog.classList.contains('leaving'))return;
    resetSwipe();
    hideSwipeHint();
    changingStudy=true;
    const list=index===null;
    const wasList=dialog.classList.contains('index-open');
    const oldPanel=$(wasList?'#index-panel':'#case-panel');
    const newPanel=$(list?'#index-panel':'#case-panel');
    const bodyOnly=!list && !wasList;
    const move=(panel,offset,enter)=>(bodyOnly?panel.querySelector('.study-body'):panel).animate(
      [{opacity:0,transform:'translateX('+offset+'px)'},{opacity:1,transform:enter?'none':'translateX('+from+'px)'}],
      {duration:enter?340:155,direction:enter?'normal':'reverse',easing:'cubic-bezier(.22,.7,.25,1)'}
    ).finished;
    try{
      if(!reduced.matches)await move(oldPanel,from-direction*20,false);
      if(!dialog.open || dialog.classList.contains('leaving'))return;
      openPanel(list,null,index);
      const focusTarget=list?$('#directory [aria-current]'):wasList?$('#study-list'):(direction<0?$('.study-steps [data-step="-1"]'):$('.study-steps [data-step="1"]'));
      const visibleTarget=focusTarget.getClientRects().length?focusTarget:$('#study-list');
      visibleTarget.focus({preventScroll:true});
      if(!reduced.matches)await move(newPanel,direction*28,true);
    }finally{changingStudy=false}
  }
  $('#study-list').addEventListener('click',()=>changeStudy(null,-1));
  all('[data-step]').forEach(button=>button.addEventListener('click',()=>{
    const step=Number(button.dataset.step);
    changeStudy(neighbor(step),step);
  }));
  function fillIndex(){
    const directory=$('#directory');
    directory.replaceChildren();
    $('#index-count').textContent=String(collectionSize).padStart(2,'0');
    for(let i=0;i<collectionSize;i++){
      const link=document.createElement('button'), thumb=studyImage(i,'thumb-');
      link.type='button';
      if(i===studyIndex) link.setAttribute('aria-current','true');
      const label=document.createElement('span');
      label.className='directory-label';
      label.textContent=studyName(i);
      label.append($('#details svg').cloneNode(true));
      const sub=document.createElement('span');
      sub.className='directory-sub';
      sub.textContent=studyText(i)[0];
      link.append(thumb,label,sub);
      link.addEventListener('click',()=>changeStudy(i,1));
      directory.append(link);
    }
  }
  let certSlide=null, activeCert=null;
  const pairedCerts=new Set(['bnsp','camp']);
  const certificateImage=(cert,page)=>$('#cert-'+cert+(pairedCerts.has(cert)?'-'+page:''));
  function showCertificate(cert,page=1,offset=0){
    const view=$('#cert-view');
    const previous=view.querySelector('img:not([hidden]):not(.outgoing)');
    const selected=certificateImage(cert,page);
    if(dialog.open && previous===selected)return;
    if(certSlide)certSlide.finish();
    resetZoom();
    $('#certificate-title').textContent=selected.alt;
    all('#cert-view img').forEach(img=>img.hidden=img!==selected);
    $('#cert-view').setAttribute('aria-pressed','false');
    if(pairedCerts.has(cert)){
      if(dialog.open && previous && !reduced.matches){
        const direction=page===2?1:-1;
        const timing={duration:Math.max(180,440-2*Math.abs(offset)),easing:'cubic-bezier(.22,.75,.22,1)'};
        previous.hidden=false;
        previous.classList.add('outgoing');
        previous.setAttribute('aria-hidden','true');
        const out=previous.animate([{transform:'translateX('+offset+'%)'},{transform:'translateX('+(-direction*102)+'%)'}],timing);
        const enter=selected.animate([{transform:'translateX('+(direction*102+offset)+'%)'},{transform:'none'}],timing);
        certSlide={finish(){
          previous.hidden=true;
          previous.classList.remove('outgoing');
          previous.removeAttribute('aria-hidden');
          enter.onfinish=null;
          enter.cancel();
          out.cancel();
          certSlide=null;
        }};
        enter.onfinish=certSlide.finish;
      }
      $('#cert-pages .page-count').textContent='0'+page+' / 02';
      $('#prev-page').disabled=page===1;
      $('#next-page').disabled=page===2;
    }
  }
  $('#prev-page').addEventListener('click',()=>showCertificate(activeCert,1));
  $('#next-page').addEventListener('click',()=>showCertificate(activeCert,2));
  dialog.addEventListener('keydown',event=>{
    if(dialog.classList.contains('study-open')){
      if(!dialog.classList.contains('index-open') && ['ArrowLeft','ArrowRight'].includes(event.key) && !event.altKey && !event.metaKey){
        event.preventDefault();
        const step=event.key==='ArrowLeft'?-1:1;
        changeStudy(neighbor(step),step);
      }
      return;
    }
    if(drag || pinch || $('#cert-pages').hidden || !['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    showCertificate(activeCert,event.key==='ArrowLeft'?1:2);
  });
  function updateLiveSite(name){
    const link=$('#case-live');
    const raw=liveSites[name];
    let href='';
    if(typeof raw==='string' && /^https?:\/\//i.test(raw.trim())){
      try {
        const url=new URL(raw);
        if(!url.username && !url.password)href=url.href;
      } catch {}
    }
    link.hidden=!href;
    if(href)link.href=href;
    else link.removeAttribute('href');
  }
  function renderGallery(index){
    const art=$('#case-art'), project=catalog[index], lang=getLang();
    const cover=studyImage(index,'case-');
    art.replaceChildren(cover);
    $('#image-nav')?.remove();
    pairedGallery=null;
    if(!project.gallery?.length)return;
    const slides=[cover,...project.gallery.map(item=>{
      const image=new Image();
      image.alt=project.name+' — '+item[lang];
      image.src='./assets/projects/'+item.file;
      return image;
    })];
    const captions=[project.coverLabel?.[lang]||project.name,...project.gallery.map(item=>item[lang])];
    let current=0;
    const bar=document.createElement('div');
    bar.id='image-nav';
    const caption=document.createElement('span'), number=document.createElement('span');
    caption.setAttribute('aria-live','polite');
    number.className='image-count';
    function show(step){
      current=(current+step+slides.length)%slides.length;
      caption.textContent=captions[current];
      number.textContent=String(current+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
      if(!step)return;
      const image=slides[current];
      art.replaceChildren(image);
      if(!reduced.matches)image.animate(
        [{opacity:.35,transform:'translateX('+step*22+'px)'},{opacity:1,transform:'none'}],
        {duration:320,easing:'cubic-bezier(.22,.7,.25,1)'});
    }
    function control(step){
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label',copy[lang][step<0?'imagePrev':'imageNext']);
      button.append($('.study-steps [data-step="'+step+'"] svg').cloneNode(true));
      button.addEventListener('click',()=>show(step));
      return button;
    }
    bar.append(caption,control(-1),number,control(1));
    bar.addEventListener('keydown',e=>{
      if(e.altKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      e.stopPropagation();
      show(e.key==='ArrowLeft'?-1:1);
    });
    if(slides.length===2)pairedGallery=show;
    art.after(bar);
    show(0);
  }
  function renderStudy(index){
    updateLiveSite(studyName(index));
    const labels=copy[getLang()].studyLabels;
    const [category,...paragraphs]=studyText(index);
    $('#case-name').textContent=studyName(index);
    $('#case-category').textContent=category;
    $('#case-number').textContent=String(index+1).padStart(2,'0')+' / '+String(studyCount).padStart(2,'0');
    renderGallery(index);
    const rows=paragraphs.map((text,i)=>{
      const row=document.createElement('div');
      const title=document.createElement('h3');
      const body=document.createElement('p');
      title.textContent=labels[i];
      body.textContent=text;
      row.append(title,body);
      return row;
    });
    const scope=catalog[index].en.scope;
    if(Array.isArray(scope) && scope.length){
      const row=document.createElement('div');
      const heading=document.createElement('h3');
      heading.textContent=copy[getLang()].scopeLabel;
      const tags=document.createElement('ul');
      tags.className='skill-tags';
      tags.lang='en';
      for(const item of scope){
        const tag=document.createElement('li');
        tag.textContent=item;
        tags.append(tag);
      }
      row.append(heading,tags);
      rows.unshift(row);
    }
    $('#case-copy').replaceChildren(...rows);
  }
  function openPanel(list,cert=null,index=getCurrent()){
    if(isTurning()) {
      cancelTurn();
      render();
    }
    if(!dialog.open || !list)studyIndex=index;
    if(list)studyCount=collectionSize;
    else if(!dialog.open)studyCount=count;
    if(list)fillIndex();
    $('#case-panel').hidden=list||!!cert;
    $('#certificate-panel').hidden=!cert;
    dialog.classList.toggle('certificate-open',!!cert);
    activeCert=cert;
    $('#cert-pages').hidden=!pairedCerts.has(cert);
    if(cert)showCertificate(cert);
    $('#index-panel').hidden=!list;
    dialog.classList.toggle('index-open',list);
    dialog.setAttribute('aria-labelledby',cert?'certificate-title':list?'index-title':'case-name');
    dialog.classList.toggle('study-open',!cert);
    if(!list && !cert)renderStudy(index);
    if(!dialog.open)dialog.showModal();
    if(!list && !cert)showSwipeHint();
    dialog.scrollTop=0;
    if(list && index===null){
      const tile=$('#directory [aria-current]');
      if(tile.offsetTop+tile.offsetHeight>dialog.clientHeight)
        dialog.scrollTop=tile.offsetTop-100;
    }
  }
  all('[data-cert]').forEach(button=>button.addEventListener('click',()=>openPanel(false,button.dataset.cert)));
  const certView=$('#cert-view');
  let enlarged=null, panX=0, panY=0, drag=null, dragged=false;
  function resetZoom(){
    if(enlarged)enlarged.style.transform='';
    enlarged=null;
    panX=panY=0;
    scaleFactor=1;
    fingers.clear();
    pinch=null;
    drag=null;
    certView.classList.remove('dragging');
    certView.setAttribute('aria-pressed','false');
  }
  function panCertificate(x,y){
    const limitX=enlarged.offsetWidth*(scaleFactor-1)/2;
    const limitY=enlarged.offsetHeight*(scaleFactor-1)/2;
    panX=Math.max(-limitX,Math.min(limitX,x));
    panY=Math.max(-limitY,Math.min(limitY,y));
    enlarged.style.transform='translate3d('+panX+'px,'+panY+'px,0) scale('+scaleFactor+')';
  }
  let scaleFactor=1, pinch=null, wheelEnd;
  const fingers=new Map();
  function gestureZoom(next,x,y,fromX=x,fromY=y){
    if(certSlide)certSlide.finish();
    const bounds=certView.getBoundingClientRect();
    const cx=bounds.left+bounds.width/2, cy=bounds.top+bounds.height/2;
    const scale=Math.min(5,Math.max(1,next));
    const ratio=scale/scaleFactor;
    scaleFactor=scale;
    certView.classList.add('dragging');
    enlarged=certView.querySelector('img:not([hidden])');
    certView.setAttribute('aria-pressed',String(scale>1));
    panCertificate(x-cx-(fromX-cx-panX)*ratio,y-cy-(fromY-cy-panY)*ratio);
    if(scale===1)enlarged=null;
  }
  function fingerMetrics(){
    const [a,b]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  let certWheelX=0, certWheelTime=-Infinity, certWheelUsed=false;
  certView.addEventListener('wheel',event=>{
    if(fingers.size || drag)return;
    if(!event.ctrlKey){
      if(enlarged || !pairedCerts.has(activeCert) || event.metaKey || event.altKey ||
         !event.deltaX || Math.abs(event.deltaX)<Math.abs(event.deltaY)*1.4)return;
      event.preventDefault();
      event.stopPropagation();
      if(event.timeStamp-certWheelTime>180){certWheelX=0;certWheelUsed=false}
      certWheelTime=event.timeStamp;
      if(certWheelUsed)return;
      certWheelX+=event.deltaX*(event.deltaMode===1?16:event.deltaMode===2?certView.clientWidth:1);
      if(Math.abs(certWheelX)>=40){
        certWheelUsed=true;
        showCertificate(activeCert,certWheelX>0?2:1);
      }
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    gestureZoom(scaleFactor*Math.exp(-event.deltaY*.01),event.clientX,event.clientY);
    clearTimeout(wheelEnd);
    wheelEnd=setTimeout(()=>certView.classList.remove('dragging'),120);
  },{passive:false});
  certView.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch')return;
    fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    certView.setPointerCapture(event.pointerId);
    if(fingers.size!==2)return;
    if(drag)releaseCertificate({pointerId:drag.id,type:'pointercancel'});
    if(certSlide)certSlide.finish();
    dragged=true;
    pinch=fingerMetrics();
  });
  certView.addEventListener('pointermove',event=>{
    if(!fingers.has(event.pointerId))return;
    fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(!pinch || fingers.size<2)return;
    const next=fingerMetrics();
    gestureZoom(scaleFactor*next.d/pinch.d,next.x,next.y,pinch.x,pinch.y);
    pinch=next;
  });
  function liftFinger(event){
    if(!fingers.delete(event.pointerId))return;
    if(pinch && fingers.size<2){
      pinch=null;
      certView.classList.remove('dragging');
    }
  }
  certView.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    dragged=false;
    if(!enlarged && $('#cert-pages').hidden)return;
    if(certSlide)certSlide.finish();
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:panX,top:panY};
    if(!enlarged){
      const first=certificateImage(activeCert,1), second=certificateImage(activeCert,2);
      const forward=!first.hidden;
      Object.assign(drag,{current:forward?first:second,other:forward?second:first,
        direction:forward?1:-1,start:event.timeStamp,width:certView.clientWidth,offset:0});
    }
    certView.setPointerCapture(event.pointerId);
  });
  certView.addEventListener('pointermove',event=>{
    if(!drag || drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x, dy=event.clientY-drag.y;
    if(!dragged && Math.hypot(dx,dy)<5)return;
    dragged=true;
    if(!drag.current){
      certView.classList.add('dragging');
      panCertificate(drag.left+dx,drag.top+dy);
      return;
    }
    if(!drag.horizontal && Math.abs(dx)<Math.abs(dy)*1.25)return;
    drag.horizontal=true;
    certView.classList.add('dragging');
    const {current,other,direction,width}=drag;
    const distance=-direction*dx;
    const progress=Math.min(102,100*distance/width);
    drag.offset=-direction*(progress<0?Math.max(-6,progress*.16):progress);
    other.classList.add('outgoing');
    other.setAttribute('aria-hidden','true');
    other.hidden=false;
    current.style.transform='translateX('+drag.offset+'%)';
    other.style.transform='translateX('+(direction*102+drag.offset)+'%)';
  });
  function releaseCertificate(event){
    if(!drag || event.pointerId!==drag.id)return;
    const {current,other,direction,offset,horizontal,start,width}=drag;
    drag=null;
    if(horizontal){
      const distance=-offset*direction*width/100;
      const advance=event.type==='pointerup' && (distance>Math.min(58,width*.14) ||
        (distance>22 && event.timeStamp-start<240));
      current.style.transform='';
      other.style.transform='';
      other.hidden=true;
      other.classList.remove('outgoing');
      other.removeAttribute('aria-hidden');
      if(advance)showCertificate(activeCert,direction===1?2:1,offset);
      else if(!reduced.matches){
        const rebound=current.animate([{transform:'translateX('+offset+'%)'},{transform:'none'}],
          {duration:230,easing:'ease-out'});
        certSlide={finish(){rebound.onfinish=null;rebound.cancel();certSlide=null}};
        rebound.onfinish=certSlide.finish;
      }
    }
    certView.classList.remove('dragging');
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    certView.addEventListener(type,liftFinger);
    certView.addEventListener(type,releaseCertificate);
  }
  certView.addEventListener('click',event=>{
    if(dragged && event.detail)return;
    if(certSlide)certSlide.finish();
    if(enlarged)return resetZoom();
    scaleFactor=2.25;
    enlarged=certView.querySelector('img:not([hidden])');
    const bounds=certView.getBoundingClientRect();
    const x=event.detail?bounds.left+bounds.width/2-event.clientX:0;
    const y=event.detail?bounds.top+bounds.height/2-event.clientY:0;
    certView.setAttribute('aria-pressed','true');
    panCertificate(x*(scaleFactor-1),y*(scaleFactor-1));
  });
  addEventListener('resize',()=>{if(enlarged)resetZoom()});
  deck.addEventListener('click',event=>{
    if(dialog.open || isTurning())return;
    if(deck.classList.contains('sliding'))return openPanel(false);
    if(!deck.classList.contains('interactive'))return;
    const card=event.target.closest('.preview,.lifted');
    const index=Math.max(cards.indexOf(card),lifted.indexOf(card));
    if(index>=0){
      setFront(-1);
      openPanel(false,null,index);
    }
  });
  $('#details').addEventListener('click',()=>openPanel(false));
  $('#browse').addEventListener('click',()=>openPanel(true));
  function closePanel(){
    multi=null;
    hideSwipeHint();
    resetSwipe();
    if(dialog.classList.contains('leaving'))return;
    if(drag)releaseCertificate({pointerId:drag.id,type:'pointercancel'});
    if(certSlide)certSlide.finish();
    if(dialog.classList.contains('study-open') && !reduced.matches){
      dialog.classList.add('leaving');
      const finish=()=>{
        dialog.close();
        dialog.classList.remove('leaving');
      };
      dialog.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(5vh)'}],
        {duration:300,easing:'cubic-bezier(.4,0,.7,1)'}).finished.then(finish,finish);
      return;
    }
    if(!dialog.classList.contains('certificate-open') || reduced.matches){
      dialog.close();
      return;
    }
    dialog.classList.add('leaving');
    const exit=dialog.getAnimations().find(animation=>animation.animationName==='certExit');
    const finish=()=>{
      dialog.close();
      dialog.classList.remove('leaving');
    };
    if(exit)exit.finished.then(finish,finish);
    else finish();
  }
  dialog.querySelectorAll('.close,[data-close]').forEach(button=>button.addEventListener('click',closePanel));
  dialog.addEventListener('click',event=>{if(event.target===dialog)closePanel()});
  dialog.addEventListener('cancel',event=>{
    if(dialog.classList.contains('certificate-open') || dialog.classList.contains('study-open')){
      event.preventDefault();
      closePanel();
    }
  });
}
