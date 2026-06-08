import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        light: {
          text: "#020117",
          background: "#f8f7ff",
          primary: "#5749da",
          secondary: "#f2f0ff",
          accent: "#f64ad2",
        },
        dark: {
          text: "#e8e7fe",
          background: "#01000a",
          primary: "#3425b6",
          secondary: "#02000f",
          accent: "#b4088f",
        },
      },
      fontFamily: {
        editorialThin: ["Editorial-Thin"],
        editorialUltraLight: ["Editorial-UltraLight"],
        editorialLight: ["Editorial-Light"],
        editorialRegular: ["Editorial-Regular"],
        editorialMedium: ["Editorial-Medium"],
        editorialBold: ["Editorial-Bold"],
        editorialUltraBold: ["Editorial-UltraBold"],
        editorialHeavy: ["Editorial-Heavy"],

        saansRegular: ["Saans-Regular"],
        saansMedium: ["Saans-Medium"],
        saansSemiBold: ["Saans-SemiBold"],
        saansBold: ["Saans-Bold"],
        saansHeavy: ["Saans-Heavy"],
        saansItalic: ["Saans-Italic"],
        saansMediumItalic: ["Saans-MediumItalic"],
        saansSemiBoldItalic: ["Saans-SemiBoldItalic"],
        saansBoldItalic: ["Saans-BoldItalic"],
      },
    },
  },
  plugins: [],
};

export default config;
