/**
 * Mission Challenge Modal — Snap/photo challenge sheet (used from map or path)
 */
import React, { useState, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, Modal, StyleSheet, Alert, ActivityIndicator, Platform, ScrollView, Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { completeMission, useInventoryItem } from '../gameService';
import type { GameState, Mission } from '../types';
import { verifyMissionPhoto, generatePhotoMissionForTerritory, type GeneratedPhotoMission, type VerifyMissionResult } from '../../../shared/services/ai';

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
    /** Single-player story mode: don't sync claims to world (local progress only) */
    singlePlayer?: boolean;
}

export default function MissionChallengeModal({
    visible, mission, missionIndex, territoryIndex, game, userId, onGameUpdate, onClose, roomCode, singlePlayer,
}: MissionChallengeModalProps) {
    const theme = SDG_THEME[mission.sdgType] || SDG_THEME['SDG 13'];
    const [showResult, setShowResult] = useState(false);
    const [isCorrect, setIsCorrect] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [earnedStars, setEarnedStars] = useState(0);
    const [photoClueText, setPhotoClueText] = useState<string | null>(null);
    const [scoreBoosterActive, setScoreBoosterActive] = useState(false);
    const [generatedPhotoMission, setGeneratedPhotoMission] = useState<GeneratedPhotoMission | null>(null);
    const [photoMissionLoading, setPhotoMissionLoading] = useState(false);
    // Captured photo — MUST be set before verification runs
    const [capturedBase64, setCapturedBase64] = useState<string | null>(null);
    // Verification result for showing photo + overlay on result screen
    const [verificationResult, setVerificationResult] = useState<VerifyMissionResult | null>(null);

    const territory = game.territories[territoryIndex];
    const missions = territory?.missions ?? [];
    const inventory = game.inventory || {};

    const setGame = (g: GameState) => { onGameUpdate(g); };

    useEffect(() => {
        if (!visible || !territory) return;
        setGeneratedPhotoMission(null);
        setPhotoMissionLoading(true);
        generatePhotoMissionForTerritory(territory.name, territory.sdgType)
            .then(setGeneratedPhotoMission)
            .catch(() => { /* keep mission as fallback */ })
            .finally(() => setPhotoMissionLoading(false));
    }, [visible, mission.id, territory?.name, territory?.sdgType]);

    const displayMission: Mission = generatedPhotoMission
        ? { ...mission, title: generatedPhotoMission.title, instruction: generatedPhotoMission.instruction, targetObject: generatedPhotoMission.targetObject, lesson: generatedPhotoMission.lesson }
        : mission;

    const usePhotoClue = async () => {
        if (!inventory.photo_clue || photoClueText) return;
        const target = (generatedPhotoMission ? generatedPhotoMission.targetObject : mission.targetObject) || mission.targetObject;
        setPhotoClueText(`Look for: ${target}. Tip: Try to get a clear, close-up shot!`);
        try { setGame(await useInventoryItem(userId, game, 'photo_clue')); } catch (e: any) { Alert.alert('Error', e.message); }
    };
    const useScoreBooster = async () => {
        if (!inventory.score_booster || scoreBoosterActive) return;
        setScoreBoosterActive(true);
        try { setGame(await useInventoryItem(userId, game, 'score_booster')); } catch (e: any) { Alert.alert('Error', e.message); }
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
        const target = (generatedPhotoMission
            ? generatedPhotoMission.targetObject
            : mission.targetObject) || mission.targetObject;
        setSubmitting(true);
        try {
            const verification = await verifyMissionPhoto(capturedBase64, target);
            setVerificationResult(verification);
            if (!verification.passed) {
                setIsCorrect(false); setEarnedStars(0); setShowResult(true);
            } else {
                const stars = verification.confidence >= 95 ? 3 : verification.confidence >= 90 ? 2 : 1;
                setEarnedStars(stars); setIsCorrect(true); setShowResult(true);
                setGame(await completeMission(userId, game, territoryIndex, missionIndex, stars, scoreBoosterActive, singlePlayer ? undefined : roomCode, !!singlePlayer));
                if (scoreBoosterActive) setScoreBoosterActive(false);
            }
        } catch (error: any) {
            console.error('❌ [MISSION] Error:', JSON.stringify({
                code: error?.code,
                message: error?.message,
                name: error?.name,
            }));
            console.error('❌ [MISSION] Full error object:', error);
            const isPermission = error?.code === 'permission-denied' || error?.message?.includes('permission') || error?.message?.includes('insufficient');
            Alert.alert(
                isPermission ? 'Permission Error' : 'Verification Error',
                isPermission
                    ? 'Could not save to room. Deploy Firestore rules: firebase deploy --only firestore:rules'
                    : 'Could not verify your photo. Please try again.'
            );
        }
        setSubmitting(false);
    };

    const closeModal = () => {
        if (showResult && !isCorrect) { setShowResult(false); return; }
        setShowResult(false); setEarnedStars(0); setVerificationResult(null);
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
                            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetScrollContent} showsVerticalScrollIndicator={false}>
                                <View style={[styles.header, { backgroundColor: theme.light }]}>
                                    <View style={[styles.iconCircle, { backgroundColor: theme.main }]}>
                                        <Text style={styles.iconEmoji}>📷</Text>
                                    </View>
                                    <Text style={styles.title}>{displayMission.title}</Text>
                                </View>
                                {singlePlayer && (displayMission.flavor || mission.flavor) && (
                                    <Text style={styles.flavorText}>{(displayMission.flavor || mission.flavor)}</Text>
                                )}
                                <Text style={styles.instruction}>{displayMission.instruction}</Text>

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
                            </ScrollView>

                            <TouchableOpacity style={styles.cancelArea} onPress={closeModal}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity>
                        </>
                    )}
                    {showResult && (
                        <View style={styles.resultArea}>
                            {/* Show photo with overlay */}
                            {capturedBase64 && (
                                <View style={styles.resultPhotoWrap}>
                                    <Image
                                        source={{ uri: `data:image/jpeg;base64,${capturedBase64}` }}
                                        style={styles.resultPhoto}
                                        resizeMode="cover"
                                    />
                                    {isCorrect && verificationResult?.bbox ? (
                                        <View
                                            style={[
                                                styles.resultPhotoBbox,
                                                {
                                                    top: `${verificationResult.bbox[0] * 100}%`,
                                                    left: `${verificationResult.bbox[1] * 100}%`,
                                                    width: `${(verificationResult.bbox[3] - verificationResult.bbox[1]) * 100}%`,
                                                    height: `${(verificationResult.bbox[2] - verificationResult.bbox[0]) * 100}%`,
                                                },
                                            ]}
                                        />
                                    ) : !isCorrect ? (
                                        <View style={styles.resultPhotoOverlay}>
                                            <Text style={styles.resultPhotoOverlayText}>Criteria not found</Text>
                                            <Text style={styles.resultPhotoOverlaySub}>Try a clearer shot of: {displayMission.targetObject}</Text>
                                        </View>
                                    ) : null}
                                </View>
                            )}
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
    sheet: { backgroundColor: '#1A1D2E', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, maxHeight: '85%', height: '85%', flexDirection: 'column' },
    sheetScroll: { flex: 1 },
    sheetScrollContent: { paddingBottom: 8 },
    header: { alignItems: 'center', padding: 22, borderRadius: 20, marginBottom: 18, gap: 10 },
    iconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
    iconEmoji: { fontSize: 28 },
    title: { fontSize: 22, fontWeight: '900', color: '#FFF', textAlign: 'center' },
    flavorText: { fontSize: 13, color: 'rgba(255,193,7,0.85)', fontStyle: 'italic', lineHeight: 20, textAlign: 'center', marginBottom: 14 },
    instruction: { fontSize: 15, color: 'rgba(255,255,255,0.65)', lineHeight: 22, textAlign: 'center', marginBottom: 22 },
    photoArea: { gap: 18, alignItems: 'center' },
    photoTarget: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 16, width: '100%' },
    photoTargetText: { color: 'rgba(255,255,255,0.6)', fontSize: 15, textAlign: 'center' },
    actionBtn: { borderRadius: 20, paddingVertical: 18, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
    actionBtnText: { color: '#1A1D2E', fontSize: 18, fontWeight: '900' },
    cancelArea: { paddingVertical: 16, alignItems: 'center', marginTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
    cancelText: { color: 'rgba(255,255,255,0.75)', fontSize: 15, fontWeight: '700' },
    resultArea: { alignItems: 'center', gap: 14, paddingVertical: 16 },
    resultPhotoWrap: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)', marginBottom: 8 },
    resultPhoto: { width: '100%', height: '100%' },
    resultPhotoBbox: { position: 'absolute', borderWidth: 4, borderColor: '#10B981', borderRadius: 8, backgroundColor: 'transparent' },
    resultPhotoOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 },
    resultPhotoOverlayText: { color: '#EF4444', fontSize: 18, fontWeight: '900', marginBottom: 6 },
    resultPhotoOverlaySub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, textAlign: 'center' },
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
