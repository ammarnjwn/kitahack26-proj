/**
 * Game Service — Single Player, Firebase persistence + leaderboard
 * Uses pre-built missions for instant loading (no AI wait).
 */
import {
    doc, setDoc, getDoc, updateDoc,
    collection, query, orderBy, limit, getDocs, onSnapshot,
} from 'firebase/firestore';
import { db } from '../../config/firebase/config';
import {
    GameState, Territory, Mission, TERRITORY_DEFS,
    XP_PER_STAR, XP_TERRITORY_BONUS, getLevelFromXP,
    DIAMONDS_PER_STAR, DIAMONDS_LEVEL_BONUS, SHOP_ITEMS,
    GameRoom, PlayerInRoom, PLAYER_COLORS,
} from './types';

// ─── GREENWOOD: 15 tiles (rounds) on top of this territory ─────────────────────
const GREENWOOD_MISSIONS: Mission[] = [
    { id: 'gw0', type: 'photo', title: 'Litter or Dump', instruction: 'If you see litter, an open dump, or waste left where it shouldn’t be, take a photo.', sdgType: 'SDG 15', targetObject: 'litter or open dump', lesson: 'Waste on land harms wildlife and soil. Seeing it is the first step to caring and acting.', completed: false, stars: 0 },
    { id: 'gw1', type: 'photo', title: 'Waste in Nature', instruction: 'Notice waste or rubbish in a natural or outdoor space. Photograph it to raise awareness.', sdgType: 'SDG 15', targetObject: 'waste in nature', lesson: 'When waste ends up in nature, it affects plants, animals, and water. Awareness matters.', completed: false, stars: 0 },
    { id: 'gw2', type: 'photo', title: 'Polluted Spot', instruction: 'Find a place where the land or greenery is damaged or polluted. Take a photo.', sdgType: 'SDG 15', targetObject: 'damaged or polluted land', lesson: 'Damaged land and pollution remind us why protecting nature is important.', completed: false, stars: 0 },
    { id: 'gw3', type: 'photo', title: 'Trash in a Green Space', instruction: 'Find trash or waste in a park, path, or green area. Take a photo.', sdgType: 'SDG 15', targetObject: 'trash in green space', lesson: 'Waste in nature hurts wildlife and ecosystems. Seeing it builds care.', completed: false, stars: 0 },
    { id: 'gw4', type: 'photo', title: 'Single-Use Left Behind', instruction: 'Notice single-use items discarded where they shouldn’t be. Photograph them.', sdgType: 'SDG 15', targetObject: 'discarded single-use items', lesson: 'Single-use waste often ends up in nature. Awareness can reduce it.', completed: false, stars: 0 },
    { id: 'gw5', type: 'photo', title: 'Something Harming the Land', instruction: 'Find something in your surroundings that clearly harms the environment or land. Take a photo.', sdgType: 'SDG 15', targetObject: 'something harming the land', lesson: 'Awareness of what harms our planet is the first step to protecting it.', completed: false, stars: 0 },
    { id: 'gw6', type: 'photo', title: 'Overflowing or Open Bin', instruction: 'If you see an overflowing bin or waste not properly contained outdoors, take a photo.', sdgType: 'SDG 15', targetObject: 'overflowing or open bin', lesson: 'Improper waste affects soil, water, and wildlife. Noticing it helps.', completed: false, stars: 0 },
    { id: 'gw7', type: 'photo', title: 'Rubbish on the Ground', instruction: 'Notice rubbish or waste left on the ground, pavement, or path. Photograph it.', sdgType: 'SDG 15', targetObject: 'rubbish on the ground', lesson: 'Litter on the ground can reach rivers and soil. Awareness leads to change.', completed: false, stars: 0 },
    { id: 'gw8', type: 'photo', title: 'Damaged or Dying Plants', instruction: 'Find plants or trees that look damaged, dying, or stressed. Take a photo.', sdgType: 'SDG 15', targetObject: 'damaged or dying plants', lesson: 'Healthy land supports life. Damaged greenery reminds us to care for nature.', completed: false, stars: 0 },
    { id: 'gw9', type: 'photo', title: 'Plastic or Packaging Outside', instruction: 'Find plastic or packaging left outside where it doesn’t belong. Photograph it.', sdgType: 'SDG 15', targetObject: 'plastic or packaging outside', lesson: 'Plastic in nature lasts for years. Noticing it builds awareness.', completed: false, stars: 0 },
    { id: 'gw10', type: 'photo', title: 'Burned or Scorched Ground', instruction: 'If you see burned, scorched, or damaged ground, take a photo.', sdgType: 'SDG 15', targetObject: 'burned or scorched ground', lesson: 'Land damage affects ecosystems. Awareness can drive protection.', completed: false, stars: 0 },
    { id: 'gw11', type: 'photo', title: 'Waste Near Water', instruction: 'Notice waste or rubbish near a stream, pond, or water source. Take a photo.', sdgType: 'SDG 15', targetObject: 'waste near water', lesson: 'Waste near water can pollute it and harm life. Seeing it matters.', completed: false, stars: 0 },
    { id: 'gw12', type: 'photo', title: 'Discarded Containers', instruction: 'Find bottles, cans, or containers left where they shouldn’t be. Photograph them.', sdgType: 'SDG 15', targetObject: 'discarded containers', lesson: 'Containers in nature can harm animals and soil. Awareness helps.', completed: false, stars: 0 },
    { id: 'gw13', type: 'photo', title: 'Pile of Uncollected Waste', instruction: 'If you see a pile of uncollected waste or dumping, take a photo.', sdgType: 'SDG 15', targetObject: 'pile of uncollected waste', lesson: 'Uncollected waste harms land and health. Noticing it is the first step.', completed: false, stars: 0 },
    { id: 'gw14', type: 'photo', title: 'Sign of Land Neglect', instruction: 'Find any sign of land or nature being neglected or mistreated. Take a photo.', sdgType: 'SDG 15', targetObject: 'sign of land neglect', lesson: 'Neglected land loses its ability to support life. Awareness can change that.', completed: false, stars: 0 },
];

