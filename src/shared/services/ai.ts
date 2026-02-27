// src/shared/services/ai.ts
// ✅ Firebase AI Logic (Vertex AI backend) — No API key, uses Firebase Auth
import { getAI, getGenerativeModel, getImagenModel, VertexAIBackend } from 'firebase/ai';
import app from '../../config/firebase/config';

// Available Gemini models via Vertex AI
export const GEMINI_MODELS = {
  FLASH: 'gemini-2.0-flash',         // ⚡ Current stable, fast
  PRO: 'gemini-2.0-flash-001',     // 🎯 Pinned stable version
  FLASH_LITE: 'gemini-2.0-flash-lite', // 🔥 Lightweight, cheapest
} as const;

// Initialize Firebase AI Logic with Vertex AI backend (IAM auth, no API key)
const ai = getAI(app, { backend: new VertexAIBackend() });

// Default model
const DEFAULT_MODEL = GEMINI_MODELS.FLASH;

/**
 * Get Gemini model instance via Firebase AI Logic (Vertex AI)
 */
const getModel = (modelName: string = DEFAULT_MODEL) => {
  return getGenerativeModel(ai, { model: modelName });
};

// ─────────────────────────────────────────────
// IMAGEN — Avatar Image Generation
// ─────────────────────────────────────────────

const imagenModel = getImagenModel(ai, { model: 'imagen-3.0-generate-002' });

/**
 * Generate a player avatar image from a text prompt.
 * Returns a base64 data URI (image/png).
 */
export const generateAvatarImage = async (prompt: string): Promise<string> => {
  const safePrompt = `A game avatar character: ${prompt}. Style: colorful cartoon/chibi, simple background, friendly, suitable for a board game player icon.`;
  try {
    const response = await imagenModel.generateImages(safePrompt);
    if (!response.images || response.images.length === 0) {
      throw new Error('No image generated. Try a different description.');
    }
    const img = response.images[0];
    const mimeType = (img as any).mimeType || 'image/png';
    const b64 = (img as any).bytesBase64Encoded || (img as any).image?.bytesBase64Encoded;
    if (!b64) throw new Error('Image data missing from response');
    return `data:${mimeType};base64,${b64}`;
  } catch (error: any) {
    console.error('❌ generateAvatarImage error:', error);
    throw new Error(error.message || 'Failed to generate avatar image');
  }
};

// ─────────────────────────────────────────────
// CORE UTILITIES
// ─────────────────────────────────────────────

/**
 * Generate text using Gemini via Vertex AI
 */
export const generateText = async (
  prompt: string,
  modelName?: string
): Promise<string> => {
  try {
    const model = getModel(modelName);
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error('❌ generateText error:', error);
    throw error;
  }
};

/**
 * Analyze image using Gemini Vision via Vertex AI
 * @param imageBase64 - Base64 encoded image (no data URI prefix)
 * @param prompt - Analysis prompt
 */
export const analyzeImage = async (
  imageBase64: string,
  prompt: string = 'Describe this image in detail',
  modelName?: string
): Promise<string> => {
  try {
    const model = getModel(modelName);
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: 'image/jpeg',
        },
      },
    ]);
    return result.response.text();
  } catch (error) {
    console.error('❌ analyzeImage error:', error);
    throw error;
  }
};

// ─────────────────────────────────────────────
// SNAP & VERIFY — Photo Mission Verification
// ─────────────────────────────────────────────

/**
 * Bounding box: [ymin, xmin, ymax, xmax] normalized 0–1 (fraction of image size)
 */
export type VerifyBbox = [number, number, number, number];

/**
 * Result schema for mission photo verification
 */
export interface VerifyMissionResult {
  passed: boolean;
  confidence: number; // 0–100
  reason: string;
  /** When passed, approximate region where criteria was detected (optional) */
  bbox?: VerifyBbox | null;
}

/**
 * Verify a user-submitted photo against a mission target using Vertex AI.
 * Strict visual-only evaluation. Confidence < 80 auto-fails.
 *
 * @param imageBase64 - Raw base64 image (no data URI prefix)
 * @param missionTarget - The concrete object/scene the photo must show
 */
