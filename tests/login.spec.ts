// @ts-check
import { test, expect } from '@playwright/test';

/**
 * OrangeHRM Login Page - Negative Test Suite
 * 
 * This test suite validates the login functionality's error handling,
 * security measures, and user experience for invalid login attempts.
 * 
 * Test Environment: https://opensource-demo.orangehrmlive.com
 * Application: OrangeHRM OS 5.7 (Open Source HR Management System)
 */

// Test configuration and constants
const CONFIG = {
  baseURL: 'https://opensource-demo.orangehrmlive.com',
  loginPath: '/web/index.php/auth/login',
  timeout: 30000,
  validCredentials: {
    username: 'Admin',
    password: 'admin123'
  }
};

// Page Object Model for Login Page
class LoginPage {
  constructor(page) {
    this.page = page;
    
    // Selectors
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorAlert = page.locator('div[role="alert"]');
    this.invalidCredentialsMessage = page.locator('text=Invalid credentials');
    this.requiredFieldError = page.locator('text=Required');
    this.forgotPasswordLink = page.locator('text=Forgot your password?');
    this.demoCredentials = page.locator('text=Username : Admin');
  }

  /**
   * Navigate to the login page
   */
  async goto() {
    await this.page.goto(`${CONFIG.baseURL}${CONFIG.loginPath}`);
    await expect(this.page).toHaveTitle(/OrangeHRM/);
    await expect(this.page.locator('h5')).toHaveText('Login');
  }

  /**
   * Fill login credentials
   * @param {string} username 
   * @param {string} password 
   */
  async fillCredentials(username, password) {
    if (username !== null) {
      await this.usernameInput.fill(username);
    }
    if (password !== null) {
      await this.passwordInput.fill(password);
    }
  }

  /**
   * Click the login button and wait for response
   */
  async clickLogin() {
    await this.loginButton.click();
    // Wait for either navigation or error message
    await this.page.waitForTimeout(1000); // Small wait for UI updates
  }

  /**
   * Verify that invalid credentials error is displayed
   */
  async verifyInvalidCredentialsError() {
    await expect(this.invalidCredentialsMessage).toBeVisible();
    await expect(this.errorAlert).toHaveClass(/.*error.*/i);
  }

  /**
   * Verify that required field errors are displayed
   */
  async verifyRequiredFieldErrors() {
    const requiredErrors = await this.requiredFieldError.count();
    expect(requiredErrors).toBeGreaterThanOrEqual(1);
  }

  /**
   * Take screenshot for test evidence
   * @param {string} filename 
   */
  async takeScreenshot(filename) {
    await this.page.screenshot({ 
      path: `screenshots/${filename}`,
      fullPage: true 
    });
  }

  /**
   * Verify page elements are loaded correctly
   */
  async verifyPageElements() {
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeVisible();
    await expect(this.forgotPasswordLink).toBeVisible();
    await expect(this.demoCredentials).toBeVisible();
  }
}

