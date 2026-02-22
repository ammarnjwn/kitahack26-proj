/**
 * Custom styled icon components for the app.
 * All dimensions are proportional to the `size` prop for proper scaling.
 * Uses View-based designs for crisp, resolution-independent rendering.
 */

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { COLORS, RADII } from "./theme";

interface IconProps {
    size?: number;
}

/** Earth icon — layered circle with continents hint */
export function EarthIcon({ size = 120 }: IconProps) {
    return (
        <View
            style={[styles.earthOuter, { width: size, height: size, borderRadius: size / 2 }]}
            accessibilityLabel="Earth"
            accessibilityRole="image"
        >
            <View style={[styles.earthInner, { width: size * 0.85, height: size * 0.85, borderRadius: size * 0.425 }]}>
                <View style={{
                    position: 'absolute', backgroundColor: '#27AE60',
                    width: size * 0.3, height: size * 0.25, borderRadius: size * 0.1,
                    top: size * 0.15, left: size * 0.15,
                }} />
                <View style={{
                    position: 'absolute', backgroundColor: '#2ECC71',
                    width: size * 0.22, height: size * 0.2, borderRadius: size * 0.08,
                    bottom: size * 0.2, right: size * 0.15,
                }} />
                <View style={{
                    position: 'absolute', backgroundColor: '#27AE60',
                    width: size * 0.15, height: size * 0.12, borderRadius: size * 0.05,
                    top: size * 0.35, right: size * 0.25,
                }} />
                {/* Shine */}
                <View style={{
                    position: 'absolute', backgroundColor: 'rgba(255,255,255,0.15)',
                    width: size * 0.2, height: size * 0.35, borderRadius: size * 0.15,
                    top: size * 0.08, left: size * 0.12,
                }} />
            </View>
        </View>
    );
}

/** Missions icon — controller shape (fully proportional) */
export function MissionsIcon({ size = 48 }: IconProps) {
    const r = size * 0.3;
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: r, backgroundColor: COLORS.primary }]}
            accessibilityLabel="Missions"
            accessibilityRole="image"
        >
            {/* D-pad */}
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.9)',
                width: size * 0.33, height: size * 0.1, borderRadius: 1,
                left: size * 0.15, top: size * 0.42,
            }} />
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.9)',
                width: size * 0.1, height: size * 0.33, borderRadius: 1,
                left: size * 0.27, top: size * 0.3,
            }} />
            {/* Buttons */}
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.85)',
                width: size * 0.1, height: size * 0.1, borderRadius: size * 0.05,
                right: size * 0.17, top: size * 0.3,
            }} />
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.85)',
                width: size * 0.1, height: size * 0.1, borderRadius: size * 0.05,
                right: size * 0.3, top: size * 0.45,
            }} />
        </View>
    );
}

/** Market icon — bag shape (fully proportional, no emoji) */
export function MarketIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: COLORS.accent }]}
            accessibilityLabel="Market"
            accessibilityRole="image"
        >
            {/* Bag body */}
            <View style={{
                width: size * 0.46, height: size * 0.38,
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderRadius: size * 0.08,
                borderTopLeftRadius: size * 0.04,
                borderTopRightRadius: size * 0.04,
                marginTop: size * 0.12,
            }} />
            {/* Handle */}
            <View style={{
                position: 'absolute', top: size * 0.12,
                width: size * 0.29, height: size * 0.17,
                borderRadius: size * 0.15,
                borderWidth: size * 0.05,
                borderColor: 'rgba(255,255,255,0.9)',
                backgroundColor: 'transparent',
                borderBottomWidth: 0,
            }} />
            {/* Leaf shape (View, not emoji) */}
            <View style={{
                position: 'absolute', top: size * 0.12, right: size * 0.15,
                width: size * 0.15, height: size * 0.22,
                backgroundColor: '#2ECC71',
                borderTopLeftRadius: size * 0.1,
                borderBottomRightRadius: size * 0.1,
                transform: [{ rotate: '-15deg' }],
            }} />
        </View>
    );
}

