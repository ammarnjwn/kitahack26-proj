// src/shared/services/ai.ts
// ✅ Direct Gemini connection - Works with Expo Go!
import { GoogleGenerativeAI } from '@google/generative-ai';

// Available Gemini models
export const GEMINI_MODELS = {
  FLASH: 'gemini-1.5-flash-latest',    // ⚡ Fastest, cheapest, best for hackathons
  FLASH_8B: 'gemini-1.5-flash-8b',     // 🔥 Even faster, smaller model
  PRO: 'gemini-1.5-pro-latest',        // 🎯 Most capable, slower, more expensive
  PRO_EXP: 'gemini-2.0-flash-exp',     // 🚀 Experimental, latest features
  FLASH_3: 'gemini-3-flash-preview',       // 🌟 Gemini 3 Preview
} as const;

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.EXPO_PUBLIC_GEMINI_API_KEY || '');

// Default model - Change this to switch models globally
const DEFAULT_MODEL = GEMINI_MODELS.FLASH_3;

/**
 * Get Gemini model instance
 */
const getModel = (modelName: string = DEFAULT_MODEL) => {
  return genAI.getGenerativeModel({ model: modelName });
};

/**
 * Generate text using Gemini
 * @param prompt - Text prompt to generate from
 * @param modelName - Optional model to use (default: gemini-1.5-flash)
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
    console.error('AI generateText error:', error);
    throw error;
  }
};

/**
 * Analyze image using Gemini Vision
 * @param imageBase64 - Base64 encoded image
 * @param prompt - Optional custom prompt
 * @param modelName - Optional model to use (default: gemini-1.5-flash)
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
    console.error('AI analyzeImage error:', error);
    throw error;
  }
};

/**
 * Generate mission/task based on context
 * @param userContext - Context for mission generation
 * @param difficulty - Optional difficulty level
 * @param modelName - Optional model to use (default: gemini-1.5-flash)
 */
export const generateMission = async (
  userContext: string,
  difficulty?: 'easy' | 'medium' | 'hard',
  modelName?: string
): Promise<string> => {
  const difficultyText = difficulty ? ` The difficulty should be ${difficulty}.` : '';
  const prompt = `Generate a creative and engaging mission or task for a user based on this context: ${userContext}.${difficultyText} Return only the mission description in 2-3 sentences.`;
  
  return generateText(prompt, modelName);
};

// ============================================
// TERRITORY OF CARE - MISSION GENERATOR
// ============================================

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
 * System prompt for mission generation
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
 * @param modelName - Optional model to use
 * @returns Array of 15 TileMission objects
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
    const model = getModel(modelName);
    
    // Use generateContent with system instruction
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      systemInstruction: MISSION_SYSTEM_PROMPT,
    });

    const responseText = result.response.text();
    
    // Clean up the response (remove markdown code blocks if present)
    let cleanJson = responseText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    // Parse and validate
    const missions: TileMission[] = JSON.parse(cleanJson);

    // Validate we got 15 missions
    if (!Array.isArray(missions) || missions.length !== 15) {
      throw new Error(`Expected 15 missions, got ${missions?.length || 0}`);
    }

    // Validate each mission has required fields
    missions.forEach((mission, index) => {
      if (!mission.title || !mission.instruction || !mission.sdg_type || !mission.target_object || !mission.lesson) {
        throw new Error(`Mission ${index} is missing required fields`);
      }
      if (!['SDG 11', 'SDG 13', 'SDG 15'].includes(mission.sdg_type)) {
        throw new Error(`Mission ${index} has invalid sdg_type: ${mission.sdg_type}`);
      }
    });

    console.log('✅ Generated 15 missions successfully!');
    console.log(JSON.stringify(missions, null, 2));

    return missions;
  } catch (error) {
    console.error('❌ AI generateTileMissions error:', error);
    throw error;
  }
};

/**
 * Territory-themed photo mission (one random prompt for a given territory)
 */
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
 * Generate ONE random photo mission for a territory. Themes are specific to the territory
 * (e.g. Greenwood = open burning in woods, forest waste; Aqua Bay = water; etc.).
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
    console.error('generatePhotoMissionForTerritory error:', error);
    throw error;
  }
};

/**
 * Test function - Generate and log missions
 */
export const testGenerateMissions = async (): Promise<void> => {
  console.log('🎮 Starting mission generation for Territory of Care...');
  console.log('⏳ Please wait...\n');
  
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

    // Also log the raw JSON for Firebase
    console.log('\n📋 RAW JSON FOR FIREBASE:');
    console.log(JSON.stringify(missions, null, 2));
    
  } catch (error) {
    console.error('Failed to generate missions:', error);
  }
};
