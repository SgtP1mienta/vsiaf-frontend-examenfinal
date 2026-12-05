export interface EntidadVsiaf {
  codigo: string;
  nombre: string;
  sigla: string;
  categoria: string;
}

export interface GrupoContableBase {
  codigo: number;
  nombre: string;
  vidaUtil: number;
  deprecia: boolean;
  actualiza: boolean;
  auxiliares: { codigo: number; nombre: string }[];
}

export const ENTIDADES_VSIAF: EntidadVsiaf[] = [
  // 1. Órgano Ejecutivo y Entidades Nacionales
  { codigo: '0006', nombre: 'Vicepresidencia del Estado Plurinacional', sigla: 'VPEP', categoria: 'Nacional' },
  { codigo: '0010', nombre: 'Ministerio de Relaciones Exteriores', sigla: 'MIN-RREE', categoria: 'Nacional' },
  { codigo: '0015', nombre: 'Ministerio de Gobierno', sigla: 'MIN-GOB', categoria: 'Nacional' },
  { codigo: '0016', nombre: 'Ministerio de Educación', sigla: 'MIN-EDU', categoria: 'Nacional' },
  { codigo: '0020', nombre: 'Ministerio de Defensa', sigla: 'MIN-DEF', categoria: 'Nacional' },
  { codigo: '0025', nombre: 'Ministerio de la Presidencia', sigla: 'MIN-PRES', categoria: 'Nacional' },
  { codigo: '0030', nombre: 'Ministerio de Justicia y Transparencia Institucional', sigla: 'MIN-JUST', categoria: 'Nacional' },
  { codigo: '0035', nombre: 'Ministerio de Economía y Finanzas Públicas', sigla: 'MEFP', categoria: 'Nacional' },
  { codigo: '0041', nombre: 'Ministerio de Desarrollo Productivo y Economía Plural', sigla: 'MDPyEP', categoria: 'Nacional' },
  { codigo: '0046', nombre: 'Ministerio de Salud y Deportes', sigla: 'MSD', categoria: 'Nacional' },
  { codigo: '0047', nombre: 'Ministerio de Desarrollo Rural y Tierras', sigla: 'MDRyT', categoria: 'Nacional' },
  { codigo: '0066', nombre: 'Ministerio de Obras Públicas, Servicios y Vivienda', sigla: 'MOPSV', categoria: 'Nacional' },
  { codigo: '0070', nombre: 'Ministerio de Trabajo, Empleo y Previsión Social', sigla: 'MTEPS', categoria: 'Nacional' },
  { codigo: '0075', nombre: 'Ministerio de Minería y Metalurgia', sigla: 'MMM', categoria: 'Nacional' },
  { codigo: '0076', nombre: 'Ministerio de Hidrocarburos y Energías', sigla: 'MHE', categoria: 'Nacional' },
  { codigo: '0081', nombre: 'Ministerio de Medio Ambiente y Agua', sigla: 'MMAyA', categoria: 'Nacional' },
  { codigo: '0086', nombre: 'Ministerio de Planificación del Desarrollo', sigla: 'MPD', categoria: 'Nacional' },
  { codigo: '0090', nombre: 'Ministerio de Culturas, Descolonización y Despatriarcalización', sigla: 'MCDyD', categoria: 'Nacional' },
  { codigo: '0650', nombre: 'Asamblea Legislativa Plurinacional', sigla: 'ALP', categoria: 'Nacional' },
  { codigo: '0660', nombre: 'Órgano Judicial', sigla: 'OJ', categoria: 'Nacional' },
  { codigo: '0662', nombre: 'Tribunal Constitucional Plurinacional', sigla: 'TCP', categoria: 'Nacional' },
  { codigo: '0670', nombre: 'Órgano Electoral Plurinacional', sigla: 'OEP', categoria: 'Nacional' },
  { codigo: '0680', nombre: 'Contraloría General del Estado', sigla: 'CGE', categoria: 'Nacional' },
  { codigo: '0681', nombre: 'Ministerio Público', sigla: 'MP', categoria: 'Nacional' },
  { codigo: '0682', nombre: 'Defensoría del Pueblo', sigla: 'DP', categoria: 'Nacional' },
  { codigo: '0683', nombre: 'Procuraduría General del Estado', sigla: 'PGE', categoria: 'Nacional' },

  // 2. Gobiernos Autónomos Departamentales
  { codigo: '0901', nombre: 'Gobierno Autónomo Departamental de Chuquisaca', sigla: 'GAD-CH', categoria: 'Gobernación' },
  { codigo: '0902', nombre: 'Gobierno Autónomo Departamental de La Paz', sigla: 'GAD-LP', categoria: 'Gobernación' },
  { codigo: '0903', nombre: 'Gobierno Autónomo Departamental de Cochabamba', sigla: 'GAD-CB', categoria: 'Gobernación' },
  { codigo: '0904', nombre: 'Gobierno Autónomo Departamental de Oruro', sigla: 'GAD-OR', categoria: 'Gobernación' },
  { codigo: '0905', nombre: 'Gobierno Autónomo Departamental de Potosí', sigla: 'GAD-PT', categoria: 'Gobernación' },
  { codigo: '0906', nombre: 'Gobierno Autónomo Departamental de Tarija', sigla: 'GAD-TJ', categoria: 'Gobernación' },
  { codigo: '0907', nombre: 'Gobierno Autónomo Departamental de Santa Cruz', sigla: 'GAD-SC', categoria: 'Gobernación' },
  { codigo: '0908', nombre: 'Gobierno Autónomo Departamental de Beni', sigla: 'GAD-BE', categoria: 'Gobernación' },
  { codigo: '0909', nombre: 'Gobierno Autónomo Departamental de Pando', sigla: 'GAD-PD', categoria: 'Gobernación' },

  // 3. Universidades Públicas Autónomas
  { codigo: '0131', nombre: 'Universidad Mayor, Real y Pontificia de San Francisco Xavier de Chuquisaca', sigla: 'USFX', categoria: 'Universidad' },
  { codigo: '0132', nombre: 'Universidad Mayor de San Andrés', sigla: 'UMSA', categoria: 'Universidad' },
  { codigo: '0133', nombre: 'Universidad Mayor de San Simón', sigla: 'UMSS', categoria: 'Universidad' },
  { codigo: '0134', nombre: 'Universidad Técnica de Oruro', sigla: 'UTO', categoria: 'Universidad' },
  { codigo: '0135', nombre: 'Universidad Autónoma Tomás Frías', sigla: 'UATF', categoria: 'Universidad' },
  { codigo: '0136', nombre: 'Universidad Autónoma Juan Misael Saracho', sigla: 'UAJMS', categoria: 'Universidad' },
  { codigo: '0137', nombre: 'Universidad Autónoma Gabriel René Moreno', sigla: 'UAGRM', categoria: 'Universidad' },
  { codigo: '0138', nombre: 'Universidad Autónoma del Beni José Ballivián', sigla: 'UABJB', categoria: 'Universidad' },
  { codigo: '0139', nombre: 'Universidad Nacional Siglo XX', sigla: 'UNSXX', categoria: 'Universidad' },
  { codigo: '0140', nombre: 'Universidad Amazónica de Pando', sigla: 'UAP', categoria: 'Universidad' },
  { codigo: '0141', nombre: 'Universidad Pública de El Alto', sigla: 'UPEA', categoria: 'Universidad' },
  { codigo: '0142', nombre: 'Universidad Indígena Boliviana Comunitaria Intercultural Productiva Aymara Túpac Katari', sigla: 'UNIBOL-TK', categoria: 'Universidad' },
  { codigo: '0143', nombre: 'Universidad Indígena Boliviana Comunitaria Intercultural Productiva Quechua Casimiro Huanca', sigla: 'UNIBOL-CH', categoria: 'Universidad' },
  { codigo: '0144', nombre: 'Universidad Indígena Boliviana Comunitaria Intercultural Productiva Guaraní y Pueblos de Tierras Bajas Apiaguaiki Tüpa', sigla: 'UNIBOL-AT', categoria: 'Universidad' }
];

