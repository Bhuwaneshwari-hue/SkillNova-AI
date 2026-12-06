import axios from 'axios';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export interface User {
  id: number;
  full_name: string;
  email: string;
  avatar_url: string | null;
  created_at?: string;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  college_name: string;
  degree: string;
  branch: string;
  current_academic_year: string;
  graduation_year: number | null;
  career_interests: string;
  preferred_job_role: string;
  bio: string;
  email_notifications: number;
  weekly_digest: number;
}

export interface StudentSkill {
  id: number;
  skill_name: string;
  category: string;
  proficiency_level: 'Beginner' | 'Intermediate' | 'Advanced';
  source: string;
  verified: number;
  updated_at?: string;
}
