function lesson(i){
 window.speechSynthesis?.cancel()
 lessonIndex=i
 const u=lessons[i]
 modal(`${art(u.topic)}<section class="reader">
 <h2 id="dialog-title">Story library</h2>
 <select aria-label="Topic" id="subject">${choices(topics.slice(0,12).map(t=>t.title),u.topic)}</select>
 <select aria-label="Chapter" id="chapter">${choices(lessons.slice(u.topic*3,u.topic*3+3).map(t=>t.title),i%3)}</select>
 <p>${u.story}</p><small>${u.source}</small>
 <div class="line"><button id="listen">${icon('sound')} Listen</button><button id="stop">Stop</button></div>
 <details><summary>Study notes</summary>${u.pairs.map(p=>`<p>${p.join(' → ')}</p>`).join('')}</details>
 <button class="primary" id="take">Quiz this chapter ${icon('arrow')}</button></section>`,'setup')
 $('#subject').onchange=e=>lesson(+e.target.value*3)
 $('#chapter').onchange=e=>lesson(u.topic*3+Number(e.target.value))
 $('#take').onclick=()=>{window.speechSynthesis?.cancel();setup(u.topic,5,{unit:i})}
 $('#stop').onclick=()=>window.speechSynthesis?.cancel()
 $('#listen').onclick=()=>{
  if(!window.speechSynthesis)return notice('This device has no speech service.')
  speechSynthesis.cancel()
  const voice=new SpeechSynthesisUtterance(u.story)
  voice.lang='en-IN';voice.rate=.9
  voice.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))notice('Install an English system voice to listen.')}
  speechSynthesis.speak(voice)
 }
}
dialog.addEventListener('close',()=>window.speechSynthesis?.cancel())
function stats(){
 const sum=k=>scores.reduce((s,r)=>s+r[k],0)
 const days=new Set(scores.map(s=>day(new Date(s.time))))
 let streak=0,off=days.has(today())?0:1
 while(days.has(today(streak+off)))streak++
 const best=topics.slice(0,12).map((t,i)=>{
  const list=scores.filter(r=>r.topic===i)
  return [t.title,list.reduce((a,r)=>a+r.score,0)/list.reduce((a,r)=>a+r.total,0)]
 }).filter(x=>isFinite(x[1])).sort((a,b)=>b[1]-a[1])
 const badges=[['First steps',scores.length],['Perfect round',scores.some(s=>s.total===s.score)],['Daily explorer',scores.some(s=>s.mode==='Daily')],['Three-day streak',streak>=3],['Centurion',sum('score')>=100],['Explorer',best.length>=6]]
 return `<div class="stats">${[[scores.length,'Quizzes'],[sum('total'),'Answered'],[Math.round(sum('score')*100/(sum('total')||1))+'%','Accuracy'],[streak,'Day streak'],[sum('score')*5,'Coins'],[badges.filter(b=>b[1]).length,'Badges']].map(([n,l])=>`<span><b>${n}</b>${l}</span>`).join('')}</div>
 <div class="badges">${badges.filter(b=>b[1]).map(([s])=>'<small>★ '+s+'</small>').join('')}</div>
 ${best.length?'<p>Strongest · '+best[0][0]+(best.length>1&&best[0][1]!==best.at(-1)[1]?'<br>Keep practising · '+best.at(-1)[0]:'')+'</p>':''}`
}
function dashboard(){
 modal(`<h2 id="dialog-title">My scores</h2><p>${user||'Guest · this browser'}</p>${stats()}
 <ul class="past">${scores.map((s,i)=>`<li><div><b>${topics[s.topic].title}</b><small>${s.mode||'Timed'} · ${new Date(s.time).toLocaleDateString()}</small>${s.miss?.length?`<button data-miss="${i}">Retry mistakes</button>`:''}</div><strong>${s.score} / ${s.total}</strong></li>`).join('')||'<p>Complete a quiz to start your history.</p>'}</ul><button class="primary" id="browse">Choose a quiz</button>`)
 $('#browse').onclick=()=>{dialog.close();home()}
 dialog.querySelectorAll('[data-miss]').forEach(el=>el.onclick=()=>{const s=scores[el.dataset.miss];room=null;clearInterval(polling);start(s.topic,s.miss.map(byId).filter(Boolean))})
}
let music
function profile(){
 modal(`<h2 id="dialog-title">${user||'Guest profile'}</h2>
 <div class="line faces">${avatars.map((s,i)=>`<button data-face="${i}" aria-label="Avatar ${i+1}">${s}</button>`).join('')}</div>
 <select aria-label="Language" id="language">${choices(['English','తెలుగు','हिन्दी','தமிழ்','ಕನ್ನಡ'],lang())}</select>
 <div class="line"><button id="theme">${prefs.dark?'Light':'Dark'} theme</button><button id="music">Music · ${music?'On':'Off'}</button></div>
 <button class="primary" id="account">${user?'Sign out':'Sign in or register'}</button>
 <div class="line"><button id="settingsHelp">How to play</button><button id="manage">Admin</button></div>`)
 $('#language').onchange=e=>{prefs.lang=+e.target.value;storePrefs();dialog.close();home()}
 $('#theme').onclick=()=>{prefs.dark=!prefs.dark;storePrefs();profile()}
 $('#settingsHelp').onclick=showHelp
 $('#manage').onclick=adminLogin
 $('#music').onclick=()=>{
  if(music){clearInterval(music);music=null}
  else{
   soundOn=true;updateSound();enableAudio()
   const melody=[294,330,392,440,392,330,294,220,294,392,440,587,494,440,392,330]
   let n=0
   const play=()=>chime([melody[n++%melody.length]])
   play();music=setInterval(play,780)
  }
  profile()
 }
 dialog.querySelectorAll('[data-face]').forEach(b=>b.onclick=async()=>{
  const i=+b.dataset.face
  if(user){if(!await api('avatar',{avatar:i}))return;avatar=i}else prefs.avatar=i
  storePrefs();notice('Avatar saved')
 })
 $('#account').onclick=async()=>{
  if(!user)return login()
  const data=await api('logout')
  if(data){adminKey='';hydrate(data);dialog.close();home()}
 }
}
function login(){
 modal(`<h2 id="dialog-title">Player account</h2>${temporaryStorage?'<p><b>Demo server.</b> Accounts and scores can reset after inactivity or a restart. Use a unique test password.</p>':''}<p>Use a public nickname for rankings. Guest scores stay on this device.</p>
 <form id="signin"><label>Nickname<input name="name" autocomplete="username" pattern="[a-zA-Z0-9_]{3,22}" required></label>
 <label>Password<input name="password" type="password" minlength="8" maxlength="128" autocomplete="current-password" required></label>
 <div class="line"><button class="primary" value="login">Sign in</button><button class="secondary" value="register">Register</button></div></form>`)
 $('#signin').onsubmit=async e=>{
  e.preventDefault()
  const data=await api(e.submitter.value,Object.fromEntries(new FormData(e.target)))
  if(data){hydrate(data);dialog.close();home();notice('Welcome, '+user)}
 }
}
async function ranking(days=7){
 const list=await api('board',{days})
 if(!list||round)return
 modal(`<h2 id="dialog-title">Rankings</h2><p>Correct answers in timed rounds · last ${days} days</p>
 <div class="line"><button id="week">Weekly</button><button id="month">Monthly</button></div><ul class="past">${list.map(([name,points,n],i)=>`<li><div>${i+1}. ${name}<small>${n} rounds</small></div><strong>${points} pts</strong></li>`).join('')||'<p>No ranked rounds yet.</p>'}</ul>
 ${!user?'<button id="join" class="primary">Sign in to rank</button>':''}`)
 $('#week').onclick=()=>ranking()
 $('#month').onclick=()=>ranking(30)
 if(!user)$('#join').onclick=login
}
function share(hash,text){
 if(location.protocol==='file:'||window.offlineEdition)return notice('Open the hosted version to share.')
 const link=location.origin+location.pathname+'#'+hash
 modal(`<h2 id="dialog-title">Challenge a friend</h2><p>Players need access to this server. A private preview is only available to its owner.</p>
 <input readonly aria-label="Invite link" value="${esc(link)}">
 <div class="line"><button id="copy">Copy link</button><a target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(text+' '+link)}">WhatsApp</a></div>`)
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(link);notice('Copied')}catch{dialog.querySelector('input').select();notice('Select Copy on your device.')}}
}
function lobby(code=''){
 modal(`<h2 id="dialog-title">Multiplayer</h2><p>Race a friend through the same five questions. Most correct answers wins.</p>
 <button class="primary" id="create">Create room</button>
 <div class="line"><input id="code" placeholder="Room code" maxlength="6" value="${esc(code)}"><button id="enter">Join room</button></div>`)
 $('#create').onclick=()=>enter('create')
 $('#enter').onclick=()=>enter('join',$('#code').value.trim())
}
async function enter(action,code){
 const info=await api(action,{code})
 if(!info||round)return
 room=info;dialog.close()
 screen(`<div class="game results"><div class="panel"><h1>Room ${room.code}</h1><p id="waiting">Waiting for another player…</p><div class="line"><button id="invite">Invite friend</button><button id="cancel">Leave room</button></div></div></div>`)
 $('#invite').onclick=()=>share('room='+room.code,'Join my Purana Quiz room')
 $('#cancel').onclick=home
 let busy=false
 polling=setInterval(async()=>{
  if(busy||!room)return
  busy=true
  const old=room
  const r=await api('poll',{code:old.code,seat:old.seat},true)
  busy=false
  if(!room||room.seat!==old.seat)return
  if(!r){clearInterval(polling);notice('Room unavailable.');return}
  room=r
  if($('#waiting')&&r.wait!==null){
   $('#waiting').textContent='Starting in '+Math.ceil(Math.max(0,r.wait))+'…'
   if(r.wait<=0)start(12,r.ids.map(byId),'Live')
  }
  paintRace()
 },900)
}
let plays=Promise.resolve()
function sendPlay(index,pick){
 const {code,seat}=room
 plays=plays.then(async()=>{
  const r=await api('play',{index,pick,code,seat})
  if(room?.seat===seat&&r){room=r;paintRace()}
 })
}
function paintRace(){
 if(!$('#race')||!room)return
 const p=room.players
 $('#race').textContent=p.map(a=>a.name+' · '+a.score+'/5').join('   vs   ')
 if(p.length===2&&p.every(a=>a.index===5)){
  $('#race').textContent+=' · '+(p[0].score===p[1].score?'Draw':(p[0].score>p[1].score?p[0]:p[1]).name+' wins')
  clearInterval(polling)
 }
}
function showHelp(){
 modal(`<h2 id="dialog-title">How to play</h2><ol class="instructions">
 <li>Pick a topic, chapter and level. Set a question count or try the daily five.</li>
 <li>Answer in 15 seconds or choose Practice for unlimited time. Use each lifeline once per round.</li>
 <li>Each correct answer earns one point and five coins. Check the explanation before continuing.</li>
 <li>Open My scores for badges and retries. Sign in for shared rankings. Only timed rounds count.</li>
 <li>Use the profile avatar to change language, theme, music and profile. Each topic has a translated question set. Other questions and stories use English.</li>
 </ol><button class="primary" id="okay">Got it</button>`)
 $('#okay').onclick=()=>dialog.close()
}
function report(id){
 modal(`<h2 id="dialog-title">Report question</h2><textarea id="msg" placeholder="What should we check?" maxlength="450"></textarea><button class="primary" id="submit">Submit report</button>`)
 $('#submit').onclick=async()=>{if(await api('report',{id,msg:$('#msg').value})){dialog.close();notice('Report received')}}
}
function adminLogin(){
 if(adminKey)return manage()
 modal(`<h2 id="dialog-title">Admin access</h2><input id="secret" type="password" placeholder="Server admin key"><button class="primary" id="unlock">Unlock</button>`)
 $('#unlock').onclick=()=>{adminKey=$('#secret').value.trim();manage()}
}
async function manage(topic=0){
 const state=await api('admin')
 if(!state){adminKey='';return}
 const reports=Object.keys(state.reports).filter(byId)
 modal(`<h2 id="dialog-title">Quiz manager</h2><p>${state.users} accounts · ${state.activity[0]} rounds by ${state.activity[1]} players this week</p>
 <div class="line"><button id="add">+ Question</button><button id="lock">Lock</button></div>
 <details ${reports.length?'open':''}><summary>Reports (${reports.length})</summary>${reports.map(k=>`<button data-edit="${k}">${esc(state.reports[k])} ↗</button>`).join('')}</details>
 <details><summary>Import Excel</summary><p>First sheet, one header row. Columns in order — topic number (1–12), level (1–4), question, correct answer, three alternatives, explanation, source. Up to 500 rows.</p><a href="template.xlsx" download>Download template</a><input id="sheet" type="file" accept=".xlsx"><button id="upload">Import workbook</button></details>
 <select id="category">${choices(topics.slice(0,12).map(t=>t.title),topic)}</select>
 <details><summary>Replace category image</summary><input id="photo" type="file" accept="image/png,image/webp,image/jpeg"><button id="sendpic">Upload image</button></details>
 <input type="search" placeholder="Search questions" id="search"><div id="records"></div>`,'manager')
 const refresh=async()=>{
  const data=await api('boot');if(data){hydrate(data);home();manage(topic)}
 }
 const list=()=>{
  $('#records').innerHTML=topics[topic].questions.filter(q=>q.prompt.toLowerCase().includes($('#search').value.toLowerCase())).map(q=>`<button data-edit="${q.id}">${q.verified?'✓ ':''}${q.prompt}</button>`).join('')
  dialog.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(byId(b.dataset.edit)))
 }
 list();$('#search').oninput=list
 $('#category').onchange=e=>manage(+e.target.value)
 $('#lock').onclick=()=>{adminKey='';dialog.close()}
 $('#add').onclick=()=>edit({topic,options:[],level:1})
 $('#upload').onclick=async()=>{
  const file=$('#sheet').files[0]
  if(!file)return notice('Select a workbook.')
  $('#upload').disabled=true
  if(await api('admin',file))refresh()
  else $('#upload').disabled=false
 }
 $('#sendpic').onclick=()=>{
  const file=$('#photo').files[0]
  if(!file||file.size>1600000)return notice('Choose an image under 1.6 MB.')
  const reader=new FileReader()
  reader.onload=async()=>{if(await api('admin',{op:'photo',topic,url:reader.result}))refresh()}
  reader.readAsDataURL(file)
 }
 function edit(q){
  const fields=['Question','Correct answer','Alternative 1','Alternative 2','Alternative 3','Explanation','Source and passage']
  const vals=[q.prompt,...Array.from({length:4},(_,i)=>q.options[i]),q.note,q.source]
  modal(`<h2 id="dialog-title">${q.id?'Edit':'New'} question</h2><form id="editor">
  <select id="dest">${choices(topics.slice(0,12).map(t=>t.title),q.topic)}</select><select id="difficulty">${choices(labels.slice(1),q.level-1)}</select>
  ${fields.map((s,i)=>`<label>${s}<textarea rows="2" required maxlength="450">${esc(vals[i]||'')}</textarea></label>`).join('')}
  <label><input type="checkbox" id="reviewed" ${q.verified?'checked':''}> Checked against source</label>
  <button class="primary">Save question</button></form><div class="line"><button id="return">Cancel</button>${q.id?'<button id="delete">Delete</button>':''}</div>`,'manager')
  $('#return').onclick=()=>manage(topic)
  if(q.id)$('#delete').onclick=async e=>{
   if(e.target.textContent==='Delete'){e.target.textContent='Confirm deletion';return}
   if(await api('admin',{op:'delete',id:q.id}))refresh()
  }
  $('#editor').onsubmit=async e=>{
   e.preventDefault()
   const [prompt,a,b,c,d,note,source]=[...dialog.querySelectorAll('textarea')].map(el=>el.value)
   if(await api('admin',{op:'save',q:{id:q.id,topic:+$('#dest').value,level:+$('#difficulty').value+1,prompt,options:[a,b,c,d],note,source,verified:$('#reviewed').checked}}))refresh()
  }
 }
}
$('#brand').onclick=()=>round?exitQuiz():home()
$('#help').insertAdjacentHTML('afterbegin',icon('help'))
$('#history').insertAdjacentHTML('afterbegin',icon('trophy'))
$('#help').onclick=showHelp
$('#history').onclick=dashboard
$('#profile').onclick=profile
$('#sound').onclick=()=>{
 soundOn=!soundOn
 try{localStorage.setItem('purana-sounds',soundOn?'on':'off')}catch{}
 updateSound();enableAudio();chime([659])
}
updateSound()
async function init(){
 hydrate(null);home()
 const data=await api('boot',{},true)
 if(data){hydrate(data);if(!round&&!dialog.open&&!room)home()}
 const hash=location.hash.slice(1)
 if(/^room=[A-F0-9]{6}$/.test(hash))lobby(hash.slice(5))
 else if(/^quiz=[a-z0-9,-]+$/.test(hash)){
  const ids=hash.slice(5).split(',')
  if(ids.length<=bank.length&&ids.every(byId)&&new Set(ids).size===ids.length)setup(12,ids.length,{ids})
 }
 if(location.protocol.startsWith('http')&&!window.offlineEdition&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
}
init()
