import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pinFeatureFlags } from './helpers';
import { VIEWPORTS } from './helpers/utils/test-config';

/*
 * Accessibility of the standard partner page layout: the header, the partner information section and
 * the footer, on the standard page and one page per partner rollout group, which together cover the
 * light and dark header styles. Each group's flag is pinned on in the test, so this runs whether or not
 * the partner has approved its page yet.
 *
 * The scans cover only the layout. The screener questions between header and footer aren't scanned
 * here, so issues outside the layout don't fail these tests.
 */

const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

// Every rollout flag on, so any partner below renders the standard layout.
const ALL_ROLLOUT_FLAGS = {
  standard_layout_ccla_lanc: true,
  standard_layout_211_kc: true,
  standard_layout_211co: true,
  standard_layout_211nc: true,
  standard_layout_hfed: true,
  standard_layout_211_metro_chicago: true,
  standard_layout_cudenver: true,
};

type LayoutPage = {
  name: string;
  path: string;
  headerStyle: 'light' | 'dark';
  hasPartnerInfo: boolean;
  hasHeaderLinks: boolean;
};

const PAGES: LayoutPage[] = [
  { name: 'standard page', path: '/co/step-3', headerStyle: 'dark', hasPartnerInfo: false, hasHeaderLinks: false },
  {
    name: 'CCLA and LANC (CCLA)',
    path: '/nc/step-3?referrer=ccla',
    headerStyle: 'light',
    hasPartnerInfo: true,
    hasHeaderLinks: false,
  },
  {
    name: '2-1-1 Kansas, Missouri and UWGKC (2-1-1 Kansas)',
    path: '/ks/step-3?referrer=211ks',
    headerStyle: 'light',
    hasPartnerInfo: true,
    hasHeaderLinks: false,
  },
  {
    name: '2-1-1 Colorado',
    path: '/co/step-3?referrer=211co',
    headerStyle: 'light',
    hasPartnerInfo: true,
    hasHeaderLinks: true,
  },
  {
    name: 'NC 211',
    path: '/nc/step-3?referrer=211nc',
    headerStyle: 'light',
    hasPartnerInfo: true,
    hasHeaderLinks: true,
  },
  {
    name: 'Hispanic Federation',
    path: '/nc/step-3?referrer=hfed',
    headerStyle: 'dark',
    hasPartnerInfo: true,
    hasHeaderLinks: false,
  },
  {
    name: '211 Metro Chicago',
    path: '/il/step-3?referrer=211_metro_chicago',
    headerStyle: 'light',
    hasPartnerInfo: false,
    hasHeaderLinks: false,
  },
  {
    name: 'CU Denver',
    path: '/co/step-3?referrer=cudenver',
    headerStyle: 'dark',
    hasPartnerInfo: false,
    hasHeaderLinks: false,
  },
];

// The header bar, which only the standard layout renders, and the phone-width menu it opens.
const HEADER = '.header-full-width-container:has(.standard-nav)';
const HEADER_MENU = '#standard-header-menu';
const PARTNER_INFO = 'section.partner-info';
const FOOTER = 'footer';

async function openLayoutPage(page: Page, layoutPage: LayoutPage): Promise<void> {
  await page.goto(layoutPage.path);
  // The standard header, not a partner's old one: the flag pin took effect.
  await expect(page.locator(HEADER)).toBeVisible();
  await expect(page.locator(`${HEADER} .home-link img`)).toBeVisible();
  await expect(page.locator(FOOTER)).toBeVisible();
}

// A readable list of each violation and the elements it was found on, so a failure says what to fix.
function describeViolations(violations: { id: string; help: string; nodes: { target: unknown[] }[] }[]): string {
  return violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
      return `AXE ${violation.id}: ${violation.help} (${targets})`;
    })
    .join('\n');
}

async function scanLayout(page: Page, selectors: string[]): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags(WCAG_AA_TAGS);
  for (const selector of selectors) {
    builder = builder.include(selector);
  }
  const { violations } = await builder.analyze();
  // Compared as text, so a failure prints one line per violation instead of axe's full result objects.
  expect(describeViolations(violations)).toBe('');
}