// ─── AQUA BAY: 15 tiles (water / SDG 13 themed) ─────────────────────────────────────
const AQUA_BAY_MISSIONS: Mission[] = [
    { id: 'ab0', type: 'photo', title: 'Water Leak', instruction: 'If you see a leak — dripping tap, pipe, or water running where it shouldn\'t — take a photo.', sdgType: 'SDG 13', targetObject: 'water leak or wastage', lesson: 'Leaks waste water and energy. Noticing them helps us value and protect water.', completed: false, stars: 0 },
    { id: 'ab1', type: 'photo', title: 'Water Wastage', instruction: 'Notice water being wasted — overflowing, left running, or spilled. Photograph it.', sdgType: 'SDG 13', targetObject: 'water wastage', lesson: 'Water is precious. Being aware of wastage is the first step to using it wisely.', completed: false, stars: 0 },
    { id: 'ab2', type: 'photo', title: 'Dirty or Polluted Water', instruction: 'If you see dirty, polluted, or contaminated water (puddle, drain, canal), take a photo.', sdgType: 'SDG 13', targetObject: 'polluted or dirty water', lesson: 'Polluted water harms health and nature. Awareness can drive change.', completed: false, stars: 0 },
    { id: 'ab3', type: 'photo', title: 'Tap Left Running', instruction: 'Find a tap or faucet left running when not in use. Take a photo.', sdgType: 'SDG 13', targetObject: 'tap or faucet left running', lesson: 'Running taps waste clean water. Small habits add up.', completed: false, stars: 0 },
    { id: 'ab4', type: 'photo', title: 'Standing Water', instruction: 'Notice standing or stagnant water that could be a breeding ground or waste. Photograph it.', sdgType: 'SDG 13', targetObject: 'standing or stagnant water', lesson: 'Standing water can spread disease and waste resources. Awareness matters.', completed: false, stars: 0 },
    { id: 'ab5', type: 'photo', title: 'Overflowing Drain', instruction: 'Find an overflowing drain, gutter, or blocked water flow. Take a photo.', sdgType: 'SDG 13', targetObject: 'overflowing or blocked drain', lesson: 'Blocked drainage affects water quality and flooding. Seeing it is the first step.', completed: false, stars: 0 },
    { id: 'ab6', type: 'photo', title: 'Water Bottle Waste', instruction: 'Notice single-use water bottles or plastic left where they don\'t belong. Photograph it.', sdgType: 'SDG 13', targetObject: 'discarded water bottles or plastic', lesson: 'Plastic in water bodies harms life. Awareness can reduce waste.', completed: false, stars: 0 },
    { id: 'ab7', type: 'photo', title: 'Hose or Sprinkler Waste', instruction: 'If you see a hose or sprinkler running unnecessarily or wasting water, take a photo.', sdgType: 'SDG 13', targetObject: 'hose or sprinkler wasting water', lesson: 'Outdoor water use adds up. Noticing waste builds better habits.', completed: false, stars: 0 },
    { id: 'ab8', type: 'photo', title: 'Condensation or Drip', instruction: 'Find condensation, dripping AC, or unintended water drip. Take a photo.', sdgType: 'SDG 13', targetObject: 'condensation or unintended drip', lesson: 'Small drips waste water and energy. Awareness helps.', completed: false, stars: 0 },
    { id: 'ab9', type: 'photo', title: 'Water Near Waste', instruction: 'Notice waste or litter near a water source — stream, pond, or tap. Photograph it.', sdgType: 'SDG 13', targetObject: 'waste or litter near water', lesson: 'Waste near water can pollute it. Seeing it matters.', completed: false, stars: 0 },
    { id: 'ab10', type: 'photo', title: 'Empty Bottles or Cups', instruction: 'Find discarded bottles, cups, or containers that held drinks. Take a photo.', sdgType: 'SDG 13', targetObject: 'discarded drink containers', lesson: 'Containers often end up in waterways. Awareness can reduce it.', completed: false, stars: 0 },
    { id: 'ab11', type: 'photo', title: 'Puddle or Runoff', instruction: 'Notice a puddle, runoff, or water pooling where it might indicate waste or leak. Photograph it.', sdgType: 'SDG 13', targetObject: 'puddle, runoff, or pooling water', lesson: 'Runoff can carry pollution. Noticing it builds awareness.', completed: false, stars: 0 },
    { id: 'ab12', type: 'photo', title: 'Overflowing Sink or Basin', instruction: 'If you see a sink or basin overflowing or left full. Take a photo.', sdgType: 'SDG 13', targetObject: 'overflowing sink or basin', lesson: 'Overflow wastes water. Small actions add up.', completed: false, stars: 0 },
    { id: 'ab13', type: 'photo', title: 'Water Damage or Stain', instruction: 'Find signs of water damage, staining, or mould from moisture. Photograph it.', sdgType: 'SDG 13', targetObject: 'water damage or moisture stain', lesson: 'Water damage often indicates leaks or waste. Awareness helps.', completed: false, stars: 0 },
    { id: 'ab14', type: 'photo', title: 'Unused Running Water', instruction: 'Notice any place where water is running with no one using it. Take a photo.', sdgType: 'SDG 13', targetObject: 'water running with no one using it', lesson: 'Running water without use wastes a precious resource. Seeing it builds care.', completed: false, stars: 0 },
];

