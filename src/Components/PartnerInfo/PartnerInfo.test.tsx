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

const message = (id: string, defaultMessage: string) => ({ id: `partner.${id}`, defaultMessage });

// 2-1-1 Colorado's help panel as it reads today, written as partnerInfo config.
const TWO_ONE_ONE_CO = {
  helpPanel: {
    heading: message('help', 'Not finding what you are looking for? Try these other ways to get help:'),
    items: [
      {
        type: 'phone',
        label: message('dial', 'Dial'),
        text: message('dialText', 'Dial {dial211} or {phone} toll free'),
        links: { dial211: { tel: '2-1-1' } },
      },
      {
        type: 'text',
        label: message('text', 'Text'),
        text: message('textText', 'Text ZIP CODE to {textNumber}'),
        note: message('rates', '*Standard message and data rates may apply.'),
        links: { textNumber: { sms: '898-211*' } },
      },
      {
        type: 'chat',
        label: message('chat', 'Chat'),
        text: message('chatText', '{chat}'),
        links: {
          chat: {
            url: 'https://www.211colorado.org/chat/#english',
            text: message('chatLink', 'Click to live chat with a 2-1-1 Navigator'),
          },
        },
      },
    ],
  },
  blocks: [{ type: 'text', text: message('disclaimer', 'Services found within search results may involve criteria.') }],
};

// Hispanic Federation's helpline and referral form, each with its own icon.
const HFED = {
  helpPanel: {
    heading: message('hfedHelp', 'Other ways to get help'),
    items: [
      {
        type: 'phone',
        label: message('call', 'Call'),
        text: message('callText', 'Call the Helpline at {phone}'),
      },
      {
        type: 'form',
        label: message('form', 'Referral'),
        text: message('formText', 'Fill out the {form}'),
        links: {
          form: {
            url: { 'en-us': 'https://forms.office.com/r/TzwDbk2ixY', es: 'https://forms.office.com/r/es-form' },
            text: message('formLink', 'Salud NC referral form'),
          },
        },
      },
    ],
  },
  blocks: [],
};

