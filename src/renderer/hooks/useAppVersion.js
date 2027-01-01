import { CONTRIBUTE_REPOSITORY, DOWNLOAD_LINK, VERSION } from '@config-web';
import { BUILD, IS_DEV } from '@config-web';
import { compareVersions } from 'compare-versions';
import { useCallback, useEffect, useState } from 'react';

import useSettings from './useSettings';

function useAppVersion() {
  const { settings } = useSettings();
  const [latestRelease, setLatestRelease] = useState(null);

  const channel = settings?.UPDATE_CHANNEL;
  const latestVersion = latestRelease?.version || null;
  // The download page opens on the stable version unless told otherwise
  const updateLink = latestRelease?.isBeta ? `${DOWNLOAD_LINK}?channel=beta` : DOWNLOAD_LINK;

  // Load once the settings are ready, and again when the channel changes
  useEffect(() => {
    if (!channel) {
      return;
    }
    let isCancelled = false;
    (async () => {
      const release = await window.EA('GET_LAST_VERSION', { channel }).catch(() => null);
      if (!isCancelled) {
        setLatestRelease(release);
      }
    })();
    return () => {
      isCancelled = true;
    };
  }, [channel]);

  // Action open update page
  const actionOpenUpdatePage = useCallback(() => {
    window.EA('OPEN_LINK', { link: updateLink });
  }, [updateLink]);

  // Action report
  const actionReportErrorPage = useCallback(() => {
    window.EA('OPEN_LINK', { link: `https://github.com/${CONTRIBUTE_REPOSITORY}/issues` });
  }, []);

  // Prepare variables
  const canBeUpdated = !IS_DEV && !!latestVersion && compareVersions(latestVersion, VERSION || '0.0.0') === 1;
  const currentVersionLabel = `v${VERSION}${IS_DEV ? '-dev' : ''}`;
  const latestVersionLabel = IS_DEV ? currentVersionLabel : `v${latestVersion}${latestRelease?.isBeta ? '-beta' : ''}`;

  return {
    build: BUILD,
    currentVersion: currentVersionLabel,
    latestVersion: latestVersionLabel,
    canBeUpdated,
    actions: {
      openUpdatePage: actionOpenUpdatePage,
      openReportErrorPage: actionReportErrorPage,
    },
  };
}

export default useAppVersion;