export const verifyMissionPhoto = async (
  imageBase64: string,
  missionTarget: string
): Promise<VerifyMissionResult> => {
  // ❌ Never allow verification without real image data
  if (!imageBase64 || imageBase64.trim().length === 0) {
    throw new Error('No image captured. Please take a photo before verifying.');
  }
  if (!missionTarget || missionTarget.trim().length === 0) {
    throw new Error('Mission target is missing.');
  }

  const prompt = `You are a strict photo verification AI for a gamified sustainability education app.

Mission target: "${missionTarget}"

Your job: Decide if the photo CLEARLY shows the mission target based ONLY on visual evidence.

Rules:
- Be strict and fair. Do NOT make assumptions or use external knowledge.
- If the image is unclear, blurry, or off-topic → FAIL.
- If visual confidence is below 80% → FAIL.
- confidence should reflect how clearly the target appears (0–100).
- If passed, include "bbox" as [ymin, xmin, ymax, xmax] normalized 0–1 (fraction of image height/width) where the target was detected. Use null if not applicable.

Return ONLY a valid JSON object. No markdown, no extra text:
{"passed": <boolean>, "confidence": <number 0-100>, "reason": "<one sentence>", "bbox": <[ymin,xmin,ymax,xmax] or null>}`;

  try {
    const model = getModel(GEMINI_MODELS.FLASH);
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: 'image/jpeg',
        },
      },
    ]);

    const responseText = result.response.text();
    const cleanJson = responseText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    const parsed = JSON.parse(cleanJson) as VerifyMissionResult;

    // Enforce 80% confidence threshold
    if (parsed.confidence < 80) {
      parsed.passed = false;
    }

    console.log(`✅ verifyMissionPhoto: passed=${parsed.passed}, confidence=${parsed.confidence}%`);

    const bbox = parsed.bbox;
    const validBbox: VerifyBbox | undefined =
      Array.isArray(bbox) && bbox.length >= 4
        ? [
            Math.max(0, Math.min(1, Number(bbox[0]))),
            Math.max(0, Math.min(1, Number(bbox[1]))),
            Math.max(0, Math.min(1, Number(bbox[2]))),
            Math.max(0, Math.min(1, Number(bbox[3]))),
          ]
        : undefined;

    return {
      passed: Boolean(parsed.passed),
      confidence: Number(parsed.confidence),
      reason: String(parsed.reason),
      bbox: validBbox,
    };
  } catch (error) {
    console.error('❌ verifyMissionPhoto error:', error);
    throw error;
  }
};

// ─────────────────────────────────────────────
// TERRITORY OF CARE — MISSION GENERATOR
// ─────────────────────────────────────────────

/**
 * Mission type for Territory of Care game
 */
export interface TileMission {
  title: string;
  instruction: string;
  sdg_type: 'SDG 11' | 'SDG 13' | 'SDG 15';
  target_object: string;
  lesson: string;
}

/**
 * System prompt for tile mission generation
 */
const MISSION_SYSTEM_PROMPT = `You are an AI mission designer for a location-based educational game called "Territory of Care".

Your task is to generate SMALL, SAFE, OBSERVATION-BASED missions related to Sustainable Development Goals.

STRICT RULES:
- Missions MUST require the user to OBSERVE and TAKE A PHOTO.
- Missions MUST be doable inside or near the user's home.
- Missions MUST NOT require physical effort, travel, or risky actions.
- Missions MUST focus on small, often ignored details in daily environments.
- Missions MUST be awareness-focused, not action-focused.
- Missions MUST be verifiable through a photo.

SDG SCOPE (ONLY THESE):
- SDG 11: Sustainable Cities & Communities
- SDG 13: Climate Action
- SDG 15: Life on Land

MISSION OUTPUT REQUIREMENTS:
Each mission MUST include:
- title: short, creative but clear
- instruction: simple, friendly, non-judgemental, observation-only
- sdg_type: one of ["SDG 11", "SDG 13", "SDG 15"]
- target_object: a concrete physical object or visual element detectable in an image
- lesson: a short educational reflection explaining why this observation matters to the selected SDG

IMPORTANT:
- target_object MUST be a concrete visual element (e.g. "light switch", "air conditioner", "plant", "soil", "insect", "concrete surface").
- lesson MUST NOT instruct the user to take action.
- lesson MUST be neutral and awareness-based.
- Do NOT include abstract concepts as target_object.
- Do NOT repeat missions.
- Output MUST be valid JSON only.`;

/**
 * Generate 15 unique missions for Territory of Care game tiles
 */
export const generateTileMissions = async (
  modelName?: string
): Promise<TileMission[]> => {
  const userPrompt = `Generate exactly 15 unique missions for the game tiles.

Return ONLY a valid JSON array with 15 objects, each containing:
- "title": string
- "instruction": string  
- "sdg_type": string (must be exactly "SDG 11", "SDG 13", or "SDG 15")
- "target_object": string
- "lesson": string (short educational reflection, awareness-based, no action instructions)

Distribute the SDG types roughly evenly (5 missions per SDG).

Example format:
[
  {
    "title": "Vampire Power Hunt",
    "instruction": "Find a device that's plugged in but not being used. Take a photo of the socket.",
    "sdg_type": "SDG 13",
    "target_object": "electrical socket with plugged device",
    "lesson": "Devices left plugged in consume standby power, contributing to unnecessary energy use and carbon emissions."
  }
]

Return ONLY the JSON array, no other text or markdown.`;

  try {
    // System instruction set at model level (Firebase AI Logic style)
    const model = getGenerativeModel(ai, {
      model: modelName || DEFAULT_MODEL,
      systemInstruction: MISSION_SYSTEM_PROMPT,
    });

    const result = await model.generateContent(userPrompt);
    const responseText = result.response.text();

    let cleanJson = responseText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    const missions: TileMission[] = JSON.parse(cleanJson);

    if (!Array.isArray(missions) || missions.length !== 15) {
      throw new Error(`Expected 15 missions, got ${missions?.length || 0}`);
    }

    missions.forEach((mission, index) => {
      if (!mission.title || !mission.instruction || !mission.sdg_type || !mission.target_object || !mission.lesson) {
        throw new Error(`Mission ${index} is missing required fields`);
      }
      if (!['SDG 11', 'SDG 13', 'SDG 15'].includes(mission.sdg_type)) {
        throw new Error(`Mission ${index} has invalid sdg_type: ${mission.sdg_type}`);
      }
    });

    console.log('✅ Generated 15 missions successfully!');
    return missions;
  } catch (error) {
    console.error('❌ generateTileMissions error:', error);
    throw error;
  }
};

