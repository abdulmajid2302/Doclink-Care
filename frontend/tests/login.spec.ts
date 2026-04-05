import { test, expect } from '@playwright/test';

test.describe('DocLink Authentication Flow', () => {

  test('Patient should be able to navigate to login', async ({ page }) => {
    // Navigate to homepage
    await page.goto('http://localhost:5173/');

    // Click 'Get Started'
    await page.getByRole('button', { name: /get started/i }).click();

    // Select Patient Role (assuming you have a card/button that says Patient)
    await page.getByRole('heading', { name: /Patient/i }).click(); 

    // Click Sign In
    await page.getByRole('button', { name: /sign in/i }).click();

    // Verify we are on the login page by checking the URL or a heading
    await expect(page).toHaveURL(/.*login/);
  });

  test('Patient Registration Flow', async ({ page }) => {
    await page.goto('http://localhost:5173/patient/login'); // Or whatever your patient auth route is
    
    // Go to Create Account
    await page.getByRole('link', { name: /Create Account/i }).click();

    // Fill in typical patient registration details
    await page.getByPlaceholder(/name/i).fill('Abdul Majid');
    await page.getByPlaceholder(/phone/i).fill('03310249980');
    await page.getByPlaceholder(/email/i).fill('majidalitangri7@gmail.com');
    await page.getByPlaceholder(/password/i).first().fill('AbdulMaid102.');
    
    // Check if Create Account button exists and click it
    const createBtn = page.getByRole('button', { name: /Create Account/i });
    await expect(createBtn).toBeVisible();
    await createBtn.click();
  });

  test('Doctor Login Flow', async ({ page }) => {
    // Navigate straight to the dedicated login route
    await page.goto('http://localhost:5173/doctor/login');

    // Clean inputs
    await page.getByPlaceholder('doctor@example.com').fill('majidalitangri7@gmail.com');
    await page.getByPlaceholder(/password|••••••••/i).fill('AbdulMajid102.');

    // Submit
    await page.getByRole('button', { name: /Enter Clinical Portal/i }).click();

    // Expect the dashboard to appear
    await expect(page.getByRole('button', { name: /Dashboard/i })).toBeVisible();
  });

});
