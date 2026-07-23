/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Press Start 2P"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          50: "#f7f8fb",
          100: "#eceef5",
          200: "#d4d7e6",
          300: "#a9afc8",
          400: "#737a9a",
          500: "#4d537a",
          600: "#363b5e",
          700: "#272b48",
          800: "#181b33",
          900: "#0c0e1f",
        },
        pokeyellow: "#ffcb05",
        pokered: "#ef4444",
        pokeblue: "#3d7dca",
      },
      boxShadow: {
        glow: "0 0 40px -10px rgb(61 125 202 / 0.6)",
      },
      keyframes: {
        reveal: {
          "0%": { opacity: "0", transform: "scale(0.98)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        pop: {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.08)" },
          "100%": { transform: "scale(1)" },
        },
        caretBlink: {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
      },
      animation: {
        reveal: "reveal 0.25s ease-out",
        pop: "pop 0.3s ease-out",
        "caret-blink": "caretBlink 1s step-end infinite",
      },
    },
  },
  plugins: [],
};