export const GRUPOS_CONTABLES_VSIAF: GrupoContableBase[] = [
  { codigo: 1,  nombre: 'EDIFICACIONES', vidaUtil: 40, deprecia: true, actualiza: true, auxiliares: [{ codigo: 1, nombre: 'EDIFICIO (S)' }] },
  { codigo: 2,  nombre: 'MUEBLES Y ENSERES DE OFICINA', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [{ codigo: 1, nombre: 'ESCRITORIO' }, { codigo: 2, nombre: 'SILLA GIRATORIA' }, { codigo: 3, nombre: 'ESTANTE' }] },
  { codigo: 3,  nombre: 'MAQUINARIA EN GENERAL', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 4,  nombre: 'EQUIPO MEDICO Y DE LABORATORIO', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 5,  nombre: 'EQUIPO DE COMUNICACIONES', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 6,  nombre: 'EQUIPO EDUCACIONAL Y RECREATIVO', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 7,  nombre: 'BARCOS Y LANCHAS EN GENERAL', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 8,  nombre: 'VEHICULOS AUTOMOTORES', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 9,  nombre: 'AVIONES', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 10, nombre: 'MAQUINARIA PARA LA CONSTRUCCION', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 11, nombre: 'MAQUINARIA AGRICOLA', vidaUtil: 4, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 12, nombre: 'ANIMALES DE TRABAJO', vidaUtil: 4, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 13, nombre: 'HERRAMIENTAS EN GENERAL', vidaUtil: 4, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 14, nombre: 'REPRODUCTORES Y HEMBRAS DE PEDIGREE', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 15, nombre: 'EQUIPOS DE COMPUTACION', vidaUtil: 4, deprecia: true, actualiza: true, auxiliares: [{ codigo: 1, nombre: 'COMPUTADORA DE ESCRITORIO' }, { codigo: 2, nombre: 'IMPRESORA' }] },
  { codigo: 16, nombre: 'CANALES DE REGADIO Y POZOS', vidaUtil: 20, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 17, nombre: 'ESTANQUES, BAÑADEROS Y ABREVADEROS', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 18, nombre: 'ALAMBRADOS, TRANQUERAS Y VALLAS', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 19, nombre: 'VIVIENDAS PARA EL PERSONAL', vidaUtil: 20, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 20, nombre: 'MUEBLES Y ENSERES EN VIVIENDAS DE PERSONAL', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 21, nombre: 'SILOS, ALMACENES Y GALPONES', vidaUtil: 20, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 22, nombre: 'TINGLADOS Y COBERTIZOS DE MADERA', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 23, nombre: 'TINGLADOS Y COBERTIZOS DE METAL', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 24, nombre: 'INSTALACION DE ELECTRIFICACION Y TELEFONIA RURAL', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 25, nombre: 'CAMINOS INTERIORES', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 26, nombre: 'CAÑA DE AZUCAR', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 27, nombre: 'VIDES', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 28, nombre: 'FRUTALES', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 29, nombre: 'LINEAS DE RECOLECCION DE LA INDUSTRIA PETROLERA', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 30, nombre: 'POZOS PETROLEROS', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 31, nombre: 'EQUIPOS DE CAMPO DE LA INDUSTRIA PETROLERA', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 32, nombre: 'PLANTA DE PROCESAMIENTO DE LA INDUSTRIA PETROLERA', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 33, nombre: 'DUCTOS DE LA INDUSTRIA PETROLERA', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 34, nombre: 'TERRENOS', vidaUtil: 0, deprecia: false, actualiza: true, auxiliares: [{ codigo: 1, nombre: 'TERRENO' }] },
  { codigo: 35, nombre: 'OTROS ACTIVOS FIJOS', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 36, nombre: 'ACTIVOS INTANGIBLES', vidaUtil: 5, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 37, nombre: 'EQUIPO E INSTALACIONES', vidaUtil: 8, deprecia: true, actualiza: true, auxiliares: [] },
  { codigo: 38, nombre: 'OTRAS PLANTACIONES', vidaUtil: 10, deprecia: true, actualiza: true, auxiliares: [] }
];

export const ORGANISMOS_FINANCIADORES = [
  { codigo: '111', nombre: '111 - Tesoro General de la Nación' },
  { codigo: '112', nombre: '112 - Tesoro General de la Nación - Papeles' },
  { codigo: '113', nombre: '113 - Tesoro General de la Nación - Coparticipación' },
  { codigo: '114', nombre: '114 - Recursos de Contravalor' },
  { codigo: '115', nombre: '115 - Donaciones - HIPC II' },
  { codigo: '116', nombre: '116 - T.G.N. - Fondo de Compensación Departamental' },
  { codigo: '210', nombre: '210 - Recursos Específicos' },
  { codigo: '230', nombre: '230 - Otros Recursos Específicos' }
];

export const PROCEDENCIAS_CI = ['LP', 'CB', 'SC', 'OR', 'PT', 'TJ', 'CH', 'BE', 'PD'];