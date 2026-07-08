export type CountryCode = 'CM';

export interface Country {
  code: CountryCode;
  /** Primary key in the backend SupportedCountry table. */
  backendId: number;
  name: string;
  dialCode: string;
  flag: string;
  defaultLanguage: 'en' | 'fr';
  paymentMethods: PaymentMethod[];
  currency: string;
  currencySymbol: string;
}

export type PaymentMethodKind = 'mtn-momo' | 'orange-money' | 'card' | 'cash-voucher';

export interface PaymentMethod {
  id: string;
  kind: PaymentMethodKind;
  label: string;
  iconBg: string;
  iconLetter: string;
}

export interface User {
  id: string;
  name?: string;
  phone: string;
  country: CountryCode;
  language: 'en' | 'fr';
  credits: number;
  purchasedCredits: number;
  points: number;
  citationPreference: boolean;
  notificationsEnabled: boolean;
  voiceAutoplay: boolean;
  referralCode: string;
  isFirstTime: boolean;
  hasLawyerProfile: boolean;
  lawyerVerificationStatus?: 'pending' | 'verified' | 'rejected';
  joinedAt: string;
}

export type ChatRole = 'user' | 'assistant';

export interface Citation {
  id: string;
  title: string;
  source: string;
  /** Full hierarchical citation tag, e.g. "Penal Code, Part 1, Chapter 2, Section 5". */
  label?: string;
  /** The reference portion of the tag (hierarchy without the document name), e.g. "Part 1, Chapter 2, Section 5". */
  reference?: string;
  article?: string;
  excerpt: string;
  url?: string;
  reportedWrong?: boolean;
}

export interface CallTranscriptEntry {
  id: string;
  role: 'user' | 'ai';
  content: string;
  createdAt: string;
}

export type CallStatus = 'in_progress' | 'summarizing' | 'completed';

export interface ChatMessage {
  id: string;
  /** Backend DB id of the saved message; reactions target this, not the local id. */
  backendId?: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  type?: 'chat' | 'call';
  citations?: Citation[];
  audioUri?: string;
  imageUri?: string;
  liked?: boolean;
  disliked?: boolean;
  streaming?: boolean;
  /** Assistant message whose generation failed — render an error state, not an empty card. */
  error?: boolean;
  /** User message whose send failed — render a retry affordance. */
  failed?: boolean;
  /** Reused on retry so the backend can deduplicate / resume billing for the same request. */
  idempotencyKey?: string;
  /** Uploaded attachment ids, kept so a retry can reuse them without re-uploading. */
  attachmentIds?: number[];
  callTranscripts?: CallTranscriptEntry[];
  // Call-card fields (only present when type === 'call')
  callStatus?: CallStatus;
  callEndedAt?: string | null;
  callDurationSeconds?: number | null;
  callSummary?: string;
  callKeyTopics?: string[];
  callActionItems?: string[];
  callFinalOutcome?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  caseId?: string;
  lastMessagePreview?: string;
  messageCount?: number;
}

export type CaseUrgency = 'low' | 'medium' | 'high';
export type CaseStatus = 'open' | 'in_review' | 'engaged' | 'closed';

export interface Case {
  id: string;
  title: string;
  summary: string;
  category: string;
  urgency: CaseUrgency;
  status: CaseStatus;
  budgetXaf?: number;
  createdAt: string;
  fromChatId?: string;
  shareChatWithLawyer: boolean;
  interestedLawyerIds: string[];
  engagedLawyerId?: string;
}

export interface Lawyer {
  id: string;
  fullName: string;
  avatarUrl?: string;
  initials: string;
  yearsExp: number;
  barId: string;
  bio: string;
  practiceAreas: string[];
  languages: string[];
  rating: number;
  ratingCount: number;
  pricingHourlyXaf: number;
  pricingConsultXaf: number;
  city: string;
  verified: boolean;
  responseTimeMins: number;
  casesHandled: number;
}

export interface CreditPack {
  id: string;
  label: string;
  credits: number;
  bonusCredits?: number;
  priceXaf: number;
  popular?: boolean;
  bestValue?: boolean;
}

export interface VerificationDocReq {
  id: string;
  label: string;
  description: string;
  required: boolean;
}

// Document generation — backend schema types

/** Field types as defined in the backend input_schema */
export type BackendFieldType = 'input' | 'textarea' | 'radio' | 'number' | 'date' | 'list';

/** A single field from the backend input_schema */
export interface BackendField {
  key: string;
  type: BackendFieldType;
  required: boolean;
  label_en: string;
  label_fr: string;
  placeholder_en?: string;
  placeholder_fr?: string;
  options_en?: string[];
  options_fr?: string[];
  suffix?: string;
}

/** A section from the backend input_schema */
export interface BackendSection {
  title_en: string;
  title_fr: string;
  fields: BackendField[];
}

/** Shape returned by GET /api/documents/templates/ */
export interface BackendDocTemplate {
  id: number;
  document_type: string;
  name: string;
  description: string;
  icon: string;
  estimated_price_lex: string; // decimal comes as string
  is_premium: boolean;
  input_schema: BackendSection[];
}

/** Resolved (language-resolved) field for the form renderer */
export interface DocField {
  key: string;
  label: string;
  type: BackendFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
  suffix?: string;
}

export interface DocTemplateSection {
  title: string;
  fields: DocField[];
}

export type DocFieldValue = string | string[];

/** Shape returned by GET /api/documents/generate/<id>/ */
export interface DocumentGeneration {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  template: { document_type: string; name: string } | null;
  inputs: Record<string, unknown>;
  download_url: string | null;
  docx_download_url: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

// Document analysis — backend response shape

/** Shape returned by GET /api/documents/analyse/<id>/ */
export interface DocumentAnalysis {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  infringed: boolean | null;
  summary: string;
  findings: AnalysisFinding[];
  filename: string;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface AnalysisFinding {
  clause_text: string;
  page_number: number;
  right_violated: string;
  legal_basis: string;
  explanation: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}