// ─── OTHER TERRITORIES: 3 missions each (Solar Peak, Urban Core, Wild Haven) ─
const FALLBACK_MISSIONS: Mission[] = [
    // Territory 2 — Solar Peak (SDG 13: energy waste)
    {
        id: 'm6', type: 'photo', title: 'Lights On, Nobody Home',
        instruction: 'Find a light or screen left on in an empty room or space. Take a photo.',
        sdgType: 'SDG 13', targetObject: 'light or screen on in empty space',
        lesson: 'Lights and devices left on waste energy. Noticing it builds better habits.',
        completed: false, stars: 0,
    },
    {
        id: 'm7', type: 'photo', title: 'Plugged In, Not Used',
        instruction: 'Find something plugged in but not being used. Photograph it.',
        sdgType: 'SDG 13', targetObject: 'plugged but unused device',
        lesson: 'Standby power adds up. Awareness helps us switch off when we don’t need it.',
        completed: false, stars: 0,
    },
    {
        id: 'm8', type: 'photo', title: 'Obvious Energy Waste',
        instruction: 'Notice something that’s clearly wasting energy — AC with open door, etc. Take a photo.',
        sdgType: 'SDG 13', targetObject: 'obvious energy waste',
        lesson: 'Small daily waste adds up. Seeing it reminds us to do better.',
        completed: false, stars: 0,
    },

    // Territory 3 — Urban Core (SDG 11: Sustainable Cities)
    {
        id: 'm9', type: 'photo', title: 'Open Dump or Overflowing Bin',
        instruction: 'If you see an open dump, overflowing bin, or waste not properly contained, take a photo.',
        sdgType: 'SDG 11', targetObject: 'open dump or overflowing waste',
        lesson: 'Improper waste affects health and the environment. Awareness leads to better solutions.',
        completed: false, stars: 0,
    },
    {
        id: 'm10', type: 'photo', title: 'Waste in the Street',
        instruction: 'Notice rubbish or waste left on the street, pavement, or public space. Photograph it.',
        sdgType: 'SDG 11', targetObject: 'waste in street or public space',
        lesson: 'Street waste harms cities and nature. Noticing it is the first step to change.',
        completed: false, stars: 0,
    },
    {
        id: 'm11', type: 'photo', title: 'Broken or Misused Infrastructure',
        instruction: 'Find broken bins, damaged recycling points, or infrastructure that’s not working as it should. Take a photo.',
        sdgType: 'SDG 11', targetObject: 'broken or misused waste infrastructure',
        lesson: 'When bins and recycling don’t work, waste ends up in the wrong place. Awareness helps.',
        completed: false, stars: 0,
    },

    // Territory 4 — Wild Haven (SDG 15: Life on Land)
    {
        id: 'm12', type: 'photo', title: 'Trash Where It Doesn’t Belong',
        instruction: 'Find trash or waste in a place it shouldn’t be — park, path, or green area. Take a photo.',
        sdgType: 'SDG 15', targetObject: 'trash in wrong place',
        lesson: 'Waste in nature hurts wildlife and ecosystems. Seeing it builds care.',
        completed: false, stars: 0,
    },
    {
        id: 'm13', type: 'photo', title: 'Single-Use Left Behind',
        instruction: 'Notice single-use items discarded where they shouldn’t be. Photograph them.',
        sdgType: 'SDG 15', targetObject: 'discarded single-use items',
        lesson: 'Single-use waste often ends up in nature. Awareness can reduce it.',
        completed: false, stars: 0,
    },
    {
        id: 'm14', type: 'photo', title: 'Something That Harms the Environment',
        instruction: 'Find something in your surroundings that clearly harms the environment. Take a photo.',
        sdgType: 'SDG 15', targetObject: 'something harming the environment',
        lesson: 'Awareness of what harms our planet is the first step to protecting it.',
        completed: false, stars: 0,
    },
];

