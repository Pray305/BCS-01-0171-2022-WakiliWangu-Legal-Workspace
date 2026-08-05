/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#05191d",
        ocean: "#00a896",
        sand: "#0a2e33",
        ember: "#00f5d4",
        mint: "#00f5d4"
      },
      boxShadow: {
        card: "0 16px 40px -22px rgba(13, 27, 42, 0.45)"
      },
      keyframes: {
        rise: {
          "0%": { opacity: 0, transform: "translateY(20px)" },
          "100%": { opacity: 1, transform: "translateY(0)" }
        }
      },
      animation: {
        rise: "rise 550ms ease forwards"
      }
    }
  },
  plugins: []
};
