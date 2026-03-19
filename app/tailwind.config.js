/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./screens/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: "#050C05",
        "bg-card": "#0A180A",
        gold: "#C6A55C",
        "gold-bright": "#EAD196",
        "gold-dim": "#8A6D3B",
        "gold-ghost": "rgba(198, 165, 92, 0.15)",
        "green-dim": "#1A2E1A",
        "text-primary": "#F5F5F5",
        "text-secondary": "#A8B8A8",
        "text-muted": "#607060",
        danger: "#FF4D4D",
      },
      borderRadius: {
        card: "24px",
      },
    },
  },
  plugins: [],
};
