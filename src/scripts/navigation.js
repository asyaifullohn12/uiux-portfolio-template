export function setupNavigation({$,all,showToolName}) {
  const toTop=$('.to-top'), dock=$('.dock-anchor'), navbar=$('.nav'), menu=$('.nav-items'), more=$('.nav-more');
  let atTop=true, contactVisible=false, hovering=false, opened=false, leaveTimer;
  function updateMenu(){
    const compact=!atTop && !hovering && !opened;
    navbar.classList.toggle('compact',compact);
    menu.inert=compact;
    more.setAttribute('aria-expanded',String(!compact));
  }
  function updateDock(){
    const top=scrollY<=0;
    const hidden=top || contactVisible;
    if(dock.inert!==hidden)dock.inert=hidden;
    if(atTop===top)return;
    atTop=top;
    toTop.inert=top;
    if(top)opened=false;
    updateMenu();
  }
  if('IntersectionObserver' in window){
    const revealHeading=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)entry.target.classList.remove('arrived');
        else if(entry.intersectionRatio>=.15)entry.target.classList.add('arrived');
      }
    },{threshold:[0,.15]});
    all('#bio,.contact-title').forEach(heading=>{
      heading.classList.add('reveal-title');
      revealHeading.observe(heading);
    });
    const bioText=$('.bio-copy');
    bioText.classList.add('bio-ready');
    new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting)bioText.classList.remove('bio-visible');
        else if(entry.intersectionRatio>=.32)bioText.classList.add('bio-visible');
      }
    },{threshold:[0,.32]}).observe(bioText);
    new IntersectionObserver(entries=>{
      contactVisible=entries[entries.length-1].isIntersecting;
      updateDock();
    }).observe($('#kontak'));
  }
  navbar.addEventListener('pointerenter',event=>{
    if(event.pointerType==='touch')return;
    clearTimeout(leaveTimer);
    hovering=true;
    updateMenu();
  });
  navbar.addEventListener('pointerleave',event=>{
    if(event.pointerType==='touch')return;
    leaveTimer=setTimeout(()=>{hovering=false;updateMenu()},120);
  });
  more.addEventListener('click',event=>{
    opened=true;
    updateMenu();
    if(event.detail===0)$('#nav-items a').focus({preventScroll:true});
  });
  menu.addEventListener('focusin',event=>{
    if(event.target.matches(':focus-visible')){opened=true;updateMenu()}
  });
  navbar.addEventListener('focusout',event=>{
    if(event.target!==more && !navbar.contains(event.relatedTarget)){opened=false;updateMenu()}
  });
  navbar.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||atTop)return;
    opened=hovering=false;
    updateMenu();
    more.focus({preventScroll:true});
  });
  document.addEventListener('pointerdown',event=>{
    if(!event.target.closest('.tool-list button'))showToolName(null);
    if(opened && !navbar.contains(event.target)){opened=false;updateMenu()}
  });
  menu.addEventListener('click',event=>{
    if(event.target.closest('a')){opened=false;updateMenu()}
  });
  return {navbar,menu,updateDock};
}
