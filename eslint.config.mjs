import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Las carátulas vienen del CDN de AniList ya redimensionadas; servirlas
      // directamente evita pasar todo el tráfico de imágenes por nuestro servidor.
      "@next/next/no-img-element": "off",
    },
  },
  {
    ignores: [".next/**", "node_modules/**", "out/**", "public/sw.js", "next-env.d.ts"],
  },
];

export default config;
