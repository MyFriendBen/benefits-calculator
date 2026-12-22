import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { IntlProvider } from 'react-intl';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Context } from '../../Wrapper/Wrapper';
import SaveMyResultsModal from './SaveMyResultsModal';
import TextWithBenjiModal from '../Chatbot/TextWithBenjiModal';
import { BenjiSmsOnramp, BenjiSmsOnrampContext } from '../Chatbot/benjiSmsOnrampContext';
import { postBenjiOnramp, postMessage } from '../../../apiCalls';
import { HttpError } from '../../../Assets/httpError';

// MFB-3060: the Benji consent sentence on the SMS form. Optional from Save My Results,
// required from "Text with Benji", and absent unless both flags are on (which is when
// ChatbotProvider supplies the on-ramp context).

jest.mock('../../../apiCalls', () => ({
  postMessage: jest.fn(),
  postBenjiOnramp: jest.fn(),
}));

const mockTrack = jest.fn();
jest.mock('../../../Assets/analytics', () => ({
  useTrackEvent: () => mockTrack,
}));

jest.mock('../shared/ModalShell.css', () => ({}));
jest.mock('./SaveMyResultsModal.css', () => ({}));
jest.mock('../../Common/PhoneNumberInput', () => ({
  __esModule: true,
  default: ({ value, onChange, onBlur, name, error, helperText }: any) => (
    <div>
      <input
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-label="Cell Phone"
        data-testid="phone-input"
      />
      {error && <span>{helperText}</span>}
    </div>
  ),
}));

const mockPostMessage = postMessage as jest.Mock;
const mockOnramp = postBenjiOnramp as jest.Mock;

const VISIBLE = [{ name_abbreviated: 'co_snap', value: 6636 }];
const ONRAMP: BenjiSmsOnramp = { visiblePrograms: VISIBLE };

const CONSENT =
  "I agree to receive text messages from Benji, MyFriendBen's AI assistant, about my results. Message frequency varies; message and data rates may apply. Reply STOP to end, HELP for help.";
const STORE_NOTE =
  '*Your contact information will only be used to send your results. We will not store your email address or cell phone number.';
const BENJI_NOTE = 'We keep a scrambled code of your number, never the number itself, so Benji can answer your texts.';

const mockContext = {
  formData: { signUpInfo: { email: '', phone: '' } },
  locale: 'es',
  config: { language_options: { 'en-us': 'English', es: 'Español' } },
};

const wrap = (ui: ReactNode, onramp: BenjiSmsOnramp | null) =>
  render(
    <MemoryRouter initialEntries={['/results/test-uuid']}>
      <Routes>
        <Route
          path="/results/:uuid"
          element={
            <IntlProvider locale="en-us">
              <Context.Provider value={mockContext as any}>
                <BenjiSmsOnrampContext.Provider value={onramp}>{ui}</BenjiSmsOnrampContext.Provider>
              </Context.Provider>
            </IntlProvider>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

/** Save My Results, through the language step (Spanish, the reading language) to the SMS form. */
const openSaveSms = (onramp: BenjiSmsOnramp | null) => {
  wrap(<SaveMyResultsModal onClose={jest.fn()} />, onramp);
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  fireEvent.click(screen.getByText('SMS'));
};

const typePhone = () => fireEvent.change(screen.getByTestId('phone-input'), { target: { value: '3031234567' } });
const send = () => fireEvent.click(screen.getByText('Send Results'));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Save My Results with the Benji flags off', () => {
  it('shows no consent box and sends through Save My Results', async () => {
    mockPostMessage.mockResolvedValue({});
    openSaveSms(null);

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    typePhone();
    send();

    await screen.findByText('Results Sent');
    expect(mockPostMessage).toHaveBeenCalledWith({
      screen: 'test-uuid',
      phone: '+13031234567',
      type: 'textScreen',
      language: 'es',
    });
    expect(mockOnramp).not.toHaveBeenCalled();
  });
});

describe('Save My Results with the Benji flags on', () => {
  it('offers the consent sentence, unticked', () => {
    openSaveSms(ONRAMP);

    const box = screen.getByRole('checkbox', { name: CONSENT });
    expect(box).not.toBeChecked();
    expect(box).toHaveAttribute('aria-required', 'false');
    expect(screen.getByText(STORE_NOTE)).toBeInTheDocument();
  });

  it('unticked, sends exactly what Save My Results sends today', async () => {
    mockPostMessage.mockResolvedValue({});
    openSaveSms(ONRAMP);
    typePhone();
    send();

    await screen.findByText('Results Sent');
    expect(mockPostMessage).toHaveBeenCalledTimes(1);
    expect(mockPostMessage.mock.calls[0][0]).toStrictEqual({
      screen: 'test-uuid',
      phone: '+13031234567',
      type: 'textScreen',
      language: 'es',
    });
    expect(mockOnramp).not.toHaveBeenCalled();
    expect(mockTrack).toHaveBeenCalledWith('screener_results_save', {
      save_channel: 'sms',
      save_language: 'es',
      save_action: 'send',
    });
  });

  it('ticked, sends to the Benji on-ramp with the page context instead', async () => {
    mockOnramp.mockResolvedValue({ outcome: 'invited', invited: true });
    openSaveSms(ONRAMP);
    typePhone();
    fireEvent.click(screen.getByRole('checkbox', { name: CONSENT }));
    send();

    await screen.findByText('Results Sent');
    expect(mockOnramp).toHaveBeenCalledWith({
      screen: 'test-uuid',
      phone: '+13031234567',
      language: 'es',
      visible_programs: VISIBLE,
    });
    expect(mockPostMessage).not.toHaveBeenCalled();
    expect(mockTrack).toHaveBeenCalledWith('screener_results_save', {
      save_channel: 'benji_sms',
      save_language: 'es',
      save_action: 'send',
    });
  });

  it('says what is kept while the box is ticked', () => {
    openSaveSms(ONRAMP);
    const box = screen.getByRole('checkbox', { name: CONSENT });

    fireEvent.click(box);
    expect(screen.getByText(BENJI_NOTE)).toBeInTheDocument();
    expect(screen.queryByText(STORE_NOTE)).not.toBeInTheDocument();

    fireEvent.click(box);
    expect(screen.getByText(STORE_NOTE)).toBeInTheDocument();
    expect(screen.queryByText(BENJI_NOTE)).not.toBeInTheDocument();
  });

  it('goes back to the usual note after leaving the form with the box ticked', () => {
    openSaveSms(ONRAMP);
    fireEvent.click(screen.getByRole('checkbox', { name: CONSENT }));
    fireEvent.click(screen.getByLabelText('Back'));
    fireEvent.click(screen.getByText('SMS'));

    expect(screen.getByRole('checkbox', { name: CONSENT })).not.toBeChecked();
    expect(screen.getByText(STORE_NOTE)).toBeInTheDocument();
    expect(screen.queryByText(BENJI_NOTE)).not.toBeInTheDocument();
  });

  it('never asks for the box: Save My Results works without it', async () => {
    mockPostMessage.mockResolvedValue({});
    openSaveSms(ONRAMP);
    typePhone();
    send();

    await screen.findByText('Results Sent');
    expect(screen.queryByText('Please check the box to get texts from Benji.')).not.toBeInTheDocument();
  });
});

