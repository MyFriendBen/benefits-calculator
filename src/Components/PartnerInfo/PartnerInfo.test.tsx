import { render, screen, within } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { Context } from '../Wrapper/Wrapper';
import PartnerInfo from './PartnerInfo';

jest.mock('../Referrer/referrerDataInfo', () => ({
  hasLogo: (source: string) => source === 'Partner_Banner',
  renderLogoSource: (source: string, alt: string, className: string) => (
    <img alt={alt} className={className} data-source={source} />
  ),
}));

// 2-1-1 Colorado's help panel as it reads today, written as partnerInfo config.
const TWO_ONE_ONE_CO = {
  helpPanel: {
    heading: {
      id: 'partner.211co.help',
      defaultMessage: 'Not finding what you are looking for? Try these other ways to get help:',
    },
    items: [
      { type: 'phone', label: { id: 'partner.211co.dial', defaultMessage: 'Dial' }, value: '2-1-1' },
      { type: 'phone', label: { id: 'partner.211co.tollFree', defaultMessage: 'Toll free' }, value: '{phone}' },
      {
        type: 'text',
        label: { id: 'partner.211co.text', defaultMessage: 'Text your <b>ZIP CODE</b> to' },
        value: '898-211',
        note: { id: 'partner.211co.rates', defaultMessage: 'Standard message and data rates may apply.' },
      },
      {
        type: 'chat',
        label: { id: 'partner.211co.chat', defaultMessage: 'Click to live chat with a 2-1-1 Navigator' },
        value: 'https://www.211colorado.org/chat/#english',
      },
    ],
  },
  blocks: [],
};

// Hispanic Federation's helpline and referral form.
const HFED = {
  helpPanel: {
    heading: { id: 'partner.hfed.help', defaultMessage: 'Other ways to get help' },
    items: [
      { type: 'phone', label: { id: 'partner.hfed.call', defaultMessage: 'Call the Helpline' }, value: '{phone}' },
      {
        type: 'form',
        label: { id: 'partner.hfed.form', defaultMessage: 'Salud NC referral form' },
        value: 'https://forms.office.com/r/TzwDbk2ixY',
      },
    ],
  },
  blocks: [],
};

const BLOCKS = {
  helpPanel: null,
  blocks: [
    { type: 'text', text: { id: 'partner.disclaimer', defaultMessage: 'Call {phone} for <b>free</b> legal help.' } },
    {
      type: 'link',
      text: { id: 'partner.privacy', defaultMessage: 'Partner Privacy Policy' },
      url: { 'en-us': 'https://partner.example.org/privacy', es: 'https://partner.example.org/es/privacy' },
    },
    {
      type: 'image',
      source: 'Partner_Banner',
      alt: { id: 'partner.banner', defaultMessage: 'Partner banner, call {phone}' },
    },
    { type: 'image', source: 'Not_Registered_Yet', alt: { id: 'partner.missing', defaultMessage: 'Missing image' } },
  ],
};

const renderPartnerInfo = (referrerData: Record<string, unknown>, locale = 'en-us') => {
  const getReferrer = (key: string, defaultValue?: unknown) => (key in referrerData ? referrerData[key] : defaultValue);

  return render(
    <IntlProvider locale="en" defaultLocale="en">
      <Context.Provider value={{ getReferrer, locale } as any}>
        <PartnerInfo />
      </Context.Provider>
    </IntlProvider>,
  );
};

describe('PartnerInfo', () => {
  it('renders nothing for a page without partner information', () => {
    const { container } = renderPartnerInfo({});

    expect(container).toBeEmptyDOMElement();
  });

  it("renders 2-1-1 Colorado's panel with today's numbers and links", () => {
    renderPartnerInfo({ partnerInfo: TWO_ONE_ONE_CO, footerPhone: '(866) 760-6489' });

    expect(
      screen.getByRole('heading', { name: 'Not finding what you are looking for? Try these other ways to get help:' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '2-1-1' })).toHaveAttribute('href', 'tel:211');
    expect(screen.getByRole('link', { name: '(866) 760-6489' })).toHaveAttribute('href', 'tel:8667606489');
    expect(screen.getByRole('link', { name: '898-211' })).toHaveAttribute('href', 'sms:898211');
    expect(screen.getByText('ZIP CODE').tagName).toBe('STRONG');
    expect(screen.getByText('Standard message and data rates may apply.')).toBeInTheDocument();

    const chat = screen.getByRole('link', { name: 'Click to live chat with a 2-1-1 Navigator' });
    expect(chat).toHaveAttribute('href', 'https://www.211colorado.org/chat/#english');
    expect(chat).toHaveAttribute('target', '_blank');
    expect(chat).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it("renders Hispanic Federation's helpline and referral form", () => {
    renderPartnerInfo({ partnerInfo: HFED, footerPhone: '1-844-438-6827' });

    expect(screen.getByText('Call the Helpline')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '1-844-438-6827' })).toHaveAttribute('href', 'tel:18444386827');
    expect(screen.getByRole('link', { name: 'Salud NC referral form' })).toHaveAttribute(
      'href',
      'https://forms.office.com/r/TzwDbk2ixY',
    );
  });

  it('keeps the icons out of the screen reader', () => {
    const { container } = renderPartnerInfo({ partnerInfo: HFED, footerPhone: '1-844-438-6827' });

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    expect(container.querySelector('img.partner-info-icon')).toHaveAttribute('alt', '');
    expect(container.querySelector('img.partner-info-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg.partner-info-icon-svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('hides an item that dials footerPhone when the referrer has none', () => {
    renderPartnerInfo({ partnerInfo: TWO_ONE_ONE_CO, footerPhone: '' });

    expect(screen.getByRole('link', { name: '2-1-1' })).toBeInTheDocument();
    expect(screen.queryByText('Toll free')).not.toBeInTheDocument();
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3);
  });

  it('hides the panel when its only item dials a missing footerPhone', () => {
    const partnerInfo = { helpPanel: { ...HFED.helpPanel, items: [HFED.helpPanel.items[0]] }, blocks: [] };
    const { container } = renderPartnerInfo({ partnerInfo, footerPhone: '' });

    expect(container).toBeEmptyDOMElement();
  });

  it('fills {phone} only in phone items', () => {
    const partnerInfo = {
      helpPanel: {
        heading: { id: 'partner.help', defaultMessage: 'Help' },
        items: [{ type: 'text', label: { id: 'partner.text', defaultMessage: 'Text' }, value: '{phone}' }],
      },
      blocks: [],
    };
    renderPartnerInfo({ partnerInfo, footerPhone: '(866) 760-6489' });

    expect(screen.queryByText('(866) 760-6489')).not.toBeInTheDocument();
  });

  it('renders text, links in the current language, and registered images', () => {
    renderPartnerInfo({ partnerInfo: BLOCKS, footerPhone: '704-376-1600' }, 'es');

    expect(screen.getByText(/Call 704-376-1600 for/)).toBeInTheDocument();
    expect(screen.getByText('free').tagName).toBe('STRONG');
    expect(screen.getByRole('link', { name: 'Partner Privacy Policy' })).toHaveAttribute(
      'href',
      'https://partner.example.org/es/privacy',
    );
    const image = screen.getByRole('img', { name: 'Partner banner, call 704-376-1600' });
    expect(image).toHaveAttribute('data-source', 'Partner_Banner');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });
});