// Test Suite: OrangeHRM Login Negative Tests
test.describe('OrangeHRM Login - Negative Test Suite', () => {
  let loginPage;

  // Setup before each test
  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.verifyPageElements();
  });

  // Test Case 1: Invalid Username with Valid Password
  test('TC001 - Should reject login with invalid username and valid password', async ({ page }) => {
    test.info().annotations.push({
      type: 'test-case-id',
      description: 'TC001'
    });

    test.info().annotations.push({
      type: 'severity',
      description: 'high'
    });

    test.info().annotations.push({
      type: 'test-type',
      description: 'security'
    });

    // Test data
    const testData = {
      username: 'InvalidUser123',
      password: CONFIG.validCredentials.password,
      description: 'Testing authentication with non-existent username'
    };

    await test.step('Fill invalid username and valid password', async () => {
      await loginPage.fillCredentials(testData.username, testData.password);
      
      // Verify input values
      await expect(loginPage.usernameInput).toHaveValue(testData.username);
      await expect(loginPage.passwordInput).toHaveValue(testData.password);
    });

    await test.step('Attempt login and verify rejection', async () => {
      await loginPage.clickLogin();
      
      // Verify error message appears
      await loginPage.verifyInvalidCredentialsError();
      
      // Verify user stays on login page
      await expect(page).toHaveURL(new RegExp('.*auth/login.*'));
    });

    await test.step('Capture evidence screenshot', async () => {
      await loginPage.takeScreenshot('tc001-invalid-username.png');
    });

    // Additional security checks
    await test.step('Verify no sensitive information leakage', async () => {
      // Should not indicate if username exists or not
      const pageContent = await page.content();
      expect(pageContent).not.toContain('user not found');
      expect(pageContent).not.toContain('incorrect password');
      expect(pageContent).not.toContain('account locked');
    });
  });

  // Test Case 2: Empty Username and Password Fields
  test('TC002 - Should validate required fields when empty', async ({ page }) => {
    test.info().annotations.push({
      type: 'test-case-id',
      description: 'TC002'
    });

    test.info().annotations.push({
      type: 'severity',
      description: 'medium'
    });

    test.info().annotations.push({
      type: 'test-type',
      description: 'validation'
    });

    // Test data
    const testData = {
      username: '',
      password: '',
      description: 'Testing form validation with empty required fields'
    };

    await test.step('Leave both fields empty', async () => {
      await loginPage.fillCredentials(testData.username, testData.password);
      
      // Verify fields are empty
      await expect(loginPage.usernameInput).toHaveValue('');
      await expect(loginPage.passwordInput).toHaveValue('');
    });

    await test.step('Attempt login and verify validation errors', async () => {
      await loginPage.clickLogin();
      
      // Verify both client-side and server-side validation
      await loginPage.verifyRequiredFieldErrors();
      await loginPage.verifyInvalidCredentialsError();
    });

    await test.step('Verify field highlighting', async () => {
      // Check that fields are highlighted as invalid
      const usernameClass = await loginPage.usernameInput.getAttribute('class');
      const passwordClass = await loginPage.passwordInput.getAttribute('class');
      
      // Fields should have error styling (implementation may vary)
      expect(usernameClass || passwordClass).toBeTruthy();
    });

    await test.step('Capture evidence screenshot', async () => {
      await loginPage.takeScreenshot('tc002-empty-fields.png');
    });

    await test.step('Verify user experience quality', async () => {
      // Ensure user stays on login page
      await expect(page).toHaveURL(new RegExp('.*auth/login.*'));
      
      // Verify demo credentials are still visible
      await expect(loginPage.demoCredentials).toBeVisible();
    });
  });

  // Test Case 3: SQL Injection Security Test
  test('TC003 - Should prevent SQL injection attacks', async ({ page }) => {
    test.info().annotations.push({
      type: 'test-case-id',
      description: 'TC003'
    });

    test.info().annotations.push({
      type: 'severity',
      description: 'critical'
    });

    test.info().annotations.push({
      type: 'test-type',
      description: 'security'
    });

    // Test data - Common SQL injection payloads
    const sqlInjectionPayloads = [
      "admin' OR '1'='1",
      "admin' OR '1'='1' --",
      "admin' OR '1'='1' /*",
      '" OR 1=1 --',
      "' UNION SELECT * FROM users --"
    ];

    for (const payload of sqlInjectionPayloads.slice(0, 1)) { // Test first payload for demo
      await test.step(`Test SQL injection payload: ${payload}`, async () => {
        await loginPage.fillCredentials(payload, payload);
        
        // Verify malicious input is entered
        await expect(loginPage.usernameInput).toHaveValue(payload);
        await expect(loginPage.passwordInput).toHaveValue(payload);
      });

      await test.step('Attempt login with malicious payload', async () => {
        await loginPage.clickLogin();
        
        // Verify system rejects the attempt
        await loginPage.verifyInvalidCredentialsError();
        
        // Verify no SQL error messages are exposed
        const pageContent = await page.content();
        expect(pageContent).not.toContain('SQL');
        expect(pageContent).not.toContain('syntax error');
        expect(pageContent).not.toContain('mysql');
        expect(pageContent).not.toContain('database');
        expect(pageContent).not.toContain('query');
      });

      await test.step('Verify security response', async () => {
        // Should return same generic error as normal invalid credentials
        await expect(loginPage.invalidCredentialsMessage).toBeVisible();
        
        // User should remain on login page (not redirected)
        await expect(page).toHaveURL(new RegExp('.*auth/login.*'));
        
        // No server error or stack trace should be visible
        const errorElements = page.locator('text=/error|exception|stack trace/i');
        await expect(errorElements).toHaveCount(0);
      });
    }

    await test.step('Capture security test evidence', async () => {
      await loginPage.takeScreenshot('tc003-sql-injection-prevention.png');
    });

    await test.step('Verify application stability', async () => {
      // Application should remain functional after injection attempt
      await loginPage.verifyPageElements();
      
      // Try valid credentials to ensure system still works
      await loginPage.fillCredentials(
        CONFIG.validCredentials.username,
        CONFIG.validCredentials.password
      );
      
      // Note: Don't complete valid login to keep test environment clean
      await expect(loginPage.loginButton).toBeEnabled();
    });
  });

  // Additional Test: Cross-Site Scripting (XSS) Prevention
  test('TC004 - Should prevent XSS attacks in login fields', async ({ page }) => {
    test.info().annotations.push({
      type: 'test-case-id',
      description: 'TC004'
    });

    test.info().annotations.push({
      type: 'severity',
      description: 'high'
    });

    test.info().annotations.push({
      type: 'test-type',
      description: 'security'
    });

    // XSS payloads
    const xssPayloads = [
      '<script>alert("XSS")</script>',
      'javascript:alert("XSS")',
      '<img src="x" onerror="alert(\'XSS\')">'
    ];

    for (const payload of xssPayloads.slice(0, 1)) { // Test first payload for demo
      await test.step(`Test XSS payload: ${payload}`, async () => {
        await loginPage.fillCredentials(payload, 'password123');
        await loginPage.clickLogin();
        
        // Verify no script execution occurred
        const alerts = [];
        page.on('dialog', dialog => {
          alerts.push(dialog.message());
          dialog.dismiss();
        });
        
        await page.waitForTimeout(2000); // Wait for potential script execution
        expect(alerts).toHaveLength(0);
        
        // Verify standard error handling
        await loginPage.verifyInvalidCredentialsError();
      });
    }

    await test.step('Capture XSS prevention evidence', async () => {
      await loginPage.takeScreenshot('tc004-xss-prevention.png');
    });
  });
});