const BLOCKS = {
  helpPanel: null,
  blocks: [
    {
      type: 'text',
      text: message('legal', 'Call {phone} or {office} for free legal help.'),
      links: { office: { tel: '704-376-1600' } },
    },
    { type: 'link', text: message('privacy', 'Partner Privacy Policy'), url: 'https://partner.example.org/privacy' },
    { type: 'image', source: 'Partner_Banner', alt: message('banner', 'Partner banner') },
    { type: 'image', source: 'Not_Registered_Yet', alt: message('missing', 'Missing image') },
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

  it("renders 2-1-1 Colorado's panel as it reads today", () => {
    renderPartnerInfo({ partnerInfo: TWO_ONE_ONE_CO, footerPhone: '(866) 760-6489' });

    expect(
      screen.getByRole('heading', { name: 'Not finding what you are looking for? Try these other ways to get help:' }),
    ).toBeInTheDocument();
    const [dial, text, chat] = within(screen.getByRole('list')).getAllByRole('listitem');

    expect(within(dial).getByText('Dial')).toBeInTheDocument();
    expect(dial).toHaveTextContent('Dial 2-1-1 or (866) 760-6489 toll free');
    expect(within(dial).getByRole('link', { name: '2-1-1' })).toHaveAttribute('href', 'tel:211');
    expect(within(dial).getByRole('link', { name: '(866) 760-6489' })).toHaveAttribute('href', 'tel:8667606489');

    expect(text).toHaveTextContent('Text ZIP CODE to 898-211*');
    expect(within(text).getByRole('link', { name: '898-211*' })).toHaveAttribute('href', 'sms:898211');
    expect(within(text).getByText('*Standard message and data rates may apply.')).toBeInTheDocument();

    expect(within(chat).getByText('Chat')).toBeInTheDocument();
    const chatLink = within(chat).getByRole('link', { name: 'Click to live chat with a 2-1-1 Navigator' });
    expect(chatLink).toHaveAttribute('href', 'https://www.211colorado.org/chat/#english');
    expect(chatLink).toHaveAttribute('target', '_blank');
    expect(chatLink).toHaveAttribute('rel', 'noopener noreferrer');

    expect(screen.getByText('Services found within search results may involve criteria.')).toBeInTheDocument();
  });

  it('writes call and text numbers left to right, so a right-to-left page keeps their digit order', () => {
    renderPartnerInfo({ partnerInfo: TWO_ONE_ONE_CO, footerPhone: '(866) 760-6489' });

    for (const name of ['2-1-1', '(866) 760-6489', '898-211*']) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('dir', 'ltr');
    }
  });

  it('keeps {phone} as the footer call link even if a link is named phone', () => {
    const block = {
      type: 'text',
      text: { id: 'partner.office', defaultMessage: 'Call {phone}' },
      links: { phone: { sms: '898-211' } },
    };
    renderPartnerInfo({ partnerInfo: { helpPanel: null, blocks: [block] }, footerPhone: '1-800-555-0100' });

    expect(screen.getByRole('link', { name: '1-800-555-0100' })).toHaveAttribute('href', 'tel:18005550100');
    expect(screen.queryByRole('link', { name: '898-211' })).not.toBeInTheDocument();
  });

  it('builds each link from config, whatever the translation says around it', () => {
    const messages = {
      'partner.dialText': 'Marque {dial211} o {phone} gratis',
      'partner.chatLink': 'Chatee con un navegador',
    };
    render(
      // Messages left untranslated fall back to English, which is fine here.
      <IntlProvider locale="es" defaultLocale="en" messages={messages} onError={() => {}}>
        <Context.Provider
          value={
            {
              getReferrer: (key: string, fallback?: unknown) =>
                (({ partnerInfo: TWO_ONE_ONE_CO, footerPhone: '(866) 760-6489' } as Record<string, unknown>)[key] ??
                fallback),
              locale: 'es',
            } as any
          }
        >
          <PartnerInfo />
        </Context.Provider>
      </IntlProvider>,
    );

    const [dial, , chat] = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(dial).toHaveTextContent('Marque 2-1-1 o (866) 760-6489 gratis');
    expect(within(dial).getByRole('link', { name: '2-1-1' })).toHaveAttribute('href', 'tel:211');
    expect(within(chat).getByRole('link', { name: 'Chatee con un navegador' })).toHaveAttribute(
      'href',
      'https://www.211colorado.org/chat/#english',
    );
  });

  it("renders Hispanic Federation's helpline and referral form in the page's language", () => {
    renderPartnerInfo({ partnerInfo: HFED, footerPhone: '1-844-438-6827' }, 'es');

    expect(screen.getByRole('link', { name: '1-844-438-6827' })).toHaveAttribute('href', 'tel:18444386827');
    expect(screen.getByRole('link', { name: 'Salud NC referral form' })).toHaveAttribute(
      'href',
      'https://forms.office.com/r/es-form',
    );
  });

  it('keeps the icons out of the screen reader', () => {
    const { container } = renderPartnerInfo({ partnerInfo: HFED, footerPhone: '1-844-438-6827' });

    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    expect(container.querySelector('img.partner-info-icon')).toHaveAttribute('alt', '');
    expect(container.querySelector('img.partner-info-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg.partner-info-icon-svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders nothing when the only block is an image this screener lacks', () => {
    const partnerInfo = { helpPanel: null, blocks: [BLOCKS.blocks[3]] };
    const { container } = renderPartnerInfo({ partnerInfo });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders links in config order, with only a link right after another marked as its neighbor', () => {
    const link = (id: string, url: string) => ({ type: 'link', text: message(id, id), url });
    const partnerInfo = {
      helpPanel: null,
      blocks: [
        { type: 'text', text: message('about', 'About us') },
        link('Terms', 'https://partner.example.org/terms'),
        link('Privacy', 'https://partner.example.org/privacy'),
        { type: 'text', text: message('more', 'More') },
        link('Contact', 'https://partner.example.org/contact'),
      ],
    };
    const { container } = renderPartnerInfo({ partnerInfo });

    const blocks = container.querySelector('.partner-info-blocks') as HTMLElement;
    expect(Array.from(blocks.children).map((child) => `${child.tagName} ${child.textContent}`)).toEqual([
      'P About us',
      'A Terms',
      'A Privacy',
      'P More',
      'A Contact',
    ]);
    // The divider's CSS selector: a link block directly after another link block.
    expect(
      Array.from(blocks.querySelectorAll('.partner-info-block-link + .partner-info-block-link')).map(
        (a) => a.textContent,
      ),
    ).toEqual(['Privacy']);
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'href',
      'https://partner.example.org/privacy',
    );
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('target', '_blank');
  });

  it('renders text, links and registered images', () => {
    const { container } = renderPartnerInfo({ partnerInfo: BLOCKS, footerPhone: '1-800-555-0100' });

    expect(screen.getByRole('link', { name: '1-800-555-0100' })).toHaveAttribute('href', 'tel:18005550100');
    expect(screen.getByRole('link', { name: '704-376-1600' })).toHaveAttribute('href', 'tel:7043761600');
    expect(screen.getByRole('link', { name: 'Partner Privacy Policy' })).toHaveAttribute(
      'href',
      'https://partner.example.org/privacy',
    );
    const image = screen.getByRole('img', { name: 'Partner banner' });
    expect(image).toHaveAttribute('data-source', 'Partner_Banner');
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(container.querySelector('.partner-info-help-panel')).not.toBeInTheDocument();
  });
});
