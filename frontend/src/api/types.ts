export type UserRole = "SUPERADMIN" | "TENANT_ADMIN" | "THERAPIST" | "VIEWER";

export type BetaInterestStatus = "NEW" | "CONTACTED" | "QUALIFIED" | "INVITED" | "CLOSED";
export type BetaInterest = {
  id: string;
  name: string;
  email: string;
  role: string;
  interest: string;
  location: string;
  workflow: string;
  feedback: string;
  source: string;
  status: BetaInterestStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};
export type BetaInterestListResponse = { total: number; page: number; pageSize: number; items: BetaInterest[] };

export type ContactSubmissionStatus = "NEW" | "IN_PROGRESS" | "RESPONDED" | "CLOSED";
export type ContactSubmission = {
  id: string;
  name: string;
  email: string;
  role: string;
  subject: string | null;
  message: string;
  source: string;
  status: ContactSubmissionStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};
export type ContactSubmissionListResponse = { total: number; page: number; pageSize: number; items: ContactSubmission[] };

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId: string | null;
};

export type DocSection = {
  slug: string;
  title: string;
  content: string;
};

export type DbField = {
  name: string;
  type: string;
  kind: string;
  isRequired: boolean;
  isId: boolean;
  isUnique: boolean;
  isRelation: boolean;
  relationFromFields?: string[];
  documentation: string | null;
};

export type DbModel = {
  name: string;
  documentation: string | null;
  fields: DbField[];
};

export type TenantKycStatus = "PENDING" | "VERIFIED" | "REJECTED";

export type Tenant = {
  id: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "SUSPENDED";
  leadOwnerName: string | null;
  leadOwnerEmail: string | null;
  leadOwnerPhone: string | null;
  phone: string | null;
  website: string | null;
  socialLinks: Record<string, string> | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  pincode: string | null;
  logoUrl: string | null;
  kycStatus: TenantKycStatus;
  kycNotes: string | null;
  kycReviewedAt: string | null;
  createdAt: string;
};

export type AuditLogEntry = {
  id: string;
  tenantId: string;
  actorEmail: string;
  action: string;
  fromValue: string | null;
  toValue: string | null;
  createdAt: string;
};

export type TenantHealth = {
  tenantId: string;
  tenantName: string;
  totalKids: number;
  kidsWithNoGoals: number;
  kidsWithNoRecentActivity: number;
};

export type TenantProfileFields = Pick<
  Tenant,
  | "leadOwnerName"
  | "leadOwnerEmail"
  | "leadOwnerPhone"
  | "phone"
  | "website"
  | "socialLinks"
  | "addressLine1"
  | "addressLine2"
  | "city"
  | "state"
  | "country"
  | "pincode"
  | "logoUrl"
>;

export type TenantKycFields = Pick<Tenant, "kycStatus" | "kycNotes">;

export type TenantInvitation = {
  id: string;
  name: string;
  slug: string;
  email: string;
  status: TherapistInvitationStatus;
  expiresAt: string;
  createdAt: string;
};

export type TenantInvitationPreview = {
  name: string;
  slug: string;
  email: string;
};

export type SuperadminUser = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export type SuperadminInvitation = {
  id: string;
  email: string;
  status: TherapistInvitationStatus;
  expiresAt: string;
  createdAt: string;
};

export type SuperadminInvitationPreview = {
  email: string;
};

export type CanonicalDiscipline = {
  id: string;
  key: string;
  name: string;
};

export type TenantDiscipline = CanonicalDiscipline & { enabled: boolean };

export type CanonicalDomain = {
  id: string;
  key: string;
  name: string;
  sortOrder: number;
  _count?: { skills: number };
};

export type CanonicalSkill = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  domainId: string;
  domain?: CanonicalDomain;
  defaultDisciplineId: string | null;
  defaultDiscipline?: CanonicalDiscipline;
  supportsItems: boolean;
  supportedModalities: Modality[];
  sourceTag: "PROD" | "FRAMEWORK";
  _count?: { items: number };
};

export type CanonicalSkillItem = {
  id: string;
  key: string;
  displayName: string;
  semanticGroup: string;
};

