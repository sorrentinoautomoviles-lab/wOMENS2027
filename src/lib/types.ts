'use client';

export type StatCategory =
  | 'muscleTone'
  | 'glutes'
  | 'face'
  | 'height'
  | 'submitSize'
  | 'bustSize'
  | 'bustGeneral'
  | 'extremeCurves'
  | 'femininity'
  | 'piernas';

export type ComplexStatCategory = 'muscleTone' | 'glutes' | 'bustGeneral' | 'extremeCurves' | 'piernas';
export type SimpleStatCategory = 'face' | 'bustSize' | 'femininity' | 'height';

export const statCategories: StatCategory[] = [
  'muscleTone',
  'glutes',
  'piernas',
  'bustGeneral',
  'extremeCurves',
  'face',
  'bustSize',
  'femininity',
  'height',
];

export const physicalCategories: StatCategory[] = ['muscleTone', 'extremeCurves', 'height', 'glutes', 'piernas'];
export const aestheticCategories: StatCategory[] = ['bustGeneral', 'bustSize', 'face', 'femininity'];


export const statCategoryNames: Record<StatCategory | 'overall' | 'energia', string> = {
  muscleTone: 'Tonicidad General',
  glutes: 'Glúteos',
  face: 'Rostro',
  height: 'Altura',
  bustSize: 'Tetas Tamaño',
  bustGeneral: 'Tetas General',
  extremeCurves: 'Curvas',
  femininity: 'Feminidad',
  piernas: 'Piernas',
  overall: 'General',
  energia: 'Energía',
};

export type PlayerClass = 'cisgenero' | 'trans' | 'modelo_fitness' | 'fisiculturista' | 'deportista' | 'famosa' | 'otra';

export const playerClassNames: Record<PlayerClass, string> = {
    cisgenero: 'Cisgénero',
    trans: 'Trans',
    modelo_fitness: 'Modelo Fitness',
    fisiculturista: 'Fisiculturista',
    deportista: 'Deportista',
    famosa: 'Famosa',
    otra: 'Otra',
};

export const playerClassColors: Record<PlayerClass, string> = {
    trans: 'bg-red-900/80',
    cisgenero: 'bg-blue-900/80',
    modelo_fitness: 'bg-yellow-900/80',
    fisiculturista: 'bg-green-900/80',
    deportista: 'bg-yellow-900/80',
    famosa: 'bg-pink-900/80',
    otra: 'bg-orange-900/80',
};

export const playerClassBorderColors: Record<PlayerClass, string> = {
    trans: 'border-red-500',
    cisgenero: 'border-blue-500',
    modelo_fitness: 'border-yellow-500',
    fisiculturista: 'border-green-500',
    deportista: 'border-yellow-500',
    famosa: 'border-pink-500',
    otra: 'border-orange-500',
};


export type PiernasStats = { largo: number; tonicidad: number; forma: number };
export type GlutesStats = { tamaño: number; forma: number; tonicidad: number };
export type MuscleToneStats = { abdomen: number; brazos: number; piernas: number };
export type BustGeneralStats = { tamaño: number; forma: number };
export type ExtremeCurvesStats = { ancho_de_caderas: number; tamaño_de_cintura: number; tren_superior: number };

export type ValorQueenStats = {
  piernas: PiernasStats;
  glutes: GlutesStats;
  muscleTone: MuscleToneStats;
  bustGeneral: BustGeneralStats;
  extremeCurves: ExtremeCurvesStats;
  face: number;
  height: number;
  bustSize: number;
  femininity: number;
};

export const subStatConfig: Record<ComplexStatCategory, Record<string, number>> = {
  piernas: { largo: 3, tonicidad: 4, forma: 3 },
  glutes: { tamaño: 4, forma: 3, tonicidad: 3 },
  muscleTone: { abdomen: 4, brazos: 3, piernas: 3 },
  bustGeneral: { tamaño: 6, forma: 4 },
  extremeCurves: { ancho_de_caderas: 4, tamaño_de_cintura: 3, tren_superior: 3 },
};

