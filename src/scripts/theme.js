export function setupTheme({$,copy,reduced,getLang}) {
  const themePicker=$('#theme');
  const deviceTheme=matchMedia('(prefers-color-scheme: light)');
  const rootTheme=document.documentElement.dataset;
  function applyTheme(){
    const mode=rootTheme.preference || (deviceTheme.matches?'light':'dark');
    rootTheme.theme=mode;
    $('meta[name=theme-color]').content=mode==='light'?'#f8faff':'#0a0e16';
    themePicker.title=copy[getLang()][mode==='light'?'dark':'light'];
    themePicker.setAttribute('aria-label',themePicker.title);
  }
  deviceTheme.addEventListener?.('change',applyTheme);
  let activeReveal=null;
  themePicker.addEventListener('click',()=>{
    rootTheme.preference=(rootTheme.preference || rootTheme.theme)==='light'?'dark':'light';
    try { localStorage.setItem('portfolio-theme',rootTheme.preference); } catch {}
    if(reduced.matches || !document.startViewTransition){
      applyTheme();
      return;
    }
    const rect=themePicker.getBoundingClientRect();
    const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
    const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)));
    const root=document.documentElement;
    root.style.setProperty('--theme-origin',x+'px '+y+'px');
    root.style.setProperty('--theme-radius',radius+'px');
    root.classList.add('theme-reveal');
    const reveal=document.startViewTransition(applyTheme);
    activeReveal=reveal;
    reveal.finished.finally(()=>{
      if(activeReveal!==reveal)return;
      root.classList.remove('theme-reveal');
      activeReveal=null;
    });
  });
  return applyTheme;
}
