export interface CandidateUser {
  id: string;
  name: string;
  email: string;
  role: 'CANDIDATE';
  emailVerified: boolean;
  tenantId?: string;
  companyName?: string;
  companyLogoKey?: string;
  themeColor?: string;
}

export interface RecruiterUser {
  id: string;
  tenantId: string;
  name: string;
  companyEmail: string;
  companyName: string;
  companyLogoKey?: string;
  themeColor?: string;
  companyWebsite: string;
  role: 'RECRUITER';
  emailVerified: boolean;
  phoneVerified: boolean;
}

export interface TenantAdminUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  companyLogoKey?: string;
  themeColor?: string;
  numberOfAdmins?: number;
  tenantActive?: boolean;
  activatedAt?: string | null;
  role: 'TENANT_ADMIN';
  emailVerified: boolean;
  phoneVerified: boolean;
}

export type User = CandidateUser | RecruiterUser | TenantAdminUser;

export interface Project {
  id: string;
  ownerId?: string;
  name: string;
  description: string;
  readme: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  tags: string[];
  languages: string[];
  category: 'frontend' | 'backend' | 'fullstack';
  dockerFilePath: string;
  projectArchiveKey?: string;
  indexingStatus?: 'NONE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  indexedChunkCount?: number;
  imageStatus?: 'NONE' | 'BUILDING' | 'READY' | 'FAILED';
  currentImageId?: string;
  environmentConfigured?: boolean;
  estimatedMinutes: number;
  testCases: Record<string, unknown>;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  llmOptions?: LlmOption[];
  createdAt: string;
  updatedAt: string;
}

export type ProjectSavePayload = Partial<Project> & {
  /**
   * Write-only dotenv content. The backend never returns this field.
   * Omit to preserve the current configuration; send an empty string to clear it.
   */
  environmentFile?: string;
};

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
  isDirectory: boolean;
  sizeBytes: number;
}

export interface ProjectSession {
  id: string;
  userId: string;
  userRole: 'CANDIDATE';
  projectId?: string;
  name: string;
  description: string;
  files: ProjectFile[];
  dockerFilePath: string;
  status: 'ACTIVE' | 'SUBMITTED' | 'COMPLETED' | 'EXPIRED';
  llmOptions?: LlmOptionPublic[];
  elapsedSeconds: number;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  expiresAt: string;
  remainingSeconds: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface LlmOption {
  id?: string;
  provider: string; // OPENAI, OPENROUTER, GEMINI, CLAUDE
  model: string;
  apiKey?: string;
  temperature?: number;
  capabilities?: string[];
  inputTokenLimit?: number;
  outputTokenLimit?: number;
  systemPrompt?: string;
  skillArchiveKey?: string;
  mcpConfig?: string;
  mcpServerId?: string;
  allowedTools?: string[];
  credentialConfigured?: boolean;
  toolConnectionConfigured?: boolean;
}

export interface LlmOptionPublic {
  id: string;
  provider: string;
  model: string;
  capabilities?: string[];
  inputTokenLimit?: number;
  outputTokenLimit?: number;
}

export interface LLMProvider {
  id: string;
  name: string;
  models: string[];
  fields: { key: string; label: string; type: 'password' | 'text'; placeholder: string }[];
}

export interface ProjectAccess {
  id: string;
  userEmail: string;
  status: 'SENDING' | 'INVITED' | 'JOINED' | 'COMPLETED' | 'EXPIRED' | 'DELIVERY_FAILED' | 'LINK_UPDATE_REQUIRED' | 'REVOKED';
  active: boolean;
  grantedAt: string;
  invitedAt?: string;
  joinedAt?: string;
  completedAt?: string;
  sessionStatus?: 'ACTIVE' | 'SUBMITTED' | 'COMPLETED' | 'EXPIRED';
  screenLive: boolean;
  lastAccessedAt?: string;
  lastSubmissionAt?: string;
  lastSubmissionPassedTests?: number;
  lastSubmissionTotalTests?: number;
  lastSubmissionElapsedSeconds?: number;
}

export interface ExecutionResult {
  projectId: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  executionTimeMs: number;
  results: {
    testId: string;
    testName: string;
    passed: boolean;
    message: string;
    executionTimeMs: number;
  }[];
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  code?: string;
  success: boolean;
}

export type SortDirection = 'asc' | 'desc';

export interface PageRequest {
  page: number;
  size: number;
  search?: string;
  sortBy?: string;
  sortDirection?: SortDirection;
  filters?: Record<string, string>;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginResponse {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
  emailVerified: boolean;
  phoneVerified?: boolean;
  companyName?: string;
  companyLogoKey?: string;
  themeColor?: string;
  tenantId?: string;
}

export interface CandidateLoginResponse extends LoginResponse {
  projectId: string;
}

export interface CandidateInvitationAvailability {
  ready: boolean;
  message: string;
  companyName: string;
  companyLogoKey?: string;
  themeColor?: string;
}
