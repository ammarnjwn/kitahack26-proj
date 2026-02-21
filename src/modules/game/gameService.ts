/**
 * Game Service — Single Player, Firebase persistence + leaderboard
 * Uses pre-built missions for instant loading (no AI wait).
 */
import {
    doc, setDoc, getDoc, updateDoc,
    collection, query, orderBy, limit, getDocs,
} from 'firebase/firestore';
import { db } from '../../config/firebase/config';
import {
    GameState, Territory, Mission, TERRITORY_DEFS,
    XP_PER_STAR, XP_TERRITORY_BONUS, getLevelFromXP,
    DIAMONDS_PER_STAR, DIAMONDS_LEVEL_BONUS, SHOP_ITEMS,
} from './types';

// ─── PRE-BUILT MISSIONS (instant, no AI calls) ─────────────────────
const FALLBACK_MISSIONS: Mission[] = [
    // Territory 0 — Greenwood (SDG 15)
    {
        id: 'm0', type: 'photo', title: 'Tree Spotter',
        instruction: 'Find a tree near you and take a photo of it.',
        sdgType: 'SDG 15', targetObject: 'tree',
        lesson: 'Trees absorb CO₂ and provide habitats for wildlife. Urban trees can reduce temperatures by up to 8°C.',
        completed: false, stars: 0,
    },
    {
        id: 'm1', type: 'quiz', title: 'Forest Facts',
        instruction: 'Test your knowledge about forests and biodiversity.',
        sdgType: 'SDG 15', targetObject: 'forest',
        lesson: 'Forests cover 31% of the Earth\'s land area and harbour most of the world\'s terrestrial biodiversity.',
        question: 'What percentage of Earth\'s land area is covered by forests?',
        options: ['10%', '21%', '31%', '50%'],
        correctAnswer: 2,
        completed: false, stars: 0,
    },
    {
        id: 'm2', type: 'photo', title: 'Wild Flower Hunt',
        instruction: 'Find a wild plant or flower growing naturally and photograph it.',
        sdgType: 'SDG 15', targetObject: 'wild plant or flower',
        lesson: 'Wild plants play a crucial role in ecosystems — they support pollinators and prevent soil erosion.',
        completed: false, stars: 0,
    },

    // Territory 1 — Aqua Bay (SDG 13)
    {
        id: 'm3', type: 'photo', title: 'Cloud Watch',
        instruction: 'Look up at the sky and photograph the clouds.',
        sdgType: 'SDG 13', targetObject: 'clouds in sky',
        lesson: 'Clouds affect climate by reflecting sunlight and trapping heat. Cloud patterns are changing due to global warming.',
        completed: false, stars: 0,
    },
    {
        id: 'm4', type: 'quiz', title: 'Climate Challenge',
        instruction: 'How well do you understand climate change?',
        sdgType: 'SDG 13', targetObject: 'climate',
        lesson: 'The Paris Agreement aims to limit global warming to 1.5°C above pre-industrial levels.',
        question: 'What does the Paris Agreement aim to limit global warming to?',
        options: ['0.5°C', '1.5°C', '3°C', '5°C'],
        correctAnswer: 1,
        completed: false, stars: 0,
    },
    {
        id: 'm5', type: 'photo', title: 'Water Source Finder',
        instruction: 'Find any water source (tap, river, fountain, bottle) and photograph it.',
        sdgType: 'SDG 13', targetObject: 'water source',
        lesson: 'Climate change disrupts water cycles, leading to droughts and floods that affect billions of people.',
        completed: false, stars: 0,
    },

    // Territory 2 — Solar Peak (SDG 13)
    {
        id: 'm6', type: 'photo', title: 'Vampire Power Hunt',
        instruction: 'Find a device plugged in but not being used and photograph it.',
        sdgType: 'SDG 13', targetObject: 'electrical socket with plugged device',
        lesson: 'Devices left plugged in consume standby power, contributing to unnecessary energy use and carbon emissions.',
        completed: false, stars: 0,
    },
    {
        id: 'm7', type: 'quiz', title: 'Energy Awareness',
        instruction: 'Test your knowledge about clean energy.',
        sdgType: 'SDG 13', targetObject: 'energy',
        lesson: 'Renewable energy sources like solar and wind now account for over 30% of global electricity generation.',
        question: 'Which of these is a renewable energy source?',
        options: ['Coal', 'Natural Gas', 'Solar', 'Diesel'],
        correctAnswer: 2,
        completed: false, stars: 0,
    },
    {
        id: 'm8', type: 'photo', title: 'Light Switch Check',
        instruction: 'Find a light that is on in an empty room and photograph it.',
        sdgType: 'SDG 13', targetObject: 'electric light',
        lesson: 'Switching off unused lights can save up to 10% of a household\'s energy bill.',
        completed: false, stars: 0,
    },

    // Territory 3 — Urban Core (SDG 11)
    {
        id: 'm9', type: 'photo', title: 'Recycling Bin Finder',
        instruction: 'Find a recycling bin or waste sorting station near you.',
        sdgType: 'SDG 11', targetObject: 'recycling bin',
        lesson: 'Proper waste sorting can reduce landfill waste by up to 50% and conserve valuable resources.',
        completed: false, stars: 0,
    },
    {
        id: 'm10', type: 'quiz', title: 'Urban Life Quiz',
        instruction: 'How sustainable is urban living?',
        sdgType: 'SDG 11', targetObject: 'urban',
        lesson: 'By 2050, 68% of the world\'s population will live in urban areas, making sustainable cities essential.',
        question: 'What percentage of the world population is expected to live in cities by 2050?',
        options: ['35%', '50%', '68%', '90%'],
        correctAnswer: 2,
        completed: false, stars: 0,
    },
    {
        id: 'm11', type: 'photo', title: 'Public Transport Spotter',
        instruction: 'Find any form of public transport (bus, train, stop sign) and photograph it.',
        sdgType: 'SDG 11', targetObject: 'public transport',
        lesson: 'Public transport produces 45% less carbon per mile than private vehicles.',
        completed: false, stars: 0,
    },

    // Territory 4 — Wild Haven (SDG 15)
    {
        id: 'm12', type: 'photo', title: 'Bug Explorer',
        instruction: 'Find an insect or small creature and carefully photograph it.',
        sdgType: 'SDG 15', targetObject: 'insect or small animal',
        lesson: 'Insects pollinate 75% of the world\'s crops. Declining insect populations threaten global food security.',
        completed: false, stars: 0,
    },
    {
        id: 'm13', type: 'quiz', title: 'Biodiversity Brain',
        instruction: 'What do you know about biodiversity?',
        sdgType: 'SDG 15', targetObject: 'biodiversity',
        lesson: 'The Earth is losing species at 1,000 times the natural rate due to human activities.',
        question: 'How much faster are species going extinct compared to the natural rate?',
        options: ['10 times', '100 times', '1,000 times', '10,000 times'],
        correctAnswer: 2,
        completed: false, stars: 0,
    },
    {
        id: 'm14', type: 'photo', title: 'Soil Investigator',
        instruction: 'Find a patch of exposed soil or earth and photograph it.',
        sdgType: 'SDG 15', targetObject: 'soil or earth',
        lesson: 'Healthy soil stores more carbon than all forests combined and is essential for food production.',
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
        return data;
    }

    // No game yet — create instantly with pre-built missions
    const game = createNewGame();
    await setDoc(ref, game);
    return game;
}

/** Create a brand new game with pre-built missions (instant, no AI) */
export function createNewGame(): GameState {
    // Deep clone the fallback missions to ensure no reference leakage
    const missions: Mission[] = JSON.parse(JSON.stringify(FALLBACK_MISSIONS)).map((m: Mission) => ({
        ...m,
        completed: false,
        stars: 0,
    }));

    // Distribute 3 missions per territory
    const territories: Territory[] = TERRITORY_DEFS.map((def, i) => ({
        id: `territory_${i}`,
        name: def.name,
        sdgType: def.sdgType,
        emoji: def.emoji,
        missions: missions.slice(i * 3, i * 3 + 3).map((m: Mission) => ({
            ...m,
            completed: false,
            stars: 0,
        })),
        status: 'unclaimed',
    }));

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

    // Check if all 3 missions in territory are done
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

    // Also reset the user's persistent total points
    const userRef = doc(db, 'users', `user_${uid}`);
    await updateDoc(userRef, { totalPoints: 0 });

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
