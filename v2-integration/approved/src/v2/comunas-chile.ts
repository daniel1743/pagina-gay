export type ComunaChile = Readonly<{
  cut: string;
  nombre: string;
  region: string;
}>;

/**
 * Catálogo de comunas de Chile con código CUT oficial (SUBDERE/INE).
 * Se usa sin GPS ni dirección exacta; se guarda en `profiles.city` para
 * futuras salas locales mientras hoy todos entran a `Principal`.
 */
export const COMUNAS_CHILE: readonly ComunaChile[] = [
  // XV Arica y Parinacota
  { cut: '15101', nombre: 'Arica', region: 'Arica y Parinacota' },
  { cut: '15102', nombre: 'Camarones', region: 'Arica y Parinacota' },
  { cut: '15201', nombre: 'Putre', region: 'Arica y Parinacota' },
  { cut: '15202', nombre: 'General Lagos', region: 'Arica y Parinacota' },
  // I Tarapacá
  { cut: '01101', nombre: 'Iquique', region: 'Tarapacá' },
  { cut: '01107', nombre: 'Alto Hospicio', region: 'Tarapacá' },
  { cut: '01401', nombre: 'Pozo Almonte', region: 'Tarapacá' },
  { cut: '01405', nombre: 'Pica', region: 'Tarapacá' },
  // II Antofagasta
  { cut: '02101', nombre: 'Antofagasta', region: 'Antofagasta' },
  { cut: '02102', nombre: 'Mejillones', region: 'Antofagasta' },
  { cut: '02104', nombre: 'Taltal', region: 'Antofagasta' },
  { cut: '02201', nombre: 'Calama', region: 'Antofagasta' },
  { cut: '02203', nombre: 'San Pedro de Atacama', region: 'Antofagasta' },
  { cut: '02301', nombre: 'Tocopilla', region: 'Antofagasta' },
  // III Atacama
  { cut: '03101', nombre: 'Copiapó', region: 'Atacama' },
  { cut: '03102', nombre: 'Caldera', region: 'Atacama' },
  { cut: '03201', nombre: 'Chañaral', region: 'Atacama' },
  { cut: '03301', nombre: 'Vallenar', region: 'Atacama' },
  // IV Coquimbo
  { cut: '04101', nombre: 'La Serena', region: 'Coquimbo' },
  { cut: '04102', nombre: 'Coquimbo', region: 'Coquimbo' },
  { cut: '04106', nombre: 'Vicuña', region: 'Coquimbo' },
  { cut: '04201', nombre: 'Illapel', region: 'Coquimbo' },
  { cut: '04203', nombre: 'Los Vilos', region: 'Coquimbo' },
  { cut: '04301', nombre: 'Ovalle', region: 'Coquimbo' },
  // V Valparaíso
  { cut: '05101', nombre: 'Valparaíso', region: 'Valparaíso' },
  { cut: '05102', nombre: 'Casablanca', region: 'Valparaíso' },
  { cut: '05103', nombre: 'Concón', region: 'Valparaíso' },
  { cut: '05107', nombre: 'Quintero', region: 'Valparaíso' },
  { cut: '05109', nombre: 'Viña del Mar', region: 'Valparaíso' },
  { cut: '05201', nombre: 'Isla de Pascua', region: 'Valparaíso' },
  { cut: '05301', nombre: 'Los Andes', region: 'Valparaíso' },
  { cut: '05401', nombre: 'La Ligua', region: 'Valparaíso' },
  { cut: '05501', nombre: 'Quillota', region: 'Valparaíso' },
  { cut: '05502', nombre: 'La Calera', region: 'Valparaíso' },
  { cut: '05504', nombre: 'La Cruz', region: 'Valparaíso' },
  { cut: '05601', nombre: 'San Antonio', region: 'Valparaíso' },
  { cut: '05602', nombre: 'Algarrobo', region: 'Valparaíso' },
  { cut: '05603', nombre: 'Cartagena', region: 'Valparaíso' },
  { cut: '05604', nombre: 'El Quisco', region: 'Valparaíso' },
  { cut: '05605', nombre: 'El Tabo', region: 'Valparaíso' },
  { cut: '05701', nombre: 'San Felipe', region: 'Valparaíso' },
  { cut: '05801', nombre: 'Quilpué', region: 'Valparaíso' },
  { cut: '05802', nombre: 'Limache', region: 'Valparaíso' },
  { cut: '05803', nombre: 'Olmué', region: 'Valparaíso' },
  { cut: '05804', nombre: 'Villa Alemana', region: 'Valparaíso' },
  // XIII Región Metropolitana de Santiago (52 comunas)
  { cut: '13101', nombre: 'Santiago', region: 'Metropolitana' },
  { cut: '13102', nombre: 'Cerrillos', region: 'Metropolitana' },
  { cut: '13103', nombre: 'Cerro Navia', region: 'Metropolitana' },
  { cut: '13104', nombre: 'Conchalí', region: 'Metropolitana' },
  { cut: '13105', nombre: 'El Bosque', region: 'Metropolitana' },
  { cut: '13106', nombre: 'Estación Central', region: 'Metropolitana' },
  { cut: '13107', nombre: 'Huechuraba', region: 'Metropolitana' },
  { cut: '13108', nombre: 'Independencia', region: 'Metropolitana' },
  { cut: '13109', nombre: 'La Cisterna', region: 'Metropolitana' },
  { cut: '13110', nombre: 'La Florida', region: 'Metropolitana' },
  { cut: '13111', nombre: 'La Granja', region: 'Metropolitana' },
  { cut: '13112', nombre: 'La Pintana', region: 'Metropolitana' },
  { cut: '13113', nombre: 'La Reina', region: 'Metropolitana' },
  { cut: '13114', nombre: 'Las Condes', region: 'Metropolitana' },
  { cut: '13115', nombre: 'Lo Barnechea', region: 'Metropolitana' },
  { cut: '13116', nombre: 'Lo Espejo', region: 'Metropolitana' },
  { cut: '13117', nombre: 'Lo Prado', region: 'Metropolitana' },
  { cut: '13118', nombre: 'Macul', region: 'Metropolitana' },
  { cut: '13119', nombre: 'Maipú', region: 'Metropolitana' },
  { cut: '13120', nombre: 'Ñuñoa', region: 'Metropolitana' },
  { cut: '13121', nombre: 'Pedro Aguirre Cerda', region: 'Metropolitana' },
  { cut: '13122', nombre: 'Peñalolén', region: 'Metropolitana' },
  { cut: '13123', nombre: 'Providencia', region: 'Metropolitana' },
  { cut: '13124', nombre: 'Pudahuel', region: 'Metropolitana' },
  { cut: '13125', nombre: 'Quilicura', region: 'Metropolitana' },
  { cut: '13126', nombre: 'Quinta Normal', region: 'Metropolitana' },
  { cut: '13127', nombre: 'Recoleta', region: 'Metropolitana' },
  { cut: '13128', nombre: 'Renca', region: 'Metropolitana' },
  { cut: '13129', nombre: 'San Joaquín', region: 'Metropolitana' },
  { cut: '13130', nombre: 'San Miguel', region: 'Metropolitana' },
  { cut: '13131', nombre: 'San Ramón', region: 'Metropolitana' },
  { cut: '13132', nombre: 'Vitacura', region: 'Metropolitana' },
  { cut: '13201', nombre: 'Puente Alto', region: 'Metropolitana' },
  { cut: '13202', nombre: 'Pirque', region: 'Metropolitana' },
  { cut: '13203', nombre: 'San José de Maipo', region: 'Metropolitana' },
  { cut: '13301', nombre: 'Colina', region: 'Metropolitana' },
  { cut: '13302', nombre: 'Lampa', region: 'Metropolitana' },
  { cut: '13303', nombre: 'Tiltil', region: 'Metropolitana' },
  { cut: '13401', nombre: 'San Bernardo', region: 'Metropolitana' },
  { cut: '13402', nombre: 'Buin', region: 'Metropolitana' },
  { cut: '13403', nombre: 'Calera de Tango', region: 'Metropolitana' },
  { cut: '13404', nombre: 'Paine', region: 'Metropolitana' },
  { cut: '13501', nombre: 'Melipilla', region: 'Metropolitana' },
  { cut: '13502', nombre: 'Alhué', region: 'Metropolitana' },
  { cut: '13503', nombre: 'Curacaví', region: 'Metropolitana' },
  { cut: '13504', nombre: 'María Pinto', region: 'Metropolitana' },
  { cut: '13505', nombre: 'San Pedro', region: 'Metropolitana' },
  { cut: '13601', nombre: 'Talagante', region: 'Metropolitana' },
  { cut: '13602', nombre: 'El Monte', region: 'Metropolitana' },
  { cut: '13603', nombre: 'Isla de Maipo', region: 'Metropolitana' },
  { cut: '13604', nombre: 'Padre Hurtado', region: 'Metropolitana' },
  { cut: '13605', nombre: 'Peñaflor', region: 'Metropolitana' },
  // VI O'Higgins
  { cut: '06101', nombre: 'Rancagua', region: "O'Higgins" },
  { cut: '06108', nombre: 'Machalí', region: "O'Higgins" },
  { cut: '06115', nombre: 'Rengo', region: "O'Higgins" },
  { cut: '06117', nombre: 'San Vicente', region: "O'Higgins" },
  { cut: '06201', nombre: 'Pichilemu', region: "O'Higgins" },
  { cut: '06301', nombre: 'San Fernando', region: "O'Higgins" },
  { cut: '06310', nombre: 'Santa Cruz', region: "O'Higgins" },
  // VII Maule
  { cut: '07101', nombre: 'Talca', region: 'Maule' },
  { cut: '07102', nombre: 'Constitución', region: 'Maule' },
  { cut: '07105', nombre: 'Maule', region: 'Maule' },
  { cut: '07201', nombre: 'Cauquenes', region: 'Maule' },
  { cut: '07301', nombre: 'Curicó', region: 'Maule' },
  { cut: '07304', nombre: 'Molina', region: 'Maule' },
  { cut: '07401', nombre: 'Linares', region: 'Maule' },
  { cut: '07404', nombre: 'Parral', region: 'Maule' },
  { cut: '07406', nombre: 'San Javier', region: 'Maule' },
  // XVI Ñuble
  { cut: '16101', nombre: 'Chillán', region: 'Ñuble' },
  { cut: '16103', nombre: 'Chillán Viejo', region: 'Ñuble' },
  { cut: '16301', nombre: 'San Carlos', region: 'Ñuble' },
  // VIII Biobío
  { cut: '08101', nombre: 'Concepción', region: 'Biobío' },
  { cut: '08102', nombre: 'Coronel', region: 'Biobío' },
  { cut: '08103', nombre: 'Chiguayante', region: 'Biobío' },
  { cut: '08105', nombre: 'Hualqui', region: 'Biobío' },
  { cut: '08106', nombre: 'Lota', region: 'Biobío' },
  { cut: '08107', nombre: 'Penco', region: 'Biobío' },
  { cut: '08108', nombre: 'San Pedro de la Paz', region: 'Biobío' },
  { cut: '08110', nombre: 'Talcahuano', region: 'Biobío' },
  { cut: '08111', nombre: 'Tomé', region: 'Biobío' },
  { cut: '08112', nombre: 'Hualpén', region: 'Biobío' },
  { cut: '08201', nombre: 'Lebu', region: 'Biobío' },
  { cut: '08202', nombre: 'Arauco', region: 'Biobío' },
  { cut: '08301', nombre: 'Los Ángeles', region: 'Biobío' },
  // IX La Araucanía
  { cut: '09101', nombre: 'Temuco', region: 'La Araucanía' },
  { cut: '09112', nombre: 'Padre Las Casas', region: 'La Araucanía' },
  { cut: '09115', nombre: 'Pucón', region: 'La Araucanía' },
  { cut: '09120', nombre: 'Villarrica', region: 'La Araucanía' },
  { cut: '09201', nombre: 'Angol', region: 'La Araucanía' },
  { cut: '09211', nombre: 'Victoria', region: 'La Araucanía' },
  // XIV Los Ríos
  { cut: '14101', nombre: 'Valdivia', region: 'Los Ríos' },
  { cut: '14108', nombre: 'Panguipulli', region: 'Los Ríos' },
  { cut: '14201', nombre: 'La Unión', region: 'Los Ríos' },
  { cut: '14204', nombre: 'Río Bueno', region: 'Los Ríos' },
  // X Los Lagos
  { cut: '10101', nombre: 'Puerto Montt', region: 'Los Lagos' },
  { cut: '10102', nombre: 'Calbuco', region: 'Los Lagos' },
  { cut: '10105', nombre: 'Frutillar', region: 'Los Lagos' },
  { cut: '10109', nombre: 'Puerto Varas', region: 'Los Lagos' },
  { cut: '10201', nombre: 'Castro', region: 'Los Lagos' },
  { cut: '10202', nombre: 'Ancud', region: 'Los Lagos' },
  { cut: '10208', nombre: 'Quellón', region: 'Los Lagos' },
  { cut: '10301', nombre: 'Osorno', region: 'Los Lagos' },
  // XI Aysén
  { cut: '11101', nombre: 'Coyhaique', region: 'Aysén' },
  { cut: '11201', nombre: 'Aysén', region: 'Aysén' },
  // XII Magallanes
  { cut: '12101', nombre: 'Punta Arenas', region: 'Magallanes' },
  { cut: '12401', nombre: 'Natales', region: 'Magallanes' },
];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function searchComunas(query: string, limit = 12): ComunaChile[] {
  const q = normalize(query);
  if (!q) return COMUNAS_CHILE.slice(0, limit);
  const scored: Array<{ item: ComunaChile; score: number }> = [];
  for (const item of COMUNAS_CHILE) {
    const name = normalize(item.nombre);
    const region = normalize(item.region);
    if (item.cut === q) scored.push({ item, score: 0 });
    else if (name.startsWith(q)) scored.push({ item, score: 1 });
    else if (item.cut.startsWith(q)) scored.push({ item, score: 2 });
    else if (name.includes(q)) scored.push({ item, score: 3 });
    else if (region.includes(q)) scored.push({ item, score: 4 });
  }
  scored.sort((a, b) => a.score - b.score || a.item.nombre.localeCompare(b.item.nombre, 'es'));
  return scored.slice(0, limit).map((entry) => entry.item);
}

