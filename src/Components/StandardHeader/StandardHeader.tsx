import { CSSProperties, useContext, useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import AppBar from '@mui/material/AppBar';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import LanguageIcon from '@mui/icons-material/Language';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { Context } from '../Wrapper/Wrapper';
import LanguageSelect from '../LanguageSelect/LanguageSelect';
import { useLogo } from '../Referrer/useLogo';
import { HeaderLink, LocalizedUrl, LogoSize } from '../Referrer/referrerHook';
import { DEFAULT_WHITE_LABEL } from '../Wrapper/Wrapper';
import { useQueryString } from '../QuestionComponents/questionHooks';
import { useTrackEvent } from '../../Assets/analytics';
import '../Header/Header.css';
import './StandardHeader.css';

export function localizedUrl(url: LocalizedUrl, locale: string): string {
  if (typeof url === 'string') return url;
  // An empty link for one language falls back to English rather than rendering an empty href.
  return url[locale] || url['en-us'];
}

// Header links fold into the menu at this width and below; keep in step with StandardHeader.css.
export const HEADER_LINKS_MENU_MAX_WIDTH = 1280;

// The size limits travel as CSS variables, so the phone-width cap can apply in a media query.
function logoSizeStyle(logoSize: LogoSize): CSSProperties {
  if (logoSize === null) return {};

  const style: Record<string, string> = {};
  if (logoSize.maxHeight !== undefined) style['--logo-max-height'] = logoSize.maxHeight;
  if (logoSize.maxWidth !== undefined) style['--logo-max-width'] = logoSize.maxWidth;
  if (logoSize.mobileMaxWidth !== undefined) style['--logo-mobile-max-width'] = logoSize.mobileMaxWidth;
  return style as CSSProperties;
}

const StandardHeader = () => {
  const context = useContext(Context);
  const { getReferrer, whiteLabel, locale } = context;
  const queryString = useQueryString();
  const landingPageQueryString = useQueryString({ path: null });
  const intl = useIntl();
  const track = useTrackEvent();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // An open menu closes on Escape (returning focus to its button), and when the window widens past
  // the fold, so it doesn't reappear already open if the window narrows again.
  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const wide = window.matchMedia?.(`(min-width: ${HEADER_LINKS_MENU_MAX_WIDTH + 1}px)`);
    const onWidthChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    wide?.addEventListener('change', onWidthChange);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      wide?.removeEventListener('change', onWidthChange);
    };
  }, [menuOpen]);

  const headerStyle = getReferrer('headerStyle', 'dark');
  const logoSize = getReferrer('logoSize', null);
  const headerLinks = getReferrer('headerLinks', []);
  const stateName = getReferrer('stateName', '');
  const uiOptions = getReferrer('uiOptions', []);

  let homeUrl = `/${whiteLabel}/step-1${queryString}`;
  if (whiteLabel === undefined || whiteLabel === DEFAULT_WHITE_LABEL) {
    homeUrl = `/step-1${queryString}`;
  } else if (uiOptions.includes('logo_landing_page_link')) {
    homeUrl = `/${whiteLabel}/landing-page${landingPageQueryString}`;
  }

  let containerClass = 'header-full-width-container';
  if (headerStyle === 'light') containerClass += ' white-header';
  if (uiOptions.includes('small_header_language_dropdown')) containerClass += ' small-header-language-dropdown';

  // A partner logo with its own size replaces the standard .logo rule entirely.
  const logo = useLogo('logoSource', 'logoAlt', logoSize === null ? 'logo' : 'logo-sized');

  const renderLinks = () =>
    headerLinks.map((link: HeaderLink, index: number) => {
      const url = localizedUrl(link.url, locale);
      return (
        <a
          key={`${link.label.id}-${index}`}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="standard-header-link"
          onClick={() =>
            track('screener_link_click', {
              link_name: link.label.defaultMessage,
              url,
              link_location: 'header',
            })
          }
        >
          <FormattedMessage id={link.label.id} defaultMessage={link.label.defaultMessage} />
        </a>
      );
    });

  const menuLabel = menuOpen
    ? intl.formatMessage({ id: '211Header.closeMenuBtn-AL', defaultMessage: 'close menu' })
    : intl.formatMessage({ id: '211Header.openMenuBtn-AL', defaultMessage: 'open menu' });

  return (
    <nav>
      <Paper className={containerClass} square={true} elevation={0}>
        <AppBar id="nav-container" className="standard-nav" position="sticky" elevation={0}>
          <a href={homeUrl} className="home-link" onClick={() => track('screener_logo_click', { location: 'header' })}>
            <div className="logo-container" style={logoSizeStyle(logoSize)}>
              {logo}
              {stateName && <div className="state-name">{stateName}</div>}
            </div>
          </a>
          <div className="icon-wrapper">
            {headerLinks.length > 0 && <div className="standard-header-links">{renderLinks()}</div>}
            <LanguageIcon />
            <LanguageSelect
              id="select-language"
              onChange={(languageCode, languageLabel) => {
                track('screener_language_changed', { language_name: languageLabel });
                context.selectLanguage(languageCode);
              }}
              ariaLabel={intl.formatMessage({ id: 'header.selectLang-AL', defaultMessage: 'select a language' })}
              iconColor="#FFFFFF"
            />
            {headerLinks.length > 0 && (
              <IconButton
                ref={menuButtonRef}
                className="standard-header-menu-button"
                aria-label={menuLabel}
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? 'standard-header-menu' : undefined}
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {menuOpen ? <CloseIcon /> : <MenuIcon />}
              </IconButton>
            )}
          </div>
        </AppBar>
      </Paper>
      {headerLinks.length > 0 && menuOpen && (
        <div id="standard-header-menu" className={`standard-header-menu standard-header-menu-${headerStyle}`}>
          {renderLinks()}
        </div>
      )}
    </nav>
  );
};

export default StandardHeader;