export type CanonicalSkillDetail = CanonicalSkill & { items: CanonicalSkillItem[] };

export type TherapistStatus = "ACTIVE" | "DEACTIVATED";

export type Therapist = {
  id: string;
  tenantId: string;
  name: string;
  phone: string | null;
  disciplineIds: string[];
  status: TherapistStatus;
  dob: string | null;
  gender: string | null;
  bio: string | null;
  yearsOfExperience: number | null;
  qualifiedDisciplineIds: string[];
  user: { email: string; name: string };
  tenant?: { id: string; name: string };
};

export type TherapistInvitationStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";

export type TherapistInvitation = {
  id: string;
  email: string;
  name: string | null;
  status: TherapistInvitationStatus;
  kid: { id: string; firstName: string; lastName: string } | null;
  expiresAt: string;
  createdAt: string;
};

export type InvitationPreview = {
  email: string;
  name: string | null;
  phone: string | null;
  tenantName: string;
  kidName: string | null;
};

export type Parent = {
  id: string;
  email: string;
  fatherName: string | null;
  motherName: string | null;
  mobile: string | null;
  addressLine1: string | null;
  city: string | null;
};

export type ParentSummary = Parent & { kidCount: number };

export type Kid = {
  id: string;
  tenantId: string;
  parentId: string | null;
  parent: Parent | null;
  firstName: string;
  lastName: string;
  dob: string | null;
  gender: string | null;
  status: "ACTIVE" | "ARCHIVED";
  therapists: {
    therapist: { id: string; name: string; disciplineIds: string[]; status: TherapistStatus; tenant: { id: string; name: string } };
  }[];
};

export type ScheduleEntry = {
  id: string;
  label: string;
  dayOfWeek: string;
  startTime: string;
  therapist: { id: string; name: string } | null;
};

export type StaffCompanionMessage = {
  id: string;
  role: "PARENT" | "ASSISTANT";
  content: string;
  createdAt: string;
};

export type TherapistQuestion = {
  id: string;
  text: string;
  context: string | null;
  askedAt: string;
  resolvedAt: string | null;
  therapist: { id: string; name: string } | null;
  parent: { id: string; displayName: string | null };
  resolvedBy: { id: string; name: string } | null;
};

export type Modality = "VERBAL" | "MANUAL_SIGN" | "AAC" | "WRITTEN" | "GESTURAL";

export type Centre = { id: string; name: string; city: string | null };

export type GoalItemEvidenceRow = {
  id: string;
  logDate: string | null;
  centre: Centre | null;
  outcome: PocEvidenceOutcome;
  supportLevel: PocSupportLevel;
  modality: PocModality;
  measurementType: PocMeasurementType | null;
  measurementValue: number | null;
  measurementUnit: string | null;
  measurementBoolean: boolean | null;
  measurementText: string | null;
  confidence: number | null;
  /** Set if a parent corrected this entry after the fact; null = never edited. */
  editedAt?: string | null;
};

export type GoalItem = {
  id: string;
  canonicalSkillItemId: string | null;
  canonicalSkillItem: { id: string; displayName: string } | null;
  customText: string | null;
  evidence: GoalItemEvidenceRow[];
};

export type GoalItemInput = { canonicalSkillItemId?: string; customText?: string };

export type EvidenceCandidate = {
  goalId: string;
  goalTitle: string;
  skillName: string;
  domainName: string;
  measurementType: PocMeasurementType | null;
  itemHint: string | null;
  outcome: PocEvidenceOutcome;
  supportLevel: PocSupportLevel;
  modality: PocModality;
  measurementValue: number | null;
  measurementUnit: string | null;
  measurementBoolean: boolean | null;
  measurementText: string | null;
  confidence: number;
  excerpt: string;
};

export type IepGoalCandidate = {
  canonicalSkillId: string;
  skillName: string;
  domainName: string;
  measurementType: PocMeasurementType | null;
  disciplineId: string | null;
  modality: Modality | null;
  title: string;
  confidence: number;
  sourceExcerpt: string;
};

export type GoalSkillSuggestion = {
  domainId: string;
  canonicalSkillId: string;
  disciplineId: string | null;
  modality: Modality | null;
  rationale: string;
};

