/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.1.0      2026-02-17    Azim      Initial setup of Firebase Auth & Firestore repositories
 * v1.2.0      2026-02-17    Azim      Added password hashing for Firestore storage
 * ***********************************************************************************
 */

// src/modules/auth/repositories/AuthRepository.ts
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
  onAuthStateChanged,
} from "firebase/auth";
import { setDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import * as Crypto from "expo-crypto";
import { auth, db } from "../../../config/firebase/config";
import { User, LoginCredentials, SignupCredentials } from "../models/User";

/**
 * Repository for Firebase Authentication operations
 */
export class AuthRepository {
  /**
   * Convert Firebase User to our User model
   */
  static mapFirebaseUser(firebaseUser: FirebaseUser): User {
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email,
      displayName: firebaseUser.displayName,
      photoURL: firebaseUser.photoURL,
      emailVerified: firebaseUser.emailVerified,
    };
  }

  /**
   * Helper to hash password using SHA-256
   */
  private static async hashPassword(password: string): Promise<string> {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      password,
    );
    return digest;
  }

  /**
   * Login with email and password
   */
  static async login(credentials: LoginCredentials): Promise<User> {
    try {
      // Firebase handles secure password validation automatically
      const userCredential = await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password,
      );
      return this.mapFirebaseUser(userCredential.user);
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  /**
   * Sign up with email and password
   */
  static async signup(credentials: SignupCredentials): Promise<User> {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password,
      );

      // Update display name
      await updateProfile(userCredential.user, {
        displayName: credentials.displayName,
      });

      // Hash the password before storing (for reference/security audit)
      const hashedPassword = await this.hashPassword(credentials.password);

      // ✅ Save user data to Firestore with HASHED password
      await setDoc(doc(db, "users", `user_${userCredential.user.uid}`), {
        uid: userCredential.user.uid,
        email: credentials.email,
        displayName: credentials.displayName,
        displayNameLower: credentials.displayName.toLowerCase(),
        password: hashedPassword,
        createdAt: serverTimestamp(),
        totalPoints: 0,
        teamColor: "#FF5733",
        streak: 0,
        missionsCompleted: 0,
        level: 1,
        role: "user",
      });

      return this.mapFirebaseUser(userCredential.user);
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  /**
   * Logout current user
   */
  static async logout(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error: any) {
      throw new Error("Failed to logout. Please try again.");
    }
  }

  /**
   * Update user profile (name and photo)
   */
  static async updateUserProfile(uid: string, data: { displayName?: string; photoURL?: string }): Promise<void> {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No authenticated user found");

      // 1. Update Firebase Auth Profile
      await updateProfile(currentUser, data);

      // 2. Update Firestore User Document
      const userRef = doc(db, "users", `user_${uid}`);
      const updateData: any = { ...data, updatedAt: serverTimestamp() };
      if (data.displayName) {
        updateData.displayNameLower = data.displayName.toLowerCase();
      }
      await updateDoc(userRef, updateData);
    } catch (error: any) {
      throw this.handleAuthError(error);
    }
  }

  /**
   * Get current user
   */
  static getCurrentUser(): User | null {
    const firebaseUser = auth.currentUser;
    return firebaseUser ? this.mapFirebaseUser(firebaseUser) : null;
  }

  /**
   * Subscribe to auth state changes
   */
  static onAuthStateChanged(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, (firebaseUser) => {
      callback(firebaseUser ? this.mapFirebaseUser(firebaseUser) : null);
    });
  }

  /**
   * Handle Firebase auth errors with user-friendly messages
   */
  private static handleAuthError(error: any): Error {
    const errorCode = error.code;
    let message = "An error occurred. Please try again.";

    switch (errorCode) {
      case "auth/invalid-email":
        message = "Invalid email address.";
        break;
      case "auth/user-disabled":
        message = "This account has been disabled.";
        break;
      case "auth/user-not-found":
        message = "No account found with this email.";
        break;
      case "auth/wrong-password":
        message = "Incorrect password.";
        break;
      case "auth/email-already-in-use":
        message = "An account with this email already exists.";
        break;
      case "auth/weak-password":
        message = "Password should be at least 6 characters.";
        break;
      case "auth/network-request-failed":
        message = "Network error. Please check your connection.";
        break;
      case "auth/too-many-requests":
        message = "Too many attempts. Please try again later.";
        break;
      case "auth/invalid-credential":
        message = "Invalid email or password.";
        break;
      default:
        message = error.message || "Authentication failed.";
    }

    return new Error(message);
  }
}
