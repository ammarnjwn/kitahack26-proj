/**
 * Story Intro Screen — Single-player story mode
 * Character creation (AI avatar) + story intro before entering the map.
 */
import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator,
    Platform, Alert, Image, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../../modules/auth';
import { generateAvatarImage } from '../../../shared/services/ai';
import { ScreenBackground } from '../../../shared/ScreenBackground';
import { COLORS, RADII } from '../../../shared/theme';

const STORY_AVATAR_KEY = 'story_avatar';
const STORY_ONBOARDING_DONE_KEY = 'story_onboarding_done';

export default function StoryIntroScreen() {
    const { user } = useAuth();
    const [step, setStep] = useState<'story' | 'character'>('story');
    const [avatarPrompt, setAvatarPrompt] = useState('');
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [generating, setGenerating] = useState(false);
    const [checking, setChecking] = useState(true);

    // If user already has a story character or completed onboarding, skip intro and go straight to map
    useEffect(() => {
        Promise.all([
            AsyncStorage.getItem(STORY_AVATAR_KEY),
            AsyncStorage.getItem(STORY_ONBOARDING_DONE_KEY),
        ]).then(([avatar, onboardingDone]) => {
            setChecking(false);
            const hasAvatar = avatar && (avatar.startsWith('data:') || avatar.startsWith('http'));
            if (hasAvatar || onboardingDone === '1') {
                router.replace('/game-setup?mode=story');
            }
        });
    }, []);

    const handleGenerateCharacter = async () => {
        if (!avatarPrompt.trim() || !user?.uid) return;
        setGenerating(true);
        try {
            const dataUri = await generateAvatarImage(avatarPrompt.trim());
            setAvatarUrl(dataUri);
            await AsyncStorage.setItem(STORY_AVATAR_KEY, dataUri);
        } catch (e: any) {
            Alert.alert('Avatar Error', e.message || 'Failed to generate character. Try a different description.');
        }
        setGenerating(false);
    };

    const handleBeginJourney = async () => {
        await AsyncStorage.setItem(STORY_ONBOARDING_DONE_KEY, '1');
        router.replace('/game-setup?mode=story');
    };

    if (checking) {
        return (
            <ScreenBackground>
                <View style={styles.checking}>
                    <ActivityIndicator color={COLORS.accent} size="large" />
                    <Text style={styles.checkingText}>Loading...</Text>
                </View>
            </ScreenBackground>
        );
    }

    return (
        <ScreenBackground>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                    <View style={styles.backCircle}>
                        <Text style={styles.backArrow}>‹</Text>
                    </View>
                </TouchableOpacity>

                {step === 'story' && (
                    <View style={styles.stepContent}>
                        <Text style={styles.emoji}>🌍</Text>
                        <Text style={styles.title}>Your Story Begins</Text>
                        <Text style={styles.storyText}>
                            The Territory of Care awaits. Five regions — Greenwood, Aqua Bay, Solar Peak, Urban Core, and Wild Haven — need guardians who notice what others overlook.
                        </Text>
                        <Text style={styles.storyText}>
                            You'll explore, take photos, and complete eco-missions. Your progress is yours alone — no one else will see the tiles you conquer. This is your personal journey.
                        </Text>
                        <Text style={styles.storyText}>
                            First, create your character. Describe who you want to be in this world — the AI will bring them to life.
                        </Text>
                        <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep('character')}>
                            <Text style={styles.primaryBtnText}>Create My Character →</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {step === 'character' && (
                    <View style={styles.stepContent}>
                        <Text style={styles.emoji}>✨</Text>
                        <Text style={styles.title}>Create Your Character</Text>
                        <Text style={styles.subtitle}>Describe your eco-hero. The AI will generate an avatar for you.</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="e.g. A young explorer with a leaf crown and green cape"
                            placeholderTextColor="rgba(255,255,255,0.35)"
                            value={avatarPrompt}
                            onChangeText={setAvatarPrompt}
                            editable={!generating}
                            multiline
                        />

                        <TouchableOpacity
                            style={[styles.generateBtn, (!avatarPrompt.trim() || generating) && styles.generateBtnDisabled]}
                            onPress={handleGenerateCharacter}
                            disabled={!avatarPrompt.trim() || generating}
                        >
                            {generating ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <Text style={styles.generateBtnText}>Generate Character</Text>
                            )}
                        </TouchableOpacity>

                        {avatarUrl && (
                            <View style={styles.avatarSection}>
                                <Image source={{ uri: avatarUrl }} style={styles.avatarPreview} />
                                <Text style={styles.avatarHint}>Your character is ready!</Text>
                            </View>
                        )}

                        <TouchableOpacity
                            style={[styles.primaryBtn, styles.beginBtn]}
                            onPress={handleBeginJourney}
                        >
                            <Text style={styles.primaryBtnText}>Begin Journey →</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.skipBtn} onPress={handleBeginJourney}>
                            <Text style={styles.skipBtnText}>Skip character, play now</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </ScrollView>
        </ScreenBackground>
    );
}

const styles = StyleSheet.create({
    checking: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
    },
    checkingText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 15,
    },
    scroll: { flex: 1 },
    content: {
        padding: 24,
        paddingTop: Platform.OS === 'web' ? 24 : 56,
        paddingBottom: 48,
    },
    backBtn: { marginBottom: 24, alignSelf: 'flex-start' },
    backCircle: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
    },
    backArrow: { color: '#FFF', fontSize: 24, fontWeight: '300', marginTop: -2 },
    stepContent: { alignItems: 'center', gap: 20 },
    emoji: { fontSize: 56, marginBottom: 8 },
    title: {
        fontSize: 24, fontWeight: '800', color: '#FFF',
        textAlign: 'center', marginBottom: 8,
    },
    subtitle: {
        fontSize: 14, color: 'rgba(255,255,255,0.6)',
        textAlign: 'center', marginBottom: 8,
    },
    storyText: {
        fontSize: 15, color: 'rgba(255,255,255,0.85)',
        lineHeight: 24, textAlign: 'center', marginBottom: 12,
    },
    input: {
        width: '100%',
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: RADII.lg,
        padding: 16,
        fontSize: 15,
        color: '#FFF',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        minHeight: 100,
        textAlignVertical: 'top',
    },
    generateBtn: {
        backgroundColor: COLORS.primary,
        borderRadius: RADII.lg,
        paddingVertical: 14,
        paddingHorizontal: 24,
        width: '100%',
        alignItems: 'center',
    },
    generateBtnDisabled: { opacity: 0.5 },
    generateBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
    avatarSection: { alignItems: 'center', gap: 12, marginVertical: 8 },
    avatarPreview: {
        width: 100, height: 100,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    avatarHint: { fontSize: 14, color: COLORS.accent, fontWeight: '600' },
    primaryBtn: {
        backgroundColor: COLORS.accent,
        borderRadius: RADII.xl,
        paddingVertical: 16,
        paddingHorizontal: 28,
        width: '100%',
        alignItems: 'center',
        marginTop: 8,
    },
    beginBtn: { marginTop: 16 },
    primaryBtnText: { color: COLORS.textDark, fontSize: 17, fontWeight: '800' },
    skipBtn: { marginTop: 12, padding: 8 },
    skipBtnText: { color: 'rgba(255,255,255,0.5)', fontSize: 14 },
});
