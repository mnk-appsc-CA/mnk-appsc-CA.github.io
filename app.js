'use strict';
const $=s=>document.querySelector(s);
const state={data:null,mode:'cards',month:'all',category:'all',q:'',starredOnly:false,pendingOnly:false,quizIdx:0,quizScore:0,quizAnswered:0,quizLocked:false};
const LS='appsc-progress-v1';
let progress={};
try{progress=JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){progress={}}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(progress))}catch(e){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const catLabel=k=>(state.data.categories.find(c=>c.key===k)||{}).labelTe||k;
const monthLabel=k=>(state.data.months.find(m=>m.key===k)||{}).labelTe||k;
function daysTo(dateStr){const now=new Date();const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());const d=new Date(dateStr+'T00:00:00');return Math.round((d-today)/86400000)}
function renderCountdowns(){
  $('#countdowns').innerHTML=state.data.exams.map(e=>{
    const n=daysTo(e.date);
    const txt=n>0?n+' రోజులు':(n===0?'ఈరోజే!':'పూర్తయింది');
    return `<div class="count"><b>${esc(txt)}</b><span>${esc(e.labelTe)}<br>${esc(e.dateTe)}</span></div>`;
  }).join('');
}
function chipRow(el,items,current,onPick){
  el.innerHTML='';
  items.forEach(it=>{
    const b=document.createElement('button');b.type='button';b.className='chip'+(it.key===current?' active':'');b.textContent=it.label;
    b.onclick=()=>{onPick(it.key)};el.appendChild(b);
  });
}
function renderChips(){
  const months=[{key:'all',label:'అన్ని నెలలు'}].concat(state.data.months.map(m=>({key:m.key,label:m.labelTe+(m.bigTopicOnly?' ★':'')})));
  chipRow($('#months'),months,state.month,k=>{state.month=k;state.quizIdx=0;render()});
  const cats=[{key:'all',label:'అన్ని వర్గాలు'}].concat(state.data.categories.map(c=>({key:c.key,label:c.labelTe})));
  chipRow($('#categories'),cats,state.category,k=>{state.category=k;state.quizIdx=0;render()});
  $('#onlyStarred').classList.toggle('active',state.starredOnly);
  $('#onlyPending').classList.toggle('active',state.pendingOnly);
}
function filtered(){
  const q=state.q.trim().toLowerCase();
  return state.data.items.filter(it=>{
    if(state.month!=='all'&&it.month!==state.month)return false;
    if(state.category!=='all'&&it.category!==state.category)return false;
    const p=progress[it.id]||{};
    if(state.starredOnly&&!p.starred)return false;
    if(state.pendingOnly&&p.done)return false;
    if(q){
      const hay=[it.titleTe,it.titleEn,it.whatTe,it.oneLinerTe,catLabel(it.category),(it.prelimsTe||[]).join(' ')].join(' ').toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  }).sort((a,b)=>b.date.localeCompare(a.date));
}
function renderProgress(items){
  const total=state.data.items.length;
  const done=state.data.items.filter(i=>(progress[i.id]||{}).done).length;
  const starred=state.data.items.filter(i=>(progress[i.id]||{}).starred).length;
  $('#progress').textContent=`చూపిస్తున్నవి: ${items.length} అంశాలు • మొత్తం ${total} • చదివినవి ${done} • ★ ${starred}`;
}
function cardHtml(it){
  const p=progress[it.id]||{};
  const letters=['A','B','C','D','E'];
  return `<article class="card${p.done?' done':''}" data-id="${esc(it.id)}">
    <div class="meta"><span class="tag">${esc(monthLabel(it.month))}${it.bigTopic?' ★':''}</span><span class="tag">${esc(catLabel(it.category))}</span><span>${esc(it.date)}</span></div>
    <h2>${esc(it.titleTe)}</h2>
    <p>${esc(it.whatTe)}</p>
    <h3>ప్రిలిమ్స్ ముఖ్యాంశాలు</h3><ul>${(it.prelimsTe||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <h3>మెయిన్స్ కోణం</h3><ul>${(it.mainsTe||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <p class="oneliner">గుర్తుపెట్టుకోండి: ${esc(it.oneLinerTe)}</p>
    <div class="mcq"><h3>సాధ్యమైన MCQ</h3><p>${esc(it.mcq.qTe)}</p>
      <ol type="A">${it.mcq.optionsTe.map(o=>`<li>${esc(o)}</li>`).join('')}</ol>
      <button class="reveal" type="button">సమాధానం చూడండి</button>
      <p class="answer" hidden>సమాధానం: ${letters[it.mcq.answerIndex]}. ${esc(it.mcq.optionsTe[it.mcq.answerIndex])}</p>
    </div>
    <div class="actions">
      <button class="act star${p.starred?' on':''}" type="button">${p.starred?'★ స్టార్ చేసారు':'☆ స్టార్ చేయండి'}</button>
      <button class="act donebtn${p.done?' done-on':''}" type="button">${p.done?'✓ చదివారు':'చదివినట్టు గుర్తించండి'}</button>
    </div>
    <p class="source">మూలం: <a href="${esc(it.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(it.sourceName)}</a></p>
  </article>`;
}
function renderCards(items){
  const el=$('#cards');
  el.innerHTML=items.map(cardHtml).join('');
  el.querySelectorAll('.card').forEach(card=>{
    const id=card.dataset.id;
    card.querySelector('.reveal').onclick=e=>{card.querySelector('.answer').hidden=false;e.target.hidden=true};
    card.querySelector('.star').onclick=()=>{progress[id]={...(progress[id]||{}),starred:!(progress[id]||{}).starred};save();render()};
    card.querySelector('.donebtn').onclick=()=>{progress[id]={...(progress[id]||{}),done:!(progress[id]||{}).done};save();render()};
  });
}
function renderOneliners(items){
  $('#oneliners').innerHTML=items.map(it=>`<div class="lineitem"><div class="meta"><span class="tag">${esc(monthLabel(it.month))}${it.bigTopic?' ★':''}</span><span class="tag">${esc(catLabel(it.category))}</span></div><strong>${esc(it.titleTe)}:</strong> ${esc(it.oneLinerTe)}</div>`).join('');
}
function renderQuiz(items){
  const el=$('#quiz');
  if(!items.length){el.innerHTML='';return}
  if(state.quizIdx>=items.length){
    el.innerHTML=`<div class="card"><p class="quizscore">క్విజ్ పూర్తయింది! స్కోరు: ${state.quizScore} / ${state.quizAnswered}</p><button class="quizbtn" id="quizRestart" type="button">మళ్లీ ప్రారంభించండి</button></div>`;
    $('#quizRestart').onclick=()=>{state.quizIdx=0;state.quizScore=0;state.quizAnswered=0;state.quizLocked=false;render()};
    return;
  }
  const it=items[state.quizIdx];const letters=['A','B','C','D','E'];
  el.innerHTML=`<div class="card">
    <p class="quizscore">ప్రశ్న ${state.quizIdx+1} / ${items.length} • స్కోరు ${state.quizScore}/${state.quizAnswered}</p>
    <div class="meta"><span class="tag">${esc(monthLabel(it.month))}</span><span class="tag">${esc(catLabel(it.category))}</span></div>
    <h2>${esc(it.mcq.qTe)}</h2>
    <div>${it.mcq.optionsTe.map((o,i)=>`<button class="quizopt" type="button" data-i="${i}">${letters[i]}. ${esc(o)}</button>`).join('')}</div>
    <p class="answer" id="quizFeedback" hidden></p>
    <button class="quizbtn" id="quizNext" type="button" hidden>తదుపరి ప్రశ్న →</button>
  </div>`;
  el.querySelectorAll('.quizopt').forEach(btn=>{
    btn.onclick=()=>{
      if(state.quizLocked)return;state.quizLocked=true;
      const i=Number(btn.dataset.i);const correct=i===it.mcq.answerIndex;
      state.quizAnswered++;if(correct)state.quizScore++;
      el.querySelectorAll('.quizopt').forEach((b,j)=>{if(j===it.mcq.answerIndex)b.classList.add('correct');else if(j===i)b.classList.add('wrong')});
      const fb=$('#quizFeedback');fb.hidden=false;
      fb.textContent=(correct?'✓ సరైనది! ':'✗ తప్పు. ')+'గుర్తుపెట్టుకోండి: '+it.oneLinerTe;
      fb.style.color=correct?'var(--good)':'var(--bad)';
      $('#quizNext').hidden=false;
    };
  });
  $('#quizNext').onclick=()=>{state.quizIdx++;state.quizLocked=false;render()};
}
function render(){
  if(!state.data)return;
  renderChips();
  const items=filtered();
  renderProgress(items);
  $('#cards').hidden=state.mode!=='cards';
  $('#oneliners').hidden=state.mode!=='oneliners';
  $('#quiz').hidden=state.mode!=='quiz';
  const empty=$('#empty');
  if(!items.length){
    empty.hidden=false;
    empty.textContent=(state.month==='2027-01'||state.month==='2027-02')
      ?'ఈ నెల అంశాలు రోజువారీ అప్‌డేట్లతో ఇక్కడ చేరుతాయి. ప్రతిరోజూ ఉదయం తర్వాత రిఫ్రెష్ చేయండి.'
      :'ఈ ఎంపికకు అంశాలు లేవు. నెల లేదా వర్గం మార్చి చూడండి.';
  }else empty.hidden=true;
  if(state.mode==='cards')renderCards(items);
  else if(state.mode==='oneliners')renderOneliners(items);
  else renderQuiz(items);
}
document.querySelectorAll('.mode').forEach(b=>{
  b.onclick=()=>{
    state.mode=b.dataset.mode;
    document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x===b));
    if(state.mode==='quiz'){state.quizIdx=0;state.quizScore=0;state.quizAnswered=0;state.quizLocked=false}
    render();window.scrollTo({top:0,behavior:'smooth'});
  };
});
$('#search').addEventListener('input',e=>{state.q=e.target.value;state.quizIdx=0;render()});
$('#onlyStarred').onclick=()=>{state.starredOnly=!state.starredOnly;render()};
$('#onlyPending').onclick=()=>{state.pendingOnly=!state.pendingOnly;render()};
fetch('data.json?v='+Date.now(),{cache:'no-store'})
  .then(r=>{if(!r.ok)throw new Error('data '+r.status);return r.json()})
  .then(d=>{
    state.data=d;$('#loading').hidden=true;
    $('#updated').textContent='చివరి అప్‌డేట్: '+d.updatedAtTe+' • మొత్తం '+d.items.length+' అంశాలు';
    renderCountdowns();render();
  })
  .catch(err=>{
    $('#loading').textContent='డేటా లోడ్ కాలేదు. ఇంటర్నెట్ చూసి పేజీ రిఫ్రెష్ చేయండి. ('+err.message+')';
  });
