/**
 * Shared screen background — dark space with blinking stars.
 */

import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated } from "react-native";

interface ScreenBackgroundProps {
    children: React.ReactNode;
}

/** A single blinking star */
function Star({ top, left, right, size, delay }: {
    top: string; left?: string; right?: string; size: number; delay: number;
}) {
    const opacity = useRef(new Animated.Value(0.3)).current;

    useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, {
                    toValue: 1,
                    duration: 1200 + Math.random() * 800,
                    delay,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0.15,
                    duration: 1200 + Math.random() * 800,
                    useNativeDriver: true,
                }),
            ])
        );
        animation.start();
        return () => animation.stop();
    }, []);

    return (
        <Animated.View
            style={[
                styles.star,
                {
                    top: top as `${number}%`,
                    width: size,
                    height: size,
                    opacity,
                    ...(left !== undefined ? { left: left as `${number}%` } : {}),
                    ...(right !== undefined ? { right: right as `${number}%` } : {}),
                },
            ]}
        />
    );
}

export function ScreenBackground({ children }: ScreenBackgroundProps) {
    return (
        <View style={styles.container}>
            <Star top="5%" left="10%" size={2.5} delay={0} />
            <Star top="3%" right="20%" size={3} delay={400} />
            <Star top="10%" right="7%" size={2} delay={800} />
            <Star top="16%" left="45%" size={2} delay={200} />
            <Star top="22%" left="8%" size={2.5} delay={600} />
            <Star top="28%" right="30%" size={1.5} delay={1000} />
            <Star top="35%" left="18%" size={2} delay={300} />
            <Star top="42%" right="12%" size={3} delay={700} />
            <Star top="50%" left="5%" size={2} delay={100} />
            <Star top="55%" right="8%" size={1.5} delay={500} />
            <Star top="62%" left="30%" size={2} delay={900} />
            <Star top="68%" right="25%" size={2.5} delay={150} />
            <Star top="75%" left="15%" size={1.5} delay={450} />
            <Star top="80%" left="55%" size={2} delay={750} />
            <Star top="88%" right="18%" size={2} delay={350} />
            <Star top="92%" left="40%" size={1.5} delay={650} />

            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0C0F1D',
    },
    star: {
        position: 'absolute',
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        zIndex: 5,
    },
});
