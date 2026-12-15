export type Direction = 0 | 1 | 2 | 3; // 0: North (-Z), 1: East (+X), 2: South (+Z), 3: West (-X)

export type TileColor = 'normal' | 'kirmizi' | 'mavi' | 'yesil' | 'sari';

export type GradeLevel = '9. Sınıf' | '10. Sınıf' | '11. Sınıf' | '12. Sınıf' | 'Diğer';

export type AvatarId = 'rover' | 'saturn' | 'chip' | 'compass' | 'prism' | 'rocket';

export type CurriculumTopic = 'print' | 'degisken' | 'input' | 'if' | 'for' | 'while' | 'final';

export interface GridCoord {
  x: number;
  z: number;
}

export interface GateSpec extends GridCoord {
  id: string;
  password: string;
  orientation: 'horizontal' | 'vertical';
}

export interface ColorTileSpec extends GridCoord {
  color: TileColor;
}

export interface ExampleSnippet {
  title: string;
  description: string;
  code: string;
}

export interface LevelBriefing {
  conceptTitle: string;
  summary: string;
  syntaxTitle: string;
  syntaxCode: string;
  commands: {
    name: string;
    description: string;
  }[];
}

export interface LevelDefinition {
  id: number;
  moduleNumber: number;
  moduleTitle: string;
  topic: CurriculumTopic;
  topicLabel: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  difficulty: 'Başlangıç' | 'Temel' | 'Orta' | 'İleri' | 'Uzman';
  width: number;
  height: number;
  start: GridCoord;
  startDir: Direction;
  goal: GridCoord;
  walls: GridCoord[];
  crystals: GridCoord[];
  gates: GateSpec[];
  colorTiles: ColorTileSpec[];
  objectiveText: string;
  briefing: LevelBriefing;
  starterCode: string;
  hints: [string, string, string];
  examples: ExampleSnippet[];
  parLines: number;
  xpReward: number;
  requiresPrint?: boolean;
  expectedPrintContains?: string[];
  requiresInput?: boolean;
  inputHintText?: string;
  suggestedInputs?: string[];
  requiredKeywords?: string[];
  requiredKeywordLabels?: Record<string, string>;
}

export interface RoverWorldState {
  x: number;
  z: number;
  dir: Direction;
  collectedCrystals: string[]; // "x,z"
  openedGates: string[]; // gate ids
}

export type StepActionType =
  | 'move'
  | 'turn_left'
  | 'turn_right'
  | 'collect'
  | 'open_gate'
  | 'print'
  | 'input'
  | 'bump'
  | 'step';

export interface ExecutionStep {
  line: number;
  action: StepActionType;
  rover: RoverWorldState;
  consoleLine?: string;
  consoleKind?: 'stdout' | 'input' | 'system' | 'error';
  variables: Record<string, string>;
  message?: string;
}

export interface ExecutionResult {
  status: 'completed' | 'needs_input' | 'error';
  steps: ExecutionStep[];
  finalState: RoverWorldState;
  consoleOutput: string[];
  inputPrompt?: string;
  inputLine?: number;
  errorMessage?: string;
  errorLine?: number;
  usedKeywords: string[];
  nonEmptyLines: number;
}

export interface EvaluationOutcome {
  passed: boolean;
  reasons: string[];
  stars: 1 | 2 | 3;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  category: 'Müfredat' | 'Ustalık';
  xpBonus: number;
  icon: string;
  accent: string;
}

export interface LevelSolutionRecord {
  levelId: number;
  code: string;
  lineCount: number;
  attempts: number;
  usedHint: boolean;
  stars: number;
  updatedAtIso: string;
}

export interface StudentProfile {
  uid: string;
  displayName: string;
  gradeLevel: GradeLevel;
  avatarId: AvatarId;
  completedLevels: number[];
  earnedBadges: string[];
  totalXp: number;
  hintsUsedCount: number;
  totalPlaySeconds: number;
  currentLevelId: number;
  solutions: Record<number, LevelSolutionRecord>;
  isGuest: boolean;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  gradeLevel: GradeLevel;
  avatarId: AvatarId;
  totalXp: number;
  completedCount: number;
  badgeCount: number;
}

export interface LeaderboardSnapshot {
  entries: LeaderboardEntry[];
  totalPlayers: number;
  myRank: number;
  xpToNextRank: number | null;
}
