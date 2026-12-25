/**
 * Contenido editorial, legal y de confianza de Chactivo V2.
 *
 * Principios de gobernanza aplicados:
 * 1. Diferenciación explícita entre documentos en preparación (borradores para
 *    revisión jurídica y aprobación de Daniel Falcón) y textos vigentes.
 * 2. Cero datos inventados: se usan únicamente los datos de titular y contacto
 *    autorizados; no se inventan identificación tributaria, dirección completa
 *    ni plazos de retención sin purga real.
 * 3. Honestidad factual: sólo se describen funciones realmente disponibles en
 *    el manifiesto de capacidades V2 (`capabilities.json`) y en la interfaz
 *    actual (Sala Principal, Personas, foto original privada y difuminada,
 *    avatar temporal 24h, comuna chilena sin GPS, perfil íntimo opcional y
 *    visibilidad voluntaria de rol, bloqueo y denuncia).
 */

export type LegalSlug = 'terminos' | 'privacidad' | 'normas' | 'seguridad';

export type EditorialSection = {
  id: string;
  heading: string;
  summary?: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
  callout?: {
    tone: 'info' | 'warning';
    title: string;
    body: string;
  };
};

export type LegalDocumentDraft = {
  slug: LegalSlug;
  navLabel: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  statusBadge: string;
  pendingTitle: string;
  pendingBody: string;
  isContract: boolean;
  metaNote: string;
  sections: readonly EditorialSection[];
  pendingItems: readonly string[];
};

const OWNER_IDENTITY =
  'Responsable declarado: Daniel Falcón, persona natural, con referencia territorial en Santiago, Región Metropolitana, Chile.';
const OFFICIAL_CONTACT =
  'Canal oficial actual: chactivo@outlook.com. No se publica teléfono personal.';

