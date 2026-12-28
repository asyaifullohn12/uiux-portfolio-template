export function setupHero({$,reduced}) {
  const hand=$('.hand');
  hand.addEventListener('animationend',()=>hand.classList.remove('waving'));
  $('.greeting').addEventListener('pointerenter',()=>{
    if(!reduced.matches)hand.classList.add('waving');
  });
  const clock=$('#local-clock');
  const wib=new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
  });
  let clockTimer;
  function malangTime(){
    clearTimeout(clockTimer);
    if(document.hidden)return;
    const now=new Date();
    clock.dateTime=now.toISOString();
    clock.textContent=wib.format(now)+' WIB';
    clockTimer=setTimeout(malangTime,1000-now.getMilliseconds());
  }
  document.addEventListener('visibilitychange',malangTime);
  malangTime();
}
