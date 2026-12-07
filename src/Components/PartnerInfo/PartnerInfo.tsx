import { ReactNode, useContext } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import DescriptionIcon from '@mui/icons-material/Description';
import { Context } from '../Wrapper/Wrapper';
import { HelpPanelItem, PartnerInfoBlock, PartnerLink, PartnerMessage } from '../Referrer/referrerHook';
import { hasLogo, renderLogoSource } from '../Referrer/referrerDataInfo';
import { smsHref, telHref } from '../Referrer/footerPhone';
import { localizedUrl } from '../StandardHeader/StandardHeader';
import dialIcon from '../../Assets/icons/helpPanel/dialIcon.png';
import textIcon from '../../Assets/icons/helpPanel/textIcon.png';
import chatIcon from '../../Assets/icons/helpPanel/chatIcon.png';
import './PartnerInfo.css';

const EMPTY_PARTNER_INFO = { helpPanel: null, blocks: [] };

// Each icon sits beside a visible heading that says the same thing, so screen readers skip it.
const ICONS: Record<HelpPanelItem['type'], ReactNode> = {
  phone: <img src={dialIcon} alt="" aria-hidden="true" className="partner-info-icon" />,
  text: <img src={textIcon} alt="" aria-hidden="true" className="partner-info-icon" />,
  chat: <img src={chatIcon} alt="" aria-hidden="true" className="partner-info-icon" />,
  // MUI's own icon styles win over app CSS, so this one is styled here: the PNGs' size and blue.
  form: (
    <DescriptionIcon
      className="partner-info-icon-svg"
      sx={{ fontSize: '8rem', color: '#005191', flexShrink: 0 }}
      aria-hidden="true"
    />
  ),
};

type PartnerLinks = Record<string, PartnerLink>;

// The element a link placeholder stands for. A call or text link shows its number as config writes it,
// left to right even on a right-to-left page, so its digit groups keep their order; a web link shows its
// own text, in the page's language.
const linkElement = (link: PartnerLink, locale: string): ReactNode => {
  if ('tel' in link) {
    return (
      <a href={telHref(link.tel)} dir="ltr" className="partner-info-link">
        {link.tel}
      </a>
    );
  }
  if ('sms' in link) {
    return (
      <a href={smsHref(link.sms)} dir="ltr" className="partner-info-link">
        {link.sms}
      </a>
    );
  }
  return (
    <a href={localizedUrl(link.url, locale)} target="_blank" rel="noopener noreferrer" className="partner-info-link">
      <FormattedMessage id={link.text.id} defaultMessage={link.text.defaultMessage} />
    </a>
  );
};

type PartnerTextProps = { message: PartnerMessage; phone?: string; links?: PartnerLinks; locale?: string };

// Partner text is plain: it carries no markup, so a translation can't break any. {phone} becomes a call
// link to the referrer's footerPhone and each {name} the link its "links" entry describes, both built
// here from config. {phone} is always the footer phone: a "links" entry named phone is ignored.
const PartnerText = ({ message, phone = '', links = {}, locale = 'en-us' }: PartnerTextProps) => {
  const values: Record<string, ReactNode> = {};
  for (const [name, link] of Object.entries(links)) {
    values[name] = linkElement(link, locale);
  }
  values.phone = phone && (
    <a href={telHref(phone)} dir="ltr" className="partner-info-link">
      {phone}
    </a>
  );

  return <FormattedMessage id={message.id} defaultMessage={message.defaultMessage} values={values} />;
};

type HelpItemProps = { item: HelpPanelItem; phone: string; locale: string };

const HelpItem = ({ item, phone, locale }: HelpItemProps) => (
  <li className="partner-info-item">
    {ICONS[item.type]}
    <div>
      <p className="partner-info-item-label">
        <PartnerText message={item.label} />
      </p>
      <p className="partner-info-item-text">
        <PartnerText message={item.text} phone={phone} links={item.links} locale={locale} />
      </p>
      {item.note && (
        <p className="partner-info-note">
          <PartnerText message={item.note} phone={phone} links={item.links} locale={locale} />
        </p>
      )}
    </div>
  </li>
);

type BlockProps = { block: PartnerInfoBlock; phone: string; locale: string };

// Links render inline, so links next to each other in the config share one line, divided by a thin
// line (PartnerInfo.css), as partner policy links do today. Text and images take a line of their own.
const Block = ({ block, phone, locale }: BlockProps) => {
  const intl = useIntl();

  if (block.type === 'image') {
    const alt = intl.formatMessage({ id: block.alt.id, defaultMessage: block.alt.defaultMessage });
    return <div className="partner-info-image">{renderLogoSource(block.source, alt, 'partner-info-img', locale)}</div>;
  }

  if (block.type === 'link') {
    return (
      <a
        href={localizedUrl(block.url, locale)}
        target="_blank"
        rel="noopener noreferrer"
        className="partner-info-link partner-info-block-link"
      >
        <PartnerText message={block.text} />
      </a>
    );
  }

  return (
    <p className="partner-info-block">
      <PartnerText message={block.text} phone={phone} links={block.links} locale={locale} />
    </p>
  );
};

// The partner information section of the standard layout: an optional help panel, then the
// partner's text, links and images, all from the referrer's partnerInfo setting.
const PartnerInfo = () => {
  const { getReferrer, locale } = useContext(Context);
  const { helpPanel, blocks } = getReferrer('partnerInfo', EMPTY_PARTNER_INFO);
  const phone = getReferrer('footerPhone', '');

  const items = helpPanel?.items ?? [];
  // An image this screener doesn't have yet (its config can ship first) is left out, rather than falling
  // back to the MyFriendBen logo the way header logos do.
  const shownBlocks = blocks.filter((block) => block.type !== 'image' || hasLogo(block.source));

  if (items.length === 0 && shownBlocks.length === 0) return null;

  return (
    <section className="partner-info">
      {helpPanel && items.length > 0 && (
        <div className="partner-info-help-panel">
          <div className="partner-info-content">
            <h2 className="partner-info-heading">
              <PartnerText message={helpPanel.heading} />
            </h2>
            <ul className="partner-info-items">
              {items.map((item, index) => (
                <HelpItem key={`${item.label.id}-${index}`} item={item} phone={phone} locale={locale} />
              ))}
            </ul>
          </div>
        </div>
      )}
      {shownBlocks.length > 0 && (
        <div className="partner-info-content partner-info-blocks">
          {shownBlocks.map((block, index) => (
            <Block key={`${block.type}-${index}`} block={block} phone={phone} locale={locale} />
          ))}
        </div>
      )}
    </section>
  );
};

export default PartnerInfo;
