// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright Configuration for OrangeHRM Testing
 * 
 * This configuration provides comprehensive test execution settings
 * with multiple browser support, reporting, and CI/CD integration.
 */

export default defineConfig({
  // Test directory
  testDir: './tests',
  
  // Test file patterns
  testMatch: [
    '**/*.(test|spec).(js|ts|mjs)',
    '**/test-*.ts',
    '**/spec-*.ts'
  ],

  // Global test timeout
  timeout: 60000,

  // Expect timeout for assertions
  expect: {
    timeout: 10000
  },

  // Fail the build on CI if you accidentally left test.only in the source code
  forbidOnly: !!process.env.CI,

  // Retry on CI only
  retries: process.env.CI ? 2 : 0,

  // Opt out of parallel tests on CI
  workers: process.env.CI ? 1 : undefined,

  // Reporter configuration
  reporter: [
    ['html', { outputFolder: 'test-results/html-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['list'],
    ...(process.env.CI ? [['github']] : [])
  ],

  // Global test settings
  use: {
    // Base URL for all tests
    baseURL: 'https://opensource-demo.orangehrmlive.com',

    // Browser context options
    viewport: { width: 1920, height: 1080 },
    ignoreHTTPSErrors: true,
    
    // Artifacts
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',

    // Timeouts
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },

  // Test output directory
  outputDir: 'test-results/',

  // Global setup and teardown
  globalSetup: require.resolve('./tests/global-setup.ts'),
  globalTeardown: require.resolve('./tests/global-teardown.ts'),

  // Projects for different browsers and configurations
  projects: [
    // Desktop Browsers
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        // Additional Chrome-specific settings
        launchOptions: {
          args: [
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-sandbox'
          ]
        }
      },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    // Mobile Browsers
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },

    // Different screen resolutions
    {
      name: 'Desktop Large',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 }
      }
    },
    {
      name: 'Desktop Small',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1366, height: 768 }
      }
    },

    // Security Testing Profile
    {
      name: 'Security Tests',
      testMatch: '**/security.test.ts',
      use: {
        ...devices['Desktop Chrome'],
        // Specific settings for security tests
        extraHTTPHeaders: {
          'X-Test-Type': 'security'
        }
      }
    }
  ],

  // Development server (if needed)
  webServer: process.env.LOCAL_TESTING ? {
    command: 'npm run dev',
    port: 3000,
    reuseExistingServer: !process.env.CI,
  } : undefined,
});

// =============================================================================
// package.json
// =============================================================================

const packageJson = {
  "name": "orangehrm-playwright-tests",
  "version": "1.0.0",
  "description": "Automated testing suite for OrangeHRM login functionality",
  "main": "index.js",
  "scripts": {
    "test": "playwright test",
    "test:headed": "playwright test --headed",
    "test:debug": "playwright test --debug",
    "test:ui": "playwright test --ui",
    "test:security": "playwright test --project='Security Tests'",
    "test:mobile": "playwright test --project='Mobile Chrome' --project='Mobile Safari'",
    "test:cross-browser": "playwright test --project=chromium --project=firefox --project=webkit",
    "test:report": "playwright show-report",
    "test:install": "playwright install",
    "test:install-deps": "playwright install-deps",
    "lint": "eslint tests/ --ext .ts,.js",
    "format": "prettier --write tests/",
    "ci": "npm run lint && npm run test:cross-browser"
  },
  "keywords": [
    "playwright",
    "testing",
    "automation",
    "orangehrm",
    "e2e",
    "security-testing"
  ],
  "author": "Test Automation Team",
  "license": "MIT",
  "devDependencies": {
    "@playwright/test": "^1.40.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0",
    "eslint": "^8.0.0",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0",
    "prettier": "^3.0.0"
  },
  "dependencies": {
    "dotenv": "^16.0.0"
  }
};

// =============================================================================
// Global Setup and Teardown
// =============================================================================

