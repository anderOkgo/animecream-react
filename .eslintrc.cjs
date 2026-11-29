/* eslint-env node */

module.exports = {
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
    // Only one file in this codebase (TablePagination.jsx) uses PropTypes,
    // and `prop-types` isn't even a declared dependency (present in
    // node_modules only as someone else's transitive dep) -- there's no
    // real project-wide convention here. Enforcing this rule now would mean
    // annotating every other component from scratch, a much larger
    // migration than "wire up the linter that's already installed."
    'react/prop-types': 'off',
    // Destructuring-to-omit-a-key (`const { _reverse, ...rest } = body`) is
    // used deliberately in a few places; underscore-prefixed names mark
    // that intent explicitly, so exempt them instead of flagging as dead.
    'no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
  },
  overrides: [
    {
      // Vitest's globals: true exposes describe/it/expect/vi at runtime;
      // Jest's env covers the same API surface for lint purposes.
      files: ['**/*.test.jsx', '**/*.test.js'],
      env: { jest: true },
    },
    {
      // Playwright specs run in Node (not the browser) and read
      // process.env for E2E credentials.
      files: ['test/e2e/**/*.spec.js'],
      env: { node: true, browser: false },
    },
    {
      // Complexity cap (playbook v2.13, proposals/20261129-playbook-v2.13-ub-mode.md in
      // module-docs). Every function in src stays at cyclomatic complexity 10 or less. At 100%
      // coverage this is the same as CRAP < 10.
      files: ['src/**/*.js', 'src/**/*.jsx'],
      rules: { complexity: ['error', 10] },
    },
    // Ratchet: files that were already above 10 on 2026-11-29 are capped at their highest
    // function, so they cannot get worse. Lower a ceiling when a refactor lowers the file's
    // maximum; remove the file from this list when it reaches 10.
    { files: ['src/Components/Admin/AdminPanel.jsx'], rules: { complexity: ['error', 51] } },
    { files: ['src/Components/MyLists/ListManager.jsx'], rules: { complexity: ['error', 35] } },
    { files: ['src/Components/Home/Home.jsx'], rules: { complexity: ['error', 34] } },
    { files: ['src/helpers/catalogStorage.js'], rules: { complexity: ['error', 24] } },
    { files: ['src/Components/CardRow/CardRow.jsx'], rules: { complexity: ['error', 22] } },
    { files: ['src/Components/Tab/Tab.jsx'], rules: { complexity: ['error', 19] } },
    { files: ['src/App.jsx', 'src/helpers/helpHttp.js'], rules: { complexity: ['error', 13] } },
  ],
}
