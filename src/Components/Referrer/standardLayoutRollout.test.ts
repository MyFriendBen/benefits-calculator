import { standardLayoutRolloutFlag, usesStandardLayout } from './standardLayoutRollout';

describe('standardLayoutRolloutFlag', () => {
  it.each([
    [['no_results_more_help', 'ccla'], 'ccla', 'standard_layout_ccla_lanc'],
    [['no_results_more_help', 'lanc'], 'lanc', 'standard_layout_ccla_lanc'],
    [['no_results_more_help', 'white_header', '211ks'], '211ks', 'standard_layout_211_kc'],
    [['no_results_more_help', 'white_header', '211mo'], '211mo', 'standard_layout_211_kc'],
    [['no_results_more_help', 'white_header', '211ks'], 'uwgkc', 'standard_layout_211_kc'],
    [['no_results_more_help', '211co'], '211co', 'standard_layout_211co'],
    [['no_results_more_help', 'nc_show_211_link', '211nc'], '211nc', 'standard_layout_211nc'],
    [['no_results_more_help', 'hfed'], 'hfed', 'standard_layout_hfed'],
    [['no_results_more_help', 'white_header'], '211_metro_chicago', 'standard_layout_211_metro_chicago'],
    [['no_results_more_help'], 'cudenver', 'standard_layout_cudenver'],
  ] as const)('maps %j / %s to %s', (uiOptions, referrer, flag) => {
    expect(standardLayoutRolloutFlag([...uiOptions], referrer)).toBe(flag);
  });

  it.each([
    [[], undefined],
    [['no_results_more_help'], 'broomfield'],
    [['no_results_more_help', 'white_header'], '211nj'],
    [['white_header', 'small_header_language_dropdown'], 'cesn'],
    [[], 'constructor'],
  ] as const)('has no flag for %j / %s', (uiOptions, referrer) => {
    expect(standardLayoutRolloutFlag([...uiOptions], referrer)).toBeUndefined();
  });
});

describe('usesStandardLayout', () => {
  it('uses the standard layout for pages outside the rollout groups, with no flag', () => {
    expect(usesStandardLayout(['no_results_more_help'], 'broomfield', undefined)).toBe(true);
    expect(usesStandardLayout([], undefined, {})).toBe(true);
  });

  it("keeps a rollout partner's current page while its flag is off or not loaded", () => {
    expect(usesStandardLayout(['211co'], '211co', undefined)).toBe(false);
    expect(usesStandardLayout(['211co'], '211co', {})).toBe(false);
    expect(usesStandardLayout(['211co'], '211co', { standard_layout_211co: false })).toBe(false);
  });

  it("moves a rollout partner when its group's flag is on", () => {
    expect(usesStandardLayout(['211co'], '211co', { standard_layout_211co: true })).toBe(true);
    expect(usesStandardLayout([], 'cudenver', { standard_layout_cudenver: true })).toBe(true);
  });

  it("ignores other groups' flags", () => {
    expect(usesStandardLayout(['211co'], '211co', { standard_layout_211nc: true })).toBe(false);
  });
});