describe('On-ramp refusals', () => {
  const sendTicked = () => {
    openSaveSms(ONRAMP);
    typePhone();
    fireEvent.click(screen.getByRole('checkbox', { name: CONSENT }));
    send();
  };

  it('says to try again tomorrow at the daily cap', async () => {
    mockOnramp.mockRejectedValue(new HttpError(429, 'Too Many Requests', null, 'onramp_daily_cap'));
    sendTicked();

    expect(await screen.findByText("We've sent a lot of texts today. Please try again tomorrow.")).toBeInTheDocument();
  });

  it('says when to try again when throttled', async () => {
    mockOnramp.mockRejectedValue(new HttpError(429, 'Too Many Requests', 2700, 'onramp_throttled'));
    sendTicked();

    expect(
      await screen.findByText(
        "We can't send any more texts to Benji right now. Please try again later. Wait time: 45 minutes",
      ),
    ).toBeInTheDocument();
  });

  it('says an untextable number may need START, since a STOP answers the same way', async () => {
    mockOnramp.mockRejectedValue(new HttpError(422, 'Unprocessable Entity', null, 'untextable_number'));
    sendTicked();

    expect(
      await screen.findByText(
        "This number can't receive text messages. Please try a different number. If you replied STOP before, text START to us first.",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    ['a conflict', new HttpError(409, 'Conflict', null, 'onramp_conflict')],
    ['the on-ramp switched off', new HttpError(403, 'Forbidden', null, 'onramp_disabled')],
    ['a failed send', new HttpError(502, 'Bad Gateway', null, 'send_failed')],
    ['a 429 with no code', new HttpError(429, 'Too Many Requests', 60)],
    ['a network error', new Error('Network error')],
  ])('says to try again after %s', async (_, error) => {
    mockOnramp.mockRejectedValue(error);
    sendTicked();

    expect(await screen.findByText('Failed to send. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText('Results Sent')).not.toBeInTheDocument();
  });
});

describe('Text with Benji', () => {
  const openTextWithBenji = (onClose = jest.fn()) =>
    wrap(<TextWithBenjiModal visiblePrograms={VISIBLE} onClose={onClose} />, ONRAMP);

  it('requires the consent sentence', async () => {
    openTextWithBenji();
    expect(screen.getByRole('checkbox', { name: CONSENT })).toHaveAttribute('aria-required', 'true');
    typePhone();
    send();

    expect(await screen.findByText('Please check the box to get texts from Benji.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: CONSENT })).toHaveAttribute('aria-invalid', 'true');
    expect(mockOnramp).not.toHaveBeenCalled();
    expect(mockPostMessage).not.toHaveBeenCalled();
  });

  it('sends to the on-ramp in the reading language once ticked', async () => {
    mockOnramp.mockResolvedValue({ outcome: 'results_only', invited: false });
    openTextWithBenji();
    typePhone();
    fireEvent.click(screen.getByRole('checkbox', { name: CONSENT }));
    send();

    await screen.findByText('Results Sent');
    expect(mockOnramp).toHaveBeenCalledWith({
      screen: 'test-uuid',
      phone: '+13031234567',
      language: 'es',
      visible_programs: VISIBLE,
    });
    expect(mockPostMessage).not.toHaveBeenCalled();
    expect(mockTrack).toHaveBeenCalledWith('screener_results_save', {
      save_channel: 'benji_sms',
      save_language: 'es',
      save_action: 'send',
    });
  });

  it('shows the note about what is kept', () => {
    openTextWithBenji();

    expect(screen.getByText(BENJI_NOTE)).toBeInTheDocument();
    expect(screen.queryByText(STORE_NOTE)).not.toBeInTheDocument();
  });

  it('closes from the success view', async () => {
    const onClose = jest.fn();
    mockOnramp.mockResolvedValue({ outcome: 'invited', invited: true });
    openTextWithBenji(onClose);
    typePhone();
    fireEvent.click(screen.getByRole('checkbox', { name: CONSENT }));
    send();

    fireEvent.click(await screen.findByText('Done'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
