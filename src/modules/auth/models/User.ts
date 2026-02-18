/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.1.0      2026-02-17    Azim      Initial setup of User interface and models
 * ***********************************************************************************
 */

// src/modules/auth/models/User.ts
export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  points?: number;
  level?: number;
  streak?: number;
  missionsCompleted?: number;
  role?: string;
  createdAt?: any;
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials extends LoginCredentials {
  displayName: string;
}