// ─────────────────────────────────────────────
// TERRITORY PHOTO MISSIONS
// ─────────────────────────────────────────────

export interface GeneratedPhotoMission {
  title: string;
  instruction: string;
  targetObject: string;
  lesson: string;
}

const TERRITORY_THEMES: Record<string, string> = {
  Greenwood: 'forests, woods, trees, open burning in the woods, land degradation, wildlife, litter in nature, green spaces, forest fires or scorched land, waste in wooded areas',
  'Aqua Bay': 'water wastage, leaks, dripping taps, polluted water, oceans and rivers, water left running, overflowing water, dirty puddles or drains',
  'Solar Peak': 'energy waste, lights left on, screens on in empty rooms, plugged but unused devices, obvious energy waste, climate-related energy use',
  'Urban Core': 'cities, street waste, overflowing bins, open dumps, broken waste infrastructure, rubbish in public spaces, sustainable cities issues',
  'Wild Haven': 'wildlife, biodiversity, nature habitats, trash in natural areas, damaged plants or land, life on land, ecosystems',
};

/**
 * Generate ONE random photo mission for a territory via Vertex AI.
 */
export const generatePhotoMissionForTerritory = async (
  territoryName: string,
  sdgType: 'SDG 11' | 'SDG 13' | 'SDG 15',
  modelName?: string
): Promise<GeneratedPhotoMission> => {
  const themeHint = TERRITORY_THEMES[territoryName] || 'sustainability and the environment';
  const prompt = `You are designing a photo mission for the territory "${territoryName}" (SDG: ${sdgType}).

Generate ONE short, concrete photo mission that fits this territory. Themes to draw from: ${themeHint}.

Rules:
- The user must OBSERVE and TAKE A PHOTO of something real (doable at home or nearby).
- Be specific and visual (e.g. "open burning or smoke in a wooded area", "litter under a tree", "dripping tap").
- No travel or dangerous actions. Awareness-only.
- Return ONLY valid JSON with these exact keys: "title", "instruction", "targetObject", "lesson".
- title: short, clear (e.g. "Burning in the Woods").
- instruction: one sentence telling them what to find and photograph.
- targetObject: the concrete thing to photograph (used for image evaluation).
- lesson: one short sentence on why this matters for the SDG/territory.

Example format:
{"title": "Waste in the Woods", "instruction": "Find litter or waste left in a green or wooded area. Take a photo.", "targetObject": "litter or waste in a wooded or green area", "lesson": "Waste in nature harms wildlife and soil. Seeing it is the first step to caring."}

Return ONLY the JSON object, no other text or markdown.`;

  try {
    const model = getModel(modelName);
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleanJson = responseText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    const parsed = JSON.parse(cleanJson);
    if (!parsed.title || !parsed.instruction || !parsed.targetObject || !parsed.lesson) {
      throw new Error('Generated mission missing required fields');
    }
    return {
      title: String(parsed.title),
      instruction: String(parsed.instruction),
      targetObject: String(parsed.targetObject),
      lesson: String(parsed.lesson),
    };
  } catch (error) {
    console.error('❌ generatePhotoMissionForTerritory error:', error);
    throw error;
  }
};

/**
 * Test function — Generate and log missions
 */
export const testGenerateMissions = async (): Promise<void> => {
  console.log('🎮 Starting mission generation for Territory of Care (Vertex AI)...');
  try {
    const missions = await generateTileMissions();
    console.log('\n========================================');
    console.log('🎯 GENERATED MISSIONS FOR 15 TILES');
    console.log('========================================\n');
    missions.forEach((mission, index) => {
      console.log(`📍 Tile ${index}:`);
      console.log(`   Title: ${mission.title}`);
      console.log(`   SDG: ${mission.sdg_type}`);
      console.log(`   Target: ${mission.target_object}`);
      console.log(`   Instruction: ${mission.instruction}`);
      console.log(`   Lesson: ${mission.lesson}`);
      console.log('');
    });
    console.log('\n📋 RAW JSON:');
    console.log(JSON.stringify(missions, null, 2));
  } catch (error) {
    console.error('Failed to generate missions:', error);
  }
};
