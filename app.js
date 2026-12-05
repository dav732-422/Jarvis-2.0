
const $ = id => document.getElementById(id);

let wakeActive = false;
let waitingForCommand = false;
let recognition = null;
let speaking = false;
let restarting = false;

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

function setStatus(message) {
  $('micHint').textContent = message;
  $('systemStatus').textContent = wakeActive
    ? '● JARVIS ESCUCHANDO'
    : '● EN ESPERA';
}

function say(text) {
  $('response').textContent = text;

  if (!('speechSynthesis' in window)) return;

  speechSynthesis.cancel();
  speaking = true;

  if (recognition && wakeActive) {
    try { recognition.stop(); } catch(e) {}
  }

  const voice = new SpeechSynthesisUtterance(text);
  voice.lang = 'es-CO';
  voice.rate = 1;
  voice.pitch = 0.95;

  voice.onend = () => {
    speaking = false;
    if (wakeActive) startListening();
  };

  voice.onerror = () => {
    speaking = false;
    if (wakeActive) startListening();
  };

  speechSynthesis.speak(voice);
}

// RELOJ
function updateClock() {
  const d = new Date();

  $('clock').textContent =
    d.toLocaleTimeString('es-CO');

  $('date').textContent =
    d.toLocaleDateString('es-CO', {
      weekday:'long',
      year:'numeric',
      month:'long',
      day:'numeric'
    });
}

updateClock();
setInterval(updateClock, 1000);

// RECORDATORIOS
function getItems() {
  try {
    return JSON.parse(
      localStorage.getItem('jarvis_reminders') || '[]'
    );
  } catch(e) {
    return [];
  }
}

function addReminder(text) {
  if (!text.trim()) return;

  const items = getItems();
  items.push(text.trim());

  localStorage.setItem(
    'jarvis_reminders',
    JSON.stringify(items)
  );

  renderReminders();
}

function renderReminders() {
  const el = $('reminders');
  el.innerHTML = '';

  getItems().forEach((item,index) => {
    const line = document.createElement('div');
    line.className = 'itemline';

    const span = document.createElement('span');
    span.textContent = '• ' + item;

    const button = document.createElement('button');
    button.textContent = 'Listo';

    button.onclick = () => {
      const items = getItems();
      items.splice(index,1);

      localStorage.setItem(
        'jarvis_reminders',
        JSON.stringify(items)
      );

      renderReminders();
    };

    line.append(span,button);
    el.append(line);
  });

  if (!el.children.length) {
    el.textContent = 'No tienes pendientes.';
  }
}

