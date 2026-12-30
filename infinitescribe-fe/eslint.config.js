import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import unicorn from 'eslint-plugin-unicorn'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const featureImportMessage =
  'Import a feature through its public entry point (for example "@/features/transcription"). Deep imports are only allowed inside the feature itself, using relative paths.'

const namingConventionRules = [
  {
    selector: 'function',
    format: ['camelCase', 'PascalCase'],
  },
  {
    selector: 'variable',
    format: ['camelCase', 'PascalCase', 'UPPER_CASE'],
    leadingUnderscore: 'allow',
    trailingUnderscore: 'allow',
  },
  {
    selector: 'parameter',
    format: ['camelCase', 'PascalCase'],
    leadingUnderscore: 'allow',
  },
  {
    selector: 'typeLike',
    format: ['PascalCase'],
  },
  {
    selector: 'import',
    format: ['camelCase', 'PascalCase'],
  },
]

/**
 * Block deep feature imports from anywhere except inside the feature itself.
 * Alias and relative forms are both covered, and an explicit `index` entry is
 * still allowed so the public API can be imported by name.
 */
const featureBoundaryRules = [
  'error',
  {
    patterns: [
      {
        regex: '^@/features/[^/]+/(?!index$).+',
        message: featureImportMessage,
      },
      {
        regex: '^\\.{1,2}/(?:[^/]+/)*features/[^/]+/(?!index$).+',
        message: featureImportMessage,
      },
    ],
  },
]

/**
 * Component files narrow the `function` selector to PascalCase. The base entry
 * must be removed because naming-convention uses the first matching config and
 * equal-weight entries keep declaration order.
 */
const componentNamingRules = [
  ...namingConventionRules.filter((rule) => rule.selector !== 'function'),
  { selector: 'function', format: ['PascalCase'] },
]

export default tseslint.config(
  {
    ignores: ['dist', 'node_modules', 'coverage'],
  },
  js.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
      react.configs.flat.recommended,
      react.configs.flat['jsx-runtime'],
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      'react-refresh': reactRefresh,
      unicorn,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      'react-refresh/only-export-components': [
        'error',
        { allowConstantExport: true },
      ],
      'react/jsx-pascal-case': 'error',
      'react/prop-types': 'off',

      'unicorn/filename-case': [
        'error',
        {
          case: 'kebabCase',
          ignore: [/^vite-env\.d\.ts$/],
        },
      ],

      '@typescript-eslint/naming-convention': [
        'error',
        ...namingConventionRules,
      ],

      'no-restricted-imports': featureBoundaryRules,
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      // Component declarations live under components/, so names are PascalCase.
      '@typescript-eslint/naming-convention': [
        'error',
        ...componentNamingRules,
      ],
    },
  },
  {
    files: [
      'src/features/*/components/**/*.tsx',
      'src/features/*/context/**/*.tsx',
      'src/providers/**/*.tsx',
    ],
    ignores: ['**/*.test.{ts,tsx}'],
    rules: {
      // Components in feature folders, feature contexts, and providers follow the same naming rule.
      '@typescript-eslint/naming-convention': [
        'error',
        ...componentNamingRules,
      ],
    },
  },
  {
    files: ['src/views/**/*.{ts,tsx}'],
    rules: {
      // Views are components whether declared as functions or arrow functions.
      '@typescript-eslint/naming-convention': [
        'error',
        ...componentNamingRules,
        {
          selector: 'variable',
          types: ['function'],
          modifiers: ['global'],
          format: ['PascalCase'],
        },
      ],
    },
  },
  {
    files: ['src/components/ui/**/*.{ts,tsx}'],
    rules: {
      // shadcn/ui primitives export variants alongside their components.
      'react-refresh/only-export-components': 'off',
    },
  },
  prettier,
)
