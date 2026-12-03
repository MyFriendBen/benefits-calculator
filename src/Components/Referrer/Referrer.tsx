import { useContext } from 'react';
import { UiOption } from './uiOptions';
import { Context } from '../Wrapper/Wrapper';
import Header from '../Header/Header';
import TwoOneOneFooterCO from '../TwoOneOneCOComponents/TwoOneOneFooterCO/TwoOneOneFooterCO';
import TwoOneOneHeaderCO from '../TwoOneOneCOComponents/TwoOneOneHeaderCO/TwoOneOneHeaderCO';
import Footer from '../Footer/Footer';
import BackToScreen from '../BackToScreen/BackToScreen';
import { useResultsContext } from '../Results/Results';
import NoProgramEligibleMessage from '../Results/NoProgramEligibleMessage';
import NcLink211Message from '../Results/NcLink211Message';
import Chicago211LinkMessage from '../Results/Chicago211LinkMessage';
import CcigResultsMessage from '../CcigComponents/CcigResultsMessage';
import TwoOneOneHeaderNC from '../TwoOneOneNCComponents/TwoOneOneHeaderNC/TwoOneOneHeaderNC';
import TwoOneOneFooterNC from '../TwoOneOneNCComponents/TwoOneOneFooterNC/TwoOneOneFooterNC';
import {
  TwoOneOneFooterKS,
  TwoOneOneFooterMO,
} from '../TwoOneOneKSMOComponents/TwoOneOneFooterKSMO/TwoOneOneFooterKSMO';
import PoweredByFooter from '../Footer/PoweredByFooter';
import EnergyCalculatorFooter from '../EnergyCalculator/Footer/Footer';
import CesnBanner from '../EnergyCalculator/Banner/Banner';
import { useIsEnergyCalculator } from '../EnergyCalculator/hooks';
import LancHeader from '../LancComponents/LancHeader/LancHeader';
import LancFooter from '../LancComponents/LancFooter/LancFooter';
import NCHispanicFederationFooter from '../NCHispanicFederation/NCHispanicFederationFooter/NCHispanicFederationFooter';
import CclaHeader from '../CclaComponents/CclaHeader/CclaHeader';
import CclaFooter from '../CclaComponents/CclaFooter/CclaFooter';
import StandardHeader from '../StandardHeader/StandardHeader';
import PartnerInfo from '../PartnerInfo/PartnerInfo';
import { useStandardLayoutRollout } from './useStandardLayoutRollout';

// Whether this page uses the standard partner page layout yet; see standardLayoutRollout.ts.
const useStandardLayout = () => useStandardLayoutRollout().standardLayout;

export const BrandedHeader = () => {
  const { getReferrer } = useContext(Context);
  const uiOptions = getReferrer('uiOptions', [] as UiOption[]);
  const isEnergyCalculator = useIsEnergyCalculator();
  const standardLayout = useStandardLayout();

  if (isEnergyCalculator) {
    return (
      <>
        <CesnBanner />
        <Header />
      </>
    );
  }

  if (standardLayout) {
    return <StandardHeader />;
  }

  if (uiOptions.includes('211co')) {
    return <TwoOneOneHeaderCO />;
  }

  if (uiOptions.includes('211nc')) {
    return <TwoOneOneHeaderNC />;
  }

  if (uiOptions.includes('lanc')) {
    return <LancHeader />;
  }

  if (uiOptions.includes('ccla')) {
    return <CclaHeader />;
  }

  return <Header />;
};

export const BrandedFooter = () => {
  const { getReferrer } = useContext(Context);
  const uiOptions = getReferrer('uiOptions', [] as UiOption[]);
  const isEnergyCalculator = useIsEnergyCalculator();
  const standardLayout = useStandardLayout();

  if (isEnergyCalculator) {
    return <EnergyCalculatorFooter />;
  }

  // The existing MyFriendBen footer is the standard layout's footer, below the partner's information.
  if (standardLayout) {
    return (
      <>
        <PartnerInfo />
        <Footer />
      </>
    );
  }

  const footerMap: { flag: UiOption; component: () => JSX.Element }[] = [
    { flag: '211co', component: TwoOneOneFooterCO },
    { flag: '211nc', component: TwoOneOneFooterNC },
    { flag: '211ks', component: TwoOneOneFooterKS },
    { flag: '211mo', component: TwoOneOneFooterMO },
    { flag: 'lanc', component: LancFooter },
    { flag: 'ccla', component: CclaFooter },
    { flag: 'hfed', component: NCHispanicFederationFooter },
    { flag: 'powered_by_mfb_footer', component: PoweredByFooter },
  ];

  for (const { flag, component: Component } of footerMap) {
    if (uiOptions.includes(flag)) {
      return <Component />;
    }
  }

  return <Footer />;
};

export const ResultsMessageForNeeds = () => {
  const { getReferrer } = useContext(Context);
  const uiOptions = getReferrer('uiOptions', [] as UiOption[]);

  if (uiOptions.includes('nc_show_211_link')) {
    return <NcLink211Message />;
  }
  if (uiOptions.includes('il_show_211_link')) {
    return <Chicago211LinkMessage />;
  }
  return null;
};

export const ResultsMessage = () => {
  const { formData } = useContext(Context);
  const { missingPrograms } = useResultsContext();

  if (formData.immutableReferrer === 'lgs' && missingPrograms) {
    return <BackToScreen />;
  }
  if (formData.immutableReferrer === 'ccig') {
    return <CcigResultsMessage />;
  }

  return <NoProgramEligibleMessage />;
};
