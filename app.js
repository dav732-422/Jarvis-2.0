
const $ = id => document.getElementById(id);

let wakeActive = false;
let waitingForCommand = false;
let recognition = null;
let restarting = false;
let speaking = false;

function say(text) {
  $('response').textContent = text;

  if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
    speaking = true;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-CO';
    utterance.rate = 1;
    utterance.pitch = 0.95;

    utterance.onend = () => speaking = false;
    utterance.onerror = () => speaking = false;

    speechSynthesis.speak(utterance);
  }
}

// RELOJ
function updateClock() {
  const d = new Date();
  $('clock').textContent =
    d.toLocaleTimeString('es-CO');

  $('date').textContent =
    d.toLocaleDateString('es-CO', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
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
  } catch {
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

  getItems().forEach((item, index) => {
    const line = document.createElement('div');
    line.className = 'itemline';

    const span = document.createElement('span');
    span.textContent = '• ' + item;

    const button = document.createElement('button');
    button.textContent = 'Listo';

    button.onclick = () => {
      const items = getItems();
      items.splice(index, 1);

      localStorage.setItem(
        'jarvis_reminders',
        JSON.stringify(items)
      );

      renderReminders();
    };

    line.append(span, button);
    el.append(line);
  });

  if (!el.children.length) {
    el.innerHTML =
      '<p class="muted">Todavía no tienes pendientes.</p>';
  }
}

renderReminders();

// ABRIR APLICACIONES
function openApp(name) {
  const apps = {
    youtube: 'https://m.youtube.com',
    whatsapp: 'https://wa.me/',
    instagram: 'https://www.instagram.com/',
    facebook: 'https://www.facebook.com/',
    tiktok: 'https://www.tiktok.com/',
    google: 'https://www.google.com/',
    maps: 'https://maps.google.com/',
    chrome: 'https://www.google.com/chrome/'
  };

  if (apps[name]) {
    say('Abriendo ' + name + '.');
    setTimeout(() => {
      window.location.href = apps[name];
    }, 700);
  }
}

// PROCESADOR DE ÓRDENES
function handle(raw) {
  const command = raw.trim();
  const s = command.toLowerCase();

  if (!command) return;

  $('command').value = '';

  // HORA Y FECHA
  if (/hora/.test(s)) {
    const d = new Date();

    say(
      'Son las ' +
      d.toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit'
      })
    );
  }

  else if (/fecha|qué día|que dia/.test(s)) {
    const d = new Date();

    say(
      'Hoy es ' +
      d.toLocaleDateString('es-CO', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    );
  }

  // APLICACIONES
  else if (/whatsapp/.test(s)) {
    openApp('whatsapp');
  }

  else if (/youtube/.test(s)) {
    openApp('youtube');
  }

  else if (/instagram/.test(s)) {
    openApp('instagram');
  }

  else if (/facebook/.test(s)) {
    openApp('facebook');
  }

  else if (/tiktok/.test(s)) {
    openApp('tiktok');
  }

  else if (/google maps|mapas|ubicación|navegar/.test(s)) {
    openApp('maps');
  }

  else if (/chrome|navegador/.test(s)) {
    openApp('chrome');
  }

  // CALCULADORA
  else if (/calculadora/.test(s)) {
    say('Intentando abrir la calculadora.');
    window.location.href =
      'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_CALCULATOR;end';
  }

  // RECORDATORIOS
  else if (/recuérdame|recordarme|añade pendiente|agrega pendiente/.test(s)) {
    const item = command.replace(
      /^(hey\s+)?jarvis[, ]*/i, ''
    ).replace(
      /^(recuérdame|recordarme|añade pendiente|agrega pendiente)\s*/i,
      ''
    );

    if (item) {
      addReminder(item);
      say('Perfecto. He guardado tu recordatorio.');
    } else {
      say('Dime qué quieres que recuerde.');
    }
  }

  else if (/mis recordatorios|mis pendientes/.test(s)) {
    const items = getItems();

    say(
      items.length
        ? 'Tienes ' + items.length + ' pendientes guardados.'
        : 'No tienes pendientes guardados.'
    );
  }

  // NOTAS
  else if (/anota |escribe una nota/.test(s)) {
    const note = command.replace(
      /^(hey\s+)?jarvis[, ]*/i, ''
    ).replace(/^(anota|escribe una nota)\s*/i, '');

    const old = localStorage.getItem('jarvis_notes') || '';

    $('notes').value = old
      ? old + '\n' + note
      : note;

    localStorage.setItem('jarvis_notes', $('notes').value);

    say('He guardado tu nota.');
  }

  // ORGANIZACIÓN
  else if (/organiza|organizar mi día|planear/.test(s)) {
    say(
      'Vamos a organizar tu día. ' +
      'Primero elige tres prioridades. ' +
      'Después organiza tus horarios y reserva tiempo para descansar.'
    );
  }

  // CONSEJOS
  else if (/consejo/.test(s)) {
    const tips = [
      'Nunca dejes que un mal día te haga olvidar tus objetivos.',
      'La disciplina te lleva donde la motivación no alcanza.',
      'Piensa antes de actuar y trabaja por lo que quieres.',
      'No necesitas correr, necesitas avanzar todos los días.'
    ];

    say(tips[Math.floor(Math.random() * tips.length)]);
  }

  // SALUDOS
  else if (/hola|buenos días|buenas tardes|buenas noches/.test(s)) {
    say('Hola. JARVIS está a tu servicio. ¿Qué necesitas?');
  }

  else if (/cómo estás|como estas/.test(s)) {
    say('Estoy funcionando correctamente y preparado para ayudarte.');
  }

  else if (/qué puedes hacer|que puedes hacer/.test(s)) {
    say(
      'Puedo consultar la hora, decirte la fecha, abrir aplicaciones, ' +
      'guardar recordatorios, escribir notas y ayudarte a organizar tu día.'
    );
  }

  else {
    say(
      'No tengo todavía una respuesta para esa orden. ' +
      'Puedes pedirme que abra una aplicación, consulte la hora ' +
      'o guarde un recordatorio.'
    );
  }
}

