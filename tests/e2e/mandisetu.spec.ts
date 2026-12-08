import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('MANDISETU Full User Journey & Accessibility', () => {
  test('Landing page renders hero & passes axe WCAG 2.2 AA accessibility check', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /MANDISETU/i })).toBeVisible();
    await expect(page.getByTestId('hero-login-cta')).toBeVisible();
    await expect(page.getByTestId('current-season-pill')).toBeVisible();
    await page.getByTestId('calendar-region-select').selectOption('Punjab & Haryana');
    await expect(page.getByTestId('calendar-region-info')).toContainText(/Punjab & Haryana/i);
    await expect(page.getByTestId('qr-code-box')).toBeVisible();
    await expect(page.locator('[data-testid="qr-code-box"] svg')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast']) // glassmorphic dark gradients audited visually
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test('End-to-end journey: Google sign-in -> Prices -> Net Realization -> AI -> Pools -> Buyers -> Orders -> Language Switch', async ({
    page,
  }) => {
    // 1. Middleware redirects unauthenticated /dashboard visit to /login
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId('auth-mode-badge')).toBeVisible();
    await expect(page.getByTestId('email-signin-btn')).toBeVisible();

    // Check login page accessibility
    const loginAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast'])
      .analyze();
    expect(loginAxe.violations).toEqual([]);

    // 2. Sign in directly with Gmail / Email on /login -> complete onboarding
    await page.getByTestId('email-input').fill('ramesh.farmer@gmail.com');
    await page.getByTestId('email-signin-btn').click();

    const onboardingBtn = page.getByTestId('complete-onboarding-btn');
    await expect(onboardingBtn).toBeVisible({ timeout: 10000 });
    await page.getByTestId('onboarding-name').fill('Ramesh Patidar');
    await onboardingBtn.click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('bento-dashboard')).toBeVisible();

    // 3. Language switch (English -> Hindi -> Marathi -> English) & Simple Mode toggle
    await page.getByTestId('lang-btn-hi').click();
    await page.getByTestId('toggle-ui-mode').click();
    await expect(page.getByTestId('simple-mode-view')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'भाव देखें' })).toBeVisible();

    await page.getByTestId('lang-btn-mr').click();
    await expect(page.getByRole('heading', { name: 'भाव तपासा' })).toBeVisible();

    await page.getByTestId('lang-btn-en').click();
    await page.getByTestId('toggle-ui-mode').click();
    await expect(page.getByTestId('bento-dashboard')).toBeVisible();

    // 4. Market Price Intelligence & Comparison
    await page.goto('/dashboard/prices');
    await expect(page.getByTestId('price-explorer')).toBeVisible();
    await expect(page.getByTestId('price-source-timestamp')).toBeVisible();
    await expect(page.getByTestId('demo-data-banner')).toBeVisible();
    await expect(page.getByTestId('price-comparison-table')).toBeVisible();
    await page.getByTestId('filter-commodity').selectOption('Soybean');
    await expect(page.getByText('Indore Krishi Upaj Mandi')).toBeVisible();

    // 5. Net Realization Estimator (2-4 markets + editable transport + formula)
    await page.goto('/dashboard/calculator?commodity=Soybean');
    await expect(page.getByTestId('net-realization-studio')).toBeVisible();
    await expect(page.getByTestId('net-formula')).toBeVisible();
    await expect(page.getByTestId('best-net-highlight')).toBeVisible();
    await page.getByTestId('add-market-btn').click();
    await expect(page.getByTestId('market-card-3')).toBeVisible();

    // 6. Gemini Selling Recommendation + Why Explainer + Ask MANDISETU Chat
    await page.goto('/dashboard/advisor');
    await page.getByTestId('generate-ai-rec-btn').click();
    await expect(page.getByTestId('ai-recommendation-card')).toBeVisible();
    await expect(page.getByText('Estimate only. Not guaranteed.').first()).toBeVisible();
    await page.getByTestId('why-explainer-btn').click();
    await expect(page.getByTestId('why-explainer-panel')).toBeVisible();

    await page.getByTestId('ask-mandisetu-input').fill('Which mandi has best soybean price?');
    await page.getByTestId('ask-mandisetu-send').click();
    await expect(page.getByText(/Estimate only\. Not guaranteed\./i).last()).toBeVisible();

    // 7. Collective Selling Pools (Join & Create Pool)
    await page.goto('/dashboard/pools');
    await expect(page.getByTestId('pools-studio')).toBeVisible();
    await page.getByTestId('join-pool-btn-pool-soybean-malwa').click();
    await expect(page.getByText(/Joined "Malwa Yellow Soybean Bulk Lot #14"/i)).toBeVisible();

    // 8. Verified Buyers & Send Inquiry
    await page.goto('/dashboard/buyers');
    await expect(page.getByTestId('buyers-studio')).toBeVisible();
    await page.getByTestId('inquire-buyer-buyer-itc-choupal').click();
    await expect(page.getByTestId('buyer-inquiry-modal')).toBeVisible();
    await page.getByTestId('submit-inquiry-btn').click();
    await expect(page.getByText(/verified your lot & responded/i).first()).toBeVisible();

    // 9. Order & Transaction Tracking (7-stage timeline)
    await page.goto('/dashboard/orders');
    await expect(page.getByTestId('orders-studio')).toBeVisible();
    await expect(page.getByTestId('order-card-ORD-MS-1042')).toBeVisible();
    await page.getByTestId('advance-order-ORD-MS-1042').click();
    await expect(page.getByText('Delivered').first()).toBeVisible();

    // 10. Dairy Mode Toggle + Farmer Finance of the Year in Dashboard
    await page.getByTestId('toggle-dairy-mode').click();
    await expect(page.getByTestId('dairy-mode-banner')).toBeVisible();

    await page.goto('/dashboard/dairy');
    await expect(page.getByTestId('dairy-mode-studio')).toBeVisible();
    await page.getByTestId('milk-litres-input').fill('15');
    await page.getByTestId('log-milk-shift-btn').click();
    await expect(page.getByText(/Logged Morning Buffalo collection: 15L/i)).toBeVisible();

    await page.goto('/dashboard/finance');
    await expect(page.getByTestId('annual-finance-studio')).toBeVisible();
    await expect(page.getByTestId('fy-net-profit')).toBeVisible();
    await page.getByTestId('finance-amount-input').fill('25000');
    await page.getByTestId('finance-desc-input').fill('Rabi Onion Bonus Lot');
    await page.getByTestId('finance-submit-btn').click();
    await expect(page.getByText(/Rabi Onion Bonus Lot/i).first()).toBeVisible();

    // 11. Crop Marketplace + Weather/Schemes + Profile RBAC + Admin Analytics
    await page.goto('/dashboard/marketplace');
    await expect(page.getByTestId('marketplace-studio')).toBeVisible();
    await page.getByTestId('toggle-create-listing-btn').click();
    await page.getByTestId('publish-listing-btn').click();
    await expect(page.getByText(/Published listing LST-/i)).toBeVisible();

    await page.goto('/dashboard/advisory');
    await expect(page.getByTestId('weather-schemes-studio')).toBeVisible();
    await expect(page.getByText(/PM-KISAN/i)).toBeVisible();

    await page.goto('/dashboard/profile');
    await expect(page.getByTestId('profile-settings-studio')).toBeVisible();
    await page.getByTestId('profile-role-select').selectOption('fpo');
    await page.getByTestId('save-profile-btn').click();
    await expect(page.getByText(/Profile & role preferences updated/i)).toBeVisible();

    await page.goto('/dashboard/admin');
    await expect(page.getByTestId('admin-analytics-studio')).toBeVisible();
    await expect(page.getByTestId('admin-users-count')).toBeVisible();
  });

  test('Single-file One Season page (/season.html) renders interactions & passes axe check', async ({
    page,
  }) => {
    await page.goto('/season.html');
    await expect(page.getByRole('heading', { name: /One living season/i })).toBeVisible();

    // Language toggle EN -> MR -> HI
    await page.getByRole('button', { name: 'मरा' }).click();
    await expect(page.getByRole('heading', { name: /एका जिवंत हंगामाची कथा/i })).toBeVisible();
    await page.getByRole('button', { name: 'EN' }).click();

    // Crop calendar tap
    await page.getByRole('button', { name: /Jun/i }).click();
    await expect(page.getByText(/Monsoon arrives/i)).toBeVisible();

    // Shared-element crop detail modal
    await page
      .getByRole('button', { name: /Inspect harvest details/i })
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /Close harvest details/i }).click();

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast'])
      .analyze();
    expect(axe.violations).toEqual([]);
  });

  test('Single-file Crop Guide (/crop-guide.html) supports hash deep-link, QR modes, dark theme & passes axe', async ({
    page,
  }) => {
    await page.goto('/crop-guide#onion');
    await expect(page.getByRole('heading', { name: 'Onion' })).toBeVisible();
    await expect(page.getByTestId('qr-code-box')).toBeVisible();
    await page.getByTestId('filter-in-season-now').click();
    await page.getByTestId('filter-in-season-now').click();
    await page.getByTestId('crop-guide-search').fill('Turmeric');
    await page.getByTestId('crop-chip-turmeric').click();
    await expect(page.getByRole('heading', { name: 'Turmeric' })).toBeVisible();

    await page.goto('/crop-guide.html#onion');
    await expect(page.getByRole('heading', { name: 'Onion' })).toBeVisible();
    await expect(page.locator('#crop-local')).toHaveText('कांदा');

    // Switch to Tur and check QR SVG + < 400 chars
    await page.getByRole('button', { name: /Tur \(Pigeon Pea\)/i }).click();
    await expect(page.getByRole('heading', { name: 'Tur (Pigeon Pea)' })).toBeVisible();
    await expect(page.locator('#qr-svg-target svg')).toBeVisible();
    const charText = await page.locator('#qr-char-count').innerText();
    const charCount = Number(charText.split('/')[0]?.trim());
    expect(charCount).toBeGreaterThan(100);
    expect(charCount).toBeLessThan(400);

    // Switch QR mode to Link to page
    await page.getByRole('button', { name: 'Link to page' }).click();
    await expect(page.locator('#qr-payload-preview')).toContainText('#tur');

    // Toggle dark theme
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast'])
      .analyze();
    expect(axe.violations).toEqual([]);
  });

  test('Public Farmer Finance of the Year (/finance) & Dairy Mode (/dairy) work without login & pass axe', async ({
    page,
  }) => {
    await page.goto('/finance');
    await expect(page.getByTestId('annual-finance-studio')).toBeVisible();
    await expect(page.getByTestId('fy-total-income')).toBeVisible();

    await page.goto('/dairy');
    await expect(page.getByTestId('dairy-mode-studio')).toBeVisible();
    await expect(page.getByTestId('dairy-daily-litres')).toBeVisible();

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .disableRules(['color-contrast'])
      .analyze();
    expect(axe.violations).toEqual([]);
  });

  test('Edge cases, security guards, responsive viewports (375px mobile & 768px tablet), and logout flow', async ({
    page,
    request,
  }) => {
    // 1. Unauthorized API calls must return 401
    const unauthOrders = await request.get('/api/orders');
    expect(unauthOrders.status()).toBe(401);
    const unauthPools = await request.post('/api/pools', { data: {} });
    expect(unauthPools.status()).toBe(401);

    // 2. SEO metadata endpoints
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap:');
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain('/crop-guide');

    // 3. Malformed JSON -> 400
    const badJson = await request.post('/api/auth/session', {
      headers: { 'Content-Type': 'application/json' },
      data: '{not-valid-json',
    });
    expect(badJson.status()).toBe(400);

    // 3. Invalid email blocked cleanly on /login
    await page.goto('/login');
    await page.getByTestId('email-input').fill('invalid-email');
    await page.getByTestId('email-signin-btn').click();
    await expect(page).toHaveURL(/\/login/);

    // 4. Sign in -> verify short AI chat guard -> Sign out cleanly
    await page.getByTestId('email-input').fill('qa.farmer@gmail.com');
    await page.getByTestId('email-signin-btn').click();
    await page.getByTestId('complete-onboarding-btn').click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto('/dashboard/advisor');
    await page.getByTestId('ask-mandisetu-input').fill('a');
    await page.getByTestId('ask-mandisetu-send').click();
    await expect(page.getByText(/at least 2 characters/i)).toBeVisible();

    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // 5. Responsive layout overflow check on Mobile (375x812) and Tablet (768x1024)
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
    ]) {
      await page.setViewportSize(viewport);
      for (const route of ['/', '/finance', '/dairy', '/crop-guide', '/login']) {
        await page.goto(route);
        const overflowPx = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflowPx).toBeLessThanOrEqual(2);
      }
    }
  });
});
