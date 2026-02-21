/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.1.0      2026-02-17    Azim      Initial creation of useAuth hook
 * ***********************************************************************************
 */

// src/modules/auth/hooks/useAuth.ts
import { useState } from "react";
import { AuthRepository } from "../repositories/AuthRepository";
import { LoginCredentials, SignupCredentials } from "../models/User";
import { useAuthStore } from "../../../shared/store/authStore";

/**
 * Custom hook for authentication operations
 */
export function useAuth() {
  const {
    user,
    loading: globalLoading,
    error: globalError,
    setUser,
    setError,
    clearError,
  } = useAuthStore();
  const [loading, setLoading] = useState(false);

  /**
   * Login with email and password
   */
  const login = async (credentials: LoginCredentials) => {
    try {
      setLoading(true);
      clearError();
      const user = await AuthRepository.login(credentials);
      setUser(user);
      return user;
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Sign up with email and password
   */
  const signup = async (credentials: SignupCredentials) => {
    try {
      setLoading(true);
      clearError();
      const user = await AuthRepository.signup(credentials);
      setUser(user);
      return user;
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Logout current user
   */
  const logout = async () => {
    try {
      setLoading(true);
      clearError();
      await AuthRepository.logout();
      setUser(null);
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Helper to format Firebase error messages
   */
  const formatError = (errMsg: string) => {
    if (errMsg.includes("auth/invalid-credential")) {
      return "Invalid email or password. Please try again.";
    }
    // Remove Firebase prefix if it exists
    return errMsg.replace(/\[FirebaseError: .*?\]\s*/, "");
  };

  /**
   * Update user profile info
   */
  const updateProfile = async (data: { displayName?: string; photoURL?: string }) => {
    try {
      if (!user?.uid) throw new Error("User not authenticated");
      setLoading(true);
      clearError();
      await AuthRepository.updateUserProfile(user.uid, data);

      // Update local store state
      setUser({ ...user, ...data });
    } catch (error: any) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    loading: loading || globalLoading,
    error: globalError ? formatError(globalError) : null,
    login,
    signup,
    logout,
    updateProfile,
    clearError,
    setError,
  };
}