// ESCRIBIR Y ENVIAR
$('send').onclick = () => {
  handle($('command').value);
};

$('command').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    handle($('command').value);
  }
});

// ACCESOS RÁPIDOS
document.querySelectorAll('[data-cmd]').forEach(button => {
  button.onclick = () => handle(button.dataset.cmd);
});

// RECONOCIMIENTO DE VOZ
const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

const wakeButton = $('wakeButton');
const mic = $('mic');

function setStatus(message) {
  $('micHint').textContent = message;
}

if (SpeechRecognition) {

  recognition = new SpeechRecognition();

  recognition.lang = 'es-CO';
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    restarting = false;
    mic.classList.add('listening');

    setStatus(
      'JARVIS activo. Di Hey JARVIS seguido de tu orden.'
    );
  };

  recognition.onend = () => {
    mic.classList.remove('listening');

    if (wakeActive) {
      restarting = true;

      setTimeout(() => {
        if (wakeActive) {
          try {
            recognition.start();
          } catch (e) {
            restarting = false;
          }
        }
      }, 1000);
    }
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

      const normalized = heard
        .toLowerCase()
        .replace(/[.,!?¿¡]/g, ' ');

      // ESPERANDO UNA ORDEN
      if (waitingForCommand) {
        waitingForCommand = false;
        handle(heard);
        setStatus('Di Hey JARVIS para dar otra orden.');
        continue;
      }

      // PALABRA DE ACTIVACIÓN
      const match = normalized.match(
        /\bhey\s+jarvis\b|\bey\s+jarvis\b|\bjarvis\b/
      );

      if (match) {
        const rest = normalized
          .slice(match.index + match[0].length)
          .trim();

        if (rest) {
          handle(rest);
        } else {
          waitingForCommand = true;
          say('A tus órdenes. Te escucho.');
          setStatus('JARVIS está esperando tu orden.');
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
      wakeButton.textContent = 'Activar Hey JARVIS';

      setStatus(
        'Permite el acceso al micrófono en Chrome.'
      );
    }
  };

  // ACTIVAR Y DESACTIVAR HEY JARVIS
  wakeButton.onclick = () => {

    if (wakeActive) {
      wakeActive = false;
      waitingForCommand = false;

      recognition.stop();

      wakeButton.textContent = 'Activar Hey JARVIS';
      setStatus('Modo manos libres desactivado.');

    } else {

      wakeActive = true;

      wakeButton.textContent = 'Desactivar Hey JARVIS';
      setStatus('Iniciando reconocimiento de voz...');

      try {
        recognition.start();
      } catch (e) {
        wakeActive = false;
        wakeButton.textContent = 'Activar Hey JARVIS';
        setStatus('Vuelve a tocar Activar Hey JARVIS.');
      }
    }
  };

  // MICRÓFONO MANUAL
  mic.onclick = () => {

    if (wakeActive) {
      setStatus('Hey JARVIS ya está escuchando.');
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

  wakeButton.disabled = true;
  mic.disabled = true;

  setStatus(
    'Tu navegador no admite reconocimiento de voz. Actualiza Chrome.'
  );
}

// AÑADIR RECORDATORIO MANUAL
$('addReminder').onclick = () => {
  addReminder($('reminder').value);
  $('reminder').value = '';
};

$('reminder').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    $('addReminder').click();
  }
});

// NOTAS AUTOMÁTICAS
$('notes').value =
  localStorage.getItem('jarvis_notes') || '';

$('notes').addEventListener('input', () => {
  localStorage.setItem('jarvis_notes', $('notes').value);
  $('saved').textContent = 'Guardado.';
});

// SERVICE WORKER
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .catch(() => {});
}
