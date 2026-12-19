import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Aturan batas modul (docs/ARSITEKTUR.md bagian 2):
// - modul lain hanya boleh diimpor lewat index.ts-nya (@/modules/<nama>)
// - core tidak boleh bergantung pada modules atau app
const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [".next/**", "node_modules/**", "next-env.d.ts", "src/core/db/types.generated.ts", "docs/**"],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["@/modules/*/*", "!@/modules/*/ui"],
          message: "Impor modul lain hanya lewat @/modules/<nama> (logika/data) atau @/modules/<nama>/ui (khusus app/).",
        }],
      }],
    },
  },
  {
    // Tes boleh menyiapkan data lewat service modul lain secara langsung.
    files: ["src/**/__tests__/**/*.ts", "tests/**/*.ts"],
    rules: { "no-restricted-imports": "off" },
  },
  {
    files: ["src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["@/modules/*", "@/app/*", "@/components/*"],
          message: "core/ adalah infrastruktur: tidak boleh bergantung pada modules/, app/, atau components/.",
        }],
      }],
    },
  },
];

export default config;
