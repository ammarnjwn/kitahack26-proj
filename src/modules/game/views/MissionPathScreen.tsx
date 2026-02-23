/**
 * Mission Path Screen — Duolingo-style path with step connectors
 * Tiles alternate left/right, connected by right-angle step lines
 */
import React, { useState, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView, Modal,
    StyleSheet, Platform, Alert, ActivityIndicator, Dimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../../modules/auth';
import { loadOrCreateGame, completeMission, useInventoryItem } from '../gameService';
import { GameState, XP_PER_STAR, DIAMONDS_PER_STAR } from '../types';
import * as ImagePicker from 'expo-image-picker';
import { verifyMissionPhoto, generatePhotoMissionForTerritory, type GeneratedPhotoMission } from '../../../shared/services/ai';
import { COLORS, RADII } from '../../../shared/theme';
import { ScreenBackground } from '../../../shared/ScreenBackground';

const { width: SW } = Dimensions.get('window');
const MAX_CONTENT_WIDTH = 800;
const SCREEN_WIDTH = Math.min(SW, MAX_CONTENT_WIDTH);
const TILE_SIZE = 80;
const TILE_INNER = 64;
const NODE_SPACING = 160;
const SHIFT = 55;
const PAD = 24;
const CENTER = (SCREEN_WIDTH - PAD * 2) / 2;
const LINE_W = 4;

const ACTIVE_COLOR = '#FFC107';
const ACTIVE_GLOW = 'rgba(255,193,7,0.4)';
const ACTIVE_BORDER = '#FFD54F';

const SDG_THEME: Record<string, { main: string; light: string }> = {
    'SDG 11': { main: '#F59E0B', light: 'rgba(245,158,11,0.15)' },
    'SDG 13': { main: '#3B82F6', light: 'rgba(59,130,246,0.15)' },
    'SDG 15': { main: '#10B981', light: 'rgba(16,185,129,0.15)' },
};

const getPos = (i: number) => [0, 1, -1][i % 3];

export interface MissionPathModalProps {
    territoryIndex: number;
    game: GameState;
    onClose: () => void;
    onGameUpdate: (g: GameState) => void;
}

export default function MissionPathScreen({ modalProps }: { modalProps?: MissionPathModalProps } = {}) {
    const { territoryIndex: tIdx } = useLocalSearchParams<{ territoryIndex: string }>();
    const territoryIndex = modalProps ? modalProps.territoryIndex : parseInt(tIdx || '0', 10);
    const { user } = useAuth();
    const [game, setGameState] = useState<GameState | null>(modalProps?.game ?? null);
    const setGame = (g: GameState | null) => {
        setGameState(g);
        if (g && modalProps?.onGameUpdate) modalProps.onGameUpdate(g);
    };
    const [selectedMission, setSelectedMission] = useState<number | null>(null);
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [showResult, setShowResult] = useState(false);
    const [isCorrect, setIsCorrect] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(!modalProps);
    const [quizAttempts, setQuizAttempts] = useState(0);
    const [earnedStars, setEarnedStars] = useState(0);

    // Power-up state
    const [hintUsed, setHintUsed] = useState(false);
    const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
    const [photoClueText, setPhotoClueText] = useState<string | null>(null);
    const [starShieldActive, setStarShieldActive] = useState(false);
    const [scoreBoosterActive, setScoreBoosterActive] = useState(false);
    const [generatedPhotoMission, setGeneratedPhotoMission] = useState<GeneratedPhotoMission | null>(null);
    const [photoMissionLoading, setPhotoMissionLoading] = useState(false);
    // Captured photo — MUST be set before verification can run
    const [capturedBase64, setCapturedBase64] = useState<string | null>(null);

    useEffect(() => {
        if (modalProps) return;
        loadGame();
    }, [user?.uid, modalProps]);

    const loadGame = async () => {
        if (!user?.uid) return;
        setLoading(true);
        try { setGame(await loadOrCreateGame(user.uid)); }
        catch (e: any) { Alert.alert('Error', e.message); }
        setLoading(false);
    };

    const handleBack = modalProps ? () => modalProps.onClose() : () => router.back();

    if (loading || !game) {
        return (
            <ScreenBackground>
                <View style={styles.loadingCenter}>
                    <ActivityIndicator color={ACTIVE_COLOR} size="large" />
                    <Text style={styles.loadingText}>Loading missions...</Text>
                </View>
            </ScreenBackground>
        );
    }

    const territory = game.territories[territoryIndex];
    if (!territory) return null;
    const theme = SDG_THEME[territory.sdgType] || SDG_THEME['SDG 13'];
    const missions = territory.missions;
    const totalNodes = missions.length + 1; // +1 trophy

    const inventory = game.inventory || {};

    // ── Handlers ──
    const handleMissionTap = (index: number) => {
        const m = missions[index];
        if (m.completed) { Alert.alert('✅ Completed!', `You already finished "${m.title}".`); return; }
        if (index > 0 && !missions[index - 1].completed) { Alert.alert('🔒 Locked', 'Complete the previous mission first!'); return; }
        setSelectedMission(index); setSelectedAnswer(null); setShowResult(false);
        setQuizAttempts(0); setEarnedStars(0);
        setHintUsed(false); setEliminatedOptions([]); setPhotoClueText(null);
        setStarShieldActive(false); setScoreBoosterActive(false);
        setCapturedBase64(null); // reset any previous photo
    };

    const useQuizHint = async () => {
        if (!user?.uid || selectedMission === null || hintUsed) return;
        if (!inventory.quiz_hint) { Alert.alert('No Hints', 'Buy Quiz Hints from the Shop! 💎'); return; }
        const m = missions[selectedMission];
        const wrongIdxs = (m.options || []).map((_, i) => i).filter(i => i !== m.correctAnswer);
        const toEliminate = wrongIdxs.slice(0, 2);
        setEliminatedOptions(toEliminate);
        setHintUsed(true);
        try { setGame(await useInventoryItem(user.uid, game, 'quiz_hint')); }
        catch (e: any) { Alert.alert('Error', e.message); }
    };

    const usePhotoClue = async () => {
        if (!user?.uid || selectedMission === null || photoClueText) return;
        if (!inventory.photo_clue) { Alert.alert('No Clues', 'Buy Photo Clues from the Shop! 💎'); return; }
        const m = missions[selectedMission];
        const target = (m.type === 'photo' && generatedPhotoMission ? generatedPhotoMission.targetObject : m.targetObject) || m.targetObject;
        setPhotoClueText(`Look for: ${target}. Tip: Try to get a clear, close-up shot!`);
        try { setGame(await useInventoryItem(user.uid, game, 'photo_clue')); }
        catch (e: any) { Alert.alert('Error', e.message); }
    };

    const useStarShield = async () => {
        if (!user?.uid || starShieldActive) return;
        if (!inventory.star_shield) { Alert.alert('No Shields', 'Buy Star Shields from the Shop! 💎'); return; }
        setStarShieldActive(true);
        try { setGame(await useInventoryItem(user.uid, game, 'star_shield')); }
        catch (e: any) { Alert.alert('Error', e.message); }
    };

    const useScoreBooster = async () => {
        if (!user?.uid || scoreBoosterActive) return;
        if (!inventory.score_booster) { Alert.alert('No Boosters', 'Buy Score Boosters from the Shop! 💎'); return; }
        setScoreBoosterActive(true);
        try { setGame(await useInventoryItem(user.uid, game, 'score_booster')); }
        catch (e: any) { Alert.alert('Error', e.message); }
    };

    const handleQuizSubmit = async () => {
        if (selectedMission === null || selectedAnswer === null || !user?.uid) return;
        const m = missions[selectedMission];
        const correct = selectedAnswer === m.correctAnswer;
        const attempt = starShieldActive && !correct ? quizAttempts : quizAttempts + 1;
        if (!starShieldActive || correct) setQuizAttempts(attempt);

        if (correct) {
            const stars = attempt <= 1 ? 3 : attempt === 2 ? 2 : 1;
            setEarnedStars(stars); setIsCorrect(true); setShowResult(true);
            setSubmitting(true);
            try { setGame(await completeMission(user.uid, game, territoryIndex, selectedMission, stars, scoreBoosterActive)); }
            catch (e: any) { Alert.alert('Error', e.message); }
            if (scoreBoosterActive) setScoreBoosterActive(false);
            setSubmitting(false);
        } else {
            if (starShieldActive) {
                setStarShieldActive(false);
                Alert.alert('🛡️ Shield Activated!', 'Wrong answer didn\'t count! Try again.');
                setSelectedAnswer(null);
            } else {
                setIsCorrect(false); setShowResult(true);
            }
        }
    };

    // Step 1: Open camera and store the photo — does NOT verify or award points
    const handleTakePhoto = async () => {
        if (selectedMission === null) return;
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert(
                    'Camera access needed',
                    'Please allow camera access in your device settings to take a photo for this mission.',
                    [{ text: 'OK' }],
                );
                return;
            }
            const result = Platform.OS === 'web'
                ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.5 })
                : await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], base64: true, quality: 0.5 });
            if (result.canceled) return;
            const { base64 } = result.assets[0];
            if (!base64) { Alert.alert('Error', 'Failed to capture image'); return; }
            setCapturedBase64(base64); // store for verification step
        } catch (error) {
            console.error('handleTakePhoto error:', error);
            Alert.alert('Camera Error', 'Failed to open camera. Please try again.');
        }
    };

    // Step 2: Send stored photo to Vertex AI — awards points ONLY if AI passes it
    const handleVerifyPhoto = async () => {
        if (selectedMission === null || !user?.uid || !capturedBase64) return;
        const m = missions[selectedMission];
        const target = (m.type === 'photo' && generatedPhotoMission
            ? generatedPhotoMission.targetObject
            : m.targetObject) || m.targetObject;
        setSubmitting(true);
        try {
            // ✅ Snap & Verify — Vertex AI via Firebase AI Logic
            const verification = await verifyMissionPhoto(capturedBase64, target);
            if (!verification.passed) {
                setIsCorrect(false); setEarnedStars(0); setShowResult(true);
            } else {
                // 95+ → 3★, 90–94 → 2★, 80–89 → 1★
                const stars = verification.confidence >= 95 ? 3 : verification.confidence >= 90 ? 2 : 1;
                setEarnedStars(stars); setIsCorrect(true); setShowResult(true);
                setGame(await completeMission(user.uid, game, territoryIndex, selectedMission, stars, scoreBoosterActive));
                if (scoreBoosterActive) setScoreBoosterActive(false);
            }
        } catch (error) {
            console.error('handleVerifyPhoto error:', error);
            Alert.alert('Verification Error', 'Could not verify your photo. Please try again.');
        }
        setSubmitting(false);
    };

    const closeModal = () => {
        if (showResult && !isCorrect) {
            setShowResult(false); setSelectedAnswer(null);
            return;
        }
        setSelectedMission(null); setSelectedAnswer(null); setShowResult(false);
        setGeneratedPhotoMission(null); setPhotoMissionLoading(false);
        setCapturedBase64(null);
        setQuizAttempts(0); setEarnedStars(0);
        if (showResult && isCorrect && missions.every(m => m.completed)) handleBack();
    };

    const activeMission = selectedMission !== null ? missions[selectedMission] : null;

    useEffect(() => {
        if (selectedMission === null || !territory || activeMission?.type !== 'photo') return;
        setGeneratedPhotoMission(null);
        setPhotoMissionLoading(true);
        generatePhotoMissionForTerritory(territory.name, territory.sdgType)
            .then(setGeneratedPhotoMission)
            .catch(() => { })
            .finally(() => setPhotoMissionLoading(false));
    }, [selectedMission, territory?.name, territory?.sdgType, activeMission?.type]);

    const displayMission = activeMission?.type === 'photo' && generatedPhotoMission
        ? { ...activeMission, title: generatedPhotoMission.title, instruction: generatedPhotoMission.instruction, targetObject: generatedPhotoMission.targetObject, lesson: generatedPhotoMission.lesson }
        : activeMission;

    // ── Connector rendering ──
    const lineColor = (active: boolean) => active ? theme.main + '60' : 'rgba(255,255,255,0.10)';

    const renderStepConnector = (fromIdx: number, toIdx: number, toPosition: number, active: boolean) => {
        const x1 = CENTER + getPos(fromIdx) * SHIFT;
        const x2 = CENTER + toPosition * SHIFT;
        const y1 = fromIdx * NODE_SPACING + TILE_SIZE; // bottom of "from" circle
        const y2 = toIdx * NODE_SPACING;               // top of "to" circle
        const midY = (y1 + y2) / 2;
        const color = lineColor(active);

        if (x1 === x2) {
            // Straight vertical
            return (
                <View key={`c${fromIdx}`} style={{
                    position: 'absolute', left: x1 - LINE_W / 2, top: y1,
                    width: LINE_W, height: y2 - y1, borderRadius: 2, backgroundColor: color,
                }} />
            );
        }

        // Step connector: vertical down → horizontal → vertical down
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        return (
            <React.Fragment key={`c${fromIdx}`}>
                {/* Vertical from bottom of prev circle to midpoint */}
                <View style={{
                    position: 'absolute', left: x1 - LINE_W / 2, top: y1,
                    width: LINE_W, height: midY - y1, borderRadius: 2, backgroundColor: color,
                }} />
                {/* Horizontal bridge at midpoint */}
                <View style={{
                    position: 'absolute', left: minX - LINE_W / 2, top: midY - LINE_W / 2,
                    width: maxX - minX + LINE_W, height: LINE_W, borderRadius: 2, backgroundColor: color,
                }} />
                {/* Vertical from midpoint to top of next circle */}
                <View style={{
                    position: 'absolute', left: x2 - LINE_W / 2, top: midY,
                    width: LINE_W, height: y2 - midY, borderRadius: 2, backgroundColor: color,
                }} />
            </React.Fragment>
        );
    };

    return (
        <ScreenBackground>
            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    {/* Back */}
                    <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
                        <View style={styles.backCircle}><Text style={styles.backArrow}>‹</Text></View>
                    </TouchableOpacity>

                    {/* Territory labels (name, tiles) live on game-setup map only — no header here */}

                    {/* ═══ PATH AREA ═══ */}
                    <View style={{ height: totalNodes * NODE_SPACING + 40, position: 'relative', marginTop: 16 }}>

                        {/* Step connectors (rendered first = behind tiles) */}
                        {missions.map((m, i) => {
                            if (i === 0) return null;
                            const done = m.completed;
                            const locked = i > 0 && !missions[i - 1].completed;
                            return renderStepConnector(i - 1, i, getPos(i), done || (!done && !locked));
                        })}
                        {/* Trophy connector */}
                        {renderStepConnector(missions.length - 1, missions.length, 0, territory.status === 'claimed')}

                        {/* Tile nodes */}
                        {missions.map((mission, index) => {
                            const isCompleted = mission.completed;
                            const isLocked = index > 0 && !missions[index - 1].completed;
                            const isCurrent = !isCompleted && !isLocked;
                            const cx = CENTER + getPos(index) * SHIFT;

                            return (
                                <View key={mission.id} style={{
                                    position: 'absolute',
                                    top: index * NODE_SPACING,
                                    left: cx - (TILE_SIZE + 60) / 2,
                                    width: TILE_SIZE + 60,
                                    alignItems: 'center',
                                }}>
                                    <TouchableOpacity onPress={() => handleMissionTap(index)} activeOpacity={0.8}>
                                        {isCurrent && <View style={[styles.tileGlow, { backgroundColor: ACTIVE_GLOW }]} />}
                                        <View style={[
                                            styles.tileCircle,
                                            isCompleted && { backgroundColor: theme.main, borderColor: theme.main, shadowColor: theme.main, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
                                            isCurrent && { backgroundColor: ACTIVE_COLOR, borderColor: ACTIVE_BORDER, shadowColor: ACTIVE_COLOR, shadowOpacity: 0.5, shadowRadius: 16, elevation: 10 },
                                            isLocked && { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.12)' },
                                        ]}>
                                            <View style={[styles.tileDepth,
                                            isCompleted && { backgroundColor: theme.main, opacity: 0.6 },
                                            isCurrent && { backgroundColor: '#E6A800', opacity: 0.8 },
                                            isLocked && { backgroundColor: 'rgba(255,255,255,0.03)' },
                                            ]} />
                                            <View style={[styles.tileInner,
                                            isCompleted && { backgroundColor: theme.main },
                                            isCurrent && { backgroundColor: ACTIVE_COLOR },
                                            isLocked && { backgroundColor: 'rgba(255,255,255,0.08)' },
                                            ]}>
                                                {isCompleted ? <Text style={styles.tileIconDone}>✓</Text>
                                                    : isLocked ? <Text style={styles.tileIconLocked}>🔒</Text>
                                                        : <Text style={styles.tileIconActive}>{mission.type === 'photo' ? '📷' : '📝'}</Text>}
                                            </View>
                                        </View>
                                    </TouchableOpacity>
                                    <View style={styles.starsRow}>
                                        {[1, 2, 3].map(s => <Text key={s} style={[styles.starIcon, mission.stars >= s ? styles.starFilled : styles.starEmpty]}>★</Text>)}
                                    </View>
                                    <Text style={[styles.tileLabel, isCurrent && { color: ACTIVE_COLOR, fontWeight: '800' }, isLocked && { color: 'rgba(255,255,255,0.25)' }]} numberOfLines={2}>{mission.title}</Text>
                                </View>
                            );
                        })}

                        {/* Trophy */}
                        <View style={{
                            position: 'absolute',
                            top: missions.length * NODE_SPACING,
                            left: CENTER - 50, width: 100, alignItems: 'center',
                        }}>
                            <View style={[styles.trophyCircle,
                            territory.status === 'claimed' && { backgroundColor: theme.main, borderColor: theme.main, shadowColor: theme.main, shadowOpacity: 0.5, shadowRadius: 16, elevation: 10 },
                            ]}>
                                <Text style={styles.trophyIcon}>{territory.status === 'claimed' ? '👑' : '🏴'}</Text>
                            </View>
                            <Text style={[styles.trophyLabel, territory.status === 'claimed' && { color: theme.main }]}>
                                {territory.status === 'claimed' ? 'Claimed!' : 'Claim Territory'}
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* Modal */}
            <Modal visible={selectedMission !== null} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalSheet}>
                        {activeMission && !showResult && (
                            <>
                                <View style={[styles.modalHeader, { backgroundColor: theme.light }]}>
                                    <View style={[styles.modalIconCircle, { backgroundColor: theme.main }]}>
                                        <Text style={styles.modalIconEmoji}>{activeMission.type === 'photo' ? '📷' : '📝'}</Text>
                                    </View>
                                    <Text style={styles.modalTitle}>{(displayMission ?? activeMission).title}</Text>
                                </View>
                                <Text style={styles.modalInstruction}>{(displayMission ?? activeMission).instruction}</Text>

                                {activeMission.type === 'quiz' && activeMission.question && (
                                    <View style={styles.quizArea}>
                                        <Text style={styles.quizQ}>{activeMission.question}</Text>
                                        {activeMission.options?.map((opt, i) => (
                                            <TouchableOpacity
                                                key={i}
                                                style={[styles.quizOpt, selectedAnswer === i && styles.quizOptSel, eliminatedOptions.includes(i) && { opacity: 0.3 }]}
                                                onPress={() => setSelectedAnswer(i)}
                                                disabled={eliminatedOptions.includes(i)}
                                            >
                                                <View style={[styles.radioOuter, selectedAnswer === i && { borderColor: theme.main }]}>
                                                    {selectedAnswer === i && <View style={[styles.radioInner, { backgroundColor: theme.main }]} />}
                                                </View>
                                                <Text style={[styles.quizOptText, selectedAnswer === i && { color: '#FFF' }]}>{opt}</Text>
                                            </TouchableOpacity>
                                        ))}
                                        <View style={styles.powerUpRow}>
                                            <TouchableOpacity style={[styles.powerUpBtn, hintUsed && styles.powerUpUsed]} onPress={useQuizHint} disabled={hintUsed}>
                                                <Text style={styles.powerUpEmoji}>💡</Text>
                                                <Text style={styles.powerUpLabel}>Hint</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={[styles.powerUpBtn, starShieldActive && styles.powerUpUsed]} onPress={useStarShield} disabled={starShieldActive}>
                                                <Text style={styles.powerUpEmoji}>🛡️</Text>
                                                <Text style={styles.powerUpLabel}>Shield</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={[styles.powerUpBtn, scoreBoosterActive && styles.powerUpUsed]} onPress={useScoreBooster} disabled={scoreBoosterActive}>
                                                <Text style={styles.powerUpEmoji}>⚡</Text>
                                                <Text style={styles.powerUpLabel}>Boost</Text>
                                            </TouchableOpacity>
                                        </View>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, { backgroundColor: selectedAnswer !== null ? ACTIVE_COLOR : 'rgba(255,255,255,0.1)' }]}
                                            onPress={handleQuizSubmit}
                                            disabled={selectedAnswer === null || submitting}
                                        >
                                            {submitting ? <ActivityIndicator color="#1A1D2E" /> : <Text style={styles.actionBtnText}>CHECK</Text>}
                                        </TouchableOpacity>
                                    </View>
                                )}

                                {activeMission.type === 'photo' && (
                                    <View style={styles.photoArea}>
                                        {photoMissionLoading ? (
                                            <View style={styles.photoTarget}>
                                                <ActivityIndicator color="#FFF" size="large" />
                                                <Text style={[styles.photoTargetText, { marginTop: 12 }]}>Generating your mission...</Text>
                                            </View>
                                        ) : (
                                            <>
                                                <View style={styles.photoTarget}>
                                                    <Text style={styles.photoTargetText}>Find & Snap: <Text style={{ fontWeight: '800', color: '#FFF' }}>{(displayMission ?? activeMission).targetObject}</Text></Text>
                                                </View>
                                                {photoClueText && <View style={styles.clueBox}><Text style={styles.clueBoxText}>{photoClueText}</Text></View>}
                                                <View style={styles.powerUpRow}>
                                                    <TouchableOpacity style={[styles.powerUpBtn, !!photoClueText && styles.powerUpUsed]} onPress={usePhotoClue} disabled={!!photoClueText}>
                                                        <Text style={styles.powerUpEmoji}>🔍</Text>
                                                        <Text style={styles.powerUpLabel}>Clue</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity style={[styles.powerUpBtn, scoreBoosterActive && styles.powerUpUsed]} onPress={useScoreBooster} disabled={scoreBoosterActive}>
                                                        <Text style={styles.powerUpEmoji}>⚡</Text>
                                                        <Text style={styles.powerUpLabel}>Boost</Text>
                                                    </TouchableOpacity>
                                                </View>
                                                {/* Step 1: Take Photo */}
                                                <TouchableOpacity
                                                    style={[styles.actionBtn, { backgroundColor: theme.main }]}
                                                    onPress={handleTakePhoto}
                                                    disabled={submitting || photoMissionLoading}
                                                >
                                                    <Text style={[styles.actionBtnText, { color: '#FFF' }]}>
                                                        {capturedBase64 ? '🔄 RETAKE PHOTO' : '📷 TAKE PHOTO'}
                                                    </Text>
                                                </TouchableOpacity>

                                                {/* Photo captured indicator */}
                                                {capturedBase64 && (
                                                    <View style={styles.photoCapturedBadge}>
                                                        <Text style={styles.photoCapturedText}>✅ Photo captured — tap Verify to check</Text>
                                                    </View>
                                                )}

                                                {/* Step 2: Verify — disabled until photo taken */}
                                                <TouchableOpacity
                                                    style={[styles.actionBtn, {
                                                        backgroundColor: capturedBase64 ? ACTIVE_COLOR : 'rgba(255,255,255,0.1)',
                                                        marginTop: 8,
                                                    }]}
                                                    onPress={handleVerifyPhoto}
                                                    disabled={!capturedBase64 || submitting || photoMissionLoading}
                                                >
                                                    {submitting
                                                        ? <ActivityIndicator color="#1A1D2E" />
                                                        : <Text style={[styles.actionBtnText, { color: capturedBase64 ? '#1A1D2E' : 'rgba(255,255,255,0.3)' }]}>✅ VERIFY</Text>
                                                    }
                                                </TouchableOpacity>
                                            </>
                                        )}
                                    </View>
                                )}

                                <TouchableOpacity style={styles.cancelArea} onPress={closeModal}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
                            </>
                        )}

                        {showResult && (
                            <View style={styles.resultArea}>
                                <Text style={styles.resultBigEmoji}>{isCorrect ? '🎉' : '😔'}</Text>
                                <Text style={[styles.resultTitle, { color: isCorrect ? ACTIVE_COLOR : '#EF4444' }]}>{isCorrect ? 'SUCCESS!' : 'TRY AGAIN'}</Text>
                                {isCorrect && (
                                    <View style={styles.resultStarsRow}>
                                        {[1, 2, 3].map(s => <Text key={s} style={[styles.resultStar, { color: s <= earnedStars ? '#FFC107' : 'rgba(255,255,255,0.1)' }]}>★</Text>)}
                                    </View>
                                )}
                                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: isCorrect ? ACTIVE_COLOR : theme.main }]} onPress={closeModal}>
                                    <Text style={[styles.actionBtnText, { color: isCorrect ? '#1A1D2E' : '#FFF' }]}>{isCorrect ? 'NEXT' : 'RETRY'}</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    scrollView: { flex: 1 },
    content: { paddingHorizontal: PAD, paddingTop: Platform.OS === 'web' ? 20 : 56, paddingBottom: 100, maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', width: '100%' },
    loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
    loadingText: { color: 'rgba(255,255,255,0.5)', fontSize: 14 },
    backBtn: { marginBottom: 12 },
    backCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
    backArrow: { color: '#FFF', fontSize: 26, fontWeight: '300', marginTop: -2 },
    header: { alignItems: 'center', marginBottom: 40, gap: 8 },
    headerEmoji: { fontSize: 52 },
    headerName: { fontSize: 32, fontWeight: '900', color: '#FFF', letterSpacing: -1 },
    sdgBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: RADII.full },
    sdgBadgeText: { fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
    tileGlow: { position: 'absolute', width: TILE_SIZE + 24, height: TILE_SIZE + 24, borderRadius: (TILE_SIZE + 24) / 2, top: -12, left: -12, zIndex: -1 },
    tileCircle: { width: TILE_SIZE, height: TILE_SIZE, borderRadius: TILE_SIZE / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
    tileDepth: { position: 'absolute', bottom: 0, width: '100%', height: '50%', borderBottomLeftRadius: TILE_SIZE / 2, borderBottomRightRadius: TILE_SIZE / 2, opacity: 0.3 },
    tileInner: { width: TILE_INNER, height: TILE_INNER, borderRadius: TILE_INNER / 2, alignItems: 'center', justifyContent: 'center' },
    tileIconDone: { fontSize: 30, color: '#FFF', fontWeight: '900' },
    tileIconLocked: { fontSize: 26 },
    tileIconActive: { fontSize: 30 },
    tileLabel: { color: '#FFF', fontSize: 13, fontWeight: '600', textAlign: 'center', maxWidth: 120, marginTop: 4 },
    starsRow: { flexDirection: 'row', gap: 2, marginTop: 6 },
    starIcon: { fontSize: 14 },
    starFilled: { color: '#FFC107' },
    starEmpty: { color: 'rgba(255,255,255,0.15)' },
    trophyCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.1)' },
    trophyIcon: { fontSize: 40 },
    trophyLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 14, fontWeight: '800', marginTop: 8 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
    modalSheet: { backgroundColor: '#1A1D2E', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, maxHeight: '85%' },
    modalHeader: { alignItems: 'center', padding: 22, borderRadius: 20, marginBottom: 18, gap: 10 },
    modalIconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    modalIconEmoji: { fontSize: 28 },
    modalTitle: { fontSize: 22, fontWeight: '900', color: '#FFF', textAlign: 'center' },
    modalInstruction: { fontSize: 15, color: 'rgba(255,255,255,0.65)', lineHeight: 22, textAlign: 'center', marginBottom: 22 },
    quizArea: { gap: 10 },
    quizQ: { fontSize: 17, fontWeight: '700', color: '#FFF', lineHeight: 24, marginBottom: 8 },
    quizOpt: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 16, borderWidth: 2, borderColor: 'rgba(255,255,255,0.08)' },
    quizOptSel: { backgroundColor: 'rgba(255,255,255,0.1)' },
    radioOuter: { width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
    radioInner: { width: 12, height: 12, borderRadius: 6 },
    quizOptText: { color: 'rgba(255,255,255,0.7)', fontSize: 15, flex: 1 },
    photoArea: { gap: 18, alignItems: 'center' },
    photoTarget: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 16, width: '100%' },
    photoTargetText: { color: 'rgba(255,255,255,0.6)', fontSize: 15, textAlign: 'center' },
    actionBtn: { borderRadius: 20, paddingVertical: 18, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
    actionBtnText: { color: '#1A1D2E', fontSize: 18, fontWeight: '900' },
    cancelArea: { paddingVertical: 16, alignItems: 'center', marginTop: 8 },
    cancelText: { color: 'rgba(255,255,255,0.45)', fontSize: 15, fontWeight: '700' },
    resultArea: { alignItems: 'center', gap: 14, paddingVertical: 16 },
    resultBigEmoji: { fontSize: 72 },
    resultTitle: { fontSize: 30, fontWeight: '900' },
    resultStarsRow: { flexDirection: 'row', gap: 8, marginVertical: 4 },
    resultStar: { fontSize: 36 },
    powerUpRow: { flexDirection: 'row', gap: 10, marginTop: 14, marginBottom: 8, width: '100%' },
    powerUpBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.08)', paddingVertical: 12, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)' },
    powerUpUsed: { opacity: 0.4 },
    powerUpEmoji: { fontSize: 18 },
    powerUpLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '800' },
    clueBox: { backgroundColor: 'rgba(59,130,246,0.1)', borderRadius: 12, padding: 14, marginTop: 10, borderWidth: 1, borderColor: 'rgba(59,130,246,0.2)' },
    clueBoxText: { color: '#93C5FD', fontSize: 13, textAlign: 'center' },
    photoCapturedBadge: { backgroundColor: 'rgba(16,185,129,0.15)', borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: 'rgba(16,185,129,0.3)', width: '100%' },
    photoCapturedText: { color: '#6EE7B7', fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
