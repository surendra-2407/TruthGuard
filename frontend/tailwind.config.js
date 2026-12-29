/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./charts/**/*.{js,jsx}",
    "./utils/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#10222f",
        mist: "#edf3f4",
        tide: "#0f766e",
        ember: "#c75c3a",
        sand: "#f4eadb",
        pine: "#114b45"
      },
      fontFamily: {
        sans: ["'Space Grotesk'", "sans-serif"],
        display: ["'Fraunces'", "serif"]
      },
      boxShadow: {
        panel: "0 30px 90px rgba(16, 34, 47, 0.12)"
      },
      backgroundImage: {
        mesh:
          "radial-gradient(circle at top left, rgba(15,118,110,0.25), transparent 38%), radial-gradient(circle at 85% 15%, rgba(199,92,58,0.18), transparent 22%), linear-gradient(135deg, #f4eadb 0%, #edf3f4 45%, #ffffff 100%)"
      }
    }
  },
  plugins: []
};
