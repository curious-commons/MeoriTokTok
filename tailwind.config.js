/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        quiz: {
          red: {
            DEFAULT: "#EF4444",
            hover: "#DC2626",
            light: "#FEE2E2",
          },
          blue: {
            DEFAULT: "#3B82F6",
            hover: "#2563EB",
            light: "#DBEAFE",
          },
          yellow: {
            DEFAULT: "#F59E0B",
            hover: "#D97706",
            light: "#FEF3C7",
          },
          green: {
            DEFAULT: "#10B981",
            hover: "#059669",
            light: "#D1FAE5",
          },
          purple: {
            DEFAULT: "#8B5CF6",
            light: "#EDE9FE",
          },
        },
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Roboto",
          "sans-serif",
        ],
      },
      keyframes: {
        bounceSoft: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: 1, transform: "scale(1)" },
          "50%": { opacity: 0.85, transform: "scale(1.02)" },
        },
      },
      animation: {
        "bounce-soft": "bounceSoft 2s infinite ease-in-out",
        "pulse-glow": "pulseGlow 1.5s infinite ease-in-out",
      },
    },
  },
  plugins: [],
};

