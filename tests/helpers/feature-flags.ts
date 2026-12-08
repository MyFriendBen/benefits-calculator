/**
 * Feature flags - pin flags in the config the screener loads
 *
 * The e2e tests run against the staging API, whose flags change as features roll out. A test written
 * for one side of a flag pins it here, so flipping the flag on staging doesn't break the test.
 */

import { Page } from '@playwright/test';

/**
 * Overrides feature flags in every configuration response for this page.
 * @param page - Playwright page instance, before it navigates
 * @param flags - Flag names and the values to force
 */
export async function pinFeatureFlags(page: Page, flags: Record<string, boolean>): Promise<void> {
  await page.route('**/api/configuration/**', async (route) => {
    let response;
    try {
      response = await route.fetch();
    } catch {
      // The API couldn't be reached or the page closed mid-request: let the request fail as it would
      // without this override, instead of leaving it unanswered.
      await route.abort().catch(() => undefined);
      return;
    }
    const items: unknown = response.ok() ? await response.json().catch(() => null) : null;
    // Pass an error or unexpected body through unchanged, so the test fails on the real API response.
    if (!Array.isArray(items)) {
      await route.fulfill({ response });
      return;
    }
    for (const item of items as { feature_flags?: Record<string, boolean> }[]) {
      item.feature_flags = { ...(item.feature_flags ?? {}), ...flags };
    }
    await route.fulfill({ response, json: items });
  });
}