export const subStatCategoryNames: Record<ComplexStatCategory, Record<string, string>> = {
  piernas: { largo: 'Largo', tonicidad: 'Tonicidad', forma: 'Forma' },
  glutes: { tamaño: 'Tamaño', forma: 'Forma', tonicidad: 'Tonicidad' },
  muscleTone: { abdomen: 'Abdomen', brazos: 'Brazos', piernas: 'Piernas (Tono)' },
  bustGeneral: { tamaño: 'Tamaño', forma: 'Forma' },
  extremeCurves: { ancho_de_caderas: 'Ancho Caderas', tamaño_de_cintura: 'Cintura', tren_superior: 'Tren Superior' },
};


export type ValorQueen = {
  id: string;
  name: string;
  imageUrl: string;
  teamId?: string | null;
  age: number;
  country: string;
  playerClass: PlayerClass;
  cost: number;
  baseCost: number; 
  heightCm: number;
  stats: ValorQueenStats;
};

export type UserLanguage = 'es' | 'en' | 'pt';

export const languageNames: Record<UserLanguage, { name: string, flag: string }> = {
  es: { name: 'Español', flag: '🇪🇸' },
  en: { name: 'English', flag: '🇺🇸' },
  pt: { name: 'Português', flag: '🇧🇷' },
};

export type UserProfile = {
  id: string;
  username: string;
  email: string | null;
  countryCode?: string;
  language?: UserLanguage;
  createdAt: string;
  updatedAt: string;
  disabled?: boolean;
}

export type CommunityMessage = {
  id: string;
  userProfileId: string;
  username: string;
  countryCode?: string;
  text: string;
  createdAt: string;
};

export type TeamCategory = 'oro' | 'plata' | 'bronce' | 'A' | 'B' | 'C' | 'D';

export type TeamType = 'user' | 'generic' | 'selection';

export type Team = {
  id: string;
  name: string;
  description?: string;
  userProfileId: string;
  virtualCurrency: number;
  createdAt: string;
  updatedAt: string;
  logoUrl?: string;
  category: TeamCategory;
  type: TeamType;
  isGeneric?: boolean; // Legacy: use type instead
  sparringValue?: number;
}

export type TeamRosterEntry = {
  id: string;
  teamId: string;
  jugadoraId: string;
  isStarter: boolean;
  isJoker?: boolean;
  rosterPosition: number;
  createdAt: string;
}

export type GamePlayer = {
  id: string;
  name: string;
  deck: ValorQueen[];
  isReady: boolean;
};

export type GameStrategyStyle = 'neutral' | 'aesthetic' | 'physical';

export type PlayerStrategy = {
    style: GameStrategyStyle;
    preferredCategories: string[]; 
    comodines: {
        [key in StatCategory]?: number;
    };
    doubleMarking?: string[]; 
}

export type PlayerState = {
    score: number;
    isReady: boolean;
    starters: string[];
    team: string[];
    teamId: string;
    teamLogoUrl?: string;
    teamCategory?: TeamCategory;
    username: string;
    countryCode?: string;
    strategy?: PlayerStrategy;
    timeoutsRemaining: number;
    jokerId: string | null;
    jokersRemaining: number;
    jokerUsedInQuarter: boolean; 
};

export type BattleParticipant = {
  userProfileId: string;
  username: string;
  jugadoraId: string;
  jugadoraName: string;
  statValue: number;
  isDoubleMarked?: boolean;
  supportJugadoraId?: string;
  supportStatValue?: number;
  initialJugadoraId?: string; 
};

export type GameRoundBattle = {
    gameSessionId: string;
    roundNumber: number;
    statCategorySelected: string;
    participants: BattleParticipant[];
    winners: { userProfileId: string; pointsAwarded: number }[];
    battleTimestamp: string;
    jokerUser: string | null;
    strategicTeamId?: string | null; 
};

export type JugadoraGameStats = {
    pointsWon: number;
    pointsLost: number;
    pointsByCat: {
        [category: string]: number;
    };
};

export type GameStats = {
    [userProfileId: string]: {
        [jugadoraId: string]: JugadoraGameStats;
    };
};

export type InGameJugadoraStats = {
    initialStats: ValorQueenStats;
    currentStats: ValorQueenStats;
    initialEnergy: number;
    currentEnergy: number;
};