export type GoalSkillSuggestionResponse = {
  suggestion: GoalSkillSuggestion | null;
  reason?: string;
};

export type PocEvidenceOutcome = "CORRECT" | "INCORRECT" | "PARTIAL" | "ATTEMPTED" | "NOT_OBSERVED" | "UNKNOWN";
export type PocSupportLevel =
  | "INDEPENDENT"
  | "VISUAL_PROMPT"
  | "VERBAL_PROMPT"
  | "GESTURAL_PROMPT"
  | "PHYSICAL_PROMPT"
  | "PARTIAL_ASSISTANCE"
  | "FULL_ASSISTANCE"
  | "UNKNOWN";
export type PocGoalTagStatus = "TAGGED" | "NO_MATCH" | "ERROR";
export type PocModality = "VERBAL" | "MANUAL_SIGN" | "AAC" | "WRITTEN" | "GESTURAL" | "UNKNOWN" | "NOT_APPLICABLE";
export type PocMeasurementType = "TRIALS" | "FREQUENCY" | "DURATION" | "PERCENTAGE" | "PROMPT_LEVEL" | "YES_NO" | "RATING" | "FREE_OBSERVATION";

export type PocSkillRef = { id: string; name: string; domain: { name: string } };

export type PocReviewChild = {
  id: string;
  label: string;
  sourceChildId: string;
  _count?: { goalTags: number; logEvidence: number };
};

export type PocGoalTag = {
  id: string;
  goalTitle: string;
  originalDomainName: string | null;
  originalCategory: string | null;
  centreName: string | null;
  predictedSkill: PocSkillRef | null;
  confidence: number | null;
  rationale: string | null;
  status: PocGoalTagStatus;
  modelProvider: string;
  modelName: string;
};

export type PocLogEvidenceRow = {
  id: string;
  logDate: string | null;
  centreName: string | null;
  predictedSkill: PocSkillRef | null;
  itemHint: string | null;
  predictedItem: { id: string; displayName: string } | null;
  itemMatchScore: number | null;
  itemMatchMethod: string | null;
  outcome: PocEvidenceOutcome;
  supportLevel: PocSupportLevel;
  modality: PocModality;
  measurementType: PocMeasurementType | null;
  measurementNumerator: number | null;
  measurementDenominator: number | null;
  measurementValue: number | null;
  measurementUnit: string | null;
  measurementBoolean: boolean | null;
  measurementText: string | null;
  confidence: number | null;
  modelProvider: string;
  modelName: string;
};

export type PocReviewChildDetail = PocReviewChild & {
  goalTags: PocGoalTag[];
  logEvidence: PocLogEvidenceRow[];
};

export type PocReviewFlagKind = "GOAL_DISAGREEMENT" | "EVIDENCE_WITHOUT_GOAL";

export type PocReviewDecision = {
  id: string;
  kind: PocReviewFlagKind;
  sourceGoalId: string | null;
  canonicalSkillId: string | null;
  resolvedSkillId: string | null;
  resolvedSourceGoalId: string | null;
  resolvedSource: string | null;
  note: string | null;
  decidedById: string | null;
  decidedAt: string;
};

export type PocEvidenceGoalSuggestion = {
  id: string;
  canonicalSkillId: string;
  suggestedGoalId: string | null;
  suggestedGoalTitle: string | null;
  confidence: number | null;
  rationale: string | null;
  modelProvider: string;
};

export type PocGoalDisagreement = {
  sourceGoalId: string;
  goalTitle: string;
  tags: { modelProvider: string; predictedSkill: PocSkillRef | null; confidence: number | null; rationale: string | null }[];
  decision: PocReviewDecision | null;
};

export type PocEvidenceWithoutGoal = {
  canonicalSkillId: string;
  skill: PocSkillRef | null;
  evidenceCount: number;
  providers: string[];
  decision: PocReviewDecision | null;
  suggestion: PocEvidenceGoalSuggestion | null;
};

export type PocReviewFlags = {
  disagreements: PocGoalDisagreement[];
  evidenceWithoutGoal: PocEvidenceWithoutGoal[];
};