// tests/global-setup.ts
export async function globalSetup() {
  console.log('🚀 Starting OrangeHRM Test Suite Setup...');
  
  // Create screenshots directory
  const fs = require('fs');
  const path = require('path');
  
  const screenshotsDir = path.join(__dirname, '../screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }
  
  // Environment validation
  const requiredEnvVars = [];
  const missingVars = requiredEnvVars.filter(env => !process.env[env]);
  
  if (missingVars.length > 0) {
    console.warn(`⚠️  Missing environment variables: ${missingVars.join(', ')}`);
  }
  
  // Pre-test health check (optional)
  try {
    const fetch = require('node-fetch');
    const response = await fetch('https://opensource-demo.orangehrmlive.com/web/index.php/auth/login');
    if (!response.ok) {
      throw new Error(`Application health check failed: ${response.status}`);
    }
    console.log('✅ Application health check passed');
  } catch (error) {
    console.warn(`⚠️  Application health check failed: ${error.message}`);
  }
  
  console.log('✅ Global setup completed');
}

// tests/global-teardown.ts
export async function globalTeardown() {
  console.log('🧹 Running Global Teardown...');
  
  // Generate test summary
  const fs = require('fs');
  const path = require('path');
  
  const resultsPath = path.join(__dirname, '../test-results/results.json');
  if (fs.existsSync(resultsPath)) {
    const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
    const stats = {
      total: results.suites.reduce((acc, suite) => acc + suite.specs.length, 0),
      passed: results.suites.reduce((acc, suite) => 
        acc + suite.specs.filter(spec => spec.ok).length, 0),
      failed: results.suites.reduce((acc, suite) => 
        acc + suite.specs.filter(spec => !spec.ok).length, 0)
    };
    
    console.log(`📊 Test Summary: ${stats.passed}/${stats.total} passed, ${stats.failed} failed`);
  }
  
  console.log('✅ Global teardown completed');
}

// =============================================================================
// ESLint Configuration
// =============================================================================

// .eslintrc.js
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: [
    'eslint:recommended',
    '@typescript-eslint/recommended',
  ],
  env: {
    node: true,
    es2022: true,
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  rules: {
    '@typescript-eslint/no-unused-vars': 'error',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/no-explicit-any': 'warn',
    'prefer-const': 'error',
    'no-console': 'warn',
  },
  ignorePatterns: [
    'test-results/',
    'playwright-report/',
    'node_modules/'
  ]
};

// =============================================================================
// Prettier Configuration
// =============================================================================

// .prettierrc
const prettierConfig = {
  semi: true,
  trailingComma: 'es5',
  singleQuote: true,
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
};

// =============================================================================
// GitHub Actions CI/CD
// =============================================================================

// .github/workflows/playwright.yml
const githubWorkflow = `
name: Playwright Tests

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]
  schedule:
    # Run tests daily at 6 AM UTC
    - cron: '0 6 * * *'

jobs:
  test:
    timeout-minutes: 60
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        browser: [chromium, firefox, webkit]
    
    steps:
    - uses: actions/checkout@v4
    
    - uses: actions/setup-node@v4
      with:
        node-version: '20'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Install Playwright browsers
      run: npx playwright install --with-deps \${{ matrix.browser }}
    
    - name: Run Playwright tests
      run: npx playwright test --project=\${{ matrix.browser }}
      env:
        CI: true
    
    - name: Upload test results
      uses: actions/upload-artifact@v4
      if: always()
      with:
        name: playwright-report-\${{ matrix.browser }}
        path: test-results/
        retention-days: 30
    
    - name: Upload HTML report
      uses: actions/upload-artifact@v4
      if: always()
      with:
        name: playwright-html-report-\${{ matrix.browser }}
        path: test-results/html-report/
        retention-days: 30

  security-scan:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    
    - uses: actions/setup-node@v4
      with:
        node-version: '20'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Install Playwright browsers
      run: npx playwright install chromium
    
    - name: Run security tests
      run: npx playwright test --project="Security Tests"
    
    - name: Upload security test results
      uses: actions/upload-artifact@v4
      if: always()
      with:
        name: security-test-results
        path: test-results/
        retention-days: 90
`;

// =============================================================================
// Docker Configuration
// =============================================================================

// Dockerfile
const dockerfile = `
FROM mcr.microsoft.com/playwright:v1.40.0-focal

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy test files
COPY . .

# Run tests
CMD ["npx", "playwright", "test"]
`;

// docker-compose.yml
const dockerCompose = `
version: '3.8'

services:
  playwright-tests:
    build: .
    environment:
      - CI=true
    volumes:
      - ./test-results:/app/test-results
      - ./screenshots:/app/screenshots
    command: npm run test:cross-browser
    
  playwright-ui:
    build: .
    ports:
      - "9323:9323"
    environment:
      - CI=false
    volumes:
      - ./test-results:/app/test-results
      - ./screenshots:/app/screenshots
    command: npm run test:ui
`;

console.log('📁 Project Structure:');
console.log(`
orangehrm-playwright-tests/
├── tests/
│   ├── login.test.ts           # Main test file
│   ├── security.test.ts        # Security-focused tests
│   ├── global-setup.ts         # Global setup
│   └── global-teardown.ts      # Global teardown
├── screenshots/                # Test evidence
├── test-results/              # Test outputs
├── .github/workflows/         # CI/CD workflows
├── playwright.config.ts       # Playwright configuration
├── package.json              # Project dependencies
├── .eslintrc.js             # Code linting rules
├── .prettierrc              # Code formatting rules
├── Dockerfile               # Container configuration
├── docker-compose.yml       # Docker orchestration
└── README.md               # Documentation
`);

export {
  packageJson,
  prettierConfig,
  githubWorkflow,
  dockerfile,
  dockerCompose
};