import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores([
    ".next/**", "out/**", "dist/**", "build/**", "coverage/**",
    "playwright-report/**", "blob-report/**", "test-results/**",
    ".vercel/**", "next-env.d.ts",
  ]),
]);
