module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  extends: [
    'eslint:recommended',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs', 'tailwind.config.js', 'postcss.config.js'],
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    // Core ESLint does not count JSX references without eslint-plugin-react.
    'no-unused-vars': 'off',
  },
  overrides: [
    {
      files: ['vite.config.js'],
      env: { node: true },
    },
    {
      // Route modules export a router config and lazy wrappers, not components.
      files: ['src/routes/**/*.jsx'],
      rules: { 'react-refresh/only-export-components': 'off' },
    },
  ],
}
