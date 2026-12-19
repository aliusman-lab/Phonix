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
        bg: "#DDF5E8",
        primary: "#0052CC",
        ink: "#000000",
        soft: "#C8E7D8",
        onPrimary: "#FFFFFF",
        correct: "#15803D",
        close: "#B45309",
        error: "#B91C1C",
      },
      fontFamily: {
        montserrat: ["Montserrat_800ExtraBold"],
        inter: ["Inter_400Regular"],
        poppins: ["Poppins_600SemiBold"],
      },
    },
  },
  plugins: [],
};
