/**
 * Series FICTICIAS para desarrollo sin red y para CI.
 * Activadas con TOKIVEX_CATALOG_SOURCE=fixtures. Las portadas son SVG locales
 * generados por scripts/generate-fixtures.mjs.
 */
export interface FixtureSeed {
  id: number;
  title: string;
  native: string;
  genres: string[];
  format: string;
  status: string;
  episodes: number | null;
  score: number | null;
  year: number;
  season: string;
  color: string;
  studio: string;
  description: string;
}

export const FIXTURE_SEEDS: FixtureSeed[] = [
  { id: 900001, title: "Crónicas del Reloj Roto", native: "壊れた時計の年代記", genres: ["Fantasy", "Adventure"], format: "TV", status: "RELEASING", episodes: 24, score: 86, year: 2026, season: "FALL", color: "#e3a33b", studio: "Estudio Aurora", description: "Cuando el gran reloj de la ciudad se detiene, una relojera aprendiz descubre que cada engranaje guarda un día robado. Para devolver el tiempo a su gente tendrá que cruzar épocas que no deberían tocarse." },
  { id: 900002, title: "Ciudad Neón: Protocolo Zero", native: "ネオン都市", genres: ["Sci-Fi", "Action"], format: "TV", status: "RELEASING", episodes: 12, score: 81, year: 2026, season: "FALL", color: "#22d3ee", studio: "Pixel Forge", description: "En una megaciudad gobernada por algoritmos, un mensajero sin implantes se convierte en la única persona que la red no puede predecir." },
  { id: 900003, title: "El Último Tren a Hokkaido", native: "北海道行き最終列車", genres: ["Drama", "Slice of Life"], format: "MOVIE", status: "FINISHED", episodes: 1, score: 89, year: 2025, season: "SUMMER", color: "#94a3b8", studio: "Studio Nagi", description: "Dos desconocidos comparten vagón en el último tren nocturno del invierno. Una película sobre despedidas, nieve y segundas oportunidades." },
  { id: 900004, title: "Academia de Espadachines Celestes", native: "天空剣士学園", genres: ["Action", "Fantasy"], format: "TV", status: "RELEASING", episodes: 25, score: 78, year: 2026, season: "FALL", color: "#6366f1", studio: "Estudio Aurora", description: "Los aspirantes a guardián del cielo entrenan sobre islas flotantes. Ren, el alumno con peor nota, esconde una técnica que nadie ha visto en siglos." },
  { id: 900005, title: "Café Tsukimi", native: "月見カフェ", genres: ["Slice of Life", "Comedy"], format: "TV", status: "FINISHED", episodes: 12, score: 80, year: 2025, season: "SPRING", color: "#f9a8d4", studio: "Hoshi Works", description: "Un café que solo abre las noches de luna llena y unos clientes muy poco humanos. Comedia tranquila para ver con una taza de té." },
  { id: 900006, title: "Mecha Valkiria", native: "メカ・ヴァルキリー", genres: ["Mecha", "Sci-Fi"], format: "TV", status: "FINISHED", episodes: 26, score: 84, year: 2024, season: "WINTER", color: "#ef4444", studio: "Pixel Forge", description: "La última escuadrilla de pilotos defiende la órbita lunar con prototipos que nadie sabe controlar del todo." },
  { id: 900007, title: "Susurros del Bosque Blanco", native: "白い森の囁き", genres: ["Mystery", "Supernatural"], format: "ONA", status: "RELEASING", episodes: 10, score: 77, year: 2026, season: "FALL", color: "#a3e635", studio: "Studio Nagi", description: "Un pueblo de montaña, una desaparición cada invierno y una niña que oye lo que los árboles intentan advertir." },
  { id: 900008, title: "¡Remate! Club de Voleibol", native: "スパイク！", genres: ["Sports", "Comedy"], format: "TV", status: "FINISHED", episodes: 24, score: 82, year: 2025, season: "FALL", color: "#f97316", studio: "Hoshi Works", description: "El equipo de voleibol más bajito de la prefectura se propone llegar al torneo nacional. Saltar más alto es solo el principio." },
  { id: 900009, title: "Melodía de Medianoche", native: "真夜中のメロディ", genres: ["Music", "Romance"], format: "TV", status: "FINISHED", episodes: 13, score: 75, year: 2024, season: "SUMMER", color: "#c084fc", studio: "Estudio Aurora", description: "Una pianista que solo toca de noche y un chico que solo puede escucharla en sueños." },
  { id: 900010, title: "Cazadores de Yokai", native: "妖怪ハンター", genres: ["Supernatural", "Action"], format: "TV", status: "RELEASING", episodes: null, score: 83, year: 2026, season: "SUMMER", color: "#14b8a6", studio: "Pixel Forge", description: "En el Tokio moderno, una agencia de mensajería esconde a los últimos cazadores de espíritus. Primer día de trabajo: sobrevivir." },
  { id: 900011, title: "Marea Escarlata", native: "緋色の潮", genres: ["Thriller", "Psychological"], format: "TV", status: "FINISHED", episodes: 11, score: 87, year: 2025, season: "WINTER", color: "#be123c", studio: "Studio Nagi", description: "Un puerto pesquero, una marea roja que no se va y un detective que empieza a dudar de sus propios recuerdos." },
  { id: 900012, title: "La Bruja del Faro", native: "灯台の魔女", genres: ["Fantasy", "Romance"], format: "TV", status: "NOT_YET_RELEASED", episodes: 12, score: null, year: 2027, season: "WINTER", color: "#38bdf8", studio: "Hoshi Works", description: "La guardiana de un faro en el fin del mundo guía barcos perdidos entre dimensiones. Hasta que uno de ellos trae a alguien que la recuerda." },
];
