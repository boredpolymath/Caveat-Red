const { test, expect } = require('@playwright/test');

async function createInvestigation(page, name = 'Synthetic diligence review') {
  await page.goto('/');
  await page.locator('#overviewPrimaryAction').click();
  await page.locator('#iName').fill(name);
  await page.locator('#iIndustry').fill('Synthetic testing');
  await page.locator('#iPurpose').fill('Release verification only.');
  await page.locator('#investigationForm').getByRole('button', { name: 'Create investigation' }).click();
  await expect(page.locator('#dashboardCompanyName')).toHaveText(name);
}

test('original workspace can create an investigation and record a finding', async ({ page }) => {
  await createInvestigation(page);
  await page.locator('#overviewPrimaryAction').click();
  await page.locator('#fTitle').fill('Synthetic finding');
  await page.locator('#fDescription').fill('Synthetic factual basis.');
  await page.getByRole('button', { name: 'Save finding' }).click();
  await expect(page.locator('#priorityList').getByText('Synthetic finding', { exact: true })).toBeVisible();
});

test('original workspace navigation preserves the established primary views', async ({ page }, testInfo) => {
  await page.goto('/');
  const isMobile = testInfo.project.name === 'mobile-chrome';
  const navigation = page.getByRole('navigation', { name: isMobile ? 'Mobile workspace' : 'Workspace' });
  for (const [name, heading] of [['Assess', 'Red flag checklist'], ['Research', 'Claims'], ['Report', 'Preliminary review'], ['Settings', 'Settings'], ['Help', 'Help']]) {
    if (isMobile && ['Settings', 'Help'].includes(name)) {
      await navigation.getByRole('button', { name: 'More' }).click();
      await page.getByRole('button', { name }).click();
    } else await navigation.getByRole('button', { name }).click();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});

test('research tabs fit the narrow phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Mobile workspace' }).getByRole('button', { name: 'Research' }).click();
  const tabs = page.locator('#claims .workspace-tabs');
  await expect(tabs).toBeVisible();
  expect(await tabs.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await tabs.getByRole('button', { name: 'Contradictions' }).click();
  await expect(page.getByRole('heading', { name: 'Contradictions' })).toBeVisible();
});

test('original first-run layout matches the approved visual baseline @visual', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveScreenshot('original-first-run.png', { fullPage: true, maxDiffPixelRatio: 0.02 });
});

test('workspace text stays literal in records, reports, and saved investigations', async ({ page }) => {
  const investigation = 'R&D <review> "Q4"';
  const finding = 'Expected <review> & evidence';
  await createInvestigation(page, investigation);
  await page.locator('#overviewPrimaryAction').click();
  await page.locator('#fTitle').fill(finding);
  await page.locator('#fDescription').fill('Review the literal <review> label.');
  await page.getByRole('button', { name: 'Save finding' }).click();
  await expect(page.locator('#priorityList').getByText(finding, { exact: true })).toBeVisible();
  await expect(page.locator('#reportCompanyTitle')).toContainText(investigation);
  await expect(page.locator('#investigationSelect')).toHaveValue(investigation);
  await expect(page.locator('review')).toHaveCount(0);
  expect(await page.evaluate(() => window.name)).toBe('');
  await page.reload();
  await expect(page.locator('#priorityList').getByText(finding, { exact: true })).toBeVisible();
});
