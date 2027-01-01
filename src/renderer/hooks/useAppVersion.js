import { CONTRIBUTE_REPOSITORY, DOWNLOAD_LINK, VERSION } from '@config-web';
import { BUILD, IS_DEV } from '@config-web';
import { compareVersions } from 'compare-versions';
import { useCallback, useEffect, useState } from 'react';

import useSettings from './useSettings';

function useAppVersion() {
  const { settings } = useSettings();
  const [latestVersions, setLatestVersions] = useState({ stable: null, beta: null });

  // Initial load
  useEffect(() => {
    window
      .EA('GET_LAST_VERSIONS')
      .then(setLatestVersions)
      .catch(() => {});
  }, []);

  // Without a newer beta, the beta channel falls back to the stable version
  const isBeta = settings?.UPDATE_CHANNEL === 'beta' && !!latestVersions.beta;
  const latestVersion = settings ? latestVersions[isBeta ? 'beta' : 'stable'] : null;
  // The download page opens on the stable version unless told otherwise
  const updateLink = isBeta ? `${DOWNLOAD_LINK}?channel=beta` : DOWNLOAD_LINK;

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
  const latestVersionLabel = IS_DEV ? currentVersionLabel : `v${latestVersion}${isBeta ? '-beta' : ''}`;

  return {
    build: BUILD,
    currentVersion: currentVersionLabel,
    latestVersion: latestVersionLabel,
    latestVersions,
    canBeUpdated,
    actions: {
      openUpdatePage: actionOpenUpdatePage,
      openReportErrorPage: actionReportErrorPage,
    },
  };
}

export default useAppVersion;
