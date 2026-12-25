'use strict'

const paths = {
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 0 1 5.5.6c0 2.5-2.8 2.4-2.8 4.3M12 17h.01"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v1q0 5 4.5 5M17 5h4v1q0 5-4.5 5M12 14v4m-5 3h10m-8 0q0-3 3-3t3 3"/>',
  sound: '<path d="M11 4 5.8 9H2.5v6h3.3l5.2 5ZM15.5 8a5.7 5.7 0 0 1 0 8M18.5 4.6a10 10 0 0 1 0 14.8"/>',
  muted: '<path d="M11 4 5.8 9H2.5v6h3.3l5.2 5ZM16 9l6 6m0-6-6 6"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M12 14V9M10 2h4m-2 0v3m6 3 2-2"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  repeat: '<path d="M3 11a9 9 0 1 1 2.4 7M3 4v7h7"/>'
}
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
const $ = selector => document.querySelector(selector)
const main = $('#main')
const dialog = $('dialog')
const seconds = 15
topics.push({title:"Mixed quiz",questions:[]})
const scoreKey = 'purana-quiz-scores-v1'
let round
let interval
let audio
let soundOn = true
let scores = []
try {
  soundOn = localStorage.getItem('purana-sounds') !== 'off'
  const saved = JSON.parse(localStorage.getItem(scoreKey) || '[]')
  if (Array.isArray(saved)) scores = saved.filter(entry => entry && topics[entry.topic]?.title &&
    [entry.score, entry.total, entry.time].every(Number.isSafeInteger))
} catch { /* A private browser can still keep scores for this session. */ }

function updateSound() {
  $('#sound').innerHTML = icon(soundOn ? 'sound' : 'muted')
  $('#sound').setAttribute('aria-pressed', soundOn)
  $('#sound').title = soundOn ? 'Mute quiz sounds' : 'Enable quiz sounds'
}
function enableAudio() {
  if (!soundOn || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
  } catch { /* Audio is optional. */ }
}
function chime(notes) {
  if (!soundOn || !audio) return
  notes.forEach((frequency, i) => {
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    const start = audio.currentTime + i * 0.11
    tone.frequency.value = frequency
    tone.connect(gain).connect(audio.destination)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.065, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4)
    tone.start(start)
    tone.stop(start + 0.42)
  })
}

function screen(html) {
  main.innerHTML = html
  document.body.classList.toggle('playing', Boolean(round))
  main.focus({preventScroll:true})
  window.scrollTo(0,0)
}

function modal(content, name = '') {
  dialog.className = name
  dialog.innerHTML = `<button class="close" aria-label="Close">${icon('close')}</button>${content}`
  $('.close').onclick = () => dialog.close()
  dialog.showModal()
}
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return
  const rect = dialog.getBoundingClientRect()
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
})