/** Trophy icon — cup shape (fully proportional) */
export function TrophyIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: COLORS.warning }]}
            accessibilityLabel="Rankings"
            accessibilityRole="image"
        >
            <View style={{
                width: size * 0.38, height: size * 0.29,
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderBottomLeftRadius: size * 0.19,
                borderBottomRightRadius: size * 0.19,
                borderTopLeftRadius: size * 0.06,
                borderTopRightRadius: size * 0.06,
            }} />
            <View style={{
                width: size * 0.08, height: size * 0.12,
                backgroundColor: 'rgba(255,255,255,0.8)',
            }} />
            <View style={{
                width: size * 0.29, height: size * 0.06,
                backgroundColor: 'rgba(255,255,255,0.8)',
                borderRadius: size * 0.03,
            }} />
            <Text style={{
                position: 'absolute', top: size * 0.18, fontSize: size * 0.2,
                color: COLORS.warning,
            }}>★</Text>
        </View>
    );
}

/** Social/Community icon — people silhouettes (fully proportional) */
export function SocialIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: COLORS.dotPurple }]}
            accessibilityLabel="Social"
            accessibilityRole="image"
        >
            {/* Person 1 */}
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.9)',
                width: size * 0.21, height: size * 0.21, borderRadius: size * 0.11,
                left: size * 0.2, top: size * 0.18,
            }} />
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.7)',
                width: size * 0.29, height: size * 0.25,
                borderTopLeftRadius: size * 0.14,
                borderTopRightRadius: size * 0.14,
                left: size * 0.16, top: size * 0.42,
            }} />
            {/* Person 2 */}
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.75)',
                width: size * 0.19, height: size * 0.19, borderRadius: size * 0.1,
                right: size * 0.18, top: size * 0.25,
            }} />
            <View style={{
                position: 'absolute', backgroundColor: 'rgba(255,255,255,0.55)',
                width: size * 0.27, height: size * 0.21,
                borderTopLeftRadius: size * 0.13,
                borderTopRightRadius: size * 0.13,
                right: size * 0.14, top: size * 0.48,
            }} />
        </View>
    );
}

/** Rocket icon (fully proportional) */
export function RocketIcon({ size = 32 }: IconProps) {
    return (
        <View
            style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
            accessibilityLabel="Rocket"
            accessibilityRole="image"
        >
            <View style={{
                position: 'absolute', backgroundColor: '#E0E0E0',
                height: size * 0.6, width: size * 0.25, borderRadius: size * 0.1,
            }} />
            <View style={{
                position: 'absolute', top: size * 0.08, width: 0, height: 0,
                borderLeftWidth: size * 0.125, borderRightWidth: size * 0.125,
                borderBottomWidth: size * 0.2,
                borderLeftColor: 'transparent', borderRightColor: 'transparent',
                borderBottomColor: '#FF6B6B',
            }} />
            <View style={{
                position: 'absolute', bottom: size * 0.1,
                width: size * 0.22, height: size * 0.28,
                backgroundColor: '#FFC857',
                borderBottomLeftRadius: size * 0.15,
                borderBottomRightRadius: size * 0.15,
            }} />
        </View>
    );
}

/** Leaf icon (fully proportional) */
export function LeafIcon({ size = 28 }: IconProps) {
    return (
        <View
            style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
            accessibilityLabel="Leaf"
            accessibilityRole="image"
        >
            <View style={{
                position: 'absolute', backgroundColor: '#27AE60',
                width: size * 0.5, height: size * 0.7,
                borderTopLeftRadius: size * 0.35,
                borderBottomRightRadius: size * 0.35,
            }} />
            <View style={{
                position: 'absolute', bottom: 0,
                width: size * 0.07, height: size * 0.3,
                backgroundColor: '#2D6A4F',
            }} />
        </View>
    );
}

