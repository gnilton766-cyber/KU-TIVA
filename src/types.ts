export type UserRole = 'visitor' | 'developer' | 'admin';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  slug: string;
  role: UserRole;
  avatarUrl: string | null;
  bio: string | null;
  specialization: string | null;
  departmentSlug: string | null;
  skills: string[];
  education: string | null;
  experience: string | null;
  location: string | null;
  phone: string | null;
  website: string | null;
  linkedin: string | null;
  github: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface Department {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
  accentColor: string;
  coverTheme: string;
  projectCount?: number;
  developerCount?: number;
}

export interface ProjectSummary {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  collaborators: string[];
  objectives: string;
  methodology: string;
  tools: string[];
  results: string;
  status: string;
  coverTheme: string;
  coverViewUrl: string | null;
  viewsCount: number;
  featured: boolean;
  isDemo: boolean;
  publishedAt: string;
  likesCount: number;
  commentsCount: number;
  hasLiked: boolean;
  department: {
    id: number;
    slug: string;
    name: string;
    shortName: string;
    accentColor: string;
    coverTheme: string;
  } | null;
  author: {
    id: number;
    name: string;
    slug: string;
    avatarUrl: string | null;
    specialization: string | null;
    isDemo: boolean;
  } | null;
}

export interface MediaPage {
  heading: string;
  body: string;
  metrics?: string[];
}

export interface ProtectedMediaItem {
  id: number;
  title: string;
  mediaType: string;
  contentPages: MediaPage[];
  protectedViewUrl: string | null;
}

export interface ProjectComment {
  id: number;
  projectId: number;
  parentId: number | null;
  content: string;
  createdAt: string;
  author: {
    id: number;
    name: string;
    slug: string;
    role: string;
    avatarUrl: string | null;
  };
}

export interface DeveloperCardData {
  id: number;
  name: string;
  slug: string;
  role?: UserRole;
  avatarUrl: string | null;
  bio: string | null;
  specialization: string | null;
  departmentSlug: string | null;
  skills: string[];
  education?: string | null;
  experience?: string | null;
  location: string | null;
  isDemo: boolean;
  projectsCount?: number;
  totalViews?: number;
}

export interface DeveloperApplication {
  id: number;
  userId: number | null;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  specialization: string;
  education: string;
  skills: string[];
  experience: string;
  portfolioUrl: string | null;
  motivation: string;
  status: 'pending' | 'interview' | 'practical_test' | 'approved' | 'rejected';
  adminNotes: string | null;
  interviewDate: string | null;
  practicalTestTask: string | null;
  createdAt: string;
}

export interface ConsultationRequest {
  id: number;
  clientName: string;
  organization: string | null;
  contact: string;
  departmentSlug: string;
  description: string;
  budget: string | null;
  deadline: string;
  status: 'new' | 'in_review' | 'proposal_sent' | 'completed';
  adminNotes: string | null;
  createdAt: string;
}

export interface PlatformStats {
  totalProjects: number;
  activeDevelopers: number;
  totalUsers: number;
  totalLikes: number;
  totalComments: number;
  totalViews: number;
  hasDemoData: boolean;
}
