import { expect, test, type Browser, type Page } from '@playwright/test';

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8000/api';
// A seeded event that the seeded door staff account is assigned to.
const EVENT_SLUG = 'addis-acoustic-jazz-evening';

async function signIn(browser: Browser, username: string): Promise<Page> {
  // A context each, so the two people are signed in independently.
  const page = await (await browser.newContext()).newPage();
  await page.goto('/login');
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Username').fill(username);
  await dialog.getByLabel('Password', { exact: true }).fill('DemoPass123!');
  await dialog.getByRole('button', { name: 'Sign in' }).click();
  await expect(dialog).toBeHidden();
  return page;
}

test('a bought ticket admits once and is refused the second time', async ({ browser, request }) => {
  const event = await (await request.get(`${API_URL}/events/${EVENT_SLUG}/`)).json();
  let ticketCode = '';

  await test.step('attendee buys a ticket', async () => {
    const page = await signIn(browser, 'demo_attendee');
    await page.goto(`/events/${EVENT_SLUG}`);
    await page.getByRole('button', { name: 'Continue to checkout' }).click();
    await page.getByRole('button', { name: /Submit Simulated Payment/ }).click();
    await expect(page.getByText('Payment Succeeded')).toBeVisible();

    // Newest first, so the first pass is the one just bought.
    await page.getByRole('button', { name: 'View My Tickets' }).click();
    await page.getByRole('link', { name: 'Show QR Pass' }).first().click();
    await expect(page).toHaveURL(/\/attendee\/tickets\/[0-9a-f-]{36}/);
    ticketCode = page.url().split('/').pop()!;
    // The QR code is an SVG, named by its <title> element.
    await expect(page.locator('svg > title', { hasText: ticketCode })).toBeAttached();
  });

  const door = await signIn(browser, 'demo_door_staff');
  await door.goto(`/door-staff/check-in?event=${event.id}`);
  const codeInput = door.getByLabel('Ticket UUID');
  const validate = door.getByRole('button', { name: 'Validate Ticket' });

  await test.step('door staff admits it', async () => {
    await codeInput.fill(ticketCode);
    await validate.click();
    await expect(door.getByText('ADMITTED', { exact: true })).toBeVisible();
    await door.getByRole('button', { name: 'Scan Next Ticket' }).click();
  });

  await test.step('the same ticket is refused', async () => {
    await codeInput.fill(ticketCode);
    await validate.click();
    await expect(door.getByText('REFUSED — ALREADY CHECKED IN')).toBeVisible();
  });
});
