import { defineConfig, globalIgnores } from "eslint/config";
import reactNativePlugin from "eslint-plugin-react-native";
import tsPlugin from "@typescript-eslint/eslint-plugin";

// Use require for CommonJS eslint-config-expo
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const expoConfig = require("eslint-config-expo/flat");

export default defineConfig([
  expoConfig,

  // React Native specific overrides
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    plugins: {
      "react-native": reactNativePlugin,
      "@typescript-eslint": tsPlugin,
    },
    rules: {
       
      // jsx-a11y is for web, not React Native (RN uses accessibilityLabel, not alt)
      "jsx-a11y/alt-text": "off",
      "jsx-a11y/accessible-emoji": "off",

      // React Native requires require() for static images
      "@typescript-eslint/no-require-imports": "off",

      // TypeScript - catch unused vars but allow _prefixed
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],

      // Discourage 'any' but don't block builds
      "@typescript-eslint/no-explicit-any": "warn",

      // React - require display names for debugging
      "react/display-name": "error",

      // React Hooks - enforce rules of hooks
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // Allow setState in useEffect - common pattern for data fetching
      "react/no-set-state-in-use-effect": "off",

      // React Native specific
      "react-native/no-unused-styles": "warn",
      "react-native/no-inline-styles": "off", // common in RN
      "react-native/no-color-literals": "off",
      "react-native/split-platform-components": "off",

      // General
"no-console": ["warn", { allow: ["error", "warn", "info", "log"] }],      "no-duplicate-imports": "warn",
    },
  },

  globalIgnores([
    "node_modules/**",
    ".expo/**",
    "dist/**",
    "build/**",
    "android/**",
    "ios/**",
    "*.config.js",
    "*.config.ts",
    "expo-env.d.ts",
    "nativewind-env.d.ts",
  ]),
]);
