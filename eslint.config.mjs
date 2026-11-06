import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Aturan pengecekan kode (npm run lint): aturan bawaan Next.js + TypeScript.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Folder/file yang tidak perlu dicek (hasil build dan file otomatis).
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
