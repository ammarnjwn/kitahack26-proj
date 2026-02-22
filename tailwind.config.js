/**
 * ***********************************************************************************
 * VERSION     DATE          AUTHOR    DESCRIPTION
 * v1.0.0      2026-01-27    Ammar     Initial Tailwind configuration
 * v1.1.0      2026-02-17    Azim      Updated content paths for NativeWind components
 * ***********************************************************************************
 */

/** @type {import('tailwindcss').Config} */
//
// module.exports = {
//   // NOTE: Update this to include the paths to all files that contain Nativewind classes.
//   content: ["./App.tsx", "./app/**/*.{js,jsx,ts,tsx}"],
//   presets: [require("nativewind/preset")],
//   theme: {
//     extend: {},
//   },
//   plugins: [],
// };

module.exports = {
  //1.1.0 Azim [S]
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: [
    "./App.tsx",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: "#0C0F1D",
        primary: "#3B82F6",
        secondary: "#FFC857",
        accent: "#10B981",
        card: {
          dark: "rgba(255,255,255,0.08)",
          medium: "rgba(255,255,255,0.12)",
          light: "rgba(255,255,255,0.18)",
        },
        muted: "rgba(255,255,255,0.45)",
        "text-secondary": "rgba(255,255,255,0.7)",
        danger: "#EF4444",
      },
      borderRadius: { xl: "16px", "2xl": "20px", full: "999px" },
    },
  },
  plugins: [],
}; //1.1.0 Azim [E]
