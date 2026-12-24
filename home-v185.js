/* V185: decorate existing home tiles in place; preserve their event listeners and data. */
(() => {
  const map = [
    ['나의 건강기록','health'],['오늘의 날씨','weather'],['오늘의 달','moon'],
    ['계절과 절기','season'],['오늘의 별자리','zodiac'],['해와 하늘','sun'],
    ['오늘의 음력','lunar'],['오늘의 꽃','flower'],['지난해 오늘의 나','memory']
  ];
  function decorate() {
    const grid=document.querySelector('#todayAtlas .v37-home-cards>.ta-grid');
    if(!grid)return;
    for(const card of grid.querySelectorAll(':scope > .ta-card')) {
      const heading=card.querySelector('h3');if(!heading)continue;
      const label=heading.textContent.trim();
      const item=map.find(([title])=>label.includes(title));if(!item)continue;
      card.dataset.homeTile=item[1];
      // The illustration already contains the category icon. Keep the live text separately.
      if(label!==item[0])heading.textContent=item[0];
    }
  }
  // All original V184 initializers run first; no event handlers are replaced.
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(decorate,0));
  else decorate();
})();
