import { getOscActionAddress, getOscEventAddress, getOscStateAddress, OSC_ACTIONS, OSC_ARG_TYPE_LABELS, OSC_EVENTS, OSC_GROUPS, OSC_STATE_ADDRESS, OSC_STATE_FIELDS } from '@common/osc';
import DesktopNavigation from '@components/DesktopNavigation';
import MobileNavigation from '@components/MobileNavigation';
import PageContent from '@components/PageContent';
import PageLayout from '@components/PageLayout';
import faArrowLeft from '@icons/faArrowLeft';
import { withTranslation } from 'react-i18next';

import * as style from './style.module.css';

const groupBy = (items) =>
  Object.keys(OSC_GROUPS)
    .map((group) => ({ group, items: items.filter((item) => item.group === group) }))
    .filter(({ items }) => items.length > 0);

const Args = ({ args = [] }) =>
  args.length > 0 && (
    <div className={style.args}>
      {args.map(({ key, type }) => (
        <span key={key} className={style.arg}>
          <span className={style.argType}>{OSC_ARG_TYPE_LABELS[type] || type}</span>
          {key}
        </span>
      ))}
    </div>
  );

const Row = ({ address, args, description }) => (
  <div className={style.row}>
    <div className={style.signature}>
      <code className={style.address}>{address}</code>
      <Args args={args} />
    </div>
    <div className={style.description}>{description}</div>
  </div>
);

const GroupedRows = ({ t, items, getAddress }) =>
  groupBy(items).map(({ group, items: groupItems }) => (
    <section key={group} className={style.group}>
      <h3 className={style.groupTitle}>{OSC_GROUPS[group](t)}</h3>
      {groupItems.map((item) => (
        <Row key={item.name} address={getAddress(item.name)} args={item.args} description={item.description(t)} />
      ))}
    </section>
  ));

const Help = ({ t }) => (
  <>
    <p className={style.text}>
      {t(
        'OSC (Open Sound Control) is a network protocol used by show control tools such as TouchOSC, Bitfocus Companion (Stream Deck), QLC+ or Arduino boards. It lets these tools control Eagle Animation and react to what happens in the app, for example to drive lights or a motion control rig.'
      )}
    </p>
    <section className={style.group}>
      <h3 className={style.groupTitle}>{t('Configuration')}</h3>
      <ul className={style.tips}>
        <li>
          {t('Listening host and port: where Eagle Animation receives actions. Use 127.0.0.1 to accept messages from this computer only, or 0.0.0.0 to accept them from any device on the network.')}
        </li>
        <li>{t('Target host and port: where Eagle Animation sends events. Use the IP address of the device running your OSC tool.')}</li>
        <li>{t('Both apps can not listen on the same port of the same computer: when the target is local, use two different ports.')}</li>
        <li>{t('With TCP, packets are framed with SLIP (OSC 1.1).')}</li>
        <li>{t('Buttons sending 0 or False on release are ignored, so a press triggers the action only once.')}</li>
      </ul>
    </section>
  </>
);

// One window, several views: the reference lists are long, so each one gets its own entry point
const VIEWS = {
  help: {
    title: (t) => t('OSC remote control'),
    content: (t) => <Help t={t} />,
  },
  actions: {
    title: (t) => t('Actions (incoming)'),
    intro: (t) => t('Send these addresses to Eagle Animation while a project is opened. Unknown addresses are ignored.'),
    content: (t) => <GroupedRows t={t} items={OSC_ACTIONS} getAddress={getOscActionAddress} />,
  },
  events: {
    title: (t) => t('Events (outgoing)'),
    intro: (t) => t('Sent to the target host and port. Frame and scene indexes start at 0.'),
    content: (t) => <GroupedRows t={t} items={OSC_EVENTS} getAddress={getOscEventAddress} />,
  },
  state: {
    title: (t) => t('State'),
    intro: (t) => t('Send {{address}} to receive the current state. The reply is sent back to the sender as a bundle containing these messages:', { address: OSC_STATE_ADDRESS }),
    content: (t) => (
      <section className={style.group}>
        {OSC_STATE_FIELDS.map((field) => (
          <Row key={field.name} address={getOscStateAddress(field.name)} args={field.args} description={field.description(t)} />
        ))}
      </section>
    ),
  },
};

// Laid out like a regular page so the fullscreen window reads as one
const OscHelpWindow = ({ t, view = 'help', onClose = () => {} }) => {
  const current = VIEWS[view] || VIEWS.help;
  const actions = [{ label: t('Back'), icon: faArrowLeft, onClick: onClose }];

  return (
    <div className={style.container}>
      <PageLayout hasMobileLeftBar={true}>
        <DesktopNavigation leftActions={actions} title={current.title(t)} />
        <MobileNavigation topLeftActions={actions} showLeftActions={true} />
        <PageContent key={view}>
          <div className={style.inner}>
            {current.intro && <p className={style.intro}>{current.intro(t)}</p>}
            {current.content(t)}
          </div>
        </PageContent>
      </PageLayout>
    </div>
  );
};

export default withTranslation()(OscHelpWindow);
