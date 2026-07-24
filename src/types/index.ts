export interface CandidateUser {
  id: string;
  name: string;
  email: string;
  role: 'CANDIDATE';
  emailVerified: boolean;
}

export interface RecruiterUser {
  id: string;
  name: string;
  companyEmail: string;
  companyName: string;
  companyWebsite: string;
  role: 'RECRUITER';
  emailVerified: boolean;
}

export interface TenantAdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  companyLogoKey?: string;
  role: 'TENANT_ADMIN';
  emailVerified: boolean;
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
  indexingStatus?: 'NONE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  estimatedMinutes: number;
  testCases: Record<string, unknown>;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  llmOptions?: LlmOption[];
  createdAt: string;
  updatedAt: string;
}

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
  testCases: Record<string, unknown>;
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
  /** @deprecated Use outputTokenLimit. */
  maxTokens?: number;
  systemPrompt?: string;
  skillS3Key?: string;
  mcpConfig?: string;
  allowedTools?: string[];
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

export interface UserLLMSettings {
  provider: string;
  model: string;
  capabilities: string[];
  maxTokens: number;
  screenRecordingEnabled: boolean;
}

export interface ProjectAccess {
  userEmail: string;
  otpVerified: boolean;
  active: boolean;
  grantedAt: string;
  lastAccessedAt?: string;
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
  success: boolean;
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
}