// ─── GAME STATE (per user) ──────────────────────────────────────────

/** Load or create a game for the current user */
export async function loadOrCreateGame(uid: string): Promise<GameState> {
    const ref = doc(db, 'games', uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
        const data = snap.data() as GameState;
        // Migrate old saves
        if (data.xp === undefined) { data.xp = 0; data.level = 1; }
        if (data.diamonds === undefined) { data.diamonds = 0; data.inventory = {}; }
        const cloneMission = (existing: Mission[]) => {
            const byId = new Map(existing.map(m => [m.id, m]));
            return (m: Mission) => {
                const ex = byId.get(m.id);
                return { ...JSON.parse(JSON.stringify(m)), completed: ex?.completed ?? false, stars: ex?.stars ?? 0 };
            };
        };
        let migrated = false;
        const gw = data.territories?.[0];
        if (gw && gw.missions && gw.missions.length < 15) {
            data.territories = [...(data.territories || [])];
            data.territories[0] = { ...gw, missions: GREENWOOD_MISSIONS.map(cloneMission(gw.missions as Mission[])) };
            migrated = true;
        }
        const ab = data.territories?.[1];
        if (ab && ab.missions && ab.missions.length < 15) {
            if (!data.territories) data.territories = [];
            data.territories = [...data.territories];
            data.territories[1] = { ...ab, missions: AQUA_BAY_MISSIONS.map(cloneMission(ab.missions as Mission[])) };
            migrated = true;
        }
        if (migrated) await setDoc(ref, data);
        return data;
    }

    // No game yet — create instantly with pre-built missions
    const game = createNewGame();
    await setDoc(ref, game);
    return game;
}