// ABRIR APLICACIONES ANDROID
function openApp(app, fallback) {
  say('Abriendo ' + app + '.');

  const url =
    'intent://' + fallback.replace(/^https?:\/\//,'') +
    '#Intent;scheme=https;package=' +
    getPackage(app) +
    ';S.browser_fallback_url=' +
    encodeURIComponent(fallback) +
    ';end';

  window.location.href = url;
}

function getPackage(app) {
  const packages = {
    youtube:'com.google.android.youtube',
    whatsapp:'com.whatsapp',
    instagram:'com.instagram.android',
    facebook:'com.facebook.katana',
    maps:'com.google.android.apps.maps'
  };

  return packages[app] || '';
}

// PROCESAR ÓRDENES
function handle(raw) {
  const command = raw.trim();
  const text = command.toLowerCase();

  if (!command) return;

  $('command').value = '';

  if (/hora|fecha|qué día|que dia/.test(text)) {
    const d = new Date();

    say(
      'Son las ' +
      d.toLocaleTimeString('es-CO',{
        hour:'2-digit',
        minute:'2-digit'
      }) +
      '. Hoy es ' +
      d.toLocaleDateString('es-CO',{
        weekday:'long',
        day:'numeric',
        month:'long'
      })
    );
  }

  else if (/youtube/.test(text)) {
    openApp('youtube','https://www.youtube.com');
  }

  else if (/whatsapp/.test(text)) {
    openApp('whatsapp','https://www.whatsapp.com');
  }

  else if (/instagram/.test(text)) {
    openApp('instagram','https://www.instagram.com');
  }

  else if (/facebook/.test(text)) {
    openApp('facebook','https://www.facebook.com');
  }

  else if (/maps|mapas|ubicación|navegar/.test(text)) {
    openApp('maps','https://www.google.com/maps');
  }

  else if (/calculadora/.test(text)) {
    say('Intentando abrir la calculadora.');
    window.location.href =
      'intent://calculator#Intent;scheme=android-app;end';
  }

  else if (/buscar|google/.test(text)) {
    const query = encodeURIComponent(command);

    say('Buscando en Google.');

    window.open(
      'https://www.google.com/search?q=' + query,
      '_blank'
    );
  }

  else if (/recuérdame|recordarme|recordatorio|pendiente/.test(text)) {
    const item = command.replace(
      /^(hey\s+jarvis[, ]*)?(recuérdame|recordarme|añade|agrega|guarda|recordatorio)\s*/i,
      ''
    );

    if (item.trim()) {
      addReminder(item);
      say('He guardado tu recordatorio: ' + item);
    } else {
      say('Dime qué quieres que recuerde.');
    }
  }

  else if (/nota/.test(text)) {
    const note = command.replace(/.*nota\s*/i,'').trim();

    if (note) {
      $('notes').value +=
        ($('notes').value ? '\n' : '') + note;

      localStorage.setItem(
        'jarvis_notes',
        $('notes').value
      );

      say('Tu nota ha sido guardada.');
    } else {
      say('Dime qué nota quieres guardar.');
    }
  }

  else if (/organizar|mi día|mi dia|planear/.test(text)) {
    say(
      'Vamos a organizar tu día. ' +
      'Elige tres prioridades, empieza por la más importante ' +
      'y recuerda reservar tiempo para descansar.'
    );
  }

  else if (/consejo/.test(text)) {
    const tips = [
      'La disciplina te lleva donde la motivación no alcanza.',
      'No tienes que hacerlo todo hoy. Solo avanzar un paso.',
      'Piensa antes de actuar y trabaja por lo que quieres.',
      'La constancia construye resultados.'
    ];

    say(tips[Math.floor(Math.random()*tips.length)]);
  }

  else if (/hola|buenos días|buenas tardes|buenas noches/.test(text)) {
    say('Hola. Estoy a tus órdenes. ¿Qué necesitas?');
  }

  else if (/cómo estás|como estas/.test(text)) {
    say('Estoy funcionando correctamente y listo para ayudarte.');
  }

  else if (/ayuda|qué puedes hacer|que puedes hacer/.test(text)) {
    say(
      'Puedo consultar la hora, guardar recordatorios, ' +
      'crear notas, abrir aplicaciones y realizar búsquedas.'
    );
  }

  else {
    say(
      'No tengo una respuesta para esa orden todavía. ' +
      'Puedo abrir aplicaciones, consultar la hora, ' +
      'guardar recordatorios y buscar en Google.'
    );
  }
}

// RECONOCIMIENTO CONTINUO
function startListening() {
  if (!recognition || !wakeActive || speaking || restarting) return;

  try {
    recognition.start();
  } catch(e) {
    // Ya estaba escuchando.
  }
}

if (SpeechRecognition) {
  recognition = new SpeechRecognition();

  recognition.lang = 'es-CO';
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    restarting = false;
    $('mic').classList.add('listening');
    setStatus('JARVIS está escuchando. Di Hey JARVIS.');
  };

  recognition.onresult = event => {
    for (
      let i = event.resultIndex;
      i < event.results.length;
      i++
    ) {
      if (!event.results[i].isFinal) continue;

      const heard =
        event.results[i][0].transcript.trim();

      if (speaking) continue;

      if (waitingForCommand) {
        waitingForCommand = false;
        handle(heard);
        continue;
      }

      const match = heard.match(
        /\b(?:hey|ey)\s+jarvis\b|\bjarvis\b/i
      );

      if (match) {
        const rest = heard
          .slice(match.index + match[0].length)
          .replace(/^[,.\s]+/,'')
          .trim();

        if (rest) {
          handle(rest);
        } else {
          waitingForCommand = true;
          say('A tus órdenes. Te escucho.');
          setStatus('JARVIS espera tu orden.');
        }
      }
    }
  };

  recognition.onerror = event => {
    if (
      event.error === 'not-allowed' ||
      event.error === 'service-not-allowed'
    ) {
      wakeActive = false;
      $('wakeButton').textContent = 'ACTIVAR HEY JARVIS';
      setStatus('Permite el acceso al micrófono en Chrome.');
    } else if (event.error === 'network') {
      setStatus('Error de conexión. Comprueba Internet.');
    } else if (
      event.error !== 'no-speech' &&
      event.error !== 'aborted'
    ) {
      setStatus('La escucha se interrumpió.');
    }
  };

  recognition.onend = () => {
    $('mic').classList.remove('listening');

    if (wakeActive && !speaking) {
      restarting = true;

      setTimeout(() => {
        restarting = false;
        startListening();
      },700);
    }
  };

  // BOTÓN HEY JARVIS
  $('wakeButton').onclick = () => {
    if (wakeActive) {
      wakeActive = false;
      waitingForCommand = false;

      try {
        recognition.stop();
      } catch(e) {}

      $('wakeButton').textContent = 'ACTIVAR HEY JARVIS';
      setStatus('Activación por voz apagada.');
      return;
    }

    wakeActive = true;
    $('wakeButton').textContent = 'DESACTIVAR HEY JARVIS';
    setStatus('Solicitando permiso del micrófono...');

    try {
      recognition.start();
    } catch(e) {
      setStatus('Vuelve a tocar activar Hey JARVIS.');
    }
  };

  // MICRÓFONO MANUAL
  $('mic').onclick = () => {
    if (wakeActive) {
      setStatus('Di Hey JARVIS para dar una orden.');
      return;
    }

    const once = new SpeechRecognition();
    once.lang = 'es-CO';
    once.interimResults = false;

    once.onresult = event => {
      handle(event.results[0][0].transcript);
    };

    once.onerror = () => {
      say('No pude escucharte. Revisa el micrófono.');
    };

    once.start();
  };

} else {
  $('wakeButton').disabled = true;
  $('mic').disabled = true;

  setStatus(
    'Tu navegador no admite reconocimiento de voz.'
  );
}

// ENVÍO DE TEXTO
$('send').onclick = () => {
  handle($('command').value);
};

$('command').addEventListener('keydown',event => {
  if (event.key === 'Enter') {
    handle($('command').value);
  }
});

// ACCESOS RÁPIDOS
document.querySelectorAll('[data-cmd]').forEach(button => {
  button.onclick = () => handle(button.dataset.cmd);
});

// RECORDATORIOS MANUALES
$('addReminder').onclick = () => {
  addReminder($('reminder').value);
  $('reminder').value = '';
};

$('reminder').addEventListener('keydown',event => {
  if (event.key === 'Enter') {
    $('addReminder').click();
  }
});

// NOTAS
$('notes').value =
  localStorage.getItem('jarvis_notes') || '';

$('notes').addEventListener('input',() => {
  localStorage.setItem('jarvis_notes',$('notes').value);
  $('saved').textContent = 'Guardado.';
});

// INICIO
renderReminders();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .catch(error => console.log('SW:',error));
      }
    