export const LEGAL_DOCUMENTS: Record<LegalSlug, LegalDocumentDraft> = {
  terminos: {
    slug: 'terminos',
    navLabel: 'Términos y condiciones',
    title: 'Términos y condiciones',
    seoTitle: 'Términos y condiciones',
    seoDescription:
      'Borrador en preparación de los Términos y condiciones de Chactivo V2: acceso 18+, responsabilidades, participación y uso aceptable.',
    statusBadge: 'En preparación · Borrador no vigente',
    pendingTitle: 'Texto en preparación',
    pendingBody:
      `Este borrador estructurado está preparado para revisión jurídica y aprobación final de Daniel Falcón. No constituye todavía un texto aprobado ni en vigor. ${OWNER_IDENTITY} ${OFFICIAL_CONTACT}`,
    isContract: true,
    metaNote: 'Estado: Borrador estructurado en preparación · Pendiente de revisión jurídica y aprobación del titular.',
    sections: [
      {
        id: 'acceso-18',
        heading: '1. Acceso exclusivo para personas de 18 años o más',
        paragraphs: [
          'Chactivo es un servicio en línea reservado exclusivamente a personas de 18 años o más. Al crear una cuenta y completar tu incorporación declaras que cumples este requisito.',
          'Declarar tu edad es una atestación personal y no equivale a una verificación documental: Chactivo no solicita cédula de identidad, pasaporte ni verificación biométrica.',
        ],
        bullets: [
          'No existe acceso como invitado ni participación anónima sin cuenta registrada.',
          'Si existen indicios de que una cuenta corresponde a una persona menor de edad, se aplica suspensión preventiva y revisión humana; si se confirma, la cuenta se cierra y se inicia el procedimiento aplicable sin período de espera ordinario. No se declara un borrado técnico como realizado hasta verificarlo.',
        ],
      },
      {
        id: 'responsabilidades',
        heading: '2. Responsabilidades de los usuarios',
        paragraphs: [
          'Cada cuenta es personal e intransferible. Eres responsable de la veracidad de la información que entregas al registrarte, de resguardar tus credenciales de acceso y de toda actividad realizada desde tu cuenta.',
        ],
        bullets: [
          'Mantén confidencial tu contraseña y cierra sesión en dispositivos compartidos.',
          'No suplantes a otras personas ni utilices fotografías ajenas o imágenes creadas para hacerte pasar por alguien más.',
          'Chactivo permite nombres visibles y seudónimos, pero no garantiza que una persona haya verificado su identidad ni que los datos declarados sean verdaderos.',
          'Un alias puede reducir la exposición del nombre, pero no constituye anonimato absoluto: la cuenta, los registros técnicos y las obligaciones legales aplicables siguen existiendo.',
          'Eres responsable del contenido que publicas en la Sala Principal y en tu perfil, garantizando que tienes derecho a compartirlo.',
        ],
      },
      {
        id: 'condiciones-participacion',
        heading: '3. Condiciones de participación y contenido',
        paragraphs: [
          'Para participar en Chactivo necesitas una cuenta registrada y cumplir los requisitos de fotografía o avatar temporal de primera visita según las reglas vigentes de incorporación.',
          'Conservas la titularidad del contenido que publicas. Para operar el servicio, concedes a Chactivo una autorización no exclusiva, gratuita y estrictamente limitada a alojar, procesar técnicamente, adaptar (como generar la versión difuminada de tu foto) y mostrar tu contenido dentro de la plataforma.',
        ],
        bullets: [
          'Esta autorización no permite usar tu contenido en publicidad general, campañas promocionales externas ni venta o cesión comercial a terceros.',
          'La Sala Principal y el registro son gratuitos. Chactivo no solicita tarjeta bancaria, no es una pasarela de pagos, no custodia dinero ni intermedia transferencias entre usuarios.',
          'Chactivo presta comunicación digital; no organiza, coordina, supervisa ni garantiza encuentros presenciales fuera del servicio.',
          'Chactivo no utiliza el contenido privado de los usuarios para entrenar modelos de inteligencia artificial.',
        ],
      },
      {
        id: 'uso-aceptable',
        heading: '4. Uso aceptable de la plataforma',
        paragraphs: [
          'El uso de Chactivo debe respetar las Normas de la comunidad. Está prohibido utilizar la plataforma para acosar, amenazar, discriminar, estafar, difundir datos personales de terceros sin consentimiento o evadir los controles de seguridad del servicio.',
        ],
        bullets: [
          'Está prohibido pedir dinero, proponer estafas financieras o utilizar el chat con fines de spam o automatización.',
          'Está prohibido difundir fotografías originales o información privada de otras personas sin su autorización.',
          'Existe tolerancia cero para la venta, compra, promoción, distribución o solicitud de drogas ilegales y para coordinar actividades ilícitas.',
          'Chactivo no es una pasarela de pagos: están prohibidas las solicitudes de dinero, las estafas y la extorsión.',
          'Los filtros automáticos, cuando existan, pueden equivocarse y no sustituyen la revisión humana ni garantizan detectar todo contenido prohibido.',
          'No compartas teléfonos, domicilios u otros datos privados en el chat público. Las restricciones a números y su evasión deliberada se aplican según los controles disponibles, que no son infalibles.',
          'Podemos restringir la publicación de datos de contacto externos y su evasión deliberada mediante códigos, símbolos o formatos alternativos.',
          'El incumplimiento puede derivar en medidas de moderación que incluyen la suspensión o el cierre de la cuenta.',
        ],
      },
      {
        id: 'titular-contacto',
        heading: '5. Titular y canal de contacto',
        paragraphs: [OWNER_IDENTITY, OFFICIAL_CONTACT],
      },
    ],
    pendingItems: [
      'Cláusula definitiva de ley aplicable y jurisdicción conforme a la definición del titular en Chile y derechos obligatorios del usuario (pendiente de revisión jurídica).',
      'Identificación tributaria y domicilio legal completo, si la revisión jurídica determina que deben publicarse.',
      'Aprobación jurídica y aceptación versionada definitiva en onboarding.',
    ],
  },

  privacidad: {
    slug: 'privacidad',
    navLabel: 'Política de privacidad',
    title: 'Política de privacidad',
    seoTitle: 'Política de privacidad',
    seoDescription:
      'Borrador en preparación de la Política de privacidad de Chactivo V2: datos recopilados, fotos originales privadas, difuminado, comuna sin GPS e información íntima.',
    statusBadge: 'En preparación · Borrador no vigente',
    pendingTitle: 'Texto en preparación',
    pendingBody:
      `Este borrador resume el tratamiento real de datos en Chactivo V2 para revisión jurídica y aprobación de Daniel Falcón. No es todavía una política definitiva ni en vigor. ${OWNER_IDENTITY} ${OFFICIAL_CONTACT}`,
    isContract: true,
    metaNote: 'Estado: Borrador estructurado en preparación · Pendiente de revisión jurídica, plazos de conservación y canal oficial.',
    sections: [
      {
        id: 'datos-finalidad',
        heading: '1. Datos recopilados y finalidad',
        paragraphs: [
          'Recopilamos únicamente los datos necesarios para crear tu cuenta, mostrar tu perfil dentro de la comunidad, permitir tu participación en la Sala Principal y atender denuncias o medidas de seguridad.',
        ],
        bullets: [
          'Cuenta y acceso: correo electrónico (privado, nunca visible en tu perfil público), contraseña protegida y estado de sesión.',
          'Perfil público: nombre visible, descripción opcional, comuna seleccionada y versión difuminada de tu fotografía.',
          'Interacción y seguridad: mensajes enviados en la Sala Principal, bloqueos y denuncias que decidas enviar.',
          'Sin publicidad ni rastreo comercial de terceros en V2: no vendemos datos, no incluimos SDKs publicitarios y servimos la tipografía de forma local desde nuestro propio servidor.',
        ],
      },
      {
        id: 'foto-original',
        heading: '2. Protección de fotografías originales',
        paragraphs: [
          'Tu fotografía original es privada. Se almacena de forma separada y se entrega únicamente a través de los controles de acceso del servidor; no se expone públicamente en listados ni en la Sala Principal.',
          'Cuando se entrega una imagen autorizada, la disponibilidad puede depender de enlaces temporales. Chactivo no ofrece cifrado de extremo a extremo en las conversaciones ni en todas las rutas de almacenamiento.',
          'Chactivo no utiliza fotografías, mensajes ni otro contenido privado para entrenar modelos de inteligencia artificial.',
          'Chactivo no realiza reconocimiento facial ni verificación biométrica sobre tu fotografía.',
        ],
        callout: {
          tone: 'info',
          title: 'Honestidad sobre límites técnicos',
          body: 'Cuando exista un mecanismo de revelación o cuando decidas compartir una imagen, ninguna plataforma puede impedir técnicamente que otra persona realice una captura de pantalla. Comparte siempre con criterio.',
        },
      },
      {
        id: 'foto-difuminada',
        heading: '3. Fotografías difuminadas y avatar temporal',
        paragraphs: [
          'Para mostrar tu presencia en la comunidad sin exponer tu imagen original, Chactivo procesa en servidor y muestra una versión difuminada de tu foto de perfil.',
          'Como opción principal puedes subir tu fotografía personal desde el inicio. Como segunda opción durante tu primera visita, puedes elegir un avatar temporal (retrato temporal difuminado, nunca un perfil real ni ficticio) por un máximo de 24 horas en esa primera sesión; recargar la página no cuenta como una nueva visita. Al vencer el plazo o iniciar una nueva sesión, la plataforma solicita subir tu foto personal para seguir participando.',
        ],
      },
      {
        id: 'comuna-sin-gps',
        heading: '4. Comuna sin ubicación GPS',
        paragraphs: [
          'Chactivo no recopila coordenadas GPS, ubicación precisa en tiempo real ni mapas de proximidad de usuarios.',
          'La comuna de Chile que eliges en tu perfil de entrada proviene de un catálogo de comunas chilenas y funciona únicamente como referencia general de comunidad, nunca como ubicación exacta.',
        ],
      },
      {
        id: 'informacion-intima',
        heading: '5. Tratamiento de información íntima',
        paragraphs: [
          'Durante el perfil de entrada y en tus ajustes puedes declarar voluntariamente información sensible o íntima —como tu rol sexual, prácticas preferidas, orientación o identidad de género— para facilitar conversaciones acordes a lo que buscas.',
        ],
        bullets: [
          'Declarar orientación, identidad de género y prácticas es opcional y puedes actualizarlo en cualquier momento.',
          'Esta información no se vende ni se utiliza para perfilado publicitario.',
          'La base jurídica específica para datos sensibles queda sujeta a calificación en la revisión jurídica previa a publicación.',
        ],
      },
      {
        id: 'consentimiento-roles',
        heading: '6. Consentimiento y visibilidad de roles',
        paragraphs: [
          'Tú controlas explícitamente si tu insignia de rol se muestra visible en tu perfil y en la sala mediante el selector de visibilidad de rol.',
          'Si decides no mostrarla, esa preferencia se respeta en la interfaz de comunidad; puedes activar o desactivar su visibilidad cuando quieras desde tu perfil.',
        ],
      },
      {
        id: 'conservacion-eliminacion',
        heading: '7. Conservación y eliminación de datos',
        paragraphs: [
          'La política de conservación de Chactivo V2 se organiza por clases de datos (identidad, contenido, registros técnicos, soporte, moderación y conservación legal obligatoria).',
          'No publicamos plazos numéricos de conservación mientras no existan tanto la aprobación jurídica como el mecanismo técnico automatizado de purga que garantice su cumplimiento real.',
        ],
        bullets: [
          'Puedes solicitar la eliminación de tu cuenta escribiendo a chactivo@outlook.com. La solicitud sólo se presentará como resuelta cuando exista un procedimiento efectivo y verificable; no se promete un borrado técnico que todavía no esté certificado.',
          'La eliminación autogestionada, el borrado verificado del archivo de foto original en almacenamiento y la exportación de datos no se presentan como funciones activas hasta estar certificados.',
          'Los registros de moderación y conservación obligatoria pueden mantenerse cuando exista una obligación legal o una investigación de seguridad en curso.',
        ],
      },
      {
        id: 'responsable-contacto',
        heading: '8. Responsable y ejercicio de consultas',
        paragraphs: [OWNER_IDENTITY, OFFICIAL_CONTACT],
      },
    ],
    pendingItems: [
      'Identificación tributaria y domicilio legal completo, si la revisión jurídica determina que deben publicarse.',
      'Inventario definitivo de proveedores y regiones efectivas de la build productiva: la región efectiva de Supabase y la región efectiva de Vercel deben confirmarse directamente en sus paneles antes de publicar. DeepSeek no está activo en este candidato.',
      'Plazos definitivos de conservación por clase de datos y verificación del mecanismo de baja y borrado real de archivos de foto.',
      'Procedimiento definitivo para ejercer derechos y confirmar el monitoreo operativo del correo oficial.',
    ],
  },

  normas: {
    slug: 'normas',
    navLabel: 'Normas de la comunidad',
    title: 'Normas de la comunidad',
    seoTitle: 'Normas de la comunidad',
    seoDescription:
      'Borrador en preparación de las Normas de la comunidad de Chactivo V2: respeto, consentimiento, prevención del acoso, protección de menores y denuncias.',
    statusBadge: 'En preparación · Borrador no vigente',
    pendingTitle: 'La versión definitiva está en preparación',
    pendingBody:
      'Antes de participar tendrás acceso a las normas vigentes y deberás aceptarlas. Mientras no exista esa versión no publicamos un borrador ni damos por aceptado un texto que nadie ha aprobado.',
    isContract: true,
    metaNote: 'Ruta canónica única (/legal/normas) · Borrador estructurado para revisión jurídica y aprobación final.',
    sections: [
      {
        id: 'respeto',
        heading: '1. Respeto entre usuarios',
        paragraphs: [
          'Chactivo existe para conversar entre personas adultas en un ambiente directo y respetuoso. El desacuerdo está permitido; el ataque personal, la humillación y la discriminación, no.',
        ],
        bullets: [
          'Trata a cada persona con respeto, sin insultos reiterados ni hostigamiento.',
          'No se permiten discursos de odio ni ataques por orientación sexual, identidad o expresión de género, origen, etnia, edad, discapacidad, salud o creencias.',
        ],
      },
      {
        id: 'consentimiento',
        heading: '2. Consentimiento en toda interacción',
        paragraphs: [
          'Un «no» es una respuesta completa. Nadie está obligado a responderte, continuar una conversación, compartir datos personales ni aceptar un encuentro.',
        ],
        bullets: [
          'Respeta los límites de cada persona y detente de inmediato si te piden no insistir.',
          'No presiones a nadie para obtener fotos íntimas, datos de contacto externos ni encuentros presenciales.',
        ],
      },
      {
        id: 'prevencion-acoso',
        heading: '3. Prevención del acoso y la coacción',
        paragraphs: [
          'El acoso, las amenazas, el chantaje y la extorsión son infracciones graves que reciben atención prioritaria en revisión.',
        ],
        bullets: [
          'Está prohibido perseguir a alguien en la sala, crear cuentas nuevas para evadir un bloqueo o coordinar ataques contra otra persona.',
          'Está prohibido presionar o extorsionar para obtener dinero, imágenes o favores.',
        ],
      },
      {
        id: 'contenido-prohibido',
        heading: '4. Contenido y conductas prohibidas',
        bullets: [
          'Exposición de datos de terceros (doxxing): publicar nombre real, teléfono, dirección, lugar de trabajo, redes o imágenes de otra persona sin su permiso.',
          'Difusión no consentida de imágenes íntimas o fotografías de otros usuarios.',
          'Fraude, pedidos de dinero, estafas financieras, spam comercial o automatización de mensajes.',
          'Tolerancia cero para venta, compra, promoción, distribución o solicitud de drogas ilegales y para coordinar actividades ilícitas.',
          'Suplantación de identidad de otras personas o del equipo de Chactivo.',
          'Racismo, homofobia, transfobia, xenofobia, discriminación, insultos, humillaciones, acoso, amenazas, chantaje, extorsión o discursos de odio.',
          'Evadir deliberadamente las restricciones de contacto externo mediante números, códigos, símbolos u otros formatos.',
          'Oferta, venta o facilitación de drogas ilegales, armas o cualquier actividad ilícita.',
          'Evasión deliberada de controles de contacto mediante números escritos con letras, símbolos o códigos.',
        ],
      },
      {
        id: 'proteccion-menores',
        heading: '5. Protección de menores',
        paragraphs: [
          'Chactivo es estrictamente para personas de 18 años o más. Está totalmente prohibido cualquier contenido que sexualice o exponga a menores, así como cualquier intento de contactar con un menor.',
        ],
        bullets: [
          'No prometemos detección automática perfecta: las denuncias relacionadas con menores se atienden con prioridad por revisión humana.',
          'Ante sospecha fundada de una cuenta perteneciente a un menor, se aplica suspensión preventiva y revisión humana; si se confirma, se procede al cierre de la cuenta y se inicia el procedimiento aplicable sin ventana de espera ordinaria. No se declara un borrado técnico como realizado hasta verificarlo.',
        ],
      },
      {
        id: 'denuncias',
        heading: '6. Procedimientos de denuncia y bloqueo',
        paragraphs: [
          'Si presencias o sufres una conducta que incumple estas normas, puedes usar las herramientas de bloqueo y denuncia disponibles dentro de Chactivo.',
        ],
        bullets: [
          'Bloquear a una persona impide que siga interactuando contigo dentro de las funciones habilitadas.',
          'Al enviar una denuncia recibes un comprobante con su estado. No prometemos un plazo fijo de revisión para evitar crear expectativas que dependan de disponibilidad humana.',
          'Si estás en peligro inmediato fuera de la plataforma, contacta de inmediato a los servicios de emergencia locales.',
        ],
      },
    ],
    pendingItems: [
      'Aprobación jurídica final del texto y su entrada en vigencia formal.',
      'Registro de aceptación independiente y versionada en el servidor durante el onboarding.',
      'El correo oficial actual es chactivo@outlook.com; el flujo específico de consultas o apelaciones debe definirse antes de presentar este texto como definitivo.',
    ],
  },

  seguridad: {
    slug: 'seguridad',
    navLabel: 'Centro de seguridad',
    title: 'Centro de seguridad y confianza',
    seoTitle: 'Centro de seguridad y confianza',
    seoDescription:
      'Guía de seguridad y confianza de Chactivo V2: privacidad de perfiles, protección de fotografías, consejos prácticos, moderación disponible y canales de ayuda.',
    statusBadge: 'En preparación · Guía informativa (no es contrato)',
    pendingTitle: 'Contenido en preparación',
    pendingBody:
      'Esta guía reúne recomendaciones prácticas y describe con transparencia los controles reales disponibles hoy en Chactivo V2. No constituye un contrato legal ni exime a Chactivo de sus obligaciones legales.',
    isContract: false,
    metaNote: 'Guía informativa de confianza y seguridad · En preparación para validación final.',
    sections: [
      {
        id: 'privacidad-perfiles',
        heading: '1. Privacidad de perfiles',
        paragraphs: [
          'Diseñamos Chactivo V2 para que puedas conversar sin exponer tu vida privada antes de tiempo.',
        ],
        bullets: [
          'Sin GPS ni mapa de distancias: tu comuna en Chile es una referencia general que eliges manualmente.',
          'Tu correo electrónico nunca es visible para otros usuarios.',
          'Tu insignia de rol y datos de preferencias íntimas quedan bajo tu control: tú decides si mostrar el rol en tu perfil.',
        ],
      },
      {
        id: 'proteccion-fotos',
        heading: '2. Protección de fotografías y avatares temporales',
        paragraphs: [
          'Tu foto original permanece privada en el servidor mientras la comunidad ve una versión difuminada generada automáticamente. Subir tu fotografía es la opción principal; como segunda opción en tu primera visita puedes usar un avatar temporal (retrato temporal difuminado que no representa un perfil real) hasta por 24 horas en esa sesión, sin que recargar la página cuente como nueva visita.',
        ],
        bullets: [
          'No utilizamos reconocimiento facial ni solicitamos documentos de identidad.',
          'Recuerda que ninguna plataforma puede bloquear capturas de pantalla: evita compartir imágenes comprometedoras con desconocidos.',
        ],
      },
      {
        id: 'consejos-seguridad',
        heading: '3. Consejos prácticos de seguridad',
        paragraphs: [
          'Chactivo presta servicios de comunicación digital; no verifica identidades ni organiza, supervisa o garantiza encuentros presenciales. Si decides conocer a alguien en persona, hazlo con calma y en un lugar público.',
        ],
        bullets: [
          'Tómate el tiempo necesario para conversar antes de compartir datos externos como teléfono, redes sociales o lugar de trabajo.',
          'Nunca envíes dinero, transferencias ni datos bancarios a alguien que conociste en el chat: cualquier historia de urgencia económica es señal de estafa.',
          'Si decides quedar en persona, elige un lugar público, avisa a alguien de confianza dónde estarás y mantén tu propio medio de transporte para volver.',
          'Desconfía si alguien presiona para aislarte, cambiar el plan a último minuto o no respeta un «no».',
        ],
      },
      {
        id: 'moderacion-disponible',
        heading: '4. Moderación y herramientas disponibles hoy',
        paragraphs: [
          'Preferimos decirte exactamente qué existe hoy en lugar de prometer protecciones inexistentes:',
        ],
        bullets: [
          'Bloqueo de usuarios disponible directamente desde la interfaz para cortar interacciones no deseadas.',
          'Sistema de denuncias disponible con comprobante de recepción y seguimiento de estado.',
          'Revisión humana prioritaria en casos de acoso grave, extorsión, suplantación o sospecha de menores.',
          'Tolerancia cero para drogas ilegales, solicitudes de dinero, estafas, extorsión, odio y publicación de datos privados sin consentimiento.',
          'No se garantiza la identidad real de los usuarios ni la veracidad de la información que declaran.',
          'No compartas teléfonos o domicilios en el chat público; los controles de contacto no son infalibles.',
          'No prometemos vigilancia automatizada infalible ni tiempos garantizados de respuesta inmediata.',
          'La actividad que se muestra debe corresponder a presencia o actividad real registrada por el servicio; no se crean personas conectadas ni actividad simulada para llenar la interfaz.',
          'Los alias no garantizan anonimato absoluto. Protege igualmente tu correo, teléfono, domicilio y otros datos privados.',
          'Los enlaces de visualización de fotografías pueden ser temporales y expirar; el original permanece protegido y no se usa como fallback público.',
          'No se utiliza contenido privado para entrenar modelos de inteligencia artificial y no se ofrece cifrado de extremo a extremo como característica certificada.',
        ],
      },
      {
        id: 'canales-ayuda',
        heading: '5. Canales de ayuda',
        paragraphs: [
          'Usa las herramientas de reporte dentro de la plataforma para incidentes ocurridos en Chactivo. Si enfrentas una emergencia física o peligro inmediato en Chile, llama de inmediato a Carabineros (133), PDI (134) o SAMU (131).',
        ],
        bullets: [
          'Consulta las Preguntas frecuentes para resolver dudas sobre cuenta, foto y privacidad.',
          'Revisa la página de Contacto para conocer el estado actual del canal oficial de atención y reportes.',
        ],
      },
    ],
    pendingItems: [
      'El correo oficial actual es chactivo@outlook.com. No se publica teléfono personal.',
      'Revisión final de enlaces de orientación externa y flujos de soporte en vivo cuando se certifiquen.',
    ],
  },
};

