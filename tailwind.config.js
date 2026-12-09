/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./mobile/app/**/*.{js,jsx,ts,tsx}",
    "./mobile/src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        phonix: {
          DEFAULT: "#14B8A6",
          dark: "#0F766E",
          mint: "#CCFBF1",
        },
        ink: "#111111",
        grey: "#F3F4F6",
        muted: "#6B7280",
        white: "#FFFFFF",
        correct: "#22C55E",
        close: "#F59E0B",
        error: "#EF4444",
      },
      fontFamily: {
        poppins: ["Poppins_400Regular"],
        "poppins-medium": ["Poppins_500Medium"],
        "poppins-semibold": ["Poppins_600SemiBold"],
        "poppins-bold": ["Poppins_700Bold"],
      },
    },
  },
  plugins: [],
};
