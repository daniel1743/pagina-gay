/** @type {import('tailwindcss').Config} */

/* ── Paleta canónica Chactivo, en un solo lugar ────────────────────────────
   Fuente: "nuevo estilo magic patterns/src/data/designTokens.ts". */
const C = {
	primary: '#1560EF',
	primaryHover: '#0E50D0',
	primarySoft: '#EBF2FE',
	primaryInk: '#0D47B8',
	ink: '#1B1E24',
	inkMuted: '#545C6B',
	inkSubtle: '#6B7280',
	line: '#E7E9ED',
	lineStrong: '#D4D8DF',
	canvas: '#F5F6F8',
	surface: '#FFFFFF',
	active: '#15803D',
	activeDot: '#22C55E',
	activeSoft: '#E8F7EE',
	activeInk: '#166534',
	danger: '#D92D20',
	dangerHover: '#B42318',
	dangerSoft: '#FEF3F2',
	warning: '#B45309',
	warningSoft: '#FEF6E7',
};

/* ── Remapeo de las escalas heredadas ──────────────────────────────────────
   La app quedó a medio migrar del tema oscuro: todavía usa la identidad vieja
   (cyan, morado, magenta) y neutros/semánticos de Tailwind que no están en la
   paleta canónica. En lugar de editar ~2.300 clases repartidas en ~90 archivos,
   se remapean aquí las escalas: MISMOS NOMBRES, VALORES NUEVOS ⇒ cero cambios
   en los componentes. Es la misma jugada que ya funcionó en la Fase 1 con los
   --cv-* de index.css.

   Se declara por utilidad y no dentro de `colors` porque bg-*, text-* y border-*
   del mismo tono necesitan destinos opuestos: `bg-gray-800` era una superficie
   oscura (→ blanca: el prototipo es light-only) mientras `text-gray-800` era
   texto (→ tinta oscura). Un único valor por tono haría invisible a uno de los dos.

   Todo el bloque es reversible: borrarlo devuelve el comportamiento original. */

// Mismos 11 escalones por color; los tramos agrupan tonos afines.
const allSteps = (color) => ({
	50: color, 100: color, 200: color, 300: color, 400: color, 500: color,
	600: color, 700: color, 800: color, 900: color, 950: color,
});
// Tintes bajos + color pleno: para fondos y bordes.
const softThenBase = (soft, base) => ({
	50: soft, 100: soft, 200: soft, 300: soft, 400: base, 500: base,
	600: base, 700: base, 800: base, 900: base, 950: base,
});

// Marca vieja como FONDO/BORDE → azul canónico: tintes bajos, acentos medios,
// oscuros altos.
const legacyBrandBg = {
	50: C.primarySoft, 100: C.primarySoft, 200: C.primarySoft,
	300: C.primary, 400: C.primary, 500: C.primary, 600: C.primary,
	700: C.primaryInk, 800: C.primaryInk, 900: C.primaryInk, 950: C.primaryInk,
};

// Marca vieja como TEXTO → azul legible. Aquí los tonos bajos NO pueden ir a
// primary-soft (#EBF2FE): sobre fondo claro serían invisibles. Un tinte claro
// sirve de fondo, nunca de color de texto.
const legacyBrandText = {
	50: C.primary, 100: C.primary, 200: C.primary, 300: C.primary,
	400: C.primary, 500: C.primary, 600: C.primary,
	700: C.primaryInk, 800: C.primaryInk, 900: C.primaryInk, 950: C.primaryInk,
};

// Neutros como TEXTO → tintas. Los tonos claros se diseñaron para fondo oscuro
// y en tema claro quedaban ilegibles, así que suben a tinta, no bajan a gris.
const neutralText = {
	50: C.inkSubtle, 100: C.inkSubtle, 200: C.inkSubtle, 300: C.inkSubtle,
	400: C.inkSubtle, 500: C.inkSubtle, 600: C.inkMuted,
	700: C.ink, 800: C.ink, 900: C.ink, 950: C.ink,
};

