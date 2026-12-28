export function setupAbout({$,all}) {
  const navbar = $(".nav");
  const logos=all('.tool-list button');
  function showToolName(active){
    logos.forEach(logo=>logo.classList.toggle('show-name',logo===active));
  }
  logos.forEach(logo=>{
    logo.addEventListener('pointerenter',e=>{
      if(e.pointerType==='touch')return;
      logo.classList.remove('dismissed');
      showToolName(logo);
    });
    logo.addEventListener('pointerleave',e=>{
      if(e.pointerType!=='touch')logo.classList.remove('show-name');
    });
    logo.addEventListener('pointerdown',e=>{
      logo.classList.remove('dismissed');
      if(e.pointerType==='touch')showToolName(logo.classList.contains('show-name')?null:logo);
    });
    logo.addEventListener('focus',()=>logo.classList.remove('dismissed'));
    logo.addEventListener('blur',()=>logo.classList.remove('show-name'));
  });
  const foldButtons=all('.fold h3 button');
  let foldFrame=0;
  foldButtons.forEach(button=>{
    button.addEventListener('click',()=>{
      const open=button.getAttribute('aria-expanded')!=='true';
      cancelAnimationFrame(foldFrame);
      const previous=foldButtons.find(item=>item.getAttribute('aria-expanded')==='true');
      const closing=previous && document.getElementById(previous.getAttribute('aria-controls'));
      foldButtons.forEach(item=>{
        const expanded=open && item===button;
        item.setAttribute('aria-expanded',String(expanded));
        document.getElementById(item.getAttribute('aria-controls')).inert=!expanded;
      });
      // Follow a collapsing row only if it would pull the new heading behind the navbar.
      if(open && closing && foldButtons.indexOf(previous)<foldButtons.indexOf(button)){
        const edge=navbar.getBoundingClientRect().bottom+16;
        const until=performance.now()+550;
        function keepVisible(now){
          const delta=button.getBoundingClientRect().top-edge;
          if(delta<-.5)scrollBy({top:delta,behavior:'instant'});
          if(closing.offsetHeight && now<until)foldFrame=requestAnimationFrame(keepVisible);
        }
        foldFrame=requestAnimationFrame(keepVisible);
      }
    });
  });
  const dismissTools=()=>logos.forEach(logo=>logo.classList.add('dismissed'));
  return {showToolName,dismissTools};
}