export type FaqCategory = {
  id: string;
  title: string;
  description: string;
  items: readonly { q: string; a: string }[];
};

export const FAQ_CATEGORIES: readonly FaqCategory[] = [
  {
    id: 'registro',
    title: 'Registro y cuentas anteriores',
    description: 'Cómo crear tu cuenta en Chactivo V2 y qué ocurre si venías de la versión anterior.',
    items: [
      {
        q: '¿Cómo me registro en Chactivo V2?',
        a: 'Necesitas tener 18 años o más, ingresar un nombre visible, un correo electrónico al que tengas acceso y una contraseña. Chactivo V2 requiere cuenta registrada para participar: no hay acceso como invitado.',
      },
      {
        q: '¿Es realmente gratis?',
        a: 'El registro y la participación en la Sala Principal son gratuitos. No se solicita tarjeta bancaria y Chactivo no intermedia pagos entre usuarios.',
      },
      {
        q: 'Tenía una cuenta en la versión anterior de Chactivo, ¿puedo usarla aquí?',
        a: 'No. Chactivo V2 es una plataforma nueva con nueva arquitectura de cuentas y privacidad. Si venías de la versión anterior, necesitas crear una cuenta nueva en V2.',
      },
    ],
  },
  {
    id: 'fotos-avatares',
    title: 'Fotografías y avatares temporales',
    description: 'Cómo funciona la foto personal, el difuminado y el avatar temporal de primera visita.',
    items: [
      {
        q: '¿Por qué Chactivo pide una foto de perfil y quién ve la original?',
        a: 'Pedimos una foto para fomentar conversaciones entre personas reales. Tu fotografía original se mantiene privada en el servidor y los demás usuarios ven únicamente una versión difuminada.',
      },
      {
        q: '¿Qué es el avatar temporal de primera visita?',
        a: 'Subir tu fotografía personal es la opción principal. Como segunda opción en tu primera visita, puedes elegir un avatar temporal (un retrato temporal difuminado que no corresponde a ningún perfil real) por un máximo de 24 horas en esa sesión; recargar la página no cuenta como visita nueva. Cuando vence el plazo o inicias una nueva sesión, la plataforma te pedirá subir tu foto personal para seguir participando.',
      },
      {
        q: '¿Verifican mi identidad con documento o reconocimiento facial?',
        a: 'No. Chactivo no solicita cédula de identidad, pasaporte ni reconocimiento facial. La mayoría de edad se declara por atestación y la foto cumple un rol de perfil, no de verificación documental.',
      },
    ],
  },
  {
    id: 'privacidad',
    title: 'Privacidad, comuna y roles',
    description: 'Qué datos se muestran, cómo funciona la comuna sin GPS y cómo controlas tu perfil íntimo.',
    items: [
      {
        q: '¿Chactivo usa mi ubicación GPS exacta?',
        a: 'No. No pedimos permisos de GPS ni mostramos mapas de distancia. Puedes seleccionar tu comuna en Chile desde una lista oficial sólo como referencia general de comunidad.',
      },
      {
        q: '¿Es obligatorio mostrar mi rol o preferencias íntimas?',
        a: 'No. Las preferencias íntimas como orientación, identidad de género o prácticas son opcionales, y tú decides expresamente si quieres mostrar u ocultar la insignia de rol en tu perfil.',
      },
      {
        q: '¿Mi correo electrónico es público? ¿Puedo eliminar mi cuenta?',
        a: 'Tu correo electrónico nunca se muestra en tu perfil público. Respecto a la eliminación autogestionada de cuenta y datos, la función técnica y los plazos definitivos están en preparación y se publicarán una vez certificados.',
      },
    ],
  },
  {
    id: 'chat-y-opin',
    title: 'Funcionamiento del chat y OPIN',
    description: 'Qué funciones están activas hoy y cuál es el estado de OPIN y otras herramientas.',
    items: [
      {
        q: '¿Cómo funciona la Sala Principal y la sección Personas?',
        a: 'Al ingresar con tu cuenta puedes conversar en tiempo real en la Sala Principal y explorar el directorio de Personas. La actividad visible es siempre real: no rellenamos el chat con bots ni perfiles inventados.',
      },
      {
        q: '¿Están disponibles el chat privado o la revelación selectiva de fotos?',
        a: 'En este candidato están habilitados la Sala Principal, Personas, el perfil, la protección de foto difuminada y las herramientas de bloqueo y denuncia. El chat privado no está habilitado.',
      },
      {
        q: '¿Está disponible OPIN en Chactivo V2?',
        a: 'Todavía no. OPIN permanece oculto hasta que su funcionamiento esté completamente certificado y habilitado en V2. No anunciamos ni prometemos funciones que aún no están activas.',
      },
      {
        q: '¿Cómo reporto o bloqueo a alguien?',
        a: 'Puedes usar las opciones de Bloquear y Denunciar directamente desde el perfil o los mensajes disponibles. Cada denuncia genera un comprobante de estado; ante peligro inmediato fuera del chat, acude a los servicios de emergencia.',
      },
      {
        q: '¿Chactivo maneja dinero o permite coordinar drogas?',
        a: 'No. La Sala Principal es gratuita, no se solicita tarjeta bancaria, no se custodia dinero ni se intermedian transferencias. Se prohíben las solicitudes de dinero, estafas, extorsiones y cualquier venta, compra, promoción, solicitud o coordinación de drogas ilegales.',
      },
      {
        q: '¿Puedo confiar en la identidad de otra persona o compartir mi teléfono?',
        a: 'No se garantiza la identidad real ni la veracidad de los datos declarados. Evita compartir teléfono, domicilio y otros datos privados; los controles de contacto del chat público no son infalibles.',
      },
    ],
  },
];
