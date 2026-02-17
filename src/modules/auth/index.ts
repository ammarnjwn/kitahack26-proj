/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.1.0      2026-02-17    Azim      Initial creation of auth module barrel file
 * ***********************************************************************************
 */

// src/modules/auth/index.ts
// Export all auth module components and utilities

export { default as LoginScreen } from "./views/LoginScreen";
export { default as SignupScreen } from "./views/SignupScreen";
export { useAuth } from "./hooks/useAuth";
export { AuthRepository } from "./repositories/AuthRepository";
export type { User, LoginCredentials, SignupCredentials } from "./models/User";
