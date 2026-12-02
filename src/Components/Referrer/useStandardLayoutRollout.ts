import { useContext } from 'react';
import { Context } from '../Wrapper/Wrapper';
import { useIsEnergyCalculator } from '../EnergyCalculator/hooks';
import { UiOption } from './uiOptions';
import { rolloutThemeName, usesStandardLayout } from './standardLayoutRollout';

type StandardLayoutRollout = {
  // Whether the page renders the standard header and footer (the energy calculator checks first).
  standardLayout: boolean;
  // The color theme to apply: MyFriendBen's once the partner's flag is on, else the config's.
  themeName: string;
};

// Where this page is in the standard layout rollout, read once so its layout and colors switch together.
export function useStandardLayoutRollout(): StandardLayoutRollout {
  const { getReferrer, formData, config } = useContext(Context);
  const isEnergyCalculator = useIsEnergyCalculator();
  const uiOptions = getReferrer('uiOptions', [] as UiOption[]);
  const referrer = formData.immutableReferrer;
  const featureFlags = config?._feature_flags;

  return {
    standardLayout: usesStandardLayout(uiOptions, referrer, featureFlags),
    themeName: rolloutThemeName(getReferrer('theme', 'default'), isEnergyCalculator, uiOptions, referrer, featureFlags),
  };
}
