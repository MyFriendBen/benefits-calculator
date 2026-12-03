import { ReactNode, useContext } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import DescriptionIcon from '@mui/icons-material/Description';
import { Context } from '../Wrapper/Wrapper';
import { HelpPanelItem, PartnerInfoBlock, PartnerMessage } from '../Referrer/referrerHook';
import { hasLogo, renderLogoSource } from '../Referrer/referrerDataInfo';
import { smsHref, telHref } from '../Referrer/footerPhone';
import { localizedUrl } from '../StandardHeader/StandardHeader';
import dialIcon from '../../Assets/icons/helpPanel/dialIcon.png';
import textIcon from '../../Assets/icons/helpPanel/textIcon.png';
import chatIcon from '../../Assets/icons/helpPanel/chatIcon.png';
import './PartnerInfo.css';

// A phone item with this value dials the referrer's footerPhone.
export const PHONE_PLACEHOLDER = '{phone}';

const EMPTY_PARTNER_INFO = { helpPanel: null, blocks: [] };

// Each icon sits beside a visible label that says the same thing, so screen readers skip it.
const ICONS: Record<HelpPanelItem['type'], ReactNode> = {
  phone: <img src={dialIcon} alt="" aria-hidden="true" className="partner-info-icon" />,
  text: <img src={textIcon} alt="" aria-hidden="true" className="partner-info-icon" />,
  chat: <img src={chatIcon} alt="" aria-hidden="true" className="partner-info-icon" />,
  // MUI's own icon styles win over app CSS, so this one is styled here: the PNGs' size and blue.
  form: (
    <DescriptionIcon
      className="partner-info-icon-svg"
      sx={{ fontSize: '3.5rem', color: '#005191', flexShrink: 0 }}
      aria-hidden="true"
    />
  ),
};

const bold = (chunks: ReactNode[]) => <strong>{chunks}</strong>;

type PartnerTextProps = { message: PartnerMessage; phone: string };

// Partner text can show the referrer's footerPhone as {phone} and mark bold with <b>.
const PartnerText = ({ message, phone }: PartnerTextProps) => (
  <FormattedMessage id={message.id} defaultMessage={message.defaultMessage} values={{ phone, b: bold }} />
);

type HelpItemProps = { item: HelpPanelItem; phone: string; locale: string };

const HelpItem = ({ item, phone, locale }: HelpItemProps) => {
  const label = <PartnerText message={item.label} phone={phone} />;
  let content: ReactNode;

  if (item.type === 'phone' || item.type === 'text') {
    const number = item.type === 'phone' && item.value === PHONE_PLACEHOLDER ? phone : item.value;
    const href = item.type === 'phone' ? telHref(number) : smsHref(number);
    content = (
      <>
        <p className="partner-info-item-label">{label}</p>
        <a href={href} className="partner-info-link partner-info-number">
          {number}
        </a>
      </>
    );
  } else {
    content = (
      <a
        href={localizedUrl(item.value, locale)}
        target="_blank"
        rel="noopener noreferrer"
        className="partner-info-link"
      >
        {label}
      </a>
    );
  }

  return (
    <li className="partner-info-item">
      {ICONS[item.type]}
      <div>
        {content}
        {item.note && (
          <p className="partner-info-note">
            <PartnerText message={item.note} phone={phone} />
          </p>
        )}
      </div>
    </li>
  );
};

type BlockProps = { block: PartnerInfoBlock; phone: string; locale: string };

const Block = ({ block, phone, locale }: BlockProps) => {
  const intl = useIntl();

  if (block.type === 'image') {
    // An image this screener doesn't have yet (its config can ship first) is left out, rather than
    // falling back to the MyFriendBen logo the way header logos do.
    if (!hasLogo(block.source)) return null;
    const alt = intl.formatMessage({ id: block.alt.id, defaultMessage: block.alt.defaultMessage }, { phone });
    return <div className="partner-info-image">{renderLogoSource(block.source, alt, 'partner-info-img', locale)}</div>;
  }

  if (block.type === 'link') {
    return (
      <p className="partner-info-block">
        <a
          href={localizedUrl(block.url, locale)}
          target="_blank"
          rel="noopener noreferrer"
          className="partner-info-link"
        >
          <PartnerText message={block.text} phone={phone} />
        </a>
      </p>
    );
  }

  return (
    <p className="partner-info-block">
      <PartnerText message={block.text} phone={phone} />
    </p>
  );
};

// The partner information section of the standard layout: an optional help panel, then the
// partner's text, links and images, all from the referrer's partnerInfo setting.
const PartnerInfo = () => {
  const { getReferrer, locale } = useContext(Context);
  const { helpPanel, blocks } = getReferrer('partnerInfo', EMPTY_PARTNER_INFO);
  const phone = getReferrer('footerPhone', '');

  // An item that dials footerPhone is hidden when the referrer has none, as the old footers did.
  const items = (helpPanel?.items ?? []).filter(
    (item) => !(item.type === 'phone' && item.value === PHONE_PLACEHOLDER && phone === ''),
  );

  if (items.length === 0 && blocks.length === 0) return null;

  return (
    <section className="partner-info">
      {helpPanel && items.length > 0 && (
        <div className="partner-info-help-panel">
          <div className="partner-info-content">
            <h2 className="partner-info-heading">
              <PartnerText message={helpPanel.heading} phone={phone} />
            </h2>
            <ul className="partner-info-items">
              {items.map((item, index) => (
                <HelpItem key={`${item.label.id}-${index}`} item={item} phone={phone} locale={locale} />
              ))}
            </ul>
          </div>
        </div>
      )}
      {blocks.length > 0 && (
        <div className="partner-info-content partner-info-blocks">
          {blocks.map((block, index) => (
            <Block key={`${block.type}-${index}`} block={block} phone={phone} locale={locale} />
          ))}
        </div>
      )}
    </section>
  );
};

export default PartnerInfo;
