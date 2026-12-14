import { createVuetify } from "vuetify";
import { uk } from "vuetify/locale";

const storedTheme = localStorage.getItem("theme");
const defaultTheme = storedTheme === "dark" ? "dark" : "light";

export default createVuetify({
  locale: {
    locale: "uk",
    fallback: "en",
    messages: { uk },
  },
  theme: {
    defaultTheme,
    themes: {
      light: {
        dark: false,
        colors: {
          primary: "#1e5aa8",
          secondary: "#546e7a",
          accent: "#00897b",
          background: "#f4f6f8",
          surface: "#ffffff",
        },
      },
      dark: {
        dark: true,
        colors: {
          primary: "#90caf9",
          secondary: "#b0bec5",
          accent: "#4db6ac",
          background: "#121212",
          surface: "#1e1e1e",
        },
      },
    },
  },
  defaults: {
    VCard: { rounded: "lg" },
    VBtn: { rounded: "lg" },
    VTextField: { variant: "outlined", density: "comfortable" },
    VSelect: { variant: "outlined", density: "comfortable" },
  },
});
