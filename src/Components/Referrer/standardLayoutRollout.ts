import { UiOption } from './uiOptions';

/*
 * Partners still on a custom page move to the standard layout one group at a time, each when its
 * group's feature flag is turned on (after the partner approves its staging page). Every other page,
 * including referrers not listed here, uses the standard layout with no flag.
 *
 * This lookup exists only for the rollout: delete it, with the flags and the custom pages, once every
 * group is live.
 */

// Partners with their own header or footer components, found by the uiOptions flag that picks them.
const FLAG_BY_UI_OPTION: Partial<Record<UiOption, string>> = {
  ccla: 'standard_layout_ccla_lanc',
  lanc: 'standard_layout_ccla_lanc',
  '211ks': 'standard_layout_211_kc',
  '211mo': 'standard_layout_211_kc',
  '211co': 'standard_layout_211co',
  '211nc': 'standard_layout_211nc',
  hfed: 'standard_layout_hfed',
};

// Partners on the generic header and footer whose own color theme still changes with the layout.
const FLAG_BY_REFERRER = new Map<string, string>([
  ['211_metro_chicago', 'standard_layout_211_metro_chicago'],
  ['cudenver', 'standard_layout_cudenver'],
]);

export function standardLayoutRolloutFlag(uiOptions: UiOption[], referrer: string | undefined): string | undefined {
  for (const option of uiOptions) {
    const flag = FLAG_BY_UI_OPTION[option];
    if (flag !== undefined) return flag;
  }

  return referrer === undefined ? undefined : FLAG_BY_REFERRER.get(referrer);
}

export function usesStandardLayout(
  uiOptions: UiOption[],
  referrer: string | undefined,
  featureFlags: Record<string, boolean> | undefined,
): boolean {
  const flag = standardLayoutRolloutFlag(uiOptions, referrer);
  return flag === undefined || (featureFlags?.[flag] ?? false);
}

// A rollout partner keeps its own color theme until its group's flag is on, then takes MyFriendBen's
// colors with the rest of the standard layout. Pages outside the rollout groups, including the energy
// calculator, keep the theme their config names.
export function rolloutThemeName(
  themeName: string,
  uiOptions: UiOption[],
  referrer: string | undefined,
  featureFlags: Record<string, boolean> | undefined,
): string {
  const flag = standardLayoutRolloutFlag(uiOptions, referrer);
  return flag !== undefined && (featureFlags?.[flag] ?? false) ? 'default' : themeName;
}
