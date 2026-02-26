/**
 * Friend Service — add/remove friends, friend requests, room invites
 *
 * Firestore structure:
 *   friendRequests/{fromUid}_{toUid}  — pending / accepted / declined
 *   users/user_{uid}.friends          — string[] of friend UIDs
 *   roomInvites/{recipientUid}_{roomCode} — pending invite to join a room
 */
import {
    doc, setDoc, getDoc, updateDoc, deleteDoc,
    collection, query, where, getDocs, onSnapshot, writeBatch, limit,
} from 'firebase/firestore';
import { db } from '../../config/firebase/config';

// ─── TYPES ───────────────────────────────────────────────────────────

export interface FriendRequest {
    from: string;
    to: string;
    fromName: string;
    toName: string;
    status: 'pending' | 'accepted' | 'declined';
    timestamp: number;
}

export interface FriendProfile {
    uid: string;
    displayName: string;
}

export interface RoomInvite {
    id: string;
    roomCode: string;
    fromUid: string;
    fromName: string;
    toUid: string;
    timestamp: number;
}

// ─── FRIEND REQUESTS ─────────────────────────────────────────────────

function requestId(from: string, to: string) {
    return `${from}_${to}`;
}

/** Send a friend request */
export async function sendFriendRequest(fromUid: string, fromName: string, toUid: string, toName: string): Promise<void> {
    if (fromUid === toUid) throw new Error("You can't add yourself");

    // Check if already friends
    const userRef = doc(db, 'users', `user_${fromUid}`);
    const userSnap = await getDoc(userRef);
    const friends: string[] = userSnap.exists() ? (userSnap.data().friends || []) : [];
    if (friends.includes(toUid)) throw new Error('Already friends');

    // Check if request already exists (either direction)
    const fwdRef = doc(db, 'friendRequests', requestId(fromUid, toUid));
    const revRef = doc(db, 'friendRequests', requestId(toUid, fromUid));
    const [fwd, rev] = await Promise.all([getDoc(fwdRef), getDoc(revRef)]);

    if (fwd.exists() && fwd.data().status === 'pending') throw new Error('Request already sent');
    if (rev.exists() && rev.data().status === 'pending') {
        // They already sent us a request — just accept it
        await acceptFriendRequest(toUid, fromUid);
        return;
    }

    const request: FriendRequest = {
        from: fromUid, to: toUid,
        fromName, toName,
        status: 'pending',
        timestamp: Date.now(),
    };
    await setDoc(fwdRef, request);
}

/** Accept a friend request — adds both users to each other's friends list */
export async function acceptFriendRequest(fromUid: string, myUid: string): Promise<void> {
    const ref = doc(db, 'friendRequests', requestId(fromUid, myUid));
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Request not found');

    await updateDoc(ref, { status: 'accepted' });

    // Add to both users' friends arrays
    const batch = writeBatch(db);
    const myRef = doc(db, 'users', `user_${myUid}`);
    const theirRef = doc(db, 'users', `user_${fromUid}`);

    const [mySnap, theirSnap] = await Promise.all([getDoc(myRef), getDoc(theirRef)]);
    const myFriends: string[] = mySnap.exists() ? (mySnap.data().friends || []) : [];
    const theirFriends: string[] = theirSnap.exists() ? (theirSnap.data().friends || []) : [];

    if (!myFriends.includes(fromUid)) {
        batch.set(myRef, { friends: [...myFriends, fromUid] }, { merge: true });
    }
    if (!theirFriends.includes(myUid)) {
        batch.set(theirRef, { friends: [...theirFriends, myUid] }, { merge: true });
    }
    await batch.commit();
}

/** Decline a friend request */
export async function declineFriendRequest(fromUid: string, myUid: string): Promise<void> {
    const ref = doc(db, 'friendRequests', requestId(fromUid, myUid));
    await updateDoc(ref, { status: 'declined' });
}

/** Remove a friend */
export async function removeFriend(myUid: string, friendUid: string): Promise<void> {
    const myRef = doc(db, 'users', `user_${myUid}`);
    const theirRef = doc(db, 'users', `user_${friendUid}`);

    const [mySnap, theirSnap] = await Promise.all([getDoc(myRef), getDoc(theirRef)]);
    const batch = writeBatch(db);

    if (mySnap.exists()) {
        const friends: string[] = mySnap.data().friends || [];
        batch.set(myRef, { friends: friends.filter(f => f !== friendUid) }, { merge: true });
    }
    if (theirSnap.exists()) {
        const friends: string[] = theirSnap.data().friends || [];
        batch.set(theirRef, { friends: friends.filter(f => f !== myUid) }, { merge: true });
    }
    await batch.commit();
}

// ─── QUERIES ─────────────────────────────────────────────────────────

/** Get incoming friend requests (pending) */
export async function getIncomingRequests(myUid: string): Promise<FriendRequest[]> {
    const q = query(
        collection(db, 'friendRequests'),
        where('to', '==', myUid),
        where('status', '==', 'pending'),
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as FriendRequest);
}

