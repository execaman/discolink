import { readFileSync } from "node:fs";
import { defineConfig } from "vite-plus";

const packageJsonString = readFileSync("./package.json", "utf8");
const { name, version, homepage } = JSON.parse(packageJsonString);

const clientInfo = {
  $clientName: `"${name}"`,
  $clientVersion: `"${version}"`,
  $clientHomepage: `"${homepage}"`,
};

export default defineConfig({
  define: clientInfo,
  resolve: { tsconfigPaths: true },
  fmt: {
    arrowParens: "always",
    bracketSpacing: true,
    embeddedLanguageFormatting: "auto",
    endOfLine: "lf",
    experimentalOperatorPosition: "start",
    objectWrap: "preserve",
    printWidth: 120,
    proseWrap: "preserve",
    quoteProps: "as-needed",
    semi: true,
    singleQuote: false,
    tabWidth: 2,
    trailingComma: "es5",
    useTabs: false,
    sortPackageJson: false,
    sortImports: {
      groups: [["builtin", "external"], ["internal", "parent", "sibling", "index"], "type"],
    },
    ignorePatterns: [
      "CHANGELOG.md",
      "pnpm-lock.yaml",
      "/.github/workflows/actions.lock",
      "/docs/src/content/docs/setup/installation.mdx",
    ],
  },
  test: {
    globals: false,
    environment: "node",
    reporters: process.env.GITHUB_ACTIONS ? ["tree", "github-actions"] : ["tree"],
    coverage: {
      enabled: true,
      provider: "v8",
      reportsDirectory: "coverage",
      reporter: ["text", "lcov", "clover", "json"],
      include: [
        "src/functions/utility.ts",
        "src/functions/validation.ts",
        "src/node/rest.ts",
        "src/node/node.ts",
        "src/queue/track.ts",
        "src/queue/playlist.ts",
      ],
    },
  },
  pack: {
    define: clientInfo,
    dts: true,
    exports: false,
    treeshake: true,
    nodeProtocol: true,
    fixedExtension: false,
    outDir: "dist",
    target: "es2025",
    platform: "node",
    entry: "src/index.ts",
    format: ["cjs", "esm"],
    outputOptions: { comments: false },
    deps: { neverBundle: true },
  },
});