/** Create a brand new game with pre-built missions (instant, no AI) */
export function createNewGame(): GameState {
    const clone = (m: Mission) => ({ ...JSON.parse(JSON.stringify(m)), completed: false, stars: 0 });

    // Greenwood (territory 0): 15 tiles
    const greenwoodMissions: Mission[] = GREENWOOD_MISSIONS.map(clone);
    // Aqua Bay (territory 1): 15 tiles
    const aquaBayMissions: Mission[] = AQUA_BAY_MISSIONS.map(clone);
    // Other territories (2,3,4): 3 missions each from FALLBACK_MISSIONS
    const otherMissions: Mission[] = JSON.parse(JSON.stringify(FALLBACK_MISSIONS)).map((m: Mission) => ({
        ...m,
        completed: false,
        stars: 0,
    }));

    const territories: Territory[] = TERRITORY_DEFS.map((def, i) => {
        if (i === 0) {
            return { id: 'territory_0', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: greenwoodMissions, status: 'unclaimed' as const };
        }
        if (i === 1) {
            return { id: 'territory_1', name: def.name, sdgType: def.sdgType, emoji: def.emoji, missions: aquaBayMissions, status: 'unclaimed' as const };
        }
        const start = (i - 2) * 3;
        return {
            id: `territory_${i}`,
            name: def.name,
            sdgType: def.sdgType,
            emoji: def.emoji,
            missions: otherMissions.slice(start, start + 3).map(clone),
            status: 'unclaimed' as const,
        };
    });

    return {
        territories,
        totalScore: 0,
        territoriesClaimed: 0,
        startedAt: Date.now(),
        lastPlayedAt: Date.now(),
        xp: 0,
        level: 1,
        diamonds: 0,
        inventory: {},
    };
}

/** Complete a mission and save to Firebase */
export async function completeMission(
    uid: string,
    game: GameState,
    territoryIndex: number,
    missionIndex: number,
    stars: number,
    boosterActive: boolean = false,
): Promise<GameState> {
    const territory = game.territories[territoryIndex];
    const mission = territory.missions[missionIndex];

    mission.completed = true;
    mission.stars = stars;

    // Check if all missions in this territory are done
    const allDone = territory.missions.every(m => m.completed);
    if (allDone) {
        territory.status = 'claimed';
        game.territoriesClaimed += 1;
    } else {
        territory.status = 'in_progress';
    }

    // Update score + XP
    const basePoints = stars * 100;
    game.totalScore += boosterActive ? basePoints * 2 : basePoints;
    const xpEarned = stars * XP_PER_STAR + (allDone ? XP_TERRITORY_BONUS : 0);
    game.xp = (game.xp || 0) + xpEarned;
    const prevLevel = game.level || 1;
    game.level = getLevelFromXP(game.xp);

    // Award diamonds
    let diamondsEarned = stars * DIAMONDS_PER_STAR;
    if (game.level > prevLevel) diamondsEarned += DIAMONDS_LEVEL_BONUS; // level-up bonus
    game.diamonds = (game.diamonds || 0) + diamondsEarned;
    if (!game.inventory) game.inventory = {};

    game.lastPlayedAt = Date.now();

    // Save to Firebase
    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);

    // Update leaderboard entry
    await updateLeaderboard(uid, game);

    return { ...game };
}

/** Reset game — start fresh */
export async function resetGame(uid: string): Promise<GameState> {
    const game = createNewGame();
    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);

    // Also reset the user's persistent total points (if user doc exists)
    try {
        const userRef = doc(db, 'users', `user_${uid}`);
        await updateDoc(userRef, { totalPoints: 0 });
    } catch {
        // User profile doc may not exist yet; reset still succeeds
    }

    // Sync leaderboard with the reset state
    await updateLeaderboard(uid, game);

    return game;
}