/** Subscribe to incoming friend requests */
export function subscribeToIncomingRequests(myUid: string, onUpdate: (requests: FriendRequest[]) => void): () => void {
    console.log('🔍 [FRIEND] Setting up incomingRequests listener for:', myUid);
    const q = query(
        collection(db, 'friendRequests'),
        where('to', '==', myUid),
        where('status', '==', 'pending'),
    );
    return onSnapshot(q, (snap) => {
        console.log('✅ [FRIEND] IncomingRequests snapshot received:', snap.size);
        onUpdate(snap.docs.map(d => d.data() as FriendRequest));
    }, (error) => {
        console.error('❌ [FRIEND] IncomingRequests listener error:', error.code, error.message);
    });
}

/** Subscribe to requests I sent that were just accepted (for notification) */
export function subscribeToAcceptedRequests(myUid: string, onAccepted: (req: FriendRequest) => void): () => void {
    console.log('🔍 [FRIEND] Setting up acceptedRequests listener for:', myUid);
    const q = query(
        collection(db, 'friendRequests'),
        where('from', '==', myUid),
        where('status', '==', 'accepted'),
    );
    let firstSnapshot = true;
    return onSnapshot(q, (snap) => {
        console.log('✅ [FRIEND] AcceptedRequests snapshot received:', snap.size);
    
        if (firstSnapshot) {
            // Skip the initial snapshot — only notify on new changes
            firstSnapshot = false;
            return;
        }
        snap.docChanges().forEach(change => {
            if (change.type === 'added' || change.type === 'modified') {
                onAccepted(change.doc.data() as FriendRequest);
            }
        });
    }, (error) => {
        console.error('❌ [FRIEND] AcceptedRequests listener error:', error.code, error.message);
    });
}

/** Get friends list with display names */
export async function getFriendsList(myUid: string): Promise<FriendProfile[]> {
    const userRef = doc(db, 'users', `user_${myUid}`);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return [];
    const friendUids: string[] = snap.data().friends || [];
    if (friendUids.length === 0) return [];

    const profiles: FriendProfile[] = [];
    for (const uid of friendUids) {
        const fRef = doc(db, 'users', `user_${uid}`);
        const fSnap = await getDoc(fRef);
        profiles.push({
            uid,
            displayName: fSnap.exists() ? (fSnap.data().displayName || 'Player') : 'Player',
        });
    }
    return profiles;
}

/** Cached user list for search (refreshed once per session or when stale) */
let _cachedUsers: FriendProfile[] = [];
let _cacheTimestamp = 0;
const CACHE_TTL = 60_000; // 1 minute

async function getAllUsers(): Promise<FriendProfile[]> {
    if (_cachedUsers.length > 0 && Date.now() - _cacheTimestamp < CACHE_TTL) {
        return _cachedUsers;
    }

    const seen = new Map<string, FriendProfile>();

    try {
        const usersSnap = await getDocs(collection(db, 'users'));
        usersSnap.docs.forEach(d => {
            const uid = d.id.replace('user_', '');
            const name = d.data().displayName || 'Player';
            seen.set(uid, { uid, displayName: name });
        });
    } catch {
        // Users collection may be restricted by Firestore rules; leaderboard fallback below
    }

    try {
        const lbSnap = await getDocs(collection(db, 'leaderboard'));
        lbSnap.docs.forEach(d => {
            const uid = d.id;
            if (!seen.has(uid)) {
                const name = d.data().displayName || 'Player';
                seen.set(uid, { uid, displayName: name });
            }
        });
    } catch {}

    _cachedUsers = Array.from(seen.values());
    _cacheTimestamp = Date.now();
    return _cachedUsers;
}

/** Search users by display name (case-insensitive, substring match) */
export async function searchUsers(searchTerm: string, myUid: string): Promise<FriendProfile[]> {
    if (!searchTerm.trim()) return [];

    const term = searchTerm.trim().toLowerCase();
    const allUsers = await getAllUsers();

    return allUsers
        .filter(u => u.uid !== myUid && u.displayName.toLowerCase().includes(term))
        .slice(0, 20);
}

// ─── ROOM INVITES ────────────────────────────────────────────────────

/** Invite a friend to join your room */
export async function sendRoomInvite(roomCode: string, fromUid: string, fromName: string, toUid: string): Promise<void> {
    const id = `${toUid}_${roomCode}`;
    const invite: Omit<RoomInvite, 'id'> = {
        roomCode,
        fromUid,
        fromName,
        toUid,
        timestamp: Date.now(),
    };
    await setDoc(doc(db, 'roomInvites', id), invite);
}

/** Subscribe to room invites for the current user */
export function subscribeToRoomInvites(myUid: string, onUpdate: (invites: RoomInvite[]) => void): () => void {
    console.log('🔍 [ROOM] Setting up roomInvites listener for:', myUid);
    const q = query(
        collection(db, 'roomInvites'),
        where('toUid', '==', myUid),
    );
    return onSnapshot(q, (snap) => {
        console.log('✅ [ROOM] RoomInvites snapshot received:', snap.size);
    
        const invites = snap.docs.map(d => ({ id: d.id, ...d.data() } as RoomInvite));
        // Only show invites from the last 5 minutes
        const cutoff = Date.now() - 5 * 60 * 1000;
        onUpdate(invites.filter(i => i.timestamp > cutoff));
    }, (error) => {
        console.error('❌ [ROOM] RoomInvites listener error:', error.code, error.message);
    });
}

/** Dismiss / delete a room invite */
export async function dismissRoomInvite(inviteId: string): Promise<void> {
    await deleteDoc(doc(db, 'roomInvites', inviteId));
}
