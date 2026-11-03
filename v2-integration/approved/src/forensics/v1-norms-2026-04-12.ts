/**
 * MATERIAL FORENSE — NO SE RENDERIZA.
 *
 * Este es el texto de «Blindaje de comunidad Chactivo» que V1 publicaba en
 * `/normas-comunidad` con fecha 2026-04-12. Se conserva por dos razones:
 *
 *  1. Historial: hay que poder decir qué reglas regían mientras esa URL estuvo
 *     publicada, sin depender del historial de git.
 *  2. Seguridad de la migración: si alguna vez se discute una sanción tomada bajo
 *     V1, el texto de entonces tiene que ser recuperable tal cual.
 *
 * Estado: `NOT_IN_FORCE`. La versión vigente de las normas es `/legal/normas`
 * (D-02 = A), y hoy esa página dice que la versión definitiva está en
 * preparación. Nada de este archivo puede importarse desde una ruta, un
 * componente o el manifiesto: no hay superficie que lo muestre.
 */
export type PreservedNormsV1 = {
  readonly status: 'NOT_IN_FORCE';
  readonly publishedAt: string;
  readonly retiredAt: string;
  readonly legacyPath: string;
  readonly canonicalPath: string;
  readonly h1: string;
  readonly intro: string;
  readonly version: string;
  readonly summary: string;
  readonly privacyNotice: string;
  readonly sections: ReadonlyArray<{ readonly heading: string; readonly points: ReadonlyArray<string> }>;
};

export const v1Norms20260412: PreservedNormsV1 = Object.freeze({
  status: 'NOT_IN_FORCE',
  publishedAt: '2026-04-12',
  retiredAt: '2026-10-29',
  legacyPath: '/normas-comunidad',
  canonicalPath: '/legal/normas',
  h1: 'Blindaje de comunidad Chactivo',
  intro:
    'Este documento establece el blindaje base de comunidad de Chactivo y se aplica a ingreso, permanencia, moderación y sanciones.',
  version: '2026-04-12',
  summary:
    'Chactivo es solo para mayores de 18 años. Protegemos la comunidad frente a menores, odio, violencia, coerción, drogas y conductas ilegales.',
  privacyNotice:
    'No mostraremos tu edad públicamente. Solo la usamos para verificar mayoría de edad y reforzar medidas de seguridad.',
  sections: [
    {
      heading: 'Acceso solo para adultos',
      points: [
        'El acceso a Chactivo está reservado exclusivamente para personas de 18 años o más.',
        'Cualquier declaración de minoría de edad, grooming o facilitación de acceso a menores activa remoción inmediata y escalamiento interno.',
      ],
    },
    {
      heading: 'Cero tolerancia',
      points: [
        'Se prohíbe discurso de odio, amenazas, acoso, coerción, extorsión y violencia.',
        'Se prohíbe promocionar, coordinar o facilitar drogas, sustancias ilegales o actividad delictiva.',
        'Se prohíbe compartir datos personales o empujar a otros usuarios a canales externos con fines abusivos o fraudulentos.',
      ],
    },
    {
      heading: 'Moderación y medidas',
      points: [
        'Chactivo puede eliminar contenido, silenciar, suspender o cerrar cuentas según gravedad y reincidencia.',
        'La plataforma puede preservar evidencia relevante y colaborar con autoridades cuando corresponda conforme a la ley.',
      ],
    },
    {
      heading: 'Responsabilidad del usuario',
      points: [
        'Cada usuario es responsable de la veracidad de la información que entrega y de sus interacciones dentro de la plataforma.',
        'Al continuar en Chactivo, aceptas estas normas, las decisiones de moderación y las medidas de protección aplicables.',
      ],
    },
    {
      heading: 'Resumen operativo',
      points: [
        'Menores, grooming, odio, amenazas, coerción, extorsión, drogas y contenido ilegal se consideran categorías de alto riesgo.',
        'Chactivo puede remover contenido, limitar funciones, silenciar, suspender o cerrar cuentas según severidad, reincidencia y riesgo para la comunidad.',
        'La seguridad de la comunidad no es negociable. Al continuar en Chactivo aceptas estas reglas y las medidas de protección aplicables.',
      ],
    },
  ],
  // `links` se omite a propósito: cualquier enlace aquí invitaría a renderizar el
  // documento, y este archivo no tiene superficie.
});