export type Goal = {
  id: string;
  tenantId: string;
  kidId: string;
  kid: { id: string; firstName: string; lastName: string };
  canonicalSkillId: string;
  canonicalSkill: { id: string; name: string; measurementType: PocMeasurementType | null; domain: { id: string; name: string } };
  disciplineId: string;
  discipline: { id: string; name: string };
  modality: Modality;
  title: string;
  status: "ACTIVE" | "ACHIEVED" | "DISCONTINUED";
  notes: string | null;
  centre: Centre | null;
  confidence: number | null;
  rationale: string | null;
  createdAt: string;
  items: GoalItem[];
};

export type GoalPeriodStats = {
  goalId: string;
  goalTitle: string;
  domain: string;
  entries: number;
  correct: number;
  independent: number;
  partial: number;
  atHome: number;
  atCentre: number;
  examples: string[];
  firstTimeIndependent: string[];
  trend: "up" | "steady" | "down" | null;
};

export type GrowthNarrative = {
  paragraph: string;
  highlightedGoalIds: string[];
  generatedAt: string;
  model: string;
  inputHash: string;
};

export type PeriodStats = { kidName: string; from: string; to: string; totalEntries: number; goals: GoalPeriodStats[]; notPractised: string[] };

export type ProgressUpdate = {
  id: string;
  kidId: string;
  authorName: string;
  centreName: string;
  language: "en" | "hi";
  periodStart: string;
  periodEnd: string;
  body: string;
  stats: PeriodStats;
  aiDrafted: boolean;
  status: "DRAFT" | "SENT";
  sentAt: string | null;
  emailedAt: string | null;
  readAt: string | null;
  createdAt: string;
};

export type ProgressUpdateDue = {
  kidId: string;
  kidName: string;
  lastSentAt: string | null;
  newEntries: number;
  draftId: string | null;
  isDue: boolean;
};

export type IepPlanGoal = {
  goalId: string;
  title: string;
  area: string;
  baseline: string;
  target: string;
  strategies: string[];
  homePractice: string[];
};

export type IepPlanContent = { presentLevels: string; strengths: string[]; goals: IepPlanGoal[]; notes: string };

export type IepPlan = {
  id: string;
  kidId: string;
  authorName: string;
  centreName: string;
  title: string;
  baselineFrom: string;
  baselineTo: string;
  planStart: string;
  reviewDate: string;
  content: IepPlanContent;
  stats: PeriodStats;
  aiDrafted: boolean;
  status: "DRAFT" | "FINAL";
  finalisedAt: string | null;
  sharedAt: string | null;
  emailedAt: string | null;
  readAt: string | null;
  createdAt: string;
};

export type GuideContent = {
  summary: string;
  minutes: number;
  materials: string[];
  steps: { title: string; detail: string }[];
  ifItsHard: string[];
  success: string;
  keepItFun: string[];
  stopIf: string;
};

export type HomeGuideRow = {
  skillId: string;
  skillName: string;
  area: string;
  activeGoals: number;
  guide: { aiDrafted: boolean; reviewedAt: string | null; updatedAt: string } | null;
};

export type HomeGuideDetail = {
  skillId: string;
  skillName: string;
  area: string;
  guide: { content: GuideContent; aiDrafted: boolean; reviewedAt: string | null; reviewedBy: { name: string } | null; updatedAt: string } | null;
  general: GuideContent;
};

export type SessionActivityType =
  | "DISCRETE_TRIAL"
  | "RECEPTIVE_ID"
  | "EXPRESSIVE_LABEL"
  | "AAC_LABEL"
  | "ARTICULATION"
  | "REQUESTING"
  | "FOLLOW_DIRECTIONS"
  | "IMITATION"
  | "OTHER";

export type SessionActivity = {
  key: string;
  goalId: string;
  goalTitle: string;
  type: SessionActivityType;
  items: { goalItemId: string; label: string }[];
  trialsPerItem: number;
  setup: string;
  instruction: string;
  correctLooksLike: string;
  prompts: { supportLevel: string; say: string }[];
  errorCorrection: string;
  reinforcement: string;
  modality: string;
  missesBeforeMovingOn: number;
};

