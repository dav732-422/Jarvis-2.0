const $=id=>document.getElementById(id);
const say=(text)=>{ $('response').textContent=text; if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='es-CO';speechSynthesis.speak(u);} };
function updateClock(){const d=new Date();$('clock').textContent=d.toLocaleTimeString('es-CO');$('date').textContent=d.toLocaleDateString('es-CO',{weekday:'long',year:'numeric',month:'long',day:'numeric'});}
updateClock();setInterval(updateClock,1000);
const tips=['Divide tus tareas grandes en pasos pequeños.','Haz primero lo importante, no solamente lo urgente.','Descansa también: la constancia necesita energía.','Antes de responder con impulso, respira y piensa.'];
function handle(raw){const c=raw.trim(),s=c.toLowerCase();if(!c)return;
$('command').value='';
if(/hora|fecha|día es/.test(s)){const d=new Date();say(`Son las ${d.toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})} del ${d.toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long'})}.`);}
else if(/consejo/.test(s)){say(tips[Math.floor(Math.random()*tips.length)]);}
else if(/organizar|mi día|planear/.test(s)){say('Vamos a organizar tu día: elige tres prioridades, empieza por la más importante, reserva tiempo para comer y descansar, y deja un espacio para imprevistos. Puedes guardar tus pendientes en la sección Recordatorios.');}
else if(/calculadora/.test(s)){say('Abriendo la calculadora.');location.href='intent://calculator#Intent;scheme=android-app;end';}
else if(/youtube/.test(s)){say('Abriendo YouTube.');window.open('https://m.youtube.com','_blank');}
else if(/maps|mapas|ubicación|navegar/.test(s)){say('Abriendo Google Maps.');window.open('https://maps.google.com','_blank');}
else if(/google|buscar/.test(s)){say('Abriendo una búsqueda en Google.');window.open('https://www.google.com/search?q='+encodeURIComponent(c),'_blank');}
else if(/record|pendiente|recuérdame/.test(s)){const item=c.replace(/^(jarvis[, ]*)?(recuérdame|recordarme|añade|agrega)\s*/i,'');if(item){add(item);say('He guardado este pendiente en tu lista.');}else say('Dime qué quieres guardar como pendiente.');}
else if(/nota/.test(s)){say('Puedes escribir tu nota en el espacio Notas rápidas; se guarda automáticamente.');}
else if(/hola|buenos días|buenas tardes|buenas noches/.test(s)){say('Hola. Estoy listo para ayudarte.');}
else {say('Puedo consultar la hora y fecha, guardar pendientes, ayudarte a organizar el día, darte consejos y abrir algunas herramientas. Para preguntas generales complejas, abre ChatGPT o Gemini desde tu teléfono. Esta versión todavía no tiene conexión a un modelo de inteligencia artificial.');}}
$('send').onclick=()=>handle($('command').value);$('command').addEventListener('keydown',e=>{if(e.key==='Enter')handle($('command').value)});
document.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>handle(b.dataset.cmd));
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;let rec;
if(SpeechRecognition){rec=new SpeechRecognition();rec.lang='es-CO';rec.interimResults=false;rec.onstart=()=>{$('mic').classList.add('listening');$('micHint').textContent='Te escucho…';};rec.onend=()=>{$('mic').classList.remove('listening');$('micHint').textContent='Pulsa el micrófono y habla · También puedes escribir abajo';};rec.onresult=e=>handle(e.results[0][0].transcript);rec.onerror=()=>say('No pude escuchar. Revisa el permiso del micrófono e inténtalo de nuevo.');$('mic').onclick=()=>rec.start();}
else{$('mic').disabled=true;$('micHint').textContent='El reconocimiento de voz no está disponible en este navegador. Puedes escribir tus comandos.';}
function getItems(){try{return JSON.parse(localStorage.getItem('jarvis_reminders')||'[]')}catch{return []}}
function render(){const el=$('reminders');el.innerHTML='';getItems().forEach((v,i)=>{const d=document.createElement('div');d.className='itemline';const s=document.createElement('span');s.textContent='• '+v;const b=document.createElement('button');b.textContent='Listo';b.onclick=()=>{const a=getItems();a.splice(i,1);localStorage.setItem('jarvis_reminders',JSON.stringify(a));render()};d.append(s,b);el.append(d);});if(!el.children.length)el.innerHTML='<p class="muted">Todavía no tienes pendientes.</p>';}
function add(v){if(!v.trim())return;const a=getItems();a.push(v.trim());localStorage.setItem('jarvis_reminders',JSON.stringify(a));render();}
$('addReminder').onclick=()=>{add($('reminder').value);$('reminder').value='';};$('reminder').addEventListener('keydown',e=>{if(e.key==='Enter')$('addReminder').click()});render();
$('notes').value=localStorage.getItem('jarvis_notes')||'';$('notes').addEventListener('input',()=>{localStorage.setItem('jarvis_notes',$('notes').value);$('saved').textContent='Guardado.';});
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