/** Buy an item from the shop */
export async function buyShopItem(uid: string, game: GameState, itemId: string): Promise<GameState> {
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) throw new Error('Item not found');
    if ((game.diamonds || 0) < item.price) throw new Error('Not enough diamonds');

    game.diamonds -= item.price;
    if (!game.inventory) game.inventory = {};
    game.inventory[itemId] = (game.inventory[itemId] || 0) + 1;
    game.lastPlayedAt = Date.now();

    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);
    return { ...game };
}

/** Use an inventory item (decrements count) */
export async function useInventoryItem(uid: string, game: GameState, itemId: string): Promise<GameState> {
    if (!game.inventory?.[itemId] || game.inventory[itemId] <= 0) {
        throw new Error('Item not in inventory');
    }
    game.inventory[itemId] -= 1;
    game.lastPlayedAt = Date.now();

    const ref = doc(db, 'games', uid);
    await setDoc(ref, game);
    return { ...game };
}

// ─── LEADERBOARD ────────────────────────────────────────────────────

/** Update user's leaderboard entry */
async function updateLeaderboard(uid: string, game: GameState) {
    try {
        const userRef = doc(db, 'users', `user_${uid}`);
        const userSnap = await getDoc(userRef);
        const displayName = userSnap.exists() ? (userSnap.data().displayName || 'Player') : 'Player';

        await setDoc(doc(db, 'leaderboard', uid), {
            uid,
            displayName,
            territoryPoints: game.totalScore,
            territoriesClaimed: game.territoriesClaimed,
        }, { merge: true });
    } catch (e) {
        console.error('Leaderboard update error:', e);
    }
}

/** Get leaderboard — top 20 players */
export async function getLeaderboard() {
    try {
        const q = query(
            collection(db, 'leaderboard'),
            orderBy('territoryPoints', 'desc'),
            limit(20),
        );
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch {
        return [];
    }
}

// ─── MULTIPLAYER ROOMS (each player has their own colour) ─────────────────────

function generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
}

/** Create a room; host is player 0 and gets the first player colour. */
export async function createRoom(hostUid: string, displayName: string): Promise<string> {
    const code = generateRoomCode();
    const hostColor = PLAYER_COLORS[0];
    const room: GameRoom = {
        code,
        hostId: hostUid,
        status: 'waiting',
        players: [{ uid: hostUid, displayName, color: hostColor }],
    };
    const ref = doc(db, 'rooms', code);
    await setDoc(ref, room);
    return code;
}

/** Join a room; new player gets the next available player colour. */
export async function joinRoom(code: string, uid: string, displayName: string): Promise<void> {
    const ref = doc(db, 'rooms', code.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Room not found');
    const room = snap.data() as GameRoom;
    if (room.players.length >= 4) throw new Error('Room is full');
    if (room.players.some(p => p.uid === uid)) return; // already in room
    const color = PLAYER_COLORS[room.players.length];
    room.players = [...room.players, { uid, displayName, color }];
    await setDoc(ref, room);
}

/** Subscribe to room updates (e.g. when another player joins). */
export function subscribeToRoom(code: string, onUpdate: (room: GameRoom) => void): () => void {
    const ref = doc(db, 'rooms', code.toUpperCase());
    return onSnapshot(ref, (snap) => {
        if (!snap.exists()) return;
        onUpdate(snap.data() as GameRoom);
    });
}

/** Start the game (host only); creates per-user games and sets room status to playing. */
export async function startGame(roomCode: string): Promise<void> {
    const ref = doc(db, 'rooms', roomCode.toUpperCase());
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Room not found');
    const room = snap.data() as GameRoom;
    if (room.status !== 'waiting') throw new Error('Game already started');
    await updateDoc(ref, { status: 'playing' });
    for (const player of room.players) {
        const game = createNewGame();
        await setDoc(doc(db, 'games', player.uid), game);
    }
}
