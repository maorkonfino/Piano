// ניווט משותף לכל הדפים: שורה ראשית + שורת משנה בתוך דפי התרגול
(function(){
  const cur = (location.pathname.split('/').pop() || 'index').replace(/\.html$/,'') || 'index';
  const PRACTICE = [['practice','קריאת תווים'],['ear','שמיעה'],['practice-degrees','מדרגות']];
  const inPractice = PRACTICE.some(p=>p[0]===cur);
  const MAIN = [['practice','תרגול',inPractice],['intervals','אינטרוולים'],['index','אקורדים'],['scales','סולמות'],['degrees','מדרגות'],['circle','מעגל הקווינטות'],['progression','מעבר בין אקורדים']];
  const href = k => k + '.html';
  let h = '<nav>' + MAIN.map(([k,t,on])=>`<a href="${href(k)}"${(on!==undefined?on:k===cur)?' class="on"':''}>${t}</a>`).join('') + '</nav>';
  if(inPractice) h += '<div class="subnav">' + PRACTICE.map(([k,t])=>`<a href="${href(k)}"${k===cur?' class="on"':''}>${t}</a>`).join('') + '</div>';
  const st = document.createElement('style');
  st.textContent = '.subnav{display:flex;gap:6px;margin:-4px 0 14px;direction:rtl;flex-wrap:wrap}.subnav a{padding:4px 14px;border-radius:999px;font-size:14px;border:1px solid var(--line);color:var(--mute);text-decoration:none;background:transparent}.subnav a.on{color:var(--accent);border-color:var(--accent);font-weight:700}';
  document.head.appendChild(st);
  document.currentScript.insertAdjacentHTML('beforebegin', h);
})();
