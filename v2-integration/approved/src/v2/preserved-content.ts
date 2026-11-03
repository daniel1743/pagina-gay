/**
 * Contenido de las superficies públicas que V2 conserva para no abandonar URLs
 * indexadas de V1 (`D-LAUNCH-05`). El texto procede de las páginas V1 aprobadas:
 * `GlobalLandingPage`, `SantiagoLandingPage`, `Mas30LandingPage`, `SEOLanding`
 * (regionales y ciudades), `FAQPage` y `content/communityPolicy`. No se redacta
 * producto nuevo ni se inventa regionalización: sólo se traslada el contenido.
 *
 * La forma visual es la del sistema de V2 (`PreservedPage`), no la de V1.
 */
export type PreservedCard = { title: string; text: string };
export type PreservedStep = { title: string; text: string };
export type PreservedFaq = { q: string; a: string };
export type PreservedLink = { href: string; label: string; description?: string };
export type PreservedSection = { heading: string; points: string[] };

export type PreservedLanding = {
  path: string;
  badge: string;
  h1: string;
  intro: string;
  cards?: { heading: string; lead?: string; items: PreservedCard[] };
  steps?: { heading: string; lead?: string; items: PreservedStep[] };
  faqs?: { heading: string; items: PreservedFaq[] };
  sections?: PreservedSection[];
  links?: { heading: string; items: PreservedLink[] };
  note?: string;
  policy?: {
    version: string;
    summary: string;
    privacyNotice: string;
    sections: PreservedSection[];
  };
};

/** Pasos regionales compartidos por todas las entradas de `SEOLanding` en V1. */
const regionalSteps = {
  heading: 'Antes de entrar',
  items: [
    {
      title: 'Elige cómo entrar',
      text: 'Puedes ir al chat para conversar con personas reales de la comunidad.',
    },
    {
      title: 'Comprueba la actividad real',
      text: 'La disponibilidad cambia con la participación. Si una sala está tranquila, no rellenamos la pantalla con usuarios o mensajes inventados.',
    },
    {
      title: 'Comparte solo lo necesario',
      text: 'Usa un alias si lo prefieres y evita publicar dirección, GPS exacto, teléfono, correo o credenciales.',
    },
  ],
};

