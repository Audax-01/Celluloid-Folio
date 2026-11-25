export type MediaFormat = 'Film' | 'Series';

export type ReleaseStatus =
  | 'Archive Classic'
  | 'Theatrical Hit'
  | 'Acclaimed Series'
  | 'New Release 2026'
  | 'Upcoming 2026–2027';

export type SoundMode = 'on' | 'off';

export type SynthTimbre =
  | 'organ'
  | 'brass'
  | 'strings'
  | 'synth'
  | 'piano'
  | 'jazz'
  | 'cello'
  | 'harpsichord';

export interface CastMember {
  actor: string;
  role: string;
  note: string;
}

export interface ReviewQuote {
  publication: string;
  critic: string;
  quote: string;
  score: string;
}

export interface FinancialLedger {
  budgetMillions: number;
  openingWeekendMillions?: number;
  domesticGrossMillions?: number;
  worldwideGrossMillions: number;
  roiMultiple: number;
  // Optional TV metrics
  budgetPerEpisodeMillions?: number;
  peakViewersMillions?: number;
  awardsSummary: string;
}

export interface AudioMotifSpec {
  themeTitle: string;
  composer: string;
  musicalKey: string;
  bpm: number;
  timbre: SynthTimbre;
  melodyMidi: number[];
  bassMidi: number[];
  padChordMidi: number[];
  instrumentNote: string;
}

export interface FamousDialogue {
  quote: string;
  speaker: string;
  sceneContext: string;
  voicePitch: number;
  voiceRate: number;
}

export type PosterSvgScene =
  | 'blackhole'
  | 'dunes'
  | 'staircase_house'
  | 'bathhouse_bridge'
  | 'atomic_rings'
  | 'severance_hall'
  | 'desert_rv'
  | 'glass_tower'
  | 'rose_strings'
  | 'monolith'
  | 'kitchen_pass'
  | 'ferrix_tower'
  | 'aegean_prow'
  | 'binary_hull'
  | 'samurai_moon'
  | 'pink_arch'
  | 'neon_synth'
  | 'courtroom_scale'
  | 'jazz_diner'
  | 'rain_umbrella'
  | 'gothic_manor'
  | 'alpine_train'
  | 'labyrinth_eye';

export interface ArtSpec {
  imageSrc?: string;
  svgScene: PosterSvgScene;
  palette: [string, string, string]; // [background, primaryInk, accent]
  plateCode: string;
}

export interface MediaWork {
  id: string;
  accessionNumber: string;
  title: string;
  year: number;
  releaseDateLabel: string;
  releaseMonth?: string;
  format: MediaFormat;
  status: ReleaseStatus;
  genres: string[];
  runtimeOrSeasons: string;
  runtimeMinutes: number;
  directorId: string;
  directorName: string;
  cinematographer: string;
  synopsis: string;
  curatorialNote: string;
  cast: CastMember[];
  criticScore: number;
  audienceScore: number;
  consensus: string;
  reviews: ReviewQuote[];
  financials: FinancialLedger;
  motif: AudioMotifSpec;
  dialogue: FamousDialogue;
  moodTags: string[];
  artSpec: ArtSpec;
}

export interface DirectorWorkEntry {
  year: number;
  title: string;
  format: MediaFormat;
  role: string;
  criticScore: number;
  worldwideMillions: number;
  workId?: string;
}

export interface DirectorProfile {
  id: string;
  name: string;
  lifespanOrActive: string;
  nationality: string;
  signatureStyle: string;
  essay: string;
  averageCriticScore: number;
  totalBoxOfficeBillions: number;
  majorHonors: string[];
  recurringCollaborators: {
    name: string;
    craft: string;
    collaborations: string;
  }[];
  filmography: DirectorWorkEntry[];
  accentColor: string;
}

export interface ActorFilmographyEntry {
  year: number;
  title: string;
  format: MediaFormat;
  role: string;
  workId?: string;
}

export interface ActorProfile {
  id: string;
  name: string;
  nationality: string;
  activeSpan: string;
  biography: string;
  notableAwards: string[];
  filmography: ActorFilmographyEntry[];
}

export interface UserReviewEntry {
  workId: string;
  rating: number; // 1-10
  note: string;
  updatedAt: string;
}