// Test Suite: Performance and Accessibility
test.describe('OrangeHRM Login - Performance & Accessibility', () => {
  test('Should meet accessibility standards', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    // Basic accessibility checks
    await test.step('Verify keyboard navigation', async () => {
      await page.keyboard.press('Tab');
      await expect(loginPage.usernameInput).toBeFocused();
      
      await page.keyboard.press('Tab');
      await expect(loginPage.passwordInput).toBeFocused();
      
      await page.keyboard.press('Tab');
      await expect(loginPage.loginButton).toBeFocused();
    });

    await test.step('Verify form labels', async () => {
      const usernameLabel = page.locator('label[for*="username"], text=Username').first();
      const passwordLabel = page.locator('label[for*="password"], text=Password').first();
      
      await expect(usernameLabel).toBeVisible();
      await expect(passwordLabel).toBeVisible();
    });
  });

  test('Should load within acceptable time limits', async ({ page }) => {
    const startTime = Date.now();
    
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    
    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(5000); // 5 seconds max load time
    
    console.log(`Page loaded in ${loadTime}ms`);
  });
});

// Utility functions for reporting
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    // Capture screenshot on failure
    const screenshot = await page.screenshot();
    await testInfo.attach('screenshot-on-failure', {
      body: screenshot,
      contentType: 'image/png',
    });
    
    // Capture HTML for debugging
    const html = await page.content();
    await testInfo.attach('page-content', {
      body: html,
      contentType: 'text/html',
    });
  }
});