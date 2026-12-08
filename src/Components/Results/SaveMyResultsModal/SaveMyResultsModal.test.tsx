import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { Context } from '../../Wrapper/Wrapper';
import SaveMyResultsModal from './SaveMyResultsModal';
import { postMessage } from '../../../apiCalls';
import { HttpError } from '../../../Assets/httpError';

jest.mock('../../../apiCalls', () => ({
  postMessage: jest.fn(),
}));

jest.mock('../shared/ModalShell.css', () => ({}));
jest.mock('./SaveMyResultsModal.css', () => ({}));
// PhoneNumberInput can have complex internals — keep it simple
jest.mock('../../Common/PhoneNumberInput', () => ({
  __esModule: true,
  default: ({ value, onChange, onBlur, name, error, helperText, placeholder }: any) => (
    <div>
      <input
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder ?? '1234567890'}
        aria-label="Cell Phone"
        data-testid="phone-input"
      />
      {error && <span>{helperText}</span>}
    </div>
  ),
}));

const mockFormData = {
  signUpInfo: { email: '', phone: '' },
};

const LANGUAGE_OPTIONS = { 'en-us': 'English', es: 'Español' };

const mockContext = {
  formData: mockFormData,
  locale: 'en-us',
  config: { language_options: LANGUAGE_OPTIONS },
};

const continueFromLanguageStep = () => fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

// The modal opens on the language step. Most tests here are about what comes
// after it, so they advance past it by default rather than re-asserting it.
const renderModal = (
  onClose = jest.fn(),
  { startOnLanguageStep = false, contextOverrides = {}, intlLocale = 'en-us' } = {},
) => {
  const result = render(
    <MemoryRouter initialEntries={['/results/test-uuid']}>
      <Routes>
        <Route
          path="/results/:uuid"
          element={
            <IntlProvider locale={intlLocale}>
              <Context.Provider value={{ ...mockContext, ...contextOverrides } as any}>
                <SaveMyResultsModal onClose={onClose} />
              </Context.Provider>
            </IntlProvider>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

  if (!startOnLanguageStep) {
    continueFromLanguageStep();
  }

  return result;
};

describe('SaveMyResultsModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Macintosh)',
      configurable: true,
    });
  });

  describe('language step', () => {
    it('opens on the language step rather than the options list', () => {
      renderModal(jest.fn(), { startOnLanguageStep: true });
      expect(screen.getByText('Save My Results')).toBeInTheDocument();
      expect(screen.getByText('What language should we save it in?')).toBeInTheDocument();
      expect(screen.queryByText('Copy to Clipboard')).not.toBeInTheDocument();
    });

    it('defaults to the language the user is reading', () => {
      renderModal(jest.fn(), { startOnLanguageStep: true });
      expect(screen.getByRole('button', { name: /English/ })).toBeInTheDocument();
    });

    it('has no back button, being the first screen', () => {
      renderModal(jest.fn(), { startOnLanguageStep: true });
      expect(screen.queryByLabelText('Back')).not.toBeInTheDocument();
    });

    it('returns to the language step from the options list', () => {
      renderModal();
      fireEvent.click(screen.getByLabelText('Back'));
      expect(screen.getByText('What language should we save it in?')).toBeInTheDocument();
    });

    it('sends the chosen language to the API instead of the reading language', async () => {
      (postMessage as jest.Mock).mockResolvedValue({});
      renderModal(jest.fn(), { startOnLanguageStep: true });

      fireEvent.mouseDown(screen.getByRole('button', { name: /English/ }));
      fireEvent.click(screen.getByRole('option', { name: 'Español' }));
      continueFromLanguageStep();

      fireEvent.click(screen.getByText('Email'));
      fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), {
        target: { value: 'test@example.com' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(postMessage).toHaveBeenCalledWith({
          screen: 'test-uuid',
          email: 'test@example.com',
          type: 'emailScreen',
          language: 'es',
        });
      });
    });

    it('never sends a stale locale the white label no longer offers', async () => {
      // A `zh` left in localStorage from before the rename to `zh-hans` is read
      // back by Wrapper unvalidated. Submitting it would fail the API allowlist
      // and silently downgrade the email to English.
      (postMessage as jest.Mock).mockResolvedValue({});
      renderModal(jest.fn(), { contextOverrides: { locale: 'zh' } });

      fireEvent.click(screen.getByText('Email'));
      fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), {
        target: { value: 'test@example.com' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(postMessage).toHaveBeenCalledWith({
          screen: 'test-uuid',
          email: 'test@example.com',
          type: 'emailScreen',
          language: 'en-us',
        });
      });
    });

    it('keeps a language chosen before backing out of a channel', async () => {
      (postMessage as jest.Mock).mockResolvedValue({});
      renderModal(jest.fn(), { startOnLanguageStep: true });

      fireEvent.mouseDown(screen.getByRole('button', { name: /English/ }));
      fireEvent.click(screen.getByRole('option', { name: 'Español' }));
      continueFromLanguageStep();

      fireEvent.click(screen.getByText('SMS'));
      fireEvent.click(screen.getByLabelText('Back'));
      fireEvent.click(screen.getByText('SMS'));

      fireEvent.change(screen.getByTestId('phone-input'), { target: { value: '3031234567' } });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(postMessage).toHaveBeenCalledWith({
          screen: 'test-uuid',
          phone: '+13031234567',
          type: 'textScreen',
          language: 'es',
        });
      });
    });
  });

  describe('options view', () => {
    it('renders the title and options', () => {
      renderModal();
      expect(screen.getByText('Save My Results')).toBeInTheDocument();
      expect(screen.getByText('Choose how to save your results')).toBeInTheDocument();
      expect(screen.getByText('Email')).toBeInTheDocument();
      expect(screen.getByText('Email a link to your results')).toBeInTheDocument();
      expect(screen.getByText('Copy to Clipboard')).toBeInTheDocument();
      expect(screen.getByText('Copy a link to your results')).toBeInTheDocument();
    });

    it('always shows SMS option', () => {
      renderModal();
      expect(screen.getByText('SMS')).toBeInTheDocument();
    });

    it('calls onClose when backdrop is clicked', () => {
      const onClose = jest.fn();
      renderModal(onClose);
      fireEvent.click(document.querySelector('.modal-shell-backdrop')!);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when close button is clicked', () => {
      const onClose = jest.fn();
      renderModal(onClose);
      fireEvent.click(screen.getByLabelText('Close dialog'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('shows "Copied!" after clicking Copy to Clipboard', async () => {
      Object.assign(navigator, {
        clipboard: { writeText: jest.fn().mockResolvedValue(undefined) },
      });
      renderModal();
      await act(async () => {
        fireEvent.click(screen.getByText('Copy to Clipboard'));
      });
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
  });

  describe('email view', () => {
    it('navigates to email form when Email is clicked', () => {
      renderModal();
      fireEvent.click(screen.getByText('Email'));
      expect(screen.getByText('Enter your email address')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('your.email@example.com')).toBeInTheDocument();
    });

    it('shows back button in email view', () => {
      renderModal();
      fireEvent.click(screen.getByText('Email'));
      expect(screen.getByLabelText('Back')).toBeInTheDocument();
    });

    it('returns to options when back is clicked from email view', () => {
      renderModal();
      fireEvent.click(screen.getByText('Email'));
      fireEvent.click(screen.getByLabelText('Back'));
      expect(screen.getByText('Choose how to save your results')).toBeInTheDocument();
    });

    it('submits email and returns to options view on success', async () => {
      (postMessage as jest.Mock).mockResolvedValue({});
      renderModal();
      fireEvent.click(screen.getByText('Email'));

      fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), {
        target: { value: 'test@example.com' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(postMessage).toHaveBeenCalledWith({
          screen: 'test-uuid',
          email: 'test@example.com',
          type: 'emailScreen',
          language: 'en-us',
        });
        expect(screen.getByText('Results Sent')).toBeInTheDocument();
      });
    });

    it('shows inline error and stays on email view when submit fails', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new Error('Network error'));
      renderModal();
      fireEvent.click(screen.getByText('Email'));

      fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), {
        target: { value: 'test@example.com' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(screen.getByText('Failed to send. Please try again.')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('your.email@example.com')).toBeInTheDocument();
      });
    });

    it('shows validation error for invalid email', async () => {
      renderModal();
      fireEvent.click(screen.getByText('Email'));
      fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), {
        target: { value: 'not-an-email' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
      });
      expect(postMessage).not.toHaveBeenCalled();
    });

    it('shows validation error when email is empty', async () => {
      renderModal();
      fireEvent.click(screen.getByText('Email'));
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
      });
      expect(postMessage).not.toHaveBeenCalled();
    });
  });

  describe('sms view', () => {
    it('navigates to SMS form when SMS is clicked', () => {
      renderModal();
      fireEvent.click(screen.getByText('SMS'));
      expect(screen.getByText('Enter your phone number')).toBeInTheDocument();
      expect(screen.getByTestId('phone-input')).toBeInTheDocument();
    });

    it('returns to options when back is clicked from SMS view', () => {
      renderModal();
      fireEvent.click(screen.getByText('SMS'));
      fireEvent.click(screen.getByLabelText('Back'));
      expect(screen.getByText('Choose how to save your results')).toBeInTheDocument();
    });

    it('submits phone and returns to options view on success', async () => {
      (postMessage as jest.Mock).mockResolvedValue({});
      renderModal();
      fireEvent.click(screen.getByText('SMS'));

      fireEvent.change(screen.getByTestId('phone-input'), {
        target: { value: '3031234567' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(postMessage).toHaveBeenCalledWith({
          screen: 'test-uuid',
          phone: '+13031234567',
          type: 'textScreen',
          language: 'en-us',
        });
        expect(screen.getByText('Results Sent')).toBeInTheDocument();
      });
    });

    it('shows inline error and stays on SMS view when submit fails', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new Error('Network error'));
      renderModal();
      fireEvent.click(screen.getByText('SMS'));

      fireEvent.change(screen.getByTestId('phone-input'), {
        target: { value: '3031234567' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(screen.getByText('Failed to send. Please try again.')).toBeInTheDocument();
        expect(screen.getByTestId('phone-input')).toBeInTheDocument();
      });
    });

    it('shows validation error for phone number that is too short', async () => {
      renderModal();
      fireEvent.click(screen.getByText('SMS'));
      fireEvent.change(screen.getByTestId('phone-input'), {
        target: { value: '123' },
      });
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(screen.getByText('Please enter a 10 digit phone number')).toBeInTheDocument();
      });
      expect(postMessage).not.toHaveBeenCalled();
    });

    it('shows validation error when phone is empty', async () => {
      renderModal();
      fireEvent.click(screen.getByText('SMS'));
      fireEvent.click(screen.getByText('Send Results'));

      await waitFor(() => {
        expect(screen.getByText('Please enter a 10 digit phone number')).toBeInTheDocument();
      });
      expect(postMessage).not.toHaveBeenCalled();
    });
  });

  describe('send failures', () => {
    const sendSms = () => {
      renderModal();
      fireEvent.click(screen.getByText('SMS'));
      fireEvent.change(screen.getByTestId('phone-input'), { target: { value: '3031234567' } });
      fireEvent.click(screen.getByText('Send Results'));
    };

    const sendEmail = () => {
      renderModal();
      fireEvent.click(screen.getByText('Email'));
      fireEvent.change(screen.getByPlaceholderText('your.email@example.com'), {
        target: { value: 'test@example.com' },
      });
      fireEvent.click(screen.getByText('Send Results'));
    };

    it('says when to try again after hitting the send limit, and what works now', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(429, 'Too Many Requests', 2700));
      sendSms();

      expect(
        await screen.findByText(
          "We can't send any more results right now. Please try again later, or go back and copy the link to your results. Wait time: 45 minutes",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByText('Failed to send. Please try again.')).not.toBeInTheDocument();
      expect(screen.getByTestId('phone-input')).toBeInTheDocument();
    });

    it('phrases the wait in the language the page is read in', async () => {
      // No Spanish messages are loaded here, so the sentence is the English default;
      // the wait itself comes from Intl in the reading language.
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(429, 'Too Many Requests', 7200));
      renderModal(jest.fn(), { intlLocale: 'es' });
      fireEvent.click(screen.getByText('SMS'));
      fireEvent.change(screen.getByTestId('phone-input'), { target: { value: '3031234567' } });
      fireEvent.click(screen.getByText('Send Results'));

      expect(await screen.findByText(/Wait time: 2 horas$/)).toBeInTheDocument();
    });

    it('rounds a long wait up to hours', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(429, 'Too Many Requests', 5 * 3600 + 1));
      sendSms();

      expect(await screen.findByText(/Wait time: 6 hours$/)).toBeInTheDocument();
    });

    it('leaves out the wait time when it is unknown', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(429, 'Too Many Requests', null));
      sendSms();

      expect(
        await screen.findByText(
          "We can't send any more results right now. Please try again later, or go back and copy the link to your results.",
        ),
      ).toBeInTheDocument();
    });

    it('shows the send limit on the email form too', async () => {
      // The per-connection limit covers emails as well as texts.
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(429, 'Too Many Requests', 60));
      sendEmail();

      expect(await screen.findByText(/Wait time: 1 minute$/)).toBeInTheDocument();
    });

    it('says a number that cannot receive texts, and points to email or the link', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(422, 'Unprocessable Entity'));
      sendSms();

      expect(
        await screen.findByText(
          "This number can't receive text messages. Please try a different number, or go back to save your results by email or by copying the link.",
        ),
      ).toBeInTheDocument();
    });

    it('keeps the generic message for any other failure', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(500, 'Internal Server Error'));
      sendSms();

      expect(await screen.findByText('Failed to send. Please try again.')).toBeInTheDocument();
    });

    it('clears the message once the number is edited', async () => {
      (postMessage as jest.Mock).mockRejectedValue(new HttpError(422, 'Unprocessable Entity'));
      sendSms();
      await screen.findByText(/can't receive text messages/);

      fireEvent.change(screen.getByTestId('phone-input'), { target: { value: '3031234568' } });

      expect(screen.queryByText(/can't receive text messages/)).not.toBeInTheDocument();
    });
  });
});
