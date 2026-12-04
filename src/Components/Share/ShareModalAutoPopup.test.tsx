import { render, screen, fireEvent, act } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { MemoryRouter } from 'react-router-dom';
import ShareModalAutoPopup from './ShareModalAutoPopup';
import { Context } from '../Wrapper/Wrapper';
import { createMockContextValue } from '../../test-utils/renderHelpers';

jest.mock('../Config/configHook', () => ({
  useFeatureFlag: jest.fn(),
  // The share modal's language step reads language_options through useConfig.
  useConfig: jest.fn(),
}));

// Guards against a real fetch() if the share language ever diverges from the
// intl locale again; the modal would otherwise hang on "Loading...".
jest.mock('../../apiCalls', () => ({
  getTranslations: jest.fn().mockResolvedValue({}),
}));

jest.mock('../Results/shared/ModalShell.css', () => ({}));
jest.mock('./ShareModal.css', () => ({}));

const renderAutoPopup = () =>
  render(
    // The modal reads the page's share link from the referrer config, which the app always provides.
    <Context.Provider value={createMockContextValue()}>
      <IntlProvider locale="en-us">
        <MemoryRouter>
          <ShareModalAutoPopup />
        </MemoryRouter>
      </IntlProvider>
    </Context.Provider>,
  );

const advanceToVisible = () => {
  act(() => {
    jest.advanceTimersByTime(5000);
  });
};

// The modal opens on the language step; the channel list is one click in.
const continueFromLanguageStep = () => fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

describe('ShareModalAutoPopup', () => {
  beforeEach(() => {
    // CRA's jest config sets resetMocks, so implementations are re-applied here
    // rather than in the jest.mock factory above.
    const { useFeatureFlag, useConfig } = require('../Config/configHook');
    useFeatureFlag.mockReturnValue(true);
    useConfig.mockReturnValue({ 'en-us': 'English', es: 'Español' });
    jest.useFakeTimers({ legacyFakeTimers: true });
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Macintosh)',
      configurable: true,
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders nothing before the 5-second delay', () => {
    renderAutoPopup();
    expect(screen.queryByRole('button', { name: /open share options/i })).not.toBeInTheDocument();
  });

  it('shows the minimized chip after 5 seconds', () => {
    renderAutoPopup();
    advanceToVisible();
    expect(screen.getByRole('button', { name: /open share options/i })).toBeInTheDocument();
    expect(screen.getByText('Share MyFriendBen')).toBeInTheDocument();
  });

  it('dismisses the chip when the close button is clicked', () => {
    renderAutoPopup();
    advanceToVisible();
    fireEvent.click(screen.getByLabelText('Close share popup'));
    expect(screen.queryByText('Share MyFriendBen')).not.toBeInTheDocument();
  });

  it('expands to the modal when the chip is clicked', () => {
    renderAutoPopup();
    advanceToVisible();
    fireEvent.click(screen.getByRole('button', { name: /open share options/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    continueFromLanguageStep();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Copy Link')).toBeInTheDocument();
  });

  it('minimizes back to chip when modal close button is clicked', () => {
    renderAutoPopup();
    advanceToVisible();
    fireEvent.click(screen.getByRole('button', { name: /open share options/i }));
    fireEvent.click(screen.getByLabelText('Close dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Share MyFriendBen')).toBeInTheDocument();
  });

  it('renders nothing when feature flag is disabled', () => {
    const { useFeatureFlag } = require('../Config/configHook');
    useFeatureFlag.mockReturnValue(false);
    renderAutoPopup();
    advanceToVisible();
    expect(screen.queryByText('Share MyFriendBen')).not.toBeInTheDocument();
  });
});