const avatars=['🪷','🦚','🐘','🏹','🪔','🌞']
const labels=['All levels','Easy','Medium','Hard','Expert']
const originalBank=bank.slice()
let temporaryStorage=false
let user='',avatar=0,photos={},online=false,adminKey='',room=null,polling,lessonIndex=0
let prefs={}
try{prefs=JSON.parse(localStorage.getItem('purana-prefs')||'{}')}catch{}
const lang=()=>prefs.lang||0
const tr=(...strings)=>strings[lang()]||strings[0]
function storePrefs(){
 try{localStorage.setItem('purana-prefs',JSON.stringify(prefs))}catch{}
 document.body.classList.toggle('night',!!prefs.dark)
 $('#profile').textContent=avatars[user?avatar:prefs.avatar||0]
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const languageNames=['English','తెలుగు','हिन्दी','தமிழ்','ಕನ್ನಡ']
const translated=q=>q.index!==undefined
function localize(q){
 if(!lang()||!translated(q))return q
 const chapter=q.unit%3,i=q.index
 const prompts=regionalPrompts[(lang()-1)*12+q.topic]
 const extra=chapterTranslations[lang()][q.topic*2+chapter-1]
 const pairs=chapter===0?decks[lang()][q.topic]:q.topic===6?extra.map(([name])=>[null,name]):extra
 const prompt=q.topic===6?prompts[0].replace('#',chapter*6+i+1):chapter?pairs[i][0]:prompts[i]
 const options=[0,1,2,3].map(k=>pairs[(i+k)%pairs.length][1])
 return {...q,prompt,options,note:''}
}
const today=(n=0)=>{const d=new Date();d.setDate(d.getDate()-n);return day(d)}
const day=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
let alertTimer
function notice(s){
 let el=$('#notice')
 if(!el){el=document.createElement('div');el.id='notice';el.setAttribute('role','status')}
 ;(dialog.open?dialog:document.body).append(el)
 el.textContent=s
 clearTimeout(alertTimer);alertTimer=setTimeout(()=>el.remove(),4000)
}
async function api(path,data={},silent=false){
 try{
  if(location.protocol==='file:'||window.offlineEdition)throw Error()
  const file=data instanceof Blob
  const response=await fetch('/api/'+path,{method:'POST',headers:{'X-Quiz':'1','Content-Type':file?'application/octet-stream':'application/json',...(path==='admin'?{'X-Admin':adminKey}:{})},body:file?data:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
  const result=await response.json()
  if(result.error){if(!silent)notice(result.error);return null}
  return result
 }catch{if(!silent)notice('Connect to the quiz server for this feature.');return null}
}
function hydrate(data){
 if(data){
  temporaryStorage=!!data.temporary;online=true;user=data.user;avatar=data.avatar;photos=data.photos
  if(user)scores=data.history
  else try{scores=JSON.parse(localStorage.getItem(scoreKey)||'[]')}catch{scores=[]}
  bank=[...originalBank.filter(q=>!(q.id in data.edits)),...Object.values(data.edits).filter(Boolean)]
 }
 topics.forEach((t,i)=>t.questions=bank.filter(q=>i===12||q.topic===i))
 storePrefs()
}
const byId=id=>bank.find(q=>q.id===id)
const art=i=>photos[i]? `<div class="art custom" style="background-image:url(${photos[i]})"></div>`: `<div aria-hidden="true" class="art ${i>=6?'more':''}" style="--x:${i%2?99.4:0.6}%;--y:${[.55,50,99.45][Math.floor(i%6/2)]}%"></div>`
function home(){
 clearInterval(interval);clearInterval(polling);room=null;round=null
 window.speechSynthesis?.cancel()
 screen(`<section class="intro"><h1>${tr('Choose your quiz','క్విజ్ ఎంచుకోండి','क्विज़ चुनें','வினாடி வினா','ರಸಪ್ರಶ್ನೆ ಆರಿಸಿ')}</h1>
 <p>${tr('Explore the epics, Puranas and traditions of India.','భారతీయ ఇతిహాసాలు, పురాణాలు, సంప్రదాయాలు','भारत के महाकाव्य, पुराण और परंपराएँ','இந்திய இதிகாசங்கள், புராணங்கள், மரபுகள்','ಭಾರತದ ಮಹಾಕಾವ್ಯಗಳು, ಪುರಾಣಗಳು ಮತ್ತು ಸಂಪ್ರದಾಯಗಳು')}</p></section>
 <div class="tools">
 <select id="quicklang" aria-label="Language">${choices(languageNames,lang())}</select>
 <button id="daily">${icon('timer')}${tr('Daily challenge','రోజువారీ సవాలు','दैनिक चुनौती','தினசரி சவால்','ದೈನಂದಿನ ಸವಾಲು')}</button>
 <button id="mix">⤨ ${tr('Mixed quiz','మిశ్రమం','मिश्रित','கலப்பு','ಮಿಶ್ರ')}</button>
 <button id="learn">${icon('book')}${tr('Learn','నేర్చుకోండి','सीखें','கற்க','ಕಲಿಯಿರಿ')}</button>
 <button id="live">⚔ ${tr('Multiplayer','ఇద్దరు','दो खिलाड़ी','இருவர்','ಇಬ್ಬರು')}</button>
 <button id="rank">${icon('trophy')}${tr('Rankings','ర్యాంకులు','रैंकिंग','தரவரிசை','ಶ್ರೇಯಾಂಕ')}</button>
 </div>
 <section class="catalog">${topics.slice(0,12).map((t,i)=>`<button class="tile" data-topic="${i}">${art(i)}
 <div class="caption"><div><h2>${t.title}</h2><div class="meta">${icon('book')}${lang()?t.questions.filter(translated).length:t.questions.length} ${tr('questions','ప్రశ్నలు','प्रश्न','கேள்விகள்','ಪ್ರಶ್ನೆಗಳು')}<i></i>${icon('timer')} 15s</div></div>
 <span class="go">${icon('arrow')}</span></div></button>`).join('')}</section>`)
 document.querySelectorAll('.tile').forEach(el=>el.onclick=()=>setup(+el.dataset.topic))
 $('#quicklang').onchange=e=>{prefs.lang=+e.target.value;storePrefs();home()}
 $('#daily').onclick=()=>setup(12,5,{daily:true})
 $('#mix').onclick=()=>setup(12)
 $('#learn').onclick=()=>lesson(lessonIndex)
 $('#rank').onclick=()=>ranking()
 $('#live').onclick=lobby
}
function choices(arr,selected){return arr.map((s,i)=>`<option value="${i}" ${i===selected?'selected':''}>${s}</option>`).join('')}
function setup(id,count=10,opt={}){
 const t=topics[id],fixed=opt.daily||opt.ids
 const units=lessons.map((u,i)=>({...u,i})).filter(u=>u.topic===id)
 modal(`${id<12?art(id):''}<form>
 <h2 id="dialog-title">${opt.daily?'Daily challenge':opt.ids?'Friend challenge':t.title}</h2>
 ${fixed?`<p>${count} questions · 15 seconds each</p>`:`
 <div class="line"><select aria-label="Difficulty" id="level">${choices(labels,0)}</select>
 <select id="mode" aria-label="Mode"><option value="Timed">15s · ${tr('Timed','సమయం','समय','நேரம்','ಸಮಯ')}</option><option value="Practice">${tr('Practice','సాధన','अभ्यास','பயிற்சி','ಅಭ್ಯಾಸ')} ∞</option></select></div>
 ${units.length?`<div class="line"><select id="unit" aria-label="Chapter"><option value="-1">All chapters</option>${units.map(u=>`<option value="${u.i}" ${u.i===opt.unit?'selected':''}>${u.title}</option>`).join('')}</select><button type="button" id="read">${icon('book')} Learn</button></div>`:''}
 <label for="count">${tr('How many questions?','ఎన్ని ప్రశ్నలు?','कितने प्रश्न?','எத்தனை கேள்விகள்?','ಎಷ್ಟು ಪ್ರಶ್ನೆಗಳು?')}</label>
 <div class="stepper"><button type="button" id="less" aria-label="Fewer">${icon('minus')}</button><input id="count" type="number" min="1" inputmode="numeric" required value="${count}"><button type="button" id="more" aria-label="More">${icon('plus')}</button></div>
 <div class="presets">${[5,10,15,20].map(n=>`<button type="button" data-n="${n}">${n}</button>`).join('')}</div>`}
 <button class="primary">${tr('Start quiz','ప్రారంభించండి','शुरू करें','தொடங்கு','ಪ್ರಾರಂಭಿಸಿ')} ${icon('arrow')}</button></form>`,'setup')
 let pool=t.questions
 const input=$('#count')
 if(input&&!fixed){
  const limit=document.createElement('small')
  limit.id='limit'
  $('.stepper').after(limit)
 }
 if(!fixed){
  function update(n){
   const level=+$('#level').value,unit=+($('#unit')?.value??-1)
   pool=t.questions.filter(q=>(!level||q.level===level)&&(!lang()||translated(q))&&(unit<0||q.unit===unit))
   input.max=pool.length
   $('#limit').textContent='1 – '+pool.length
   document.querySelectorAll('[data-n]').forEach((el,i)=>{const n=pool.length<10?[1,2,3,5][i]:pool.length<20?[5,10,15,pool.length][i]:[5,10,15,20][i];el.hidden=i===3&&pool.length===15;el.style.display=el.hidden?"none":"";el.dataset.n=n;el.textContent=n})
   if(n!=null)input.value=Math.min(pool.length,Math.max(1,n))
   dialog.querySelectorAll('[data-n]').forEach(el=>{el.disabled=+el.dataset.n>pool.length;el.setAttribute('aria-pressed',el.dataset.n===input.value)})
   $('#less').disabled=+input.value<=1;$('#more').disabled=+input.value>=pool.length
   $('form .primary').disabled=!pool.length
  }
  $('#level').onchange=()=>update(+input.value)
  if($('#unit')){
   $('#unit').onchange=()=>update(+input.value)
   $('#read').onclick=()=>lesson(+$('#unit').value<0?id*3:+$('#unit').value)
  }
  $('#less').onclick=()=>update(+input.value-1);$('#more').onclick=()=>update(+input.value+1)
  input.oninput=()=>update();input.onfocus=()=>input.select()
  dialog.querySelectorAll('[data-n]').forEach(el=>el.onclick=()=>update(+el.dataset.n))
  update(count)
 }
 $('form').onsubmit=e=>{
  e.preventDefault()
  let qs,mode
  if(opt.daily){
   let seed=+new Date().toISOString().slice(0,10).replaceAll('-','')
   const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   qs=bank.filter(q=>q.level<=2&&(!lang()||translated(q))).map(q=>[random(),q]).sort((a,b)=>a[0]-b[0]).slice(0,5).map(x=>x[1]);mode='Daily'
  }else if(opt.ids){qs=opt.ids.map(byId);mode='Challenge'}
  else{
   const seen=new Set(),tail=[]
   const first=shuffle(pool).filter(q=>{if(seen.has(q.group||q.id)){tail.push(q);return false}seen.add(q.group||q.id);return true})
   qs=first.concat(tail).slice(0,+input.value);mode=$('#mode').value
  }
  start(id,qs,mode)
 }
}
function shuffle(values) {
  const result = values.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
function start(id,questions,mode='Practice'){
 if(mode!=='Live'){room=null;clearInterval(polling)}
 if(lang()&&questions.some(q=>q&&!translated(q)))return notice('This set is available in English. Select English on the home page.')
 if(!questions.length||questions.some(q=>!q))return notice('Some questions are unavailable.')
 dialog.close();window.speechSynthesis?.cancel();enableAudio()
 round={id,questions:questions.map(localize),mode,answers:[],used:new Set()}
 ask()
}
function questionText(q){return q.prompt}
function ask(){
 const {id,mode,questions,answers,used}=round
 const i=answers.length,q=questions[i],opts=shuffle(q.options),timed=mode!=='Practice'
 screen(`<section class="game"><div class="game-head"><button id="quit">${icon('back')} Exit quiz</button><h2>${topics[q.topic].title}</h2>
 <span role="timer" class="counter">${icon('timer')}<span>${timed?'15s':'∞'}</span></span></div>
 ${room?'<div class="line" id="race"></div>':''}
 <div class="panel"><div class="status">${tr('Question','ప్రశ్న','प्रश्न','கேள்வி','ಪ್ರಶ್ನ')} ${i+1} / ${questions.length} · ${labels[q.level]}</div>
 <div class="progress"><div style="width:${(i+1)/questions.length*100}%"></div></div>
 <h1>${questionText(q)}</h1><div class="options">${opts.map((o,j)=>`<button class="option"><span>${'ABCD'[j]}</span>${o}</button>`).join('')}</div>
 <div class="line assist">${['50:50','Hint',...(timed?['+10s']:[])].map(k=>`<button ${used.has(k)?'disabled':''}>${k}</button>`).join('')}</div>
 <div id="hint"></div><div id="feedback" role="status"></div></div></section>`)
 $('#quit').onclick=exitQuiz
 round.locked=false
 round.deadline=timed?performance.now()+15000:Infinity
 const buttons=[...document.querySelectorAll('.option')]
 buttons.forEach((b,j)=>b.onclick=()=>answer(performance.now()>=round.deadline?null:opts[j]))
 document.querySelectorAll('.assist button').forEach(b=>b.onclick=()=>{
  if(round.locked||performance.now()>=round.deadline)return
  b.disabled=true;used.add(b.textContent)
  if(b.textContent==='50:50')shuffle(buttons.filter((_,j)=>opts[j]!==q.options[0])).slice(0,2).forEach(el=>{el.disabled=true;el.style.opacity=.33})
  else if(b.textContent==='Hint')$('#hint').textContent='Starts with “'+[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(q.options[0])].slice(0,2).map(s=>s.segment).join('')+'…” · '+q.source
  else round.deadline+=10000
 })
 if(timed)interval=setInterval(()=>{
  const left=Math.max(0,round.deadline-performance.now())
  $('.counter span').textContent=Math.ceil(left/1000)+'s'
  $('.counter').style.setProperty('--left',Math.min(360,left*.024)+'deg')
  $('.counter').classList.toggle('urgent',left<=5000)
  if(!left)answer(null)
 },80)
 if(room)paintRace()
}
function answer(pick){
 if(round.locked)return
 round.locked=true;clearInterval(interval)
 const {questions,answers}=round,i=answers.length,q=questions[i],correct=q.options[0],right=pick===correct
 answers.push(pick)
 if(room)sendPlay(i,right?byId(q.id).options[0]:null)
 chime(right?[523,784]:[330,247])
 $('.assist').remove();$('#hint').remove()
 document.querySelectorAll('.option').forEach(el=>{
  const value=el.lastChild.textContent
  el.disabled=true
  if(value===correct||value===pick){
   el.classList.add(value===correct?'right':'wrong')
   el.insertAdjacentHTML('beforeend',icon(value===correct?'check':'close'))
  }
 })
 const last=answers.length===questions.length
 $('#feedback').innerHTML=`<p><strong class="${right?'success':'error'}">${right?tr('Correct!','సరైనది!','सही!','சரி!','ಸರಿ!'):pick===null?'Time’s up!':tr('Incorrect.','తప్పు','गलत','தவறு','ತಪ್ಪು')}</strong> ${tr('Correct answer','సరైన సమాధానం','सही उत्तर','சரியான பதில்','ಸರಿಯಾದ ಉತ್ತರ')} · <b>${correct}</b></p>
 <div class="reason">${q.note}<small>${q.verified?'✓ Reviewed · ':''}${q.source} <button id="report">Report</button></small></div>
 <button class="primary" id="next">${last?tr('View score','ఫలితం','परिणाम','முடிவு','ಫಲಿತಾಂಶ'):tr('Next question','తదుపరి ప్రశ్న','अगला प्रश्न','அடுத்த கேள்வி','ಮುಂದಿನ ಪ್ರಶ್ನೆ')} ${icon('arrow')}</button>`
 $('#report').onclick=()=>report(q.id)
 $('#next').onclick=last?finish:ask
 if(!dialog.open)$('#next').scrollIntoView({block:'nearest'})
}
function exitQuiz() {
  modal(`<h2 id="dialog-title">Exit this quiz?</h2><p>Your progress in this round will be lost.</p>
    <div class="actions"><button class="secondary" id="exit">Exit quiz</button><button class="primary" id="stay">Keep playing</button></div>`)
  $('#stay').onclick = () => dialog.close()
  $('#exit').onclick = () => { dialog.close(); home() }
}

function finish(){
 const {id,questions,mode,answers}=round
 const total=questions.length,miss=questions.filter((q,i)=>q.options[0]!==answers[i]),score=total-miss.length
 const ids=questions.map(q=>q.id)
 scores.unshift({topic:id,time:Date.now(),mode,total,score,miss:miss.map(q=>q.id)})
 if(user)api('result',{topic:id,mode,ids,picks:answers.map((a,i)=>questions[i].options[0]===a?byId(questions[i].id).options[0]:null)}).then(r=>{if(!r)notice('Score is available in this session only.')})
 else try{localStorage.setItem(scoreKey,JSON.stringify(scores.slice(0,500)))}catch{}
 round=null;chime([392,523,659,784])
 screen(`<section class="game results"><div class="panel">
 <div class="medal ${score/total>=.8?'win':''}">${icon('trophy')}</div><div class="status">${topics[id].title}</div>
 <h1>${score===total?'Perfect score!':tr('Quiz complete!','పూర్తయింది!','पूरा हुआ!','முடிந்தது!','ಮುಗಿದಿದೆ!')}</h1>
 <div class="score">${score} / ${total}</div>
 <p>${Math.round(score/total*100)}% correct · ${answers.filter(a=>!a).length} timed out · +${score*5} coins</p>
 ${room?'<div id="race"></div>':''}
 <div class="actions"><button class="secondary" id="home">All quizzes</button><button class="primary" id="retry">Play again</button></div>
 <div class="line">${miss.length?'<button id="mistakes">Retry mistakes</button>':''}<button id="share">Challenge a friend</button></div>
 <details><summary>Review answers</summary>${questions.map((q,i)=>`<article><h3>${i+1}. ${questionText(q)}</h3>
 ${answers[i]===q.options[0]?'':`<p class="error">${answers[i]?'Your answer · '+answers[i]:'Time ran out'}</p>`}<p class="success">Correct answer · ${q.options[0]}</p><p>${q.note}</p><small>${q.source}</small></article>`).join('')}</details></div></section>`)
 $('#home').onclick=home
 const leave=()=>{room=null;clearInterval(polling)}
 $('#retry').onclick=()=>{leave();setup(id,total,mode==='Daily'?{daily:true}:{})}
 if(miss.length)$('#mistakes').onclick=()=>{leave();start(id,miss)}
 $('#share').onclick=()=>share('quiz='+ids.join(','),'I scored '+score+'/'+total+' on Purana Quiz. Try the same questions!')
 if(room)paintRace()
}
