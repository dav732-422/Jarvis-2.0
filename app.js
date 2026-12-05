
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
// ==========================================
// JARVIS 2.0 - MÓDULO DE PRIMEROS AUXILIOS
// ==========================================

if (!window.jarvisFirstAidInstalled) {
  window.jarvisFirstAidInstalled = true;

  const jarvisOriginalHandle = handle;

  function jarvisNormalize(text) {
    return text.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function jarvisFirstAid(raw) {
    const q = jarvisNormalize(raw);

    const emergency = (message) => {
      say(message);
      return true;
    };

    // HERIDAS POR DISPARO O ARMA BLANCA
    if (/disparo|bala|arma de fuego|apuñalad|arma blanca|cuchill|herida penetrante/.test(q)) {
      return emergency(
        'ALERTA. Puede tratarse de una emergencia mortal. ' +
        'Llama al 123 inmediatamente y activa el altavoz. ' +
        'No retires objetos clavados ni explores la herida. ' +
        'Si hay sangrado externo, presiona firmemente con una tela limpia o gasa. ' +
        'Si hay un objeto incrustado, presiona alrededor sin moverlo. ' +
        'No presiones sobre el objeto ni introduzcas material en heridas del pecho o abdomen. ' +
        'Si hay una herida en el pecho, no la selles herméticamente. ' +
        'Mantén a la persona quieta, abrigada y vigilada. ' +
        'No le des comida, bebida ni medicamentos. ' +
        'Sigue las instrucciones del operador del 123.'
      );
    }

    // HEMORRAGIA
    if (/hemorragia|sangra mucho|sangrado abundante|pierde mucha sangre|no para de sangrar/.test(q)) {
      return emergency(
        'EMERGENCIA POR HEMORRAGIA. Llama al 123. ' +
        'Coloca una gasa o tela limpia sobre la herida y ejerce presión firme y continua. ' +
        'No levantes la tela para comprobar si dejó de sangrar. ' +
        'Si se empapa, coloca más material encima sin retirar el anterior. ' +
        'Para una hemorragia mortal en un brazo o pierna, utiliza un torniquete comercial si sabes usarlo. ' +
        'No lo aflojes. Mantén a la persona acostada, abrigada y vigilada.'
      );
    }

    ATRAGANTAMIENTO
    if (/atragant|ahogando|obstruccion|no puede respirar|se esta asfixiando|se atoro/.test(q)) {
      return emergency(
        'ALERTA POR OBSTRUCCIÓN DE LA VÍA RESPIRATORIA. ' +
        'Si la persona puede toser con fuerza, anímala a seguir tosiendo. ' +
        'Si no puede hablar, respirar o toser eficazmente, pide a alguien que llame al 123. ' +
        'En adultos y niños mayores de un año, alterna cinco golpes firmes entre los omóplatos con cinco compresiones abdominales. ' +
        'Repite hasta que expulse el objeto o pierda el conocimiento. ' +
        'Si está embarazada o no puedes rodear su abdomen, realiza compresiones en el pecho. ' +
        'En bebés menores de un año no hagas compresiones abdominales: se utilizan cinco golpes en la espalda y cinco compresiones torácicas. ' +
        'Si pierde el conocimiento, colócala en el suelo, llama al 123 e inicia RCP. ' +
        'Retira un objeto de la boca solamente si puedes verlo claramente. Nunca introduzcas los dedos a ciegas.'
      );
    }

    // RCP
    if (/\brcp\b|reanimacion|paro cardiaco|no respira|sin pulso|resucitar/.test(q)) {
      return emergency(
        'POSIBLE PARO CARDÍACO. Llama al 123 y activa el altavoz. ' +
        'Si la persona no responde y no respira normalmente o solamente jadea, inicia compresiones torácicas. ' +
        'Coloca las manos en el centro del pecho. ' +
        'Presiona fuerte y rápido, entre cien y ciento veinte veces por minuto, con una profundidad aproximada de cinco a seis centímetros en adultos. ' +
        'Permite que el pecho vuelva a subir después de cada compresión. ' +
        'Si sabes hacer ventilaciones, realiza ciclos de treinta compresiones y dos ventilaciones. ' +
        'Si no sabes, continúa solamente con compresiones. ' +
        'Utiliza un desfibrilador externo automático si está disponible y sigue sus instrucciones. ' +
        'No detengas las maniobras hasta que llegue ayuda, la persona reaccione o sea imposible continuar.'
      
    } 
        // ==========================================
        // HARVEY - AMPLIACION DE PRIMEROS AUXILIOS
        // ==========================================

        // CONVULSIONES
        if (/convulsion|epilepsia|ataque epileptico/.test(q)) {
            return emergency(
                'EMERGENCIA POR CONVULSIONES. ' +
                'Retira objetos peligrosos alrededor de la persona. ' +
                'Protege su cabeza con algo blando. ' +
                'No la sujetes ni intentes detener sus movimientos. ' +
                'No introduzcas nada en su boca. ' +
                'Cuando termine, comprueba si respira normalmente. ' +
                'Llama al 123 si es la primera convulsion, dura mas de cinco minutos, se repite, hay lesiones o tiene dificultad para respirar.'
            );
        }

        // QUEMADURAS
        if (/quemadura|se quemo|agua hirviendo|fuego en la piel/.test(q)) {
            return emergency(
                'PROTOCOLO DE QUEMADURAS. ' +
                'Aleja a la persona de la fuente de calor sin ponerte en peligro. ' +
                'Enfria la zona con agua corriente fresca durante veinte minutos. ' +
                'No utilices hielo, pasta dental, mantequilla ni aceites. ' +
                'No retires ropa pegada a la piel. ' +
                'Retira anillos o accesorios que no esten adheridos. ' +
                'Cubre suavemente con un material limpio no adherente. ' +
                'Las quemaduras profundas, extensas, electricas o quimicas necesitan atencion urgente. Llama al 123.'
            );
        }

        // INTOXICACIONES
        if (/intoxicacion|veneno|venenado|ingirio quimicos|trago detergente|inhalo sustancias toxicas/.test(q)) {
            return emergency(
                'ALERTA POR INTOXICACION. ' +
                'Llama al 123 inmediatamente. ' +
                'Aleja a la persona de la sustancia solamente si puedes hacerlo sin exponerte. ' +
                'No provoques el vomito. ' +
                'No administres leche, comida, medicamentos ni remedios caseros. ' +
                'No intentes neutralizar la sustancia. ' +
                'Conserva el envase o nombre del producto para informar al personal medico. ' +
                'Si esta inconsciente, vigila su respiracion y sigue las instrucciones del operador.'
            );
        }

        // FRACTURAS Y TRAUMATISMOS
        if (/fractura|hueso roto|brazo roto|pierna rota|hueso quebrado|luxacion/.test(q)) {
            return emergency(
                'POSIBLE FRACTURA O LUXACION. ' +
                'Evita movimientos innecesarios. ' +
                'No intentes acomodar el hueso ni enderezar la extremidad. ' +
                'Inmoviliza la zona en la posicion encontrada si puedes hacerlo sin provocar dolor adicional. ' +
                'Si existe sangrado, controlalo sin presionar directamente sobre un hueso expuesto. ' +
                'Si hay deformidad importante, perdida de sensibilidad o una herida abierta, solicita atencion urgente. ' +
                'Llama al 123 ante lesiones graves.'
            );
        }

        // AHOGAMIENTO POR INMERSION
        if (/ahogamiento|se hundio|sacado del agua|sumersion|casi se ahoga/.test(q)) {
            return emergency(
                'EMERGENCIA POR AHOGAMIENTO. ' +
                'No entres al agua si eso pone en peligro tu vida. ' +
                'Pide ayuda y llama al 123. ' +
                'Saca a la persona del agua solamente si puedes hacerlo con seguridad. ' +
                'Comprueba si responde y si respira normalmente. ' +
                'Si no respira normalmente, inicia RCP y solicita un desfibrilador. ' +
                'Si estas entrenado, incluye ventilaciones de rescate. ' +
                'No intentes sacar agua de los pulmones ni presiones el abdomen para expulsarla. ' +
                'Toda persona que haya sufrido un ahogamiento necesita valoracion medica.'
            );
        }

        // REACCION ALERGICA GRAVE - ANAFILAXIA
        if (/anafilaxia|alergia grave|lengua hinchada|garganta hinchada|reaccion alergica grave|dificultad para respirar por alergia/.test(q)) {
            return emergency(
                'POSIBLE ANAFILAXIA. ' +
                'Es una emergencia potencialmente mortal. Llama al 123 inmediatamente. ' +
                'Si la persona tiene un autoinyector de adrenalina prescrito, ayudala a utilizarlo siguiendo sus instrucciones. ' +
                'No esperes a que desaparezcan los sintomas. ' +
                'Acostala y evita que se ponga de pie o camine. ' +
                'Si tiene mucha dificultad para respirar, permite una posicion que facilite su respiracion. ' +
                'Si pierde el conocimiento y no respira normalmente, inicia RCP. ' +
                'Necesita atencion medica urgente incluso si mejora.'
            );
        }

        // ESTADO DE SHOCK
        if (/estado de shock|shock|choque hipovolemico|piel fria y palida|sudor frio y debilidad/.test(q)) {
            return emergency(
                'ALERTA: POSIBLE ESTADO DE SHOCK. ' +
                'Llama al 123 inmediatamente. ' +
                'Comprueba si existe una hemorragia y controlala. ' +
                'Mantén a la persona acostada si puede respirar comodamente y no hay lesiones que lo impidan. ' +
                'Abriga a la persona. ' +
                'No le des agua, comida ni medicamentos. ' +
                'No eleves sus piernas si tiene lesiones, dolor o dificultad respiratoria. ' +
                'Vigila continuamente su respiracion y nivel de conciencia.'
            );
        }

        // EVALUACION INICIAL DE UNA VICTIMA
        if (/evaluar victima|evaluacion inicial|que hago primero|como ayudo a un herido|persona herida|revisar a la victima/.test(q)) {
            return emergency(
                'EVALUACION INICIAL DE LA VICTIMA. ' +
                'PASO UNO: comprueba que el lugar sea seguro. ' +
                'PASO DOS: comprueba si la persona responde. ' +
                'PASO TRES: comprueba si respira normalmente durante un maximo de diez segundos. ' +
                'PASO CUATRO: identifica hemorragias graves y controlalas. ' +
                'PASO CINCO: llama al 123 e informa la ubicacion exacta. ' +
                'PASO SEIS: si no respira normalmente, inicia RCP siguiendo las instrucciones del operador. ' +
                'PASO SIETE: si respira, vigila continuamente su estado y evita movimientos innecesarios. ' +
                'Nunca te pongas en peligro para ayudar.'
            );
        }

        // FIN DE LA AMPLIACION MEDICA
    

    // PÉRDIDA DEL CONOCIMIENTO
    if (/desmay|inconsciente|perdio el conocimiento|no responde/.test(q)) {
      return emergency(
        'Una persona inconsciente necesita valoración urgente. ' +
        'Llama al 123. Comprueba si respira normalmente. ' +
        'Si no respira normalmente, inicia RCP siguiendo las instrucciones del operador. ' +
        'Si respira normalmente, vigila su respiración continuamente. ' +
        'Si sospechas una lesión de columna o traumatismo, no la muevas salvo peligro inmediato. ' +
        'No le des agua, comida ni medicamentos.'
      );
    }

    // COMANDO GENERAL DE PRIMEROS AUXILIOS
    if (/primeros auxilios|ayuda medica|emergencia medica/.test(q)) {
      return emergency(
        'Estoy en modo de primeros auxilios. ' +
        'Si alguien está en peligro de muerte, llama al 123 ahora. ' +
        'Dime qué ocurre: ¿hay una herida, sangrado, atragantamiento, pérdida del conocimiento o paro cardíaco?'
      );
    }

    return false;
  }

  // Conectar los nuevos comandos con el reconocimiento de voz
  handle = function(raw) {
    if (jarvisFirstAid(raw)) return;
    jarvisOriginalHandle(raw);
  };

  console.log('JARVIS: módulo de primeros auxilios activado.');
        }

    
