import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Untrusted email content must only ever be rendered as plain text.
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            "dangerouslySetInnerHTML is banned: email content must be shown as plain text.",
        },
      ],
      // Tokens and email text never go in local storage (the session is an HttpOnly cookie).
      "no-restricted-globals": [
        "error",
        { name: "localStorage", message: "Never store tokens or email text in local storage." },
      ],
      "no-restricted-properties": [
        "error",
        { object: "window", property: "localStorage", message: "Never store tokens or email text in local storage." },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "lib/api/generated/**",
    "public/mockServiceWorker.js",
  ]),
]);

export default eslintConfig;