export function findComunaByCut(cut: string | null | undefined): ComunaChile | null {
  if (!cut) return null;
  const clean = cut.trim();
  return COMUNAS_CHILE.find((item) => item.cut === clean) ?? null;
}

/** Formato estable para guardar en `profiles.city` sin columnas SQL nuevas. */
export function formatComunaCity(comuna: ComunaChile): string {
  return `${comuna.nombre} (CUT ${comuna.cut})`;
}

/** Public label: keep the CUT in storage, but never show the internal code. */
export function displayComunaName(city: string | null | undefined): string | null {
  if (!city) return null;
  const parsed = parseComunaFromCity(city);
  if (parsed) return parsed.nombre;
  const withoutCut = city.replace(/\s*\(CUT\s*\d{5}\)\s*/i, ' ').trim();
  return withoutCut || city;
}

export function parseComunaFromCity(city: string | null | undefined): ComunaChile | null {
  if (!city) return null;
  const cutMatch = city.match(/\b(\d{5})\b/);
  if (cutMatch?.[1]) {
    const byCut = findComunaByCut(cutMatch[1]);
    if (byCut) return byCut;
  }
  const q = normalize(city.replace(/\(CUT\s*\d{5}\)/i, ''));
  return COMUNAS_CHILE.find((item) => normalize(item.nombre) === q) ?? null;
}