// Neutros como FONDO → superficie clara (los 700-950 eran tarjetas oscuras).
const neutralBg = {
	50: C.canvas, 100: C.canvas, 200: C.canvas,
	300: C.line, 400: C.line, 500: C.line, 600: C.line,
	700: C.surface, 800: C.surface, 900: C.surface, 950: C.surface,
};

// Neutros como BORDE → líneas canónicas.
const neutralBorder = {
	50: C.line, 100: C.line, 200: C.line, 300: C.line,
	400: C.lineStrong, 500: C.lineStrong, 600: C.lineStrong,
	700: C.line, 800: C.line, 900: C.line, 950: C.line,
};

module.exports = {
	darkMode: ['class'],
	content: [
		'./pages/**/*.{js,jsx}',
		'./components/**/*.{js,jsx}',
		'./app/**/*.{js,jsx}',
		'./src/**/*.{js,jsx}',
	],
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px',
			},
		},
		extend: {
			fontFamily: {
				// Identidad canónica: Inter en toda la interfaz.
				sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
			},
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					// Canónico Magic Patterns: #1560EF (designTokens.ts).
					DEFAULT: '#1560EF',
					hover: '#0E50D0',
					soft: '#EBF2FE',
					ink: '#0D47B8',
					50: '#F5F8FF',
					// Se conserva para compatibilidad con los componentes shadcn existentes.
					foreground: 'hsl(var(--primary-foreground))',
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))',
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))',
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))',
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))',
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))',
				},

				/* ── Identidad canónica Chactivo (Magic Patterns) ──────────────
				   Fuente: "nuevo estilo magic patterns/src/data/designTokens.ts"
				   y el tailwind.config.js del prototipo. No inventar valores:
				   los 20 hex de abajo son la paleta completa. */
				canvas: '#F5F6F8',
				navy: '#172033',
				surface: '#FFFFFF',
				ink: { DEFAULT: '#1B1E24', muted: '#545C6B', subtle: '#6B7280' },
				line: { DEFAULT: '#E7E9ED', strong: '#D4D8DF' },
				active: { DEFAULT: '#15803D', dot: '#22C55E', soft: '#E8F7EE', ink: '#166534' },
				activity: '#22C55E',
				danger: { DEFAULT: '#D92D20', hover: '#B42318', soft: '#FEF3F2' },
			},

			/* Remapeo por utilidad (ver la cabecera del archivo para el porqué).
			   Se repite la misma tabla en cada utilidad porque bg-*, text-* y
			   border-* necesitan destinos distintos para el mismo tono. */
			textColor: {
				cyan: legacyBrandText, purple: legacyBrandText, fuchsia: legacyBrandText,
				violet: legacyBrandText, indigo: legacyBrandText, sky: legacyBrandText,
				pink: legacyBrandText, blue: legacyBrandText,
				slate: neutralText, gray: neutralText, zinc: neutralText,
				neutral: neutralText, stone: neutralText,
				red: allSteps(C.danger), rose: allSteps(C.danger),
				green: allSteps(C.active), emerald: allSteps(C.active),
				lime: allSteps(C.active), teal: allSteps(C.active),
				amber: allSteps(C.warning), orange: allSteps(C.warning),
				yellow: allSteps(C.warning),
			},
			backgroundColor: {
				cyan: legacyBrandBg, purple: legacyBrandBg, fuchsia: legacyBrandBg,
				violet: legacyBrandBg, indigo: legacyBrandBg, sky: legacyBrandBg,
				pink: legacyBrandBg, blue: legacyBrandBg,
				slate: neutralBg, gray: neutralBg, zinc: neutralBg,
				neutral: neutralBg, stone: neutralBg,
				red: softThenBase(C.dangerSoft, C.danger), rose: softThenBase(C.dangerSoft, C.danger),
				green: softThenBase(C.activeSoft, C.active), emerald: softThenBase(C.activeSoft, C.active),
				lime: softThenBase(C.activeSoft, C.active), teal: softThenBase(C.activeSoft, C.active),
				amber: softThenBase(C.warningSoft, C.warning), orange: softThenBase(C.warningSoft, C.warning),
				yellow: softThenBase(C.warningSoft, C.warning),
			},
			borderColor: {
				cyan: legacyBrandBg, purple: legacyBrandBg, fuchsia: legacyBrandBg,
				violet: legacyBrandBg, indigo: legacyBrandBg, sky: legacyBrandBg,
				pink: legacyBrandBg, blue: legacyBrandBg,
				slate: neutralBorder, gray: neutralBorder, zinc: neutralBorder,
				neutral: neutralBorder, stone: neutralBorder,
				red: softThenBase(C.dangerSoft, C.danger), rose: softThenBase(C.dangerSoft, C.danger),
				green: softThenBase(C.activeSoft, C.active), emerald: softThenBase(C.activeSoft, C.active),
				lime: softThenBase(C.activeSoft, C.active), teal: softThenBase(C.activeSoft, C.active),
				amber: softThenBase(C.warningSoft, C.warning), orange: softThenBase(C.warningSoft, C.warning),
				yellow: softThenBase(C.warningSoft, C.warning),
			},
			ringColor: {
				cyan: legacyBrandBg, purple: legacyBrandBg, fuchsia: legacyBrandBg,
				violet: legacyBrandBg, indigo: legacyBrandBg, sky: legacyBrandBg,
				pink: legacyBrandBg, blue: legacyBrandBg,
				slate: neutralBorder, gray: neutralBorder, zinc: neutralBorder,
				neutral: neutralBorder, stone: neutralBorder,
				red: allSteps(C.danger), rose: allSteps(C.danger),
				green: allSteps(C.active), emerald: allSteps(C.active),
				amber: allSteps(C.warning), orange: allSteps(C.warning),
				yellow: allSteps(C.warning),
			},
			fill: {
				cyan: legacyBrandText, purple: legacyBrandText, fuchsia: legacyBrandText,
				violet: legacyBrandText, indigo: legacyBrandText, sky: legacyBrandText,
				pink: legacyBrandText, blue: legacyBrandText,
				slate: neutralText, gray: neutralText, zinc: neutralText,
				neutral: neutralText, stone: neutralText,
				red: allSteps(C.danger), rose: allSteps(C.danger),
				green: allSteps(C.active), emerald: allSteps(C.active),
				amber: allSteps(C.warning), orange: allSteps(C.warning),
				yellow: allSteps(C.warning),
			},
			stroke: {
				cyan: legacyBrandText, purple: legacyBrandText, fuchsia: legacyBrandText,
				violet: legacyBrandText, indigo: legacyBrandText, sky: legacyBrandText,
				pink: legacyBrandText, blue: legacyBrandText,
				slate: neutralText, gray: neutralText, zinc: neutralText,
				neutral: neutralText, stone: neutralText,
				red: allSteps(C.danger), rose: allSteps(C.danger),
				green: allSteps(C.active), emerald: allSteps(C.active),
				amber: allSteps(C.warning), orange: allSteps(C.warning),
				yellow: allSteps(C.warning),
			},
			boxShadow: {
				card: '0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.03)',
				pop: '0 16px 40px -12px rgba(16,24,40,0.18), 0 2px 6px rgba(16,24,40,0.05)',
			},
			transitionTimingFunction: {
				out: 'cubic-bezier(0.23, 1, 0.32, 1)',
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)',
				// Radios canónicos: control 12px, card 20px, panel/modal 28px.
				control: '12px',
				card: '20px',
				panel: '28px',
			},
			keyframes: {
				'accordion-down': {
					from: { height: 0 },
					to: { height: 'var(--radix-accordion-content-height)' },
				},
				'accordion-up': {
					from: { height: 'var(--radix-accordion-content-height)' },
					to: { height: 0 },
				},
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
			},
		},
	},
	plugins: [require('tailwindcss-animate')],
};
