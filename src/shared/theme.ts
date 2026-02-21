/**
 * Shared design system for the Territory of Care app.
 * Dark space theme with white frosted cards.
 */

export const COLORS = {
    // Base
    background: '#0C0F1D',           // Near-black dark blue

    // Gradient palette (kept for compatibility)
    gradientStart: '#0C0F1D',
    gradientMid: '#141830',
    gradientEnd: '#0C0F1D',

    // Accent colors
    primary: '#3B82F6',              // Bright blue
    primaryLight: '#60A5FA',
    secondary: '#FFC857',            // Warm gold
    accent: '#10B981',               // Emerald green
    accentLight: '#34D399',

    // Surface / Card colors
    cardDark: 'rgba(255,255,255,0.08)',
    cardMedium: 'rgba(255,255,255,0.12)',
    cardLight: 'rgba(255,255,255,0.18)',
    cardWhite: '#FFFFFF',
    glass: 'rgba(255,255,255,0.10)',
    glassWhite: 'rgba(255,255,255,0.92)',

    // Text
    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(255,255,255,0.7)',
    textMuted: 'rgba(255,255,255,0.45)',
    textDark: '#1E293B',
    textDarkSecondary: '#64748B',

    // Status
    danger: '#EF4444',
    dangerLight: '#FEF2F2',
    success: '#10B981',
    successLight: '#D1FAE5',
    warning: '#F59E0B',

    // Decorative dots
    dotBlue: '#60A5FA',
    dotGreen: '#34D399',
    dotOrange: '#FBBF24',
    dotPurple: '#A78BFA',
} as const;

export const SHADOWS = {
    card: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
    },
    button: {
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 6,
    },
    glow: {
        shadowColor: '#60A5FA',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 24,
        elevation: 10,
    },
    soft: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
} as const;

export const SPACING = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
} as const;

export const RADII = {
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    full: 999,
} as const;