export type SessionPlan = { intro: string; activities: SessionActivity[]; closing: string };
export type SessionSchedule = { kind: "once" } | { kind: "weekly"; days: string[]; until: string | null };

export type SessionTry = { activityKey: string; goalItemId: string; itemLabel: string; outcome: "CORRECT" | "INCORRECT"; supportLevel: string; at: string };

export type HomeSessionRun = {
  id: string;
  status: "IN_PROGRESS" | "COMPLETED" | "ENDED_EARLY";
  startedAt: string;
  endedAt: string | null;
  summary: string | null;
  results: SessionTry[];
};

export type HomeSession = {
  id: string;
  kidId: string;
  authorName: string;
  title: string;
  language: "en" | "hi";
  plan: SessionPlan;
  schedule: SessionSchedule;
  aiDrafted: boolean;
  /** THERAPIST: built here. PRAVNYA: a practice session Pravnya made when the parent asked for one. */
  source: "THERAPIST" | "PRAVNYA";
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  publishedAt: string | null;
  createdAt: string;
  runs: HomeSessionRun[];
  skippedGoals?: string[];
};

// ---------- Visual schedules ----------

export type SchedulePicture = { kind: "symbol"; symbolId: string; url?: string } | { kind: "photo"; mediaId: string; url?: string };

export type VisualScheduleStep = {
  key: string;
  label: string;
  say: string | null;
  picture: SchedulePicture | null;
  minutes: number | null;
};

export type VisualScheduleKind = "FIRST_THEN" | "ROUTINE" | "DAY";

export type VisualSchedule = {
  id: string;
  kidId: string;
  authorName: string;
  title: string;
  kind: VisualScheduleKind;
  language: "en" | "hi";
  steps: VisualScheduleStep[];
  days: string[];
  aiDrafted: boolean;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  publishedAt: string | null;
  createdAt: string;
  /** PARENT: the parent made it in the app (read-only here). */
  source: "THERAPIST" | "PARENT";
  /** "HH:MM" set by the therapist or family; null = learned from use. */
  time: string | null;
  remind: boolean;
  timing: { time: string | null; days: string[]; source: "set" | "learned" | null };
  /** Days it was opened in the last 4 weeks. */
  usedDays: number;
  lastUsedAt: string | null;
};

/** A ready-made schedule: Pravnya's (built in, or added by a superadmin) or a centre's own. */
export type ScheduleTemplate = {
  id: string;
  scope: "PRAVNYA" | "CENTRE";
  builtIn: boolean;
  title: string;
  kind: VisualScheduleKind;
  language: "en" | "hi";
  steps: VisualScheduleStep[];
  days: string[];
  time: string | null;
  createdByName: string;
  canEdit: boolean;
  updatedAt: string;
};

export type SymbolResult = { id: string; label: string; grammar: string; category: string; url: string };

// ---------- AAC boards ----------

export type AacWordClass = "pronoun" | "verb" | "describe" | "noun" | "social" | "question" | "misc";

export type AacAffix = "ed" | "ing" | "s" | "'s";

export type AacCell = {
  id: string;
  row: number;
  col: number;
  kind: "word" | "folder" | "affix";
  label: string;
  say: string | null;
  picture: SchedulePicture | null;
  wordClass: AacWordClass;
  targetPageId: string | null;
  /** On an affix cell, which grammar marker (+ed, +ing, +s, 's) this cell applies to the last word tapped. */
  affix?: AacAffix | null;
  hidden: boolean;
  /** Someone's recording of this word, played instead of the phone's voice. */
  audio: { mediaId: string; url?: string } | null;
};

export type AacPage = { id: string; name: string; cells: AacCell[]; rows?: number; cols?: number };

export type AacBoardFields = { name: string; language: "en" | "hi"; rows: number; cols: number; homePageId: string; pages: AacPage[]; coreCells?: AacCell[] };

export type AacBoard = AacBoardFields & { id: string; kidId: string; version: number; updatedByName: string; updatedAt: string };

export type AacTemplate = AacBoardFields & { id: string; scope: "PRAVNYA" | "CENTRE"; builtIn: boolean; createdByName: string; canEdit: boolean; updatedAt: string };