test.beforeEach(async ({ page }) => {
  await pinFeatureFlags(page, ALL_ROLLOUT_FLAGS);
});

test.describe('Standard layout accessibility', () => {
  for (const layoutPage of PAGES) {
    test.describe(layoutPage.name, () => {
      test('header, partner information and footer pass the WCAG 2.1 AA checks', async ({ page }) => {
        await openLayoutPage(page, layoutPage);

        const header = page.locator(HEADER);
        if (layoutPage.headerStyle === 'light') {
          await expect(header).toHaveClass(/white-header/);
        } else {
          await expect(header).not.toHaveClass(/white-header/);
        }

        const partnerInfo = page.locator(PARTNER_INFO);
        if (layoutPage.hasPartnerInfo) {
          await expect(partnerInfo).toBeVisible();
        } else {
          await expect(partnerInfo).toHaveCount(0);
        }

        await scanLayout(page, [HEADER, FOOTER, ...(layoutPage.hasPartnerInfo ? [PARTNER_INFO] : [])]);
      });

      test('the header logo link says where it goes', async ({ page }) => {
        await openLayoutPage(page, layoutPage);

        // The logo is the home link's only content, so its description is the link's name.
        const homeLink = page.locator(`${HEADER} a.home-link`);
        const logoAlt = (await homeLink.locator('img').getAttribute('alt'))?.trim() ?? '';
        expect(logoAlt).not.toBe('');
        await expect(homeLink).toHaveAccessibleName(new RegExp(`^${escapeRegExp(logoAlt)}`));
      });

      if (layoutPage.hasPartnerInfo) {
        test('partner text is at normal reading size', async ({ page }) => {
          await openLayoutPage(page, layoutPage);

          const text = page.locator(`${PARTNER_INFO} p`);
          await expect(text.first()).toBeVisible();
          const sizes = await text.evaluateAll((paragraphs) =>
            paragraphs.map((paragraph) => parseFloat(getComputedStyle(paragraph).fontSize)),
          );
          for (const size of sizes) {
            expect(size).toBeGreaterThanOrEqual(16);
          }
        });
      }

      if (layoutPage.hasHeaderLinks) {
        test('header links fold into a menu on phones that works by keyboard', async ({ page }) => {
          await page.setViewportSize(VIEWPORTS.MOBILE);
          await openLayoutPage(page, layoutPage);

          const menuButton = page.locator('button.standard-header-menu-button');
          const menu = page.locator(HEADER_MENU);
          await expect(page.locator('.standard-header-links')).toBeHidden();
          await expect(menuButton).toBeVisible();
          await expect(menuButton).toHaveAttribute('aria-expanded', 'false');

          // Tab from the top of the page until the menu button has focus.
          await tabUntilFocused(page, menuButton);
          await page.keyboard.press('Enter');
          await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
          await expect(menu).toBeVisible();

          // The next Tab moves into the open menu, and each link in it can be reached.
          const links = menu.locator('a');
          const count = await links.count();
          expect(count).toBeGreaterThan(0);
          for (let index = 0; index < count; index++) {
            await page.keyboard.press('Tab');
            await expect(links.nth(index)).toBeFocused();
          }

          await scanLayout(page, [HEADER, HEADER_MENU]);

          // Escape closes the menu and returns focus to its button.
          await page.keyboard.press('Escape');
          await expect(menu).toHaveCount(0);
          await expect(menuButton).toBeFocused();
          await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
        });

        test('header links show in the header on wide screens', async ({ page }) => {
          await page.setViewportSize({ width: 1400, height: 900 });
          await openLayoutPage(page, layoutPage);

          await expect(page.locator('.standard-header-links')).toBeVisible();
          await expect(page.locator('button.standard-header-menu-button')).toBeHidden();
        });
      }
    });
  }
});

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Presses Tab until the locator has focus, failing if it isn't reached within a few presses.
async function tabUntilFocused(page: Page, target: ReturnType<Page['locator']>): Promise<void> {
  for (let press = 0; press < 15; press++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error('The element was not reached by keyboard within 15 Tab presses.');
}
