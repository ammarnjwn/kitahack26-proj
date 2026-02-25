/**
 * Mission Challenge Modal — Photo/quiz challenge sheet (used from map or path)
 */
import React, { useState, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, Modal, StyleSheet, Alert, ActivityIndicator, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { completeMission, useInventoryItem } from '../gameService';
import type { GameState, Mission } from '../types';
import { verifyMissionPhoto, generatePhotoMissionForTerritory, type GeneratedPhotoMission } from '../../../shared/services/ai';

const ACTIVE_COLOR = '#FFC107';
const SDG_THEME: Record<string, { main: string; light: string }> = {
    'SDG 11': { main: '#F59E0B', light: 'rgba(245,158,11,0.15)' },
    'SDG 13': { main: '#3B82F6', light: 'rgba(59,130,246,0.15)' },
    'SDG 15': { main: '#10B981', light: 'rgba(16,185,129,0.15)' },
};

export interface MissionChallengeModalProps {
    visible: boolean;
    mission: Mission;
    missionIndex: number;
    territoryIndex: number;
    game: GameState;
    userId: string;
    onGameUpdate: (g: GameState) => void;
    onClose: () => void;
    /** When in a room, pass so completing a territory claims it for everyone */
    roomCode?: string;
}

export default function MissionChallengeModal({
    visible, mission, missionIndex, territoryIndex, game, userId, onGameUpdate, onClose, roomCode,
}: MissionChallengeModalProps) {
    const theme = SDG_THEME[mission.sdgType] || SDG_THEME['SDG 13'];
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [showResult, setShowResult] = useState(false);
    const [isCorrect, setIsCorrect] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [quizAttempts, setQuizAttempts] = useState(0);
    const [earnedStars, setEarnedStars] = useState(0);
    const [hintUsed, setHintUsed] = useState(false);
    const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
    const [photoClueText, setPhotoClueText] = useState<string | null>(null);
    const [starShieldActive, setStarShieldActive] = useState(false);
    const [scoreBoosterActive, setScoreBoosterActive] = useState(false);
    const [generatedPhotoMission, setGeneratedPhotoMission] = useState<GeneratedPhotoMission | null>(null);
    const [photoMissionLoading, setPhotoMissionLoading] = useState(false);
    // Captured photo — MUST be set before verification runs
    const [capturedBase64, setCapturedBase64] = useState<string | null>(null);

    const territory = game.territories[territoryIndex];
    const missions = territory?.missions ?? [];
    const inventory = game.inventory || {};

    const setGame = (g: GameState) => { onGameUpdate(g); };

    useEffect(() => {
        if (!visible || mission.type !== 'photo' || !territory) return;
        setGeneratedPhotoMission(null);
        setPhotoMissionLoading(true);
        generatePhotoMissionForTerritory(territory.name, territory.sdgType)
            .then(setGeneratedPhotoMission)
            .catch(() => { /* keep mission as fallback */ })
            .finally(() => setPhotoMissionLoading(false));
    }, [visible, mission.type, mission.id, territory?.name, territory?.sdgType]);

    const displayMission: Mission = mission.type === 'photo' && generatedPhotoMission
        ? { ...mission, title: generatedPhotoMission.title, instruction: generatedPhotoMission.instruction, targetObject: generatedPhotoMission.targetObject, lesson: generatedPhotoMission.lesson }
        : mission;

    const useQuizHint = async () => {
        if (!inventory.quiz_hint || hintUsed) return;
        const wrongIdxs = (mission.options || []).map((_, i) => i).filter(i => i !== mission.correctAnswer);
        setEliminatedOptions(wrongIdxs.slice(0, 2));
        setHintUsed(true);
        try { setGame(await useInventoryItem(userId, game, 'quiz_hint')); } catch (e: any) { Alert.alert('Error', e.message); }
    };
    const usePhotoClue = async () => {
        if (!inventory.photo_clue || photoClueText) return;
        const target = (mission.type === 'photo' && generatedPhotoMission ? generatedPhotoMission.targetObject : mission.targetObject) || mission.targetObject;
        setPhotoClueText(`Look for: ${target}. Tip: Try to get a clear, close-up shot!`);
        try { setGame(await useInventoryItem(userId, game, 'photo_clue')); } catch (e: any) { Alert.alert('Error', e.message); }
    };
    const useStarShield = async () => {
        if (!inventory.star_shield || starShieldActive) return;
        setStarShieldActive(true);
        try { setGame(await useInventoryItem(userId, game, 'star_shield')); } catch (e: any) { Alert.alert('Error', e.message); }
    };
    const useScoreBooster = async () => {
        if (!inventory.score_booster || scoreBoosterActive) return;
        setScoreBoosterActive(true);
        try { setGame(await useInventoryItem(userId, game, 'score_booster')); } catch (e: any) { Alert.alert('Error', e.message); }
    };

    const handleQuizSubmit = async () => {
        if (selectedAnswer === null) return;
        const correct = selectedAnswer === mission.correctAnswer;
        const attempt = starShieldActive && !correct ? quizAttempts : quizAttempts + 1;
        if (!starShieldActive || correct) setQuizAttempts(attempt);
        if (correct) {
            const stars = attempt <= 1 ? 3 : attempt === 2 ? 2 : 1;
            setEarnedStars(stars); setIsCorrect(true); setShowResult(true);
            setSubmitting(true);
            try { setGame(await completeMission(userId, game, territoryIndex, missionIndex, stars, scoreBoosterActive, roomCode)); } catch (e: any) { Alert.alert('Error', e.message); }
            if (scoreBoosterActive) setScoreBoosterActive(false);
            setSubmitting(false);
        } else {
            if (starShieldActive) {
                setStarShieldActive(false);
                Alert.alert('🛡️ Shield Activated!', 'Wrong answer didn\'t count! Try again.');
                setSelectedAnswer(null);
            } else { setIsCorrect(false); setShowResult(true); }
        }
    };

    // Step 1: Open camera, store base64 — does NOT verify or award points
    const handleTakePhoto = async () => {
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
            setCapturedBase64(base64);
        } catch (error) {
            console.error('handleTakePhoto error:', error);
            Alert.alert('Camera Error', 'Failed to open camera. Please try again.');
        }
    };

    // Step 2: Verify stored photo via Vertex AI — awards points ONLY if AI passes
    const handleVerifyPhoto = async () => {
        if (!capturedBase64) return;
        const target = (mission.type === 'photo' && generatedPhotoMission
            ? generatedPhotoMission.targetObject
            : mission.targetObject) || mission.targetObject;
        setSubmitting(true);
        try {
            const verification = await verifyMissionPhoto(capturedBase64, target);
            if (!verification.passed) {
                setIsCorrect(false); setEarnedStars(0); setShowResult(true);
            } else {
                const stars = verification.confidence >= 95 ? 3 : verification.confidence >= 90 ? 2 : 1;
                setEarnedStars(stars); setIsCorrect(true); setShowResult(true);
                setGame(await completeMission(userId, game, territoryIndex, missionIndex, stars, scoreBoosterActive, roomCode));
                if (scoreBoosterActive) setScoreBoosterActive(false);
            }
        } catch (error) {
            console.error('handleVerifyPhoto error:', error);
            Alert.alert('Verification Error', 'Could not verify your photo. Please try again.');
        }
        setSubmitting(false);
    };

    const closeModal = () => {
        if (showResult && !isCorrect) { setShowResult(false); setSelectedAnswer(null); return; }
        setSelectedAnswer(null); setShowResult(false); setQuizAttempts(0); setEarnedStars(0);
        setGeneratedPhotoMission(null); setPhotoMissionLoading(false);
        setCapturedBase64(null);
        onClose();
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} transparent animationType="slide">
            <View style={styles.overlay}>
                <View style={styles.sheet}>
                    {!showResult && (
                        <>
                            <View style={[styles.header, { backgroundColor: theme.light }]}>
                                <View style={[styles.iconCircle, { backgroundColor: theme.main }]}>
                                    <Text style={styles.iconEmoji}>{mission.type === 'photo' ? '📷' : '📝'}</Text>
                                </View>
                                <Text style={styles.title}>{displayMission.title}</Text>
                            </View>
                            <Text style={styles.instruction}>{displayMission.instruction}</Text>

                            {mission.type === 'quiz' && mission.question && (
                                <View style={styles.quizArea}>
                                    <Text style={styles.quizQ}>{mission.question}</Text>
                                    {mission.options?.map((opt, i) => (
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
                                            <Text style={styles.powerUpEmoji}>💡</Text><Text style={styles.powerUpLabel}>Hint</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.powerUpBtn, starShieldActive && styles.powerUpUsed]} onPress={useStarShield} disabled={starShieldActive}>
                                            <Text style={styles.powerUpEmoji}>🛡️</Text><Text style={styles.powerUpLabel}>Shield</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.powerUpBtn, scoreBoosterActive && styles.powerUpUsed]} onPress={useScoreBooster} disabled={scoreBoosterActive}>
                                            <Text style={styles.powerUpEmoji}>⚡</Text><Text style={styles.powerUpLabel}>Boost</Text>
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

                            {mission.type === 'photo' && (
                                <View style={styles.photoArea}>
                                    {photoMissionLoading ? (
                                        <View style={styles.photoTarget}>
                                            <ActivityIndicator color="#FFF" size="large" />
                                            <Text style={[styles.photoTargetText, { marginTop: 12 }]}>Generating your mission...</Text>
                                        </View>
                                    ) : (
                                        <>
                                            <View style={styles.photoTarget}>
                                                <Text style={styles.photoTargetText}>Find & Snap: <Text style={{ fontWeight: '800', color: '#FFF' }}>{displayMission.targetObject}</Text></Text>
                                            </View>
                                            {photoClueText && <View style={styles.clueBox}><Text style={styles.clueBoxText}>{photoClueText}</Text></View>}
                                            <View style={styles.powerUpRow}>
                                                <TouchableOpacity style={[styles.powerUpBtn, !!photoClueText && styles.powerUpUsed]} onPress={usePhotoClue} disabled={!!photoClueText}>
                                                    <Text style={styles.powerUpEmoji}>🔍</Text><Text style={styles.powerUpLabel}>Clue</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity style={[styles.powerUpBtn, scoreBoosterActive && styles.powerUpUsed]} onPress={useScoreBooster} disabled={scoreBoosterActive}>
                                                    <Text style={styles.powerUpEmoji}>⚡</Text><Text style={styles.powerUpLabel}>Boost</Text>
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
                                                    backgroundColor: capturedBase64 ? '#FFC107' : 'rgba(255,255,255,0.1)',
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
                            <Text style={styles.resultEmoji}>{isCorrect ? '🎉' : '😔'}</Text>
                            <Text style={[styles.resultTitle, { color: isCorrect ? ACTIVE_COLOR : '#EF4444' }]}>{isCorrect ? 'SUCCESS!' : 'TRY AGAIN'}</Text>
                            {isCorrect && (
                                <View style={styles.resultStarsRow}>
                                    {[1, 2, 3].map(s => <Text key={s} style={[styles.resultStar, { color: s <= earnedStars ? '#FFC107' : 'rgba(255,255,255,0.1)' }]}>★</Text>)}
                                </View>
                            )}
                            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: isCorrect ? ACTIVE_COLOR : theme.main }]} onPress={closeModal}>
                                <Text style={[styles.actionBtnText, { color: isCorrect ? '#1A1D2E' : '#FFF' }]}>{isCorrect ? 'DONE' : 'RETRY'}</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: '#1A1D2E', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, maxHeight: '85%' },
    header: { alignItems: 'center', padding: 22, borderRadius: 20, marginBottom: 18, gap: 10 },
    iconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    iconEmoji: { fontSize: 28 },
    title: { fontSize: 22, fontWeight: '900', color: '#FFF', textAlign: 'center' },
    instruction: { fontSize: 15, color: 'rgba(255,255,255,0.65)', lineHeight: 22, textAlign: 'center', marginBottom: 22 },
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
    resultEmoji: { fontSize: 72 },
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
