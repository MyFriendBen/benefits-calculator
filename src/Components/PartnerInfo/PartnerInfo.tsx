import { ReactNode, useContext } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import DescriptionIcon from '@mui/icons-material/Description';
import { Context } from '../Wrapper/Wrapper';
import { HelpPanelItem, LocalizedUrl, PartnerInfoBlock, PartnerMessage } from '../Referrer/referrerHook';
import { hasLogo, renderLogoSource } from '../Referrer/referrerDataInfo';
import { smsHref, telHref } from '../Referrer/footerPhone';
import { localizedUrl } from '../StandardHeader/StandardHeader';
import dialIcon from '../../Assets/icons/helpPanel/dialIcon.png';
import textIcon from '../../Assets/icons/helpPanel/textIcon.png';
import chatIcon from '../../Assets/icons/helpPanel/chatIcon.png';
import './PartnerInfo.css';

const EMPTY_PARTNER_INFO = { helpPanel: null, blocks: [] };
const USES_PHONE = /\{\s*phone\s*[,}]/;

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

// The text a <tel> or <sms> tag wraps, with {phone} already filled in, so the link dials what it shows.
function chunkText(chunks: ReactNode[]): string {
  return chunks.map((chunk) => (typeof chunk === 'string' || typeof chunk === 'number' ? String(chunk) : '')).join('');
}

type PartnerTextProps = { message: PartnerMessage; phone: string; url?: string };

// Partner text: {phone} shows the referrer's footerPhone, <b> and <i> style it, <tel> and <sms> make
// the number they wrap a call or text link, and <link> links to the item's url.
const PartnerText = ({ message, phone, url }: PartnerTextProps) => (
  <FormattedMessage
    id={message.id}
    defaultMessage={message.defaultMessage}
    values={{
      phone,
      b: (chunks: ReactNode[]) => <strong>{chunks}</strong>,
      i: (chunks: ReactNode[]) => <em>{chunks}</em>,
      tel: (chunks: ReactNode[]) => (
        <a href={telHref(chunkText(chunks))} className="partner-info-link">
          {chunks}
        </a>
      ),
      sms: (chunks: ReactNode[]) => (
        <a href={smsHref(chunkText(chunks))} className="partner-info-link">
          {chunks}
        </a>
      ),
      link: (chunks: ReactNode[]) => (
        <a href={url} target="_blank" rel="noopener noreferrer" className="partner-info-link">
          {chunks}
        </a>
      ),
    }}
  />
);

const itemUrl = (url: LocalizedUrl | undefined, locale: string) =>
  url === undefined ? undefined : localizedUrl(url, locale);

type HelpItemProps = { item: HelpPanelItem; phone: string; locale: string };

const HelpItem = ({ item, phone, locale }: HelpItemProps) => (
  <li className="partner-info-item">
    {ICONS[item.type]}
    <div>
      <p className="partner-info-item-label">
        <PartnerText message={item.label} phone={phone} />
      </p>
      <p className="partner-info-item-text">
        <PartnerText message={item.text} phone={phone} url={itemUrl(item.url, locale)} />
      </p>
      {item.note && (
        <p className="partner-info-note">
          <PartnerText message={item.note} phone={phone} />
        </p>
      )}
    </div>
  </li>
);

type LinkBlock = Extract<PartnerInfoBlock, { type: 'link' }>;
type OtherBlock = Exclude<PartnerInfoBlock, LinkBlock>;

// Links next to each other in the config share one row, side by side, as partner policy links do today.
function groupLinks(blocks: PartnerInfoBlock[]): (OtherBlock | LinkBlock[])[] {
  const groups: (OtherBlock | LinkBlock[])[] = [];
  for (const block of blocks) {
    const last = groups[groups.length - 1];
    if (block.type !== 'link') groups.push(block);
    else if (Array.isArray(last)) last.push(block);
    else groups.push([block]);
  }
  return groups;
}

type LinkRowProps = { links: LinkBlock[]; phone: string; locale: string };

const LinkRow = ({ links, phone, locale }: LinkRowProps) => (
  <ul className="partner-info-link-row">
    {links.map((link, index) => (
      <li key={`${link.text.id}-${index}`}>
        <a
          href={localizedUrl(link.url, locale)}
          target="_blank"
          rel="noopener noreferrer"
          className="partner-info-link"
        >
          <PartnerText message={link.text} phone={phone} />
        </a>
      </li>
    ))}
  </ul>
);

type BlockProps = { block: OtherBlock; phone: string; locale: string };

const Block = ({ block, phone, locale }: BlockProps) => {
  const intl = useIntl();

  if (block.type === 'image') {
    // An image this screener doesn't have yet (its config can ship first) is left out, rather than
    // falling back to the MyFriendBen logo the way header logos do.
    if (!hasLogo(block.source)) return null;
    const alt = intl.formatMessage({ id: block.alt.id, defaultMessage: block.alt.defaultMessage }, { phone });
    return <div className="partner-info-image">{renderLogoSource(block.source, alt, 'partner-info-img', locale)}</div>;
  }

  return (
    <p className="partner-info-block">
      <PartnerText message={block.text} phone={phone} />
    </p>
  );
};

const usesPhone = (item: HelpPanelItem): boolean =>
  USES_PHONE.test(item.text.defaultMessage) || (item.note !== undefined && USES_PHONE.test(item.note.defaultMessage));

// The partner information section of the standard layout: an optional help panel, then the
// partner's text, links and images, all from the referrer's partnerInfo setting.
const PartnerInfo = () => {
  const { getReferrer, locale } = useContext(Context);
  const { helpPanel, blocks } = getReferrer('partnerInfo', EMPTY_PARTNER_INFO);
  const phone = getReferrer('footerPhone', '');

  // An item that shows footerPhone is hidden when the referrer has none, as the old footers hid it.
  const items = (helpPanel?.items ?? []).filter((item) => phone !== '' || !usesPhone(item));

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
          {groupLinks(blocks).map((group, index) =>
            Array.isArray(group) ? (
              <LinkRow key={`links-${index}`} links={group} phone={phone} locale={locale} />
            ) : (
              <Block key={`${group.type}-${index}`} block={group} phone={phone} locale={locale} />
            ),
          )}
        </div>
      )}
    </section>
  );
};

export default PartnerInfo;
