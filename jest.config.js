module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/mobile/src/**/__tests__/**/*.test.ts"],
  modulePathIgnorePatterns: ["<rootDir>/.kilo/"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/mobile/src/$1",
  },
};
