import { UiOption } from './uiOptions';
import { rolloutThemeName, standardLayoutRolloutFlag, usesStandardLayout } from './standardLayoutRollout';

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

describe('rolloutThemeName', () => {
  it("keeps a rollout partner's theme while its flag is off or not loaded", () => {
    expect(rolloutThemeName('twoOneOne', false, ['211co'], '211co', undefined)).toBe('twoOneOne');
    expect(rolloutThemeName('twoOneOne', false, ['211co'], '211co', { standard_layout_211co: false })).toBe(
      'twoOneOne',
    );
    expect(rolloutThemeName('twoOneOne', false, ['211co'], '211co', { standard_layout_211nc: true })).toBe('twoOneOne');
  });

  it.each([
    {
      theme: 'twoOneOne',
      uiOptions: ['no_results_more_help', '211co'],
      referrer: '211co',
      flag: 'standard_layout_211co',
    },
    {
      theme: 'twoOneOneNC',
      uiOptions: ['no_results_more_help', 'nc_show_211_link', '211nc'],
      referrer: '211nc',
      flag: 'standard_layout_211nc',
    },
    {
      theme: 'nc_ccla',
      uiOptions: ['no_results_more_help', 'ccla'],
      referrer: 'ccla',
      flag: 'standard_layout_ccla_lanc',
    },
    {
      theme: 'nc_lanc',
      uiOptions: ['no_results_more_help', 'lanc'],
      referrer: 'lanc',
      flag: 'standard_layout_ccla_lanc',
    },
    {
      theme: 'uwgkc',
      uiOptions: ['no_results_more_help', 'white_header', '211ks'],
      referrer: 'uwgkc',
      flag: 'standard_layout_211_kc',
    },
    { theme: 'cu_denver', uiOptions: ['no_results_more_help'], referrer: 'cudenver', flag: 'standard_layout_cudenver' },
    {
      theme: 'twoOneOneChicago',
      uiOptions: ['no_results_more_help', 'white_header'],
      referrer: '211_metro_chicago',
      flag: 'standard_layout_211_metro_chicago',
    },
  ] as const)('switches $theme to MyFriendBen colors when $flag is on', ({ theme, uiOptions, referrer, flag }) => {
    expect(rolloutThemeName(theme, false, [...uiOptions], referrer, { [flag]: true })).toBe('default');
  });

  const everyFlagOn = {
    standard_layout_ccla_lanc: true,
    standard_layout_211_kc: true,
    standard_layout_211co: true,
    standard_layout_211nc: true,
    standard_layout_hfed: true,
    standard_layout_211_metro_chicago: true,
    standard_layout_cudenver: true,
  };

  it.each([undefined, 'cesn', 'cudenver', '211_metro_chicago'])(
    'keeps the energy calculator on its own theme with every flag on (referrer %s)',
    (referrer) => {
      const uiOptions: UiOption[] = ['white_header', 'small_header_language_dropdown'];
      expect(rolloutThemeName('co_energy', true, uiOptions, referrer, everyFlagOn)).toBe('co_energy');
    },
  );

  it('leaves pages outside the rollout groups alone', () => {
    expect(rolloutThemeName('default', false, ['no_results_more_help'], 'broomfield', everyFlagOn)).toBe('default');
  });
});
