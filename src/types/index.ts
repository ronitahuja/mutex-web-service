export interface PracticeUser {
  id: string;
  name: string;
  email: string;
  college: string;
  dob: string;
  passoutYear: number;
  currentCompany?: string;
  linkedinProfile?: string;
  role: 'PRACTICE';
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

export type User = PracticeUser | RecruiterUser;

export interface Project {
  id: string;
  isPublic: boolean;
  ownerId?: string;
  name: string;
  description: string;
  readme: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  tags: string[];
  language: string;
  category: 'frontend' | 'backend' | 'fullstack';
  dockerImage: string;
  startCommand: string;
  estimatedMinutes: number;
  testCases: Record<string, unknown>;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  thumbnailUrl?: string;
  order: number;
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
  templateId?: string;
  name: string;
  description: string;
  files: ProjectFile[];
  testCases: Record<string, unknown>;
  dockerImage: string;
  startCommand: string;
  status: 'ACTIVE' | 'SUBMITTED' | 'COMPLETED';
  elapsedSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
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

export interface OtpVerifyRequest {
  email: string;
  otp: string;
}

export interface LoginResponse {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
  emailVerified: boolean;
}