/** Seedling icon (fully proportional) */
export function SeedlingIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: RADII.lg, backgroundColor: COLORS.primary }]}
            accessibilityLabel="Seedling"
            accessibilityRole="image"
        >
            <View style={{
                position: 'absolute', bottom: size * 0.17,
                width: size * 0.06, height: size * 0.38,
                backgroundColor: '#27AE60',
            }} />
            <View style={{
                position: 'absolute', backgroundColor: '#2ECC71',
                width: size * 0.25, height: size * 0.17,
                borderTopLeftRadius: size * 0.2,
                borderBottomRightRadius: size * 0.2,
                top: size * 0.21, left: size * 0.46,
                transform: [{ rotate: '-20deg' }],
            }} />
            <View style={{
                position: 'absolute', backgroundColor: '#27AE60',
                width: size * 0.21, height: size * 0.15,
                borderTopRightRadius: size * 0.2,
                borderBottomLeftRadius: size * 0.2,
                top: size * 0.33, right: size * 0.46,
                transform: [{ rotate: '15deg' }],
            }} />
        </View>
    );
}

/** Sparkle icon (fully proportional) */
export function SparkleIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: RADII.lg, backgroundColor: COLORS.accent }]}
            accessibilityLabel="Sparkle"
            accessibilityRole="image"
        >
            <View style={{
                width: size * 0.17, height: size * 0.17,
                borderRadius: size * 0.08, backgroundColor: '#FFF',
            }} />
            {[0, 45, 90, 135].map((deg) => (
                <View key={deg} style={{
                    position: 'absolute',
                    width: size * 0.04, height: size * 0.46,
                    backgroundColor: 'rgba(255,255,255,0.5)',
                    borderRadius: 1,
                    transform: [{ rotate: `${deg}deg` }],
                }} />
            ))}
        </View>
    );
}

/** Water drop icon (fully proportional) */
export function WaterIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: RADII.md, backgroundColor: 'rgba(46,134,222,0.2)' }]}
            accessibilityLabel="Water"
            accessibilityRole="image"
        >
            <View style={{
                width: size * 0.38, height: size * 0.5,
                backgroundColor: '#2E86DE',
                borderBottomLeftRadius: size * 0.25,
                borderBottomRightRadius: size * 0.25,
                borderTopLeftRadius: size * 0.06,
                borderTopRightRadius: size * 0.06,
            }} />
        </View>
    );
}

/** Recycle icon (fully proportional) */
export function RecycleIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={[styles.iconBase, { width: size, height: size, borderRadius: RADII.md, backgroundColor: 'rgba(39,174,96,0.2)' }]}
            accessibilityLabel="Recycle"
            accessibilityRole="image"
        >
            <View style={{
                position: 'absolute', top: size * 0.29,
                width: size * 0.25, height: size * 0.08, borderRadius: 2,
                backgroundColor: '#27AE60',
            }} />
            <View style={{
                position: 'absolute', left: size * 0.21, top: size * 0.46,
                width: size * 0.25, height: size * 0.08, borderRadius: 2,
                backgroundColor: '#2ECC71',
                transform: [{ rotate: '120deg' }],
            }} />
            <View style={{
                position: 'absolute', right: size * 0.21, top: size * 0.46,
                width: size * 0.25, height: size * 0.08, borderRadius: 2,
                backgroundColor: '#27AE60',
                transform: [{ rotate: '-120deg' }],
            }} />
        </View>
    );
}

/** Diamond/Points icon (fully proportional) */
export function DiamondIcon({ size = 48 }: IconProps) {
    return (
        <View
            style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
            accessibilityLabel="Points"
            accessibilityRole="image"
        >
            <View style={{
                width: size * 0.5, height: size * 0.25,
                backgroundColor: '#5DADE2',
                borderTopLeftRadius: size * 0.06,
                borderTopRightRadius: size * 0.06,
            }} />
            <View style={{
                width: 0, height: 0,
                borderLeftWidth: size * 0.25,
                borderRightWidth: size * 0.25,
                borderTopWidth: size * 0.33,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderTopColor: '#3498DB',
            }} />
        </View>
    );
}

const styles = StyleSheet.create({
    earthOuter: {
        backgroundColor: '#1a3a5c',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: 'rgba(79,142,247,0.25)',
    },
    earthInner: {
        backgroundColor: '#2E86DE',
        overflow: 'hidden',
    },
    iconBase: {
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
});
