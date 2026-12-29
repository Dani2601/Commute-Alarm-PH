module.exports = {
  preset: '@react-native/jest-preset',
  collectCoverageFrom: ['App.tsx', 'src/**/*.{ts,tsx}', '!src/**/*.d.ts'],
  coverageReporters: ['text', 'html', 'lcovonly', 'json-summary'],
  moduleNameMapper: {
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*|react-redux|redux|immer|reselect|@reduxjs|lucide-react-native|nanoid|use-latest-callback)/)',
  ],
};
