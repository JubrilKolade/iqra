/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./screens/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        "bg-card": "var(--bg-card)",
        gold: "var(--gold)",
        "gold-bright": "var(--gold-bright)",
        "gold-dim": "var(--gold-dim)",
        "gold-ghost": "var(--gold-ghost)",
        "green-dim": "var(--green-dim)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-muted": "var(--text-muted)",
        danger: "var(--danger)",
      },
      borderRadius: {
        card: "24px",
      },
    },
  },
  plugins: [],
};