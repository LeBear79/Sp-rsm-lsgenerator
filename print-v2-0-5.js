(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const img=v=>/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(v||'')||/^https:\/\//i.test(v||'')?'<img src="'+esc(v)+'" alt="Oppgavebilde">':'<span>Bilde mangler</span>';
  const media=m=>m?.kind==='image'?img(m.value):esc(m?.value);
  const letter=i=>String.fromCharCode(65+i);
  function question(q,i,key){
    let body='';
    if(q.type==='mc'){
      body=key?'<p>'+esc(q.answer||'Fasit mangler')+'</p>':(q.options||[]).map((o,j)=>'<div class="option">□ '+letter(j)+'. '+esc(o)+'</div>').join('');
    }else if(q.type==='drag'){
      const pairs=q.pairs||[];
      if(key) body=pairs.map(p=>'<div class="pair">'+media(p.card)+' <b>→</b> '+media(p.target)+'</div>').join('');
      else {
        const targets=pairs.map((p,j)=>({p,j})).reverse();
        body='<p>Skriv bokstaven til riktig kort ved hvert mål.</p><div class="columns"><div><b>Kort</b>'+pairs.map((p,j)=>'<div class="pair">'+letter(j)+'. '+media(p.card)+'</div>').join('')+'</div><div><b>Mål</b>'+targets.map(({p})=>'<div class="pair">____ '+media(p.target)+'</div>').join('')+'</div></div>';
      }
    }else if(q.type==='imageDrop'){
      const zones=(q.zones||[]).map(normalizeImageZone);
      const words=[...new Set([...(q.words||[]),...zones.map(z=>z.answer)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'nb'));
      body=(key?'':'<p>Ordbank: '+words.map(esc).join(' · ')+'</p>')+'<div class="stage">'+img(q.image)+zones.map((z,j)=>'<span class="marker" style="left:'+z.x+'%;top:'+z.y+'%">'+(j+1)+'</span>').join('')+'</div><div class="zoneanswers">'+zones.map((z,j)=>'<div>'+(j+1)+'. '+(key?esc(z.answer):'____________________')+'</div>').join('')+'</div>';
      if(key){const groups=new Map();zones.forEach((z,j)=>{if(z.group){const a=groups.get(z.group)||[];a.push(j+1);groups.set(z.group,a);}});for(const a of groups.values())if(a.length>1)body+='<p>Godkjente svar kan byttes mellom rutene '+a.join(', ')+'.</p>';}
    }else body=key?'<p class="model">'+esc(q.modelAnswer||'Ingen modellsvar lagt inn.')+'</p>':'<div class="line"></div>'.repeat(4);
    return '<section><h3>'+ (i+1)+'. '+esc(q.prompt)+'</h3>'+body+'</section>';
  }
  function printTask(code,mode){
    if(!document.body.classList.contains('teacher-auth')||!el('klAuth')?.classList.contains('hidden')||!el('klUser')?.textContent.startsWith('Lærer:'))return alert('Logg inn som lærer først.');
    const task=store.tasks[code];if(!task?.questions?.length)return alert('Fant ingen oppgaver.');
    const title=esc(task.title||'Oppgavesett');
    const page=key=>'<article class="'+(key&&mode==='both'?'newpage':'')+'"><h1>'+title+(key?' – fasit':'')+'</h1>'+(key?'':'<p>Navn: __________________________ &nbsp; Dato: ____________</p>')+task.questions.map((q,i)=>question(q,i,key)).join('')+'</article>';
    const w=window.open('','_blank');if(!w)return alert('Tillat popup-vinduer for å skrive ut.');
    w.opener=null;
    w.document.write('<!doctype html><html lang="nb"><head><meta charset="utf-8"><title>'+title+'</title><style>@page{size:A4;margin:16mm}body{font:12pt Arial,sans-serif;color:#111;max-width:180mm;margin:auto}h1{font-size:21pt}h3{font-size:12pt;margin:0 0 9px;white-space:pre-wrap}section{margin:0 0 20px;break-inside:avoid}p{margin:8px 0}.option{margin:6px 0}.line{height:26px;border-bottom:1px solid #aaa}.newpage{break-before:page}.columns{display:grid;grid-template-columns:1fr 1fr;gap:20px}.pair{display:flex;align-items:center;gap:8px;border:1px solid #bbb;padding:8px;margin:5px 0}.pair img{max-width:100px;max-height:80px;object-fit:contain}.stage{position:relative;width:fit-content;max-width:100%;margin:10px auto}.stage img{display:block;max-width:100%;max-height:125mm}.marker{position:absolute;transform:translate(-50%,-50%);background:white;border:2px solid black;border-radius:50%;padding:3px 6px;font-weight:bold}.zoneanswers{display:grid;grid-template-columns:1fr 1fr;gap:8px}.model{white-space:pre-wrap}button{padding:10px;margin:12px 0}@media print{button{display:none}body{max-width:none}.marker{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><button id="print">Skriv ut / lagre PDF</button>'+(mode==='key'?'':page(false))+(mode==='tasks'?'':page(true))+'</body></html>');
    w.document.close();w.document.getElementById('print').onclick=()=>w.print();
  }
  function controls(code){
    const box=document.createElement('span');box.className='kl-print-controls';box.style.cssText='display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center';
    const select=document.createElement('select');select.style.width='auto';select.setAttribute('aria-label','Utskriftsvalg');
    [['tasks','Kun oppgaver'],['key','Kun fasit'],['both','Oppgaver og fasit']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o);});
    const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Skriv ut';b.onclick=()=>printTask(code(),select.value);box.append(select,b);return box;
  }
  const editor=el('editorButtons');if(editor)editor.append(controls(()=>el('taskCreated').dataset.code));
  const archive=el('archiveList');
  function decorate(){archive.querySelectorAll('.task-actions').forEach(row=>{if(row.querySelector('.kl-print-controls'))return;const btn=row.querySelector('button');const match=btn?.getAttribute('onclick')?.match(/^openArchivedTask\('([^']+)'\)$/);if(match)row.append(controls(()=>match[1]));});}
  if(archive){new MutationObserver(decorate).observe(archive,{childList:true,subtree:true});decorate();}
})();