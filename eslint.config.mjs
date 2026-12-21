import tseslint from "typescript-eslint";

export default [
  { ignores: ["dist/**", ".cloudflare/**", "firstlook-scaffold/**"] },
  ...tseslint.configs.recommended,
];
