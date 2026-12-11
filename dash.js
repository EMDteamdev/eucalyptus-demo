
(function(){
'use strict';
const CLE='euc_demandes', $=(s,r)=>(r||document).querySelector(s);
const ETAPES=[
  {k:'nouvelle', t:'À rappeler',        c:'#9cc163', aide:'Nouvelles demandes. À appeler en premier.', suite:'Appelé'},
  {k:'appele',   t:'Appelé',            c:'#c9a26b', aide:'Vous avez parlé au client. Soumission à préparer.', suite:'Soumission envoyée'},
  {k:'soumis',   t:'Soumission envoyée',c:'#7fb3c8', aide:'Le client a le prix. En attente de sa réponse.', suite:'Gagné'},
  {k:'gagne',    t:'Gagné',             c:'#e8dfa0', aide:'Projets confirmés.', suite:''},
  {k:'perdu',    t:'Perdu',             c:'#8a7f70', aide:'Demandes sans suite.', suite:''},
  {k:'refuse',   t:'Hors critères',     c:'#c98d76', aide:'Projets qui ne correspondent pas à ce que vous prenez. Le client reçoit un courriel poli.', suite:''}
];
const FERME=k=>k==='perdu'||k==='refuse';
function courrielRefus(d){ const p=String(d.nom||'').trim().split(/\s+/)[0]||''; return 'Bonjour'+(p?' '+p:'')+',\n\nMerci d\'avoir pensé à Eucalyptus Ébénisterie pour votre projet'+(d.projet?' ('+d.projet.toLowerCase()+')':'')+'.\n\nAprès l\'avoir regardé, il ne correspond pas au type de projets que nous prenons à l\'atelier en ce moment. Nous préférons vous le dire rapidement, pour que vous puissiez trouver la bonne équipe sans perdre de temps.\n\nBonne chance dans votre projet,\n\nSébastien Labbé\nEucalyptus Ébénisterie' }
const E=Object.fromEntries(ETAPES.map((e,i)=>[e.k,Object.assign(e,{i})]));
const H=3600e3, J=24*H, t0=Date.now();
const EX=[
  {budget:'30 000 à 50 000 $',nom:'Julie Bergeron',tel:'450 555-0142',courriel:'julie.exemple@exemple.ca',ville:'Saint-Hyacinthe',projet:'Cuisine',secteur:'Résidentiel',type:'Rénovation',quand:'Dans les 3 mois',essence:'Érable',rappel:'En après-midi',msg:'On refait la cuisine au complet, avec un îlot. On aimerait voir des exemples de portes.',statut:'nouvelle',cree:t0-2*H},
  {nom:'Marc-André Lussier',tel:'450 555-0117',courriel:'',ville:'Sainte-Madeleine',projet:'Escalier',secteur:'Résidentiel',type:'Construction neuve',quand:'Dès que possible',essence:'Chêne',rappel:'Le matin',msg:'',statut:'nouvelle',cree:t0-20*H},
  {nom:'Café du Marché',tel:'450 555-0188',courriel:'info.exemple@exemple.ca',ville:'Saint-Hyacinthe',projet:'Meuble sur mesure',secteur:'Commercial',type:'Aménagement',quand:'Dans les 6 mois',essence:'',rappel:'N\'importe quand',msg:'Comptoir de service et tablettes murales.',statut:'appele',cree:t0-3*J,notes:'Rencontre sur place prévue.'},
  {nom:'Sophie Gagnon',tel:'450 555-0163',courriel:'sophie.exemple@exemple.ca',ville:'Saint-Pie',projet:'Cuisine',secteur:'Résidentiel',type:'Rénovation',quand:'Dans les 3 mois',essence:'Merisier',rappel:'Sur l\'heure du midi',msg:'',statut:'soumis',cree:t0-8*J,notes:'Soumission envoyée. Relancer la semaine prochaine.'},
  {nom:'Pierre Desrosiers',tel:'450 555-0129',courriel:'',ville:'La Présentation',projet:'Garde-manger',secteur:'Résidentiel',type:'Rénovation',quand:'Dès que possible',essence:'Érable',rappel:'Le matin',msg:'',statut:'gagne',cree:t0-15*J,notes:'Installation à planifier.'},
  {nom:'Luc Tremblay',tel:'450 555-0171',courriel:'luc.exemple@exemple.ca',ville:'Granby',projet:'Cuisine',secteur:'Résidentiel',type:'Rénovation',quand:'Dès que possible',essence:'',budget:'Moins de 10 000 $',rappel:'N\'importe quand',msg:'J\'ai déjà acheté mes armoires en magasin, je cherche seulement quelqu\'un pour les installer.',statut:'refuse',cree:t0-5*J,notes:'Installation seulement : hors critères.'}
];
const VUE=document.body.dataset.vue||'pipeline';
let D=[], q='', actif='nouvelle', courant=null, perdu=false, annule=null, fl='toutes';
const lire=()=>{try{D=JSON.parse(localStorage.getItem(CLE)||'[]')}catch(e){D=[]} if(!Array.isArray(D)) D=[]};
const ecrire=()=>{try{localStorage.setItem(CLE,JSON.stringify(D))}catch(e){}};
const uid=()=>'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function semer(force){ if(!force && localStorage.getItem(CLE+'_seme2')) return; D=D.filter(d=>!d.exemple).concat(EX.map(x=>Object.assign({id:uid(),exemple:true,notes:''},x))); localStorage.setItem(CLE+'_seme2','1'); ecrire(); }
const el=(tag,cls,txt)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e};
const ico=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
const I={tel:'<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',fl:'<path d="M5 12h14M13 6l6 6-6 6"/>',h:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',lieu:'<path d="M12 21s7-6.200 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>'};
function depuis(ts){ const m=Math.max(0,Date.now()-ts)/60e3; if(m<2) return 'À l\'instant'; if(m<60) return 'Il y a '+Math.round(m)+' min'; const h=m/60; if(h<24) return 'Il y a '+Math.round(h)+' h'; const j=Math.round(h/24); return j===1?'Hier':'Il y a '+j+' jours' }
const telHref=t=>'tel:+1'+String(t||'').replace(/\D/g,'').slice(-10);
const filtre=d=>{ if(!q) return true; return [d.nom,d.ville,d.projet,d.secteur,d.tel,d.courriel].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').includes(q) };

function carte(d){
  const e=E[d.statut]||E.nouvelle, c=el('div','card'); c.style.setProperty('--c',e.c); c.tabIndex=0; c.setAttribute('role','button'); c.draggable=true; c.dataset.id=d.id;
  c.setAttribute('aria-label','Ouvrir la demande de '+d.nom);
  const l1=el('div','l1'); l1.append(el('span','nom',d.nom)); if(d.exemple) l1.append(el('span','ex','Exemple')); c.append(l1);
  const pj=el('div','pj',d.projet||'Projet à préciser'); if(d.secteur){ pj.append(' '); pj.append(el('small','', '· '+d.secteur)) } c.append(pj);
  const m=el('div','meta'); const a=el('span'); a.innerHTML=ico(I.h); a.append(depuis(d.cree)); m.append(a);
  if(d.ville){ const v=el('span'); v.innerHTML=ico(I.lieu); v.append(d.ville); m.append(v) }
  if(d.statut==='nouvelle'&&d.rappel){ const r=el('span'); r.innerHTML=ico(I.tel); r.append(d.rappel); m.append(r) }
  c.append(m);
  const acts=el('div','acts');
  if(d.statut==='nouvelle'){ const t=el('a','mini go'); t.href=telHref(d.tel); t.innerHTML=ico(I.tel); t.append('Appeler'); t.addEventListener('click',ev=>ev.stopPropagation()); acts.append(t) }
  if(e.suite){ const b=el('button','mini'+(d.statut==='nouvelle'?'':' go')); b.type='button'; b.append(e.suite+' '); b.insertAdjacentHTML('beforeend',ico(I.fl)); b.addEventListener('click',ev=>{ev.stopPropagation(); bouger(d.id,ETAPES[e.i+1].k)}); acts.append(b) }
  if(d.statut==='nouvelle'){ const r=el('button','mini non'); r.type='button'; r.append('Hors critères'); r.title='Refuser poliment ce projet'; r.addEventListener('click',ev=>{ev.stopPropagation(); bouger(d.id,'refuse')}); acts.append(r) }
  if(acts.children.length) c.append(acts);
  c.addEventListener('click',()=>ouvrir(d.id));
  c.addEventListener('keydown',ev=>{ if((ev.key==='Enter'||ev.key===' ')&&ev.target===c){ev.preventDefault(); ouvrir(d.id)} });
  c.addEventListener('dragstart',ev=>{ev.dataTransfer.setData('text/plain',d.id); ev.dataTransfer.effectAllowed='move'; c.classList.add('drag')});
  c.addEventListener('dragend',()=>c.classList.remove('drag'));
  return c;
}
function rendre(){
  const vis=D.filter(filtre), n=k=>D.filter(d=>d.statut===k).length;
  // compteurs
  const K=$('#kpis'); K.innerHTML='';
  [['nouvelle','à rappeler','Nouvelles demandes'],['appele','en discussion','Clients appelés'],['soumis','en attente','Soumissions envoyées'],['gagne','confirmés','Projets gagnés']].forEach(([k,s,t],i)=>{
    const d=el('div','kpi'+(i===0&&n(k)?' vif':'')); d.append(el('b','',String(n(k)))); const sp=el('span'); sp.append(el('strong','',t)); sp.append(s); d.append(sp); K.append(d) });
  const nn=n('nouvelle'); const nb=$('#nb'); if(nb){ nb.textContent=String(nn); nb.hidden=!nn } $('#resume').textContent=nn?(nn===1?'1 personne attend votre appel.':nn+' personnes attendent votre appel.'):'Personne n\'attend d\'appel en ce moment.';
  if(VUE==='liste'){ rendreListe(vis); } else {
  // colonnes
  const cols=ETAPES.filter(e=>!FERME(e.k)||perdu), B=$('#board'), T=$('#tabs'); B.innerHTML=''; T.innerHTML='';
  if(!cols.some(e=>e.k===actif)) actif='nouvelle';
  B.style.gridTemplateColumns=''; B.style.overflowX=''; if(perdu&&innerWidth>1100){ B.style.gridTemplateColumns='repeat(6,minmax(210px,1fr))'; B.style.overflowX='auto' }
  cols.forEach(e=>{
    const liste=vis.filter(d=>d.statut===e.k).sort((a,b)=>b.cree-a.cree);
    const tab=el('button','tab'); tab.type='button'; tab.setAttribute('role','tab'); tab.setAttribute('aria-selected',String(actif===e.k)); tab.append(e.t); tab.append(el('i','',String(liste.length))); tab.addEventListener('click',()=>{actif=e.k; rendre()}); T.append(tab);
    const col=el('section','col'+(actif===e.k?' actif':'')); col.style.setProperty('--c',e.c); col.dataset.k=e.k;
    const h=el('h2'); h.append(el('span','dot')); h.append(e.t); h.append(el('i','',String(liste.length))); col.append(h); col.append(el('p','aide',e.aide));
    const cs=el('div','cards'); if(liste.length) liste.forEach(d=>cs.append(carte(d))); else cs.append(el('div','vide',q?'Aucun résultat pour cette recherche.':(e.k==='nouvelle'?'Aucune nouvelle demande. Les prochaines arriveront ici.':'Rien ici pour l\'instant.')));
    col.append(cs);
    col.addEventListener('dragover',ev=>{ev.preventDefault(); col.classList.add('over')});
    col.addEventListener('dragleave',ev=>{ if(!col.contains(ev.relatedTarget)) col.classList.remove('over') });
    col.addEventListener('drop',ev=>{ev.preventDefault(); col.classList.remove('over'); const id=ev.dataTransfer.getData('text/plain'); if(id) bouger(id,e.k)});
    B.append(col);
  });
  }
  const np=n('perdu')+n('refuse'); $('#voirPerdu').textContent=perdu?'Masquer les demandes fermées':'Voir les demandes fermées ('+np+')'; $('#voirPerdu').hidden=VUE==='liste'||(!np&&!perdu);
  const ex=D.some(d=>d.exemple); $('#retirerEx').hidden=!ex; $('#remettreEx').hidden=ex;
}
function rendreListe(vis){
  const T=$('#tabs'), B=$('#board'); T.innerHTML=''; B.innerHTML='';
  [{k:'toutes',t:'Toutes'}].concat(ETAPES).forEach(e=>{ const nb=e.k==='toutes'?vis.length:vis.filter(d=>d.statut===e.k).length;
    const tab=el('button','tab'); tab.type='button'; tab.setAttribute('role','tab'); tab.setAttribute('aria-selected',String(fl===e.k)); tab.append(e.t); tab.append(el('i','',String(nb))); tab.addEventListener('click',()=>{fl=e.k; rendre()}); T.append(tab) });
  const liste=vis.filter(d=>fl==='toutes'||d.statut===fl).sort((a,b)=>(a.statut==='nouvelle'?0:1)-(b.statut==='nouvelle'?0:1)||b.cree-a.cree);
  const R=el('div','rows'); const h=el('div','rowh'); ['Client et projet','Ville','Reçue','Quand appeler','Étape',''].forEach(t=>h.append(el('span','',t))); R.append(h);
  if(!liste.length) R.append(el('div','vide',q?'Aucun résultat pour cette recherche.':(fl==='toutes'?'Aucune demande pour l\'instant. Celles faites sur le site arriveront ici.':'Aucune demande à cette étape.')));
  liste.forEach(d=>{ const e=E[d.statut]||E.nouvelle, r=el('div','row'); r.tabIndex=0; r.setAttribute('role','button'); r.setAttribute('aria-label','Ouvrir la demande de '+d.nom);
    const qui=el('div','qui'), l1=el('div','l1'); l1.append(el('span','nom',d.nom)); if(d.exemple) l1.append(el('span','ex','Exemple')); qui.append(l1); qui.append(el('div','pj',[d.projet||'Projet à préciser',d.secteur].filter(Boolean).join(' · '))); r.append(qui);
    r.append(el('span','c ville',d.ville||'')); r.append(el('span','c recu',depuis(d.cree)));
    const rap=el('span','c rap'); if(d.rappel){ rap.append(el('small','','À appeler : ')); rap.append(d.rappel) } r.append(rap);
    const st=el('span','st'), bd=el('span','badge'); bd.style.setProperty('--c',e.c); bd.append(el('i')); bd.append(e.t); st.append(bd); r.append(st);
    const ap=el('span','ap'), t=el('a','mini'+(d.statut==='nouvelle'?' go':'')); t.href=telHref(d.tel); t.innerHTML=ico(I.tel); t.append('Appeler'); t.addEventListener('click',ev=>ev.stopPropagation()); ap.append(t); r.append(ap);
    r.addEventListener('click',()=>ouvrir(d.id)); r.addEventListener('keydown',ev=>{ if((ev.key==='Enter'||ev.key===' ')&&ev.target===r){ev.preventDefault(); ouvrir(d.id)} });
    R.append(r) });
  B.append(R);
}
function bouger(id,k){ const d=D.find(x=>x.id===id); if(!d||d.statut===k) return; const avant=d.statut; d.statut=k; ecrire(); rendre(); if(courant===id) remplir(d);
  dire(k==='refuse'?d.nom+' : hors critères. Courriel de refus préparé (démo, rien n\'est envoyé).':d.nom+' : '+E[k].t.toLowerCase(),()=>{d.statut=avant; ecrire(); rendre(); if(courant===id) remplir(d)}) }
let tt=0; function dire(msg,undo){ const t=$('#toast'); t.firstElementChild.textContent=msg; const b=t.lastElementChild; b.hidden=!undo; annule=undo||null; t.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('on'),4200) }
$('#toast').lastElementChild.addEventListener('click',()=>{ if(annule){annule(); annule=null} $('#toast').classList.remove('on') });

// fiche
let dernierFocus=null;
function remplir(d){
  $('#f-nom').textContent=d.nom; $('#f-sous').textContent='Reçue '+depuis(d.cree).toLowerCase()+(d.exemple?' · exemple de démonstration':'');
  const t=$('#f-tel'); t.href=telHref(d.tel); t.lastElementChild.textContent=d.tel||'Appeler';
  const m=$('#f-mail'); if(d.courriel){ m.href='mailto:'+encodeURIComponent(d.courriel).replace(/%40/g,'@'); m.setAttribute('aria-disabled','false') } else { m.removeAttribute('href'); m.setAttribute('aria-disabled','true') }
  const et=$('#f-etat'); et.innerHTML=''; ETAPES.forEach(e=>{ const b=el('button'); b.type='button'; b.style.setProperty('--c',e.c); b.setAttribute('aria-pressed',String(d.statut===e.k)); b.append(el('span','dot')); b.append(e.t); b.addEventListener('click',()=>bouger(d.id,e.k)); et.append(b) });
  const info=$('#f-info'); info.innerHTML=''; [['Projet',d.projet],['Secteur',d.secteur],['Type',d.type],['Échéancier',d.quand],['Essence',d.essence],['Budget',d.budget],['À rappeler',d.rappel],['Téléphone',d.tel],['Courriel',d.courriel],['Ville',d.ville]].filter(x=>x[1]).forEach(([a,b])=>{ const r=el('div'); r.append(el('dt','',a)); r.append(el('dd','',b)); info.append(r) });
  let rf=$('#f-refus'); if(!rf){ rf=el('div','refus'); rf.id='f-refus'; rf.append(el('p','lab','Courriel envoyé au client')); rf.append(el('p','msg')); rf.append(el('p','demo','Démo : rien n\'est envoyé. Une fois branché, ce courriel part tout seul dès que vous classez une demande « Hors critères ».')); $('#f-etat').after(rf) }
  rf.hidden=d.statut!=='refuse'; rf.children[1].textContent=courrielRefus(d);
  $('#f-msgbox').hidden=!d.msg; $('#f-msg').textContent=d.msg||''; $('#f-notes').value=d.notes||'';
}
function ouvrir(id){ const d=D.find(x=>x.id===id); if(!d) return; courant=id; dernierFocus=document.activeElement; remplir(d); document.body.classList.add('ouvert'); $('#fiche').setAttribute('aria-hidden','false'); $('#fermer').focus() }
function fermer(){ document.body.classList.remove('ouvert'); $('#fiche').setAttribute('aria-hidden','true'); courant=null; if(dernierFocus&&dernierFocus.isConnected) dernierFocus.focus() }
$('#fermer').addEventListener('click',fermer); $('#voile').addEventListener('click',fermer);
addEventListener('keydown',e=>{ if(e.key==='Escape'&&courant) fermer() });
let ts=0; $('#f-notes').addEventListener('input',e=>{ const d=D.find(x=>x.id===courant); if(!d) return; d.notes=e.target.value; clearTimeout(ts); ts=setTimeout(()=>{ecrire(); const s=$('#sauve'); s.classList.add('on'); setTimeout(()=>s.classList.remove('on'),1600)},350) });
$('#f-suppr').addEventListener('click',()=>{ const i=D.findIndex(x=>x.id===courant); if(i<0) return; const d=D[i]; D.splice(i,1); ecrire(); fermer(); rendre(); dire('Demande de '+d.nom+' supprimée',()=>{D.splice(i,0,d); ecrire(); rendre()}) });

$('#q').addEventListener('input',e=>{ q=e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); rendre() });
$('#voirPerdu').addEventListener('click',()=>{ perdu=!perdu; if(perdu) actif='refuse'; rendre() });
$('#retirerEx').addEventListener('click',()=>{ const garde=D.filter(d=>d.exemple); D=D.filter(d=>!d.exemple); ecrire(); rendre(); dire('Exemples retirés',()=>{D=D.concat(garde); ecrire(); rendre()}) });
$('#remettreEx').addEventListener('click',()=>{ semer(true); rendre() });
addEventListener('storage',e=>{ if(e.key===CLE){ lire(); rendre() } });   // une demande faite dans un autre onglet apparaît tout de suite
let lw=innerWidth; addEventListener('resize',()=>{ if(innerWidth!==lw){lw=innerWidth; rendre()} });

lire(); semer(false); lire(); rendre();
const h=location.hash.slice(1); if(h&&D.some(d=>d.id===h)) ouvrir(h);
window.__dash={get D(){return D}};
})();