export type GameLengthMode = '4_quarters' | '4_quarters_overtime';
export type BattleMode = 'basic' | 'sub_stats';

export const subStatBattleOptions: string[] = Object.entries(subStatConfig).flatMap(([cat, subCats]) => 
    Object.keys(subCats).map(sub => `${cat}.${sub}`)
);

export type GameSession = {
    id: string;
    sessionCode: string;
    hostUserProfileId: string;
    hostUsername: string;
    hostCountryCode?: string;
    playerProfileIds: string[];
    status: 'waiting' | 'strategy' | 'battle' | 'completed' | 'cancelled';
    isSimpleGame?: boolean;
    minPlayers: number;
    maxPlayers: number;
    numberOfRounds: number;
    roundsPerQuarter: number;
    gameMode: GameLengthMode;
    battleMode: BattleMode;
    roundDurationSeconds: number;
    timeoutDuration: number;
    intermissionDuration: number;
    currentRound: number;
    playerStates: { [key: string]: PlayerState };
    gameStats: GameStats;
    currentBattle: GameRoundBattle | null;
    currentBattleResultRevealed?: boolean;
    inGamePlayerStats?: { [jugadoraId: string]: InGameJugadoraStats };
    winningUserProfileId?: string;
    createdAt: string;
    startedAt?: string;
    completedAt?: string;
    intermissionUntil?: string;
    isQuarterSummary?: boolean; 
    overtimeEnabled?: boolean;
};

export type StatValue = number | PiernasStats | GlutesStats | MuscleToneStats | BustGeneralStats | ExtremeCurvesStats;

export const getStatScore = (stat: StatValue | undefined): number => {
    if (typeof stat === 'number') {
        return stat;
    }
    if (stat && typeof stat === 'object') {
        return Object.values(stat).reduce((acc, val) => acc + (val || 0), 0);
    }
    return 0;
};

export const getBattleStatName = (statKey: string): string => {
    if (statKey.includes('.')) {
        const [category, subCategory] = statKey.split('.') as [ComplexStatCategory, string];
        const catName = statCategoryNames[category];
        const subCatName = (subStatCategoryNames[category] as Record<string, string>)[subCategory];
        return `${catName}: ${subCatName}`;
    }
    return statCategoryNames[statKey as StatCategory] || 'Unknown Stat';
}

export const getBattleStatValue = (stats: ValorQueenStats, statKey: string): number => {
    if (statKey.includes('.')) {
        const [category, subCategory] = statKey.split('.');
        if (!category || !subCategory) return 0;
        const statGroup = stats[category as keyof ValorQueenStats];
        if (statGroup && typeof statGroup === 'object' && subCategory in statGroup) {
            return (statGroup as Record<string, number>)[subCategory];
        }
        return 0;
    }
    const statValue = stats[statKey as keyof ValorQueenStats];
    if (typeof statValue === 'number') {
        return statValue;
    }
    if (typeof statValue === 'object' && statValue !== null) {
        return getStatScore(statValue);
    }
    return 0;
};


export const calculateOverallScore = (stats: ValorQueenStats | undefined): number => {
    if (!stats) return 0;
    return (
        getStatScore(stats.piernas) +
        getStatScore(stats.glutes) +
        getStatScore(stats.muscleTone) +
        getStatScore(stats.bustGeneral) +
        getStatScore(stats.extremeCurves) +
        getStatScore(stats.face) +
        getStatScore(stats.height) +
        getStatScore(stats.bustSize) +
        getStatScore(stats.femininity)
    );
};

export const calculateEnergy = (stats: ValorQueenStats | undefined): number => {
    if (!stats?.muscleTone) return 0;
    const muscleToneScore = getStatScore(stats.muscleTone);
    return muscleToneScore * 10;
};

export function calculateTeamCategory(funds: number): TeamCategory {
    if (funds >= 60000) return 'oro';
    if (funds >= 50000) return 'plata';
    if (funds >= 40000) return 'bronce';
    if (funds >= 30000) return 'A';
    if (funds >= 20000) return 'B';
    if (funds >= 10000) return 'C';
    return 'D';
}
