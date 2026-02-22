/**
 * Shared type definitions for the app.
 */

/** User data from Firestore */
export interface UserData {
    totalPoints: number;
    level: number;
    missionsCompleted: number;
    streak: number;
    displayName?: string;
    email?: string;
    createdAt?: string;
}
