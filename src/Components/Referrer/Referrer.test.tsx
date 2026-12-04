import { render, screen } from '@testing-library/react';
import { Context } from '../Wrapper/Wrapper';
import { BrandedFooter, BrandedHeader } from './Referrer';
import { useIsEnergyCalculator } from '../EnergyCalculator/hooks';

const stub = (name: string) => ({ __esModule: true, default: () => <div>{name}</div> });

jest.mock('../Header/Header', () => stub('Header'));
jest.mock('../StandardHeader/StandardHeader', () => stub('StandardHeader'));
jest.mock('../Footer/Footer', () => stub('Footer'));
jest.mock('../PartnerInfo/PartnerInfo', () => stub('PartnerInfo'));
jest.mock('../TwoOneOneCOComponents/TwoOneOneHeaderCO/TwoOneOneHeaderCO', () => stub('TwoOneOneHeaderCO'));
jest.mock('../TwoOneOneCOComponents/TwoOneOneFooterCO/TwoOneOneFooterCO', () => stub('TwoOneOneFooterCO'));
jest.mock('../NCHispanicFederation/NCHispanicFederationFooter/NCHispanicFederationFooter', () =>
  stub('NCHispanicFederationFooter'),
);
jest.mock('../EnergyCalculator/Footer/Footer', () => stub('EnergyCalculatorFooter'));
jest.mock('../EnergyCalculator/Banner/Banner', () => stub('CesnBanner'));
jest.mock('../EnergyCalculator/hooks', () => ({ useIsEnergyCalculator: jest.fn(() => false) }));

const renderLayout = (
  referrer: string | undefined,
  uiOptions: string[],
  featureFlags: Record<string, boolean> = {},
) => {
  const getReferrer = (key: string, defaultValue?: unknown) => (key === 'uiOptions' ? uiOptions : defaultValue);

  return render(
    <Context.Provider
      value={
        {
          getReferrer,
          formData: { immutableReferrer: referrer },
          config: { _feature_flags: featureFlags },
        } as any
      }
    >
      <BrandedHeader />
      <BrandedFooter />
    </Context.Provider>,
  );
};

describe('BrandedHeader and BrandedFooter', () => {
  afterEach(() => {
    (useIsEnergyCalculator as jest.Mock).mockReturnValue(false);
  });

  it('gives a page outside the rollout groups the standard layout', () => {
    renderLayout('broomfield', ['no_results_more_help']);

    expect(screen.getByText('StandardHeader')).toBeInTheDocument();
    expect(screen.getByText('PartnerInfo')).toBeInTheDocument();
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it("keeps a rollout partner's custom page while its flag is off", () => {
    renderLayout('211co', ['no_results_more_help', '211co']);

    expect(screen.getByText('TwoOneOneHeaderCO')).toBeInTheDocument();
    expect(screen.getByText('TwoOneOneFooterCO')).toBeInTheDocument();
    expect(screen.queryByText('PartnerInfo')).not.toBeInTheDocument();
  });

  it('moves a rollout partner to the standard layout when its flag is on', () => {
    renderLayout('211co', ['no_results_more_help', '211co'], { standard_layout_211co: true });

    expect(screen.getByText('StandardHeader')).toBeInTheDocument();
    expect(screen.getByText('PartnerInfo')).toBeInTheDocument();
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it('keeps a generic-header partner on the old header while its flag is off', () => {
    renderLayout('cudenver', ['no_results_more_help']);

    expect(screen.getByText('Header')).toBeInTheDocument();
    expect(screen.queryByText('StandardHeader')).not.toBeInTheDocument();
  });

  it('keeps a footer-only partner on its own footer while its flag is off', () => {
    renderLayout('hfed', ['no_results_more_help', 'hfed']);

    expect(screen.getByText('Header')).toBeInTheDocument();
    expect(screen.getByText('NCHispanicFederationFooter')).toBeInTheDocument();
  });

  it('leaves the energy calculator on its own header and footer', () => {
    (useIsEnergyCalculator as jest.Mock).mockReturnValue(true);
    renderLayout('cesn', ['white_header', 'small_header_language_dropdown']);

    expect(screen.getByText('CesnBanner')).toBeInTheDocument();
    expect(screen.getByText('Header')).toBeInTheDocument();
    expect(screen.getByText('EnergyCalculatorFooter')).toBeInTheDocument();
    expect(screen.queryByText('StandardHeader')).not.toBeInTheDocument();
    expect(screen.queryByText('PartnerInfo')).not.toBeInTheDocument();
  });
});
