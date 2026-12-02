import { act, fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { Context } from '../Wrapper/Wrapper';
import StandardHeader, { localizedUrl } from './StandardHeader';

jest.mock('../LanguageSelect/LanguageSelect', () => ({
  __esModule: true,
  default: () => <div data-testid="language-select" />,
}));
jest.mock('../QuestionComponents/questionHooks', () => ({
  useQueryString: () => '',
}));
jest.mock('../../Assets/analytics', () => ({
  useTrackEvent: () => jest.fn(),
}));
jest.mock('../Referrer/useLogo', () => ({
  useLogo: (_src: string, _alt: string, className: string) => <img alt="partner logo" className={className} />,
}));

const LINKS = [
  { label: { id: 'partner.about', defaultMessage: 'ABOUT US' }, url: 'https://partner.example.org/about' },
  {
    label: { id: 'partner.chat', defaultMessage: 'CHAT' },
    url: { 'en-us': 'https://partner.example.org/chat', es: 'https://partner.example.org/es/chat' },
  },
];

const renderHeader = (referrerData: Record<string, unknown>, locale = 'en-us') => {
  const getReferrer = (key: string, defaultValue?: unknown) => (key in referrerData ? referrerData[key] : defaultValue);

  return render(
    <IntlProvider locale="en" defaultLocale="en">
      <Context.Provider value={{ getReferrer, whiteLabel: 'co', locale, selectLanguage: jest.fn() } as any}>
        <StandardHeader />
      </Context.Provider>
    </IntlProvider>,
  );
};

describe('StandardHeader', () => {
  it('renders the dark header with the standard logo by default', () => {
    const { container } = renderHeader({});

    expect(container.querySelector('.header-full-width-container')).not.toHaveClass('white-header');
    expect(screen.getByAltText('partner logo')).toHaveClass('logo');
    expect(container.querySelector('.logo-container')).not.toHaveAttribute('style');
    expect(screen.queryByRole('button', { name: 'open menu' })).not.toBeInTheDocument();
  });

  it('renders the light header', () => {
    const { container } = renderHeader({ headerStyle: 'light' });

    expect(container.querySelector('.header-full-width-container')).toHaveClass('white-header');
  });

  it("applies the partner's logo size in place of the standard one", () => {
    const { container } = renderHeader({ logoSize: { maxHeight: '80%', mobileMaxWidth: '55vw' } });

    const logoContainer = container.querySelector('.logo-container') as HTMLElement;
    expect(screen.getByAltText('partner logo')).toHaveClass('logo-sized');
    expect(screen.getByAltText('partner logo')).not.toHaveClass('logo');
    expect(logoContainer.style.getPropertyValue('--logo-max-height')).toBe('80%');
    expect(logoContainer.style.getPropertyValue('--logo-mobile-max-width')).toBe('55vw');
    expect(logoContainer.style.getPropertyValue('--logo-max-width')).toBe('');
  });

  it('shows the state name under the logo', () => {
    renderHeader({ stateName: 'Colorado' });

    expect(screen.getByText('Colorado')).toBeInTheDocument();
  });

  it('links to the partner pages in the current language', () => {
    renderHeader({ headerLinks: LINKS }, 'es');

    expect(screen.getByText('ABOUT US').closest('a')).toHaveAttribute('href', 'https://partner.example.org/about');
    expect(screen.getByText('CHAT').closest('a')).toHaveAttribute('href', 'https://partner.example.org/es/chat');
  });

  it('folds the links into a menu that opens and closes', () => {
    renderHeader({ headerLinks: LINKS });

    const button = screen.getByRole('button', { name: 'open menu' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).not.toHaveAttribute('aria-controls');
    expect(screen.getAllByText('ABOUT US')).toHaveLength(1);

    fireEvent.click(button);

    expect(screen.getByRole('button', { name: 'close menu' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'close menu' })).toHaveAttribute('aria-controls', 'standard-header-menu');
    expect(document.getElementById('standard-header-menu')).toBeInTheDocument();
    expect(screen.getAllByText('ABOUT US')).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'close menu' }));

    expect(screen.getAllByText('ABOUT US')).toHaveLength(1);
  });
});

describe('StandardHeader menu closing', () => {
  let changeListeners: ((event: { matches: boolean }) => void)[];

  beforeEach(() => {
    changeListeners = [];
    window.matchMedia = jest.fn().mockImplementation(() => ({
      matches: false,
      addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) =>
        changeListeners.push(listener),
      removeEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
        changeListeners = changeListeners.filter((l) => l !== listener);
      },
    }));
  });

  it('closes on Escape and returns focus to the menu button', () => {
    renderHeader({ headerLinks: LINKS });
    fireEvent.click(screen.getByRole('button', { name: 'open menu' }));

    fireEvent.keyDown(document, { key: 'Escape' });

    const button = screen.getByRole('button', { name: 'open menu' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
    expect(screen.getAllByText('ABOUT US')).toHaveLength(1);
  });

  it('ignores other keys', () => {
    renderHeader({ headerLinks: LINKS });
    fireEvent.click(screen.getByRole('button', { name: 'open menu' }));

    fireEvent.keyDown(document, { key: 'Enter' });

    expect(screen.getByRole('button', { name: 'close menu' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes when the window widens past the fold, so it is not open when it narrows again', () => {
    renderHeader({ headerLinks: LINKS });
    fireEvent.click(screen.getByRole('button', { name: 'open menu' }));
    expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1281px)');

    act(() => changeListeners.forEach((listener) => listener({ matches: true })));

    expect(screen.getByRole('button', { name: 'open menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('stops listening once closed', () => {
    renderHeader({ headerLinks: LINKS });
    fireEvent.click(screen.getByRole('button', { name: 'open menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'close menu' }));

    expect(changeListeners).toHaveLength(0);
  });
});

describe('localizedUrl', () => {
  it('falls back to the English link for a language with an empty one', () => {
    expect(localizedUrl({ 'en-us': 'https://a.example.org', es: '' }, 'es')).toBe('https://a.example.org');
  });

  it('falls back to the English link for a language without its own', () => {
    expect(localizedUrl({ 'en-us': 'https://a.example.org', es: 'https://b.example.org' }, 'vi')).toBe(
      'https://a.example.org',
    );
  });
});