export const preservedLandings: Record<string, PreservedLanding> = {
  '/global': {
    path: '/global',
    badge: 'Comunidad gay online en Chile',
    h1: 'Conversaciones reales, sin vueltas',
    intro:
      'Entra al chat principal desde tu navegador, revisa qué actividad existe y decide cómo continuar. Chactivo no necesita aparentar una comunidad: necesita ayudarte a encontrar una conversación útil.',
    cards: {
      heading: 'Qué encontrarás',
      lead:
        'La experiencia debe ser útil aunque haya poca actividad. Por eso mostramos los límites, las normas y el siguiente paso en lugar de prometer cifras que no podemos demostrar.',
      items: [
        {
          title: 'Actividad real',
          text: 'No rellenamos el chat con bots, perfiles ni mensajes inventados. Si la sala está tranquila, lo verás así.',
        },
        {
          title: 'Privacidad clara',
          text: 'Puedes usar un alias y decidir qué compartir. Evita publicar teléfono, correo, GPS o información sensible.',
        },
        {
          title: 'Conversación primero',
          text: 'Chactivo concentra conversación en vivo y personas reales sin obligarte a completar un perfil largo antes de entrar.',
        },
      ],
    },
    links: {
      heading: 'Elige la entrada que más te sirva',
      items: [
        { href: '/santiago', label: 'Santiago', description: 'Entrada local para la comunidad de Santiago.' },
        { href: '/mas-30', label: 'Mayores de 30', description: 'Una entrada temática para conversación madura.' },
        { href: '/faq', label: 'Preguntas frecuentes', description: 'Privacidad, registro, moderación y seguridad.' },
      ],
    },
  },

  '/santiago': {
    path: '/santiago',
    badge: 'Entrada local para Santiago y la RM',
    h1: 'Chat gay en Santiago, con contexto local',
    intro:
      'Entra a la conversación principal de Chactivo desde una página pensada para Santiago. La ubicación sirve como contexto general, no como un mapa de personas ni como una promesa de actividad permanente.',
    cards: {
      heading: 'Local no significa invadir tu privacidad',
      lead:
        'Una página regional debe orientar, no fabricar un mapa social. La comunidad decide qué publica y cada persona controla lo que comparte.',
      items: [
        {
          title: 'Santiago como contexto',
          text: 'Una entrada local para quienes están en Santiago o la Región Metropolitana, sin convertir comuna o barrio en una ubicación exacta.',
        },
        {
          title: 'Conversación antes que catálogo',
          text: 'Llegas a una sala de conversación. No mostramos un mapa de perfiles ni actividad de barrios si no existe una fuente real y autorizada.',
        },
        {
          title: 'Privacidad por decisión',
          text: 'Puedes usar un alias y compartir solo el contexto que te haga sentir cómodo. Nunca publiques dirección, GPS, teléfono o correo.',
        },
      ],
    },
    steps: {
      heading: 'Santiago es el contexto; la conversación es el producto',
      items: [
        {
          title: 'Llega con una intención',
          text: 'Puedes saludar, conversar o explicar qué buscas sin publicar datos personales.',
        },
        {
          title: 'Observa la actividad real',
          text: 'Si hay poca participación, la interfaz lo muestra sin perfiles ni mensajes de relleno.',
        },
        {
          title: 'Continúa con control',
          text: 'Usa bloqueo y reporte cuando estén disponibles y decide con calma qué información compartes.',
        },
      ],
    },
  },

  '/mas-30': {
    path: '/mas-30',
    badge: 'Entrada temática para conversar sin presión',
    h1: 'Chat gay para mayores de 30 en Chile',
    intro:
      'Entra al chat principal desde una página pensada para quienes valoran una conversación más clara, un alias y controles sencillos sobre lo que comparten.',
    cards: {
      heading: 'Habla con contexto, no con promesas vacías',
      lead:
        'No prometemos que siempre habrá respuestas ni usamos actividad automatizada para llenar la pantalla. Sí podemos ayudarte a llegar más rápido a la conversación y a cuidar lo que compartes.',
      items: [
        {
          title: 'Conversación con contexto',
          text: 'Una entrada temática para personas mayores de 30 que prefieren conversar antes de decidir el ritmo de la interacción.',
        },
        {
          title: 'Tú decides qué compartir',
          text: 'Puedes usar un alias y evitar publicar teléfono, correo, ubicación exacta o cualquier dato sensible en una sala pública.',
        },
        {
          title: 'Actividad sin maquillaje',
          text: 'No mostramos bots, ratings ni contadores inventados. La respuesta depende de la participación real de la comunidad.',
        },
      ],
    },
    steps: {
      heading: 'Tres pasos, sin recorrido confuso',
      items: [
        { title: 'Entra al chat principal', text: 'Esta entrada +30 te lleva a la sala principal de Chile.' },
        {
          title: 'Completa solo lo necesario',
          text: 'Elige tu alias y añade contexto únicamente si quieres recibir respuestas más útiles.',
        },
        {
          title: 'Continúa con control',
          text: 'Si conectas con alguien, decide con calma qué información compartir.',
        },
      ],
    },
    note:
      'Si la sala está tranquila: es un estado real, no un error que debamos ocultar. Puedes volver más tarde o iniciar una conversación con un mensaje que explique qué buscas.',
    faqs: {
      heading: 'Lo que conviene saber antes de entrar',
      items: [
        {
          q: '¿La sala es exclusivamente para mayores de 30?',
          a: 'La página está orientada a personas mayores de 30 y funciona como una entrada temática hacia el chat principal. La etiqueta no sustituye una verificación de edad; no compartas documentos ni datos sensibles.',
        },
        {
          q: '¿Tengo que crear una cuenta?',
          a: 'La disponibilidad del acceso depende del estado de autenticación y del backend configurado. Puedes comenzar usando un alias cuando la entrada pública lo permita; una cuenta registrada ayuda a conservar tu perfil entre dispositivos.',
        },
        {
          q: '¿Qué ocurre si no hay personas conectadas?',
          a:
            'La sala puede estar vacía o tener poca actividad. Chactivo no simula usuarios para aparentar movimiento; puedes volver más tarde o iniciar una conversación con un saludo.',
        },
        {
          q: '¿Es anónimo y está cifrado?',
          a: 'Puedes usar un alias, pero no prometemos anonimato total. El chat público no debe usarse para datos sensibles. No describimos la experiencia como cifrado de extremo a extremo porque esa capacidad debe verificarse en el backend.',
        },
        {
          q: '¿Hay eventos presenciales o una comunidad local?',
          a: 'No damos por organizado ningún evento. Una actividad solo debe considerarse real cuando tenga fecha, organizador y condiciones verificables publicados por la comunidad.',
        },
      ],
    },
  },

  '/es': {
    path: '/es',
    badge: 'Entrada regional',
    h1: 'Chat gay de España',
    intro: 'Una entrada sencilla para conversar desde España y revisar qué está pasando realmente en la sala.',
    cards: {
      heading: 'Una experiencia web sencilla',
      lead:
        'Puedes entrar desde el navegador y decidir cuánto compartir. La comunidad puede estar más o menos activa; la interfaz debe mostrar ese estado sin sustituirlo por testimonios, fotos o números promocionales.',
      items: [
        { title: 'Entrada regional para España', text: 'Sin descarga obligatoria.' },
        { title: 'Expectativas claras', text: 'La actividad depende de la participación real de la comunidad.' },
        { title: 'Seguridad accesible', text: 'Información de seguridad y ayuda en rutas visibles.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/es/madrid', label: 'Madrid' },
        { href: '/', label: 'Chile' },
        { href: '/faq', label: 'FAQ' },
      ],
    },
  },

  '/mx': {
    path: '/mx',
    badge: 'Entrada regional',
    h1: 'Chat gay de México',
    intro: 'Una entrada regional para conversar, con expectativas claras y sin inventar actividad local.',
    cards: {
      heading: 'Elige una conversación, no un catálogo inventado',
      lead:
        'La página te lleva a la sala regional disponible. No publicamos listados de perfiles, barrios o contadores que no procedan de actividad real y autorizada.',
      items: [
        { title: 'Entrada regional para México', text: 'Sin prometer actividad constante.' },
        { title: 'Rutas visibles', text: 'Chat, personas y ayuda siempre a un enlace de distancia.' },
        { title: 'Sin actividad fabricada', text: 'Si no hay participación, la interfaz lo dice.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/mx/cdmx', label: 'CDMX' },
        { href: '/', label: 'Chile' },
        { href: '/faq', label: 'FAQ' },
      ],
    },
  },

  '/ar': {
    path: '/ar',
    badge: 'Entrada regional',
    h1: 'Chat gay de Argentina',
    intro: 'Un punto de entrada para personas de Argentina que quieren conversar sin descargar una aplicación.',
    cards: {
      heading: 'Argentina como contexto, no como promesa de disponibilidad',
      lead:
        'La sala se comparte entre personas que participan desde distintos lugares. La referencia regional orienta la entrada, pero no muestra un mapa de usuarios ni garantiza que haya actividad en una ciudad concreta.',
      items: [
        { title: 'Entrada regional para Argentina', text: 'Actividad visible cuando hay participación.' },
        { title: 'Sin mapas de usuarios', text: 'La ubicación orienta la entrada, no dibuja personas.' },
        { title: 'Continuidad', text: 'Puedes consultar la sección de FAQ o el directorio de personas.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/ar/buenos-aires', label: 'Buenos Aires' },
        { href: '/', label: 'Chile' },
        { href: '/faq', label: 'FAQ' },
      ],
    },
  },

  '/br': {
    path: '/br',
    badge: 'Entrada regional',
    h1: 'Chat gay do Brasil',
    intro: 'Uma entrada regional para conversar com expectativas claras e sem atividade fabricada.',
    cards: {
      heading: 'Participação real e privacidade',
      lead:
        'A referência ao Brasil ajuda a orientar a entrada, mas não representa um mapa de pessoas nem garante disponibilidade em uma cidade. Compartilhe apenas o que desejar e respeite as normas.',
      items: [
        { title: 'Entrada regional para o Brasil', text: 'Atividade conforme a participação real.' },
        { title: 'Sem atividade fabricada', text: 'Não preenchemos a tela com perfis ou mensagens inventados.' },
        { title: 'Links claros', text: 'Chat, pessoas e ajuda em rotas visíveis.' },
      ],
    },
    steps: {
      heading: 'Antes de entrar',
      items: [
        {
          title: 'Escolha como entrar',
          text: 'Você pode ir ao chat para conversar com pessoas reais da comunidade.',
        },
        {
          title: 'Confira a atividade real',
          text: 'A disponibilidade muda com a participação. Se uma sala estiver tranquila, não preenchemos a tela com usuários ou mensagens inventados.',
        },
        {
          title: 'Compartilhe apenas o necessário',
          text: 'Use um apelido se preferir e evite publicar endereço, GPS exato, telefone, e-mail ou credenciais.',
        },
      ],
    },
    links: {
      heading: 'Outras formas de participar',
      items: [
        { href: '/br/sao-paulo', label: 'São Paulo' },
        { href: '/', label: 'Chile' },
        { href: '/faq', label: 'FAQ' },
      ],
    },
  },

  '/chat-gay-chile': {
    path: '/chat-gay-chile',
    badge: 'Entrada histórica',
    h1: 'Chat gay de Chile para conversar',
    intro:
      'Una entrada directa al chat principal de Chile, con información clara sobre cómo participar. Esta URL se conserva como acceso histórico y mantiene su contenido mientras el chat exige cuenta registrada.',
    cards: {
      heading: 'Qué encontrarás en esta entrada',
      lead:
        'La actividad visible depende de quienes estén participando; no mostramos cifras, perfiles ni mensajes de relleno.',
      items: [
        { title: 'Acceso desde el navegador', text: 'Chat principal de Chile desde móvil, tablet o escritorio.' },
        { title: 'Actividad real', text: 'La actividad se muestra según participación real.' },
        { title: 'Ayuda a mano', text: 'Normas y opciones de ayuda accesibles.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/', label: 'Entrada principal' },
        { href: '/santiago', label: 'Santiago' },
        { href: '/faq', label: 'FAQ' },
      ],
    },
  },

  '/mx/cdmx': {
    path: '/mx/cdmx',
    badge: 'Entrada regional',
    h1: 'Chat gay en CDMX',
    intro: 'Una entrada regional que te lleva al chat de México sin prometer presencia en una zona concreta.',
    cards: {
      heading: 'CDMX como orientación, no como catálogo',
      lead:
        'Esta URL se conserva como acceso regional, pero el hub de México es el destino principal. La disponibilidad y las personas visibles dependen de la participación real.',
      items: [
        { title: 'Acceso al hub de México', text: 'Sin listados locales fabricados.' },
        { title: 'Sin ubicación exacta', text: 'La referencia local orienta la entrada, no dibuja un mapa.' },
        { title: 'Normas y ayuda', text: 'Disponibles antes de participar.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/mx', label: 'Hub México' },
        { href: '/faq', label: 'FAQ' },
        { href: '/', label: 'Chile' },
      ],
    },
  },

  '/ar/buenos-aires': {
    path: '/ar/buenos-aires',
    badge: 'Entrada regional',
    h1: 'Chat gay en Buenos Aires',
    intro: 'Una entrada local que te lleva al chat de Argentina con expectativas claras.',
    cards: {
      heading: 'Una ruta local, no una promesa de usuarios cercanos',
      lead:
        'Buenos Aires sirve como referencia regional. No mostramos barrios, distancias ni actividad de una ciudad concreta salvo que exista una fuente real y autorizada para ello.',
      items: [
        { title: 'Acceso al hub de Argentina', text: 'Sin actividad local sintética.' },
        { title: 'La comunidad decide', text: 'La comunidad decide qué compartir.' },
        { title: 'Continuidad', text: 'Puedes volver al hub regional o consultar la FAQ.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/ar', label: 'Hub Argentina' },
        { href: '/faq', label: 'FAQ' },
        { href: '/', label: 'Chile' },
      ],
    },
  },

  '/es/madrid': {
    path: '/es/madrid',
    badge: 'Entrada regional',
    h1: 'Chat gay en Madrid',
    intro: 'Una ruta local que te lleva al chat de España con información honesta sobre disponibilidad.',
    cards: {
      heading: 'Más contexto, menos promesas',
      lead:
        'Madrid es una referencia de entrada, no una garantía de que haya personas conectadas en un momento concreto. Para una experiencia regional coherente, continúa en el hub de España.',
      items: [
        { title: 'Acceso al hub de España', text: 'Sin testimonios ni contadores fabricados.' },
        { title: 'Rutas distintas', text: 'Chat y personas siguen siendo rutas diferentes.' },
        { title: 'Control', text: 'Decide qué compartes y cuándo.' },
      ],
    },
    steps: regionalSteps,
    links: {
      heading: 'Otras formas de participar',
      items: [
        { href: '/es', label: 'Hub España' },
        { href: '/faq', label: 'FAQ' },
        { href: '/', label: 'Chile' },
      ],
    },
  },

  '/br/sao-paulo': {
    path: '/br/sao-paulo',
    badge: 'Entrada regional',
    h1: 'Chat gay em São Paulo',
    intro: 'Uma rota local para o chat do Brasil, com limites claros sobre localização e disponibilidade.',
    cards: {
      heading: 'Referência local com privacidade',
      lead:
        'São Paulo orienta a entrada, mas não representa um mapa de pessoas nem uma promessa de atividade constante. O hub do Brasil é o destino principal para continuar.',
      items: [
        { title: 'Acesso ao hub do Brasil', text: 'Sem perfis ou contadores sintéticos.' },
        { title: 'Compartilhe apenas o necessário', text: 'Evite dados sensíveis em salas públicas.' },
        { title: 'Normas visíveis', text: 'Regras de convivência acessíveis antes de entrar.' },
      ],
    },
    steps: {
      heading: 'Antes de entrar',
      items: [
        {
          title: 'Escolha como entrar',
          text: 'Você pode ir ao chat para conversar com pessoas reais da comunidade.',
        },
        {
          title: 'Confira a atividade real',
          text: 'A disponibilidade muda com a participação. Se uma sala estiver tranquila, não preenchemos a tela com usuários ou mensagens inventados.',
        },
        {
          title: 'Compartilhe apenas o necessário',
          text: 'Use um apelido se preferir e evite publicar endereço, GPS exato, telefone, e-mail ou credenciais.',
        },
      ],
    },
    links: {
      heading: 'Outras formas de participar',
      items: [
        { href: '/br', label: 'Hub Brasil' },
        { href: '/faq', label: 'FAQ' },
        { href: '/', label: 'Chile' },
      ],
    },
  },

  '/faq': {
    path: '/faq',
    badge: 'Ayuda',
    h1: 'Preguntas frecuentes',
    intro: 'Respuestas claras sobre privacidad, registro, costo, moderación y seguridad en Chactivo.',
    faqs: {
      heading: 'Dudas frecuentes',
      items: [
        {
          q: '¿Es realmente gratis?',
          a: 'El chat público está disponible sin costo. El registro y la participación en la sala principal son gratuitos.',
        },
        {
          q: '¿Necesito dar mi email o teléfono?',
          a: 'Para algunas entradas públicas puedes participar sin proporcionar email o teléfono, usando un alias. Una cuenta registrada puede requerir otros datos; comparte solo lo necesario y revisa la política de privacidad vigente.',
        },
        {
          q: '¿Cómo protegen mi privacidad?',
          a: 'Puedes participar con un alias y evitar publicar datos personales, pero no prometemos anonimato total. El sitio puede utilizar herramientas técnicas de analítica y el almacenamiento depende del backend configurado. No compartas ubicación exacta, teléfono, correo ni información sensible en salas públicas.',
        },
        {
          q: '¿Hay moderación? ¿Cómo funciona?',
          a: 'Hay filtros locales para algunos patrones de spam o riesgo y herramientas de reporte cuando están disponibles. Los filtros pueden equivocarse y ningún sistema garantiza una revisión inmediata; evita continuar una interacción que te incomode.',
        },
        {
          q: '¿Puedo eliminar mi cuenta y datos?',
          a: 'Si la opción de eliminación está disponible en Configuración, sigue sus pasos y conserva la confirmación. No prometemos borrado inmediato, eliminación de copias de seguridad ni un plazo universal sin verificar primero el backend y la política vigente.',
        },
        {
          q: '¿Por qué no hay anuncios?',
          a: 'Priorizamos una interfaz sin anuncios intrusivos. La medición técnica del sitio puede utilizar herramientas de analítica; revisa la información de privacidad antes de compartir datos personales.',
        },
        {
          q: '¿Es seguro para profesionales o personas públicas?',
          a: 'Puedes usar un alias y decidir qué información compartir, pero no prometemos anonimato total ni invulnerabilidad. No publiques datos sensibles, ubicación exacta, teléfono o correo en una sala pública.',
        },
        {
          q: '¿Cómo reporto comportamiento inapropiado?',
          a: 'Usa la opción Reportar que aparece en el mensaje o perfil cuando esté disponible y describe el problema sin incluir datos sensibles. Los filtros locales ayudan a detectar algunos patrones, pero ningún sistema reemplaza tu criterio ni garantiza una revisión inmediata.',
        },
        {
          q: '¿Verifican que los usuarios sean reales?',
          a: 'La insignia de verificación es opcional y no constituye una prueba absoluta de identidad. Aplicamos controles y reportes contra abuso; si algo te parece sospechoso, no compartas datos ni continúes la conversación.',
        },
        {
          q: '¿Qué diferencia a Chactivo de Grindr o Tinder?',
          a: 'Nuestro enfoque combina conversación y comunidad, no solo citas. Puedes participar con un alias, usar herramientas de reporte cuando estén disponibles y decidir qué compartir. La actividad depende de las personas reales que participen; el chat público no requiere pago.',
        },
      ],
    },
    links: {
      heading: 'Sigue leyendo',
      items: [
        // D-SUP-01: la ayuda informacional es la única pantalla de soporte que
        // existe, y hoy no envía mensajes. El enlace no promete un ticket; si no
        // hay sesión, esa pantalla pide entrar y no inventa un canal anónimo
        // (eso es S-01, todavía sin decisión del owner).
        { href: '/soporte', label: 'Ayuda y soporte', description: 'Qué está habilitado hoy y qué todavía no.' },
        { href: '/legal/normas', label: 'Normas de la comunidad' },
        { href: '/global', label: 'Entrada global' },
        { href: '/santiago', label: 'Santiago' },
        { href: '/mas-30', label: 'Mayores de 30' },
      ],
    },
  },

  // La antigua URL de las normas de comunidad ya no es una superficie
  // preservada: el texto V1 («Blindaje de comunidad Chactivo», 2026-04-12)
  // **no está en vigor** y se conserva sin renderizar en
  // `src/forensics/v1-norms-2026-04-12.ts`. Esa URL hace 301 a `/legal/normas`
  // (D-02 = A), que es la autoridad única.
};
