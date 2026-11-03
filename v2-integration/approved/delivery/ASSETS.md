# Assets — presentación 3

No se añadieron fotos nuevas a la aplicación. Se generaron iconos de instalación PWA a partir de la marca existente:

| Asset | Origen comprobable | Licencia / estado |
|---|---|---|
| `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` | Generados en esta sesión con Pillow desde `public/favicon-chactivo.svg` (llama azul `#1560EF`, relación 920×1290) sobre fondo claro | Derivados de la marca del proyecto; mismos derechos pendientes del titular que el favicon. |

| Asset | Origen comprobable | Licencia / estado |
|---|---|---|
| `public/hero.jpg` | Heredado de la entrega anterior, 1376×768; usado en landing/auth | No hay registro de autor, generación o permiso en fuente/historial disponible. Derechos **no verificados**, aprobación pendiente antes de publicar. |
| `public/favicon-chactivo.svg` | Heredado de Chactivo V2 | Marca/proyecto; licencia externa no documentada, aprobación de titular pendiente. |
| `src/components/v2/brand/*` | Marca y loader heredados del prototipo Magic | Sin licencia explícita en entrega; mantener para revisión del titular. |
| Inter | `public/fonts/inter-latin-var.woff2` y `public/fonts/inter-latin-ext-var.woff2`, servidos por `@font-face` desde `src/styles.css` | Variable oficial de Inter v20 (pesos 400–800, subsets `latin` y `latin-ext`), descargada del CDN oficial de Google Fonts. SIL Open Font License 1.1. https://github.com/rsms/inter — el binario **sí** se incluye, así que la app no pide tipografía a ningún tercero. |
| Iconos Lucide | `lucide-react`, versión bloqueada en Bun | ISC; algunas partes Feather MIT. Texto copiado en `licenses/lucide.txt`. https://lucide.dev/license |
| Animaciones Framer Motion | `framer-motion` | MIT. Texto en `licenses/framer-motion.txt`. |
| Capturas de revisión | Playwright sobre esta entrega con datos de prueba no reales | Evidencia interna, no foto añadida al producto ni certificación de derechos del hero subyacente. |

No imágenes de usuarios, originales ni Storage URLs incluidos. El inventario no concede licencias que no se hayan verificado.