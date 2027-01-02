import Action from '@components/Action';
import { CameraCapabilityItem } from '@components/CameraCapabilityItem';
import { CameraCapabilityItemGroup } from '@components/CameraCapabilityItemGroup';
import FormGroup from '@components/FormGroup';
import IconTabs from '@components/IconTabs';
import NumberInput from '@components/NumberInput';
import PeersList from '@components/PeersList';
import Select from '@components/Select';
import Switch from '@components/Switch';
import Window from '@components/Window';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import useAppCapabilities from '@hooks/useAppCapabilities';
import usePeers from '@hooks/usePeers';
import faAperture from '@icons/faAperture';
import faCamera from '@icons/faCamera';
import faCircleHalfStroke from '@icons/faCircleHalfStroke';
import faCirclesOverlap3 from '@icons/faCirclesOverlap3';
import faCrosshairs from '@icons/faCrosshairs';
import faExposure from '@icons/faExposure';
import faFaceViewfinder from '@icons/faFaceViewfinder';
import faFilm from '@icons/faFilm';
import faGamma from '@icons/faGamma';
import faIso from '@icons/faIso';
import faLightbulbOn from '@icons/faLightbulbOn';
import faMagnifyingGlass from '@icons/faMagnifyingGlass';
import faMobileSignalOut from '@icons/faMobileSignalOut';
import faPalette from '@icons/faPalette';
import faQuestion from '@icons/faQuestion';
import faRotate from '@icons/faRotate';
import faShutterSpeed from '@icons/faShutterSpeed';
import faSun from '@icons/faSun';
import faTemperatureHalf from '@icons/faTemperatureHalf';
import faTriangle from '@icons/faTriangle';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { withTranslation } from 'react-i18next';

import * as style from './style.module.css';

const groupDevices = (devices, t) => {
  const output = [];

  const categories = {
    'TOUCAN-CAMERA-SERVER': t('Cameras'),
    WEBCAM: t('Webcams'),
    GPHOTO2: t('WebUSB'),
    DISABLED: t('Other'),
  };

  // Categories
  Object.keys(categories).forEach((key) => {
    const tmpDevices = devices.filter((e) => e?.value?.startsWith(key));
    if (tmpDevices.length > 0) {
      output.push({
        id: key,
        label: categories[key],
        values: tmpDevices,
      });
    }
  });

  // Other
  const tmpDevices = devices.filter((e) => !Object.keys(categories).some((tag) => e?.value?.startsWith(tag)));
  if (tmpDevices.length > 0) {
    output.push({
      id: 'OTHER',
      label: t('Other'),
      values: tmpDevices,
    });
  }

  return output;
};

const getCapabilitiesTabs = (capabilities, t = (v) => v) => {
  let tabs = [
    {
      title: t('Quality'),
      properties: ['video_stream_format', 'photo_resolution', 'image_quality', 'power_line_frequency'],
      icon: faFilm,
    },
    {
      title: t('Rotation'),
      properties: ['rotate_auto', 'rotation'],
      icon: faRotate,
    },
    {
      title: t('Brightness'),
      properties: ['brightness_auto', 'brightness'],
      icon: faSun,
    },
    {
      title: t('Contrast'),
      properties: ['contrast_auto', 'contrast'],
      icon: faCircleHalfStroke,
    },
    {
      title: t('Saturation'),
      properties: ['saturation_auto', 'saturation'],
      icon: faCirclesOverlap3,
    },
    {
      title: t('Sharpness'),
      properties: ['sharpness_auto', 'sharpness'],
      icon: faTriangle,
    },
    {
      title: t('Gamma'),
      properties: ['gamma_auto', 'gamma'],
      icon: faGamma,
    },
    {
      title: t('Hue'),
      properties: ['hue_auto', 'hue'],
      icon: faPalette,
    },
    {
      title: t('White Balance'),
      properties: ['white_balance_auto', 'white_balance'],
      icon: faLightbulbOn,
    },
    {
      title: t('Color Temperature'),
      properties: ['color_temperature'],
      icon: faTemperatureHalf,
    },
    {
      title: t('Focus'),
      properties: ['focus_auto', 'focus_mode', 'focus'],
      icon: faFaceViewfinder,
    },
    {
      title: t('Aperture'),
      properties: ['aperture_auto', 'aperture'],
      icon: faAperture,
    },
    {
      title: t('Exposure'),
      properties: ['exposure_auto', 'exposure', 'exposure_compensation', 'gain_auto', 'gain', 'backlight_compensation'],
      icon: faExposure,
    },
    {
      title: t('Shutter speed'),
      properties: ['shutter_speed_auto', 'shutter_speed'],
      icon: faShutterSpeed,
    },
    {
      title: t('ISO'),
      properties: ['iso_auto', 'iso'],
      icon: faIso,
    },
    {
      title: t('Camera controls'),
      properties: ['zoom_auto', 'zoom', 'tilt_auto', 'tilt', 'pan_auto', 'pan', 'roll_auto', 'roll'],
      icon: faMagnifyingGlass,
    },
    {
      title: t('Live View'),
      properties: ['live_view_zoom', 'live_view_pan', 'live_view_tilt', 'live_view_roll'],
      icon: faCrosshairs,
    },
  ];

  const capabilitiesKeys = tabs.map((e) => e.properties).flat();
  const unhandledCapabilities = capabilities.filter((cap) => !capabilitiesKeys.includes(cap.id));

  tabs.push({
    title: t('Other capabilities'),
    properties: unhandledCapabilities.map((e) => e.id),
    icon: faQuestion,
  });

  return tabs.map((tab) => ({ ...tab, properties: tab.properties.filter((prop) => capabilities.some((cap) => cap.id === prop)) })).filter((tab) => tab.properties.length > 0 || tab.isAlwaysVisible);
};

// Capabilities that should be merged into a single row, as `[booleanId, controlId]`
const CAPABILITY_GROUPS = [
  ['rotation_auto', 'rotation'],
  ['brightness_auto', 'brightness'],
  ['contrast_auto', 'contrast'],
  ['saturation_auto', 'saturation'],
  ['sharpness_auto', 'sharpness'],
  ['gamma_auto', 'gamma'],
  ['hue_auto', 'hue'],
  ['white_balance_auto', 'white_balance'],
  ['focus_auto', 'focus'],
  ['aperture_auto', 'aperture'],
  ['exposure_auto', 'exposure'],
  ['gain_auto', 'gain'],
  ['shutter_speed_auto', 'shutter_speed'],
  ['iso_auto', 'iso'],
  ['zoom_auto', 'zoom'],
  ['tilt_auto', 'tilt'],
  ['pan_auto', 'pan'],
  ['roll_auto', 'roll'],
];

// Turns a tab's property list into the rows to render.
const buildCapabilityRows = (properties, capabilities) => {
  const getCapability = (id) => capabilities.find((c) => c.id === id) || null;
  const grouped = new Set();
  const rows = [];

  properties.forEach((id) => {
    if (grouped.has(id)) {
      return;
    }

    const group = CAPABILITY_GROUPS.find((ids) => ids.includes(id) && ids.every((e) => properties.includes(e)));
    const [booleanId, controlId] = group || [];
    const booleanCapability = booleanId ? getCapability(booleanId) : null;

    if (group && booleanCapability?.type === 'BOOLEAN') {
      group.forEach((e) => grouped.add(e));
      rows.push({ key: group.join('-'), booleanCapability, capability: getCapability(controlId) });
      return;
    }

    rows.push({ key: id, capability: getCapability(id) });
  });

  return rows;
};

const RemoteCameraSettingsWindow = withTranslation()(({ onDevicesListRefresh }) => {
  const { peers, actions } = usePeers();
  const handleConnect = async (...args) => {
    await actions.add(...args);
    onDevicesListRefresh();
  };

  const handleDelete = async (...args) => {
    await actions.remove(...args);
    onDevicesListRefresh();
  };

  return <PeersList peers={peers} onConnect={handleConnect} onDelete={handleDelete} />;
});

const BasicCameraSettingsTab = withTranslation()(({ t, onDevicesListRefresh = () => {}, onSettingsChange = () => {}, devices = [], settings = {}, currentCameraId = null }) => {
  // Only seed the fields this form actually edits. Spreading the whole settings
  // object would make the form re-emit unrelated keys (e.g. TOURS_COMPLETED) on
  // every change, overwriting values owned by other code paths with a stale
  // snapshot. This is what caused the tutorial to relaunch on each camera change,
  // especially on Linux where camera enumeration churns currentCameraId.
  const form = useForm({
    mode: 'all',
    defaultValues: {
      CAMERA_ID: currentCameraId || settings?.CAMERA_ID || null,
      CAPTURE_FRAMES: settings?.CAPTURE_FRAMES,
      CAPTURE_DELAY: settings?.CAPTURE_DELAY,
      AUTO_CAPTURE: settings?.AUTO_CAPTURE,
      REVERSE_X: settings?.REVERSE_X,
      REVERSE_Y: settings?.REVERSE_Y,
      AVERAGING_ENABLED: settings?.AVERAGING_ENABLED,
      AVERAGING_VALUE: settings?.AVERAGING_VALUE,
    },
  });
  const { appCapabilities } = useAppCapabilities();
  const { watch, register, getValues, setValue } = form;
  const [isPeerDevicesListOpen, setIsPeerDevicesListOpen] = useState(false);

  const formValues = watch();

  // Keep CAMERA_ID in sync with the actually-selected camera from useCamera,
  // not with settings (which may lag behind, e.g. when the default camera was
  // just auto-selected). Without this the Select would stay empty while the
  // camera is actually streaming.
  useEffect(() => {
    if (currentCameraId && currentCameraId !== getValues('CAMERA_ID')) {
      setValue('CAMERA_ID', currentCameraId);
    }
  }, [currentCameraId, getValues, setValue]);

  // Automatic capture needs a delay between two pictures
  const isAutoCapture = !!formValues.AUTO_CAPTURE;
  useEffect(() => {
    if (isAutoCapture && !(Number(getValues('CAPTURE_DELAY')) >= 1)) {
      setValue('CAPTURE_DELAY', 1);
    }
  }, [isAutoCapture, getValues, setValue]);

  useEffect(() => {
    const values = getValues();
    onSettingsChange(values);
  }, [JSON.stringify(formValues)]);

  return (
    <>
      <FormGroup label={t('Camera')} description={t('The camera device to use to take frames')}>
        <Select
          options={[
            { value: '', label: t('Choose a camera'), disabled: true },
            ...groupDevices(
              devices.map((e) => ({ value: e.id, label: e.label })),
              t
            ),
          ]}
          register={register('CAMERA_ID')}
        />
        {appCapabilities.includes('REMOTE_CAMERAS') && !settings?.TOUCAN_CAMERA_SERVER_DISABLED && (
          <Action title={t('Remote cameras')} className={style.refreshIcon} onClick={() => setIsPeerDevicesListOpen(true)}>
            <FontAwesomeIcon icon={faMobileSignalOut} />
          </Action>
        )}
      </FormGroup>
      <FormGroup label={t('Frames to capture')} description={t('Number of frames to capture')}>
        <NumberInput register={register('CAPTURE_FRAMES')} min={1} />
      </FormGroup>

      <FormGroup label={t('Capture delay')} description={t('Number of seconds to wait before taking a picture')}>
        <NumberInput register={register('CAPTURE_DELAY')} min={isAutoCapture ? 1 : 0} max={3600} />
      </FormGroup>

      <FormGroup label={t('Automatic capture')} description={t('Keep taking pictures after each delay until you press the capture button again')}>
        <Switch register={register('AUTO_CAPTURE')} />
      </FormGroup>

      <FormGroup label={t('Reverse horizontally')} description={t('Reverse the camera horizontally')}>
        <Switch register={register('REVERSE_X')} />
      </FormGroup>

      <FormGroup label={t('Reverse vertically')} description={t('Reverse the camera vertically')}>
        <Switch register={register('REVERSE_Y')} />
      </FormGroup>

      <FormGroup label={t('Frame averaging')} description={t('Frame averaging will take several frames to remove picture noise, camera must be perfectly stable')}>
        <div style={{ display: 'inline-block' }}>
          <Switch register={register('AVERAGING_ENABLED')} />
        </div>
        {watch('AVERAGING_ENABLED') && (
          <div style={{ display: 'inline-block', marginLeft: 'var(--space-big)' }}>
            <NumberInput register={register('AVERAGING_VALUE')} min={2} max={10} />
          </div>
        )}
      </FormGroup>

      {appCapabilities.includes('REMOTE_CAMERAS') && !settings?.TOUCAN_CAMERA_SERVER_DISABLED && (
        <Window title={t('Remote cameras')} isOpened={isPeerDevicesListOpen} onClose={() => setIsPeerDevicesListOpen(false)} zIndex={1}>
          <RemoteCameraSettingsWindow onDevicesListRefresh={onDevicesListRefresh} />
        </Window>
      )}
    </>
  );
});

const CameraSettingsWindow = ({ t, cameraCapabilities, onCapabilityChange, onDevicesListRefresh = () => {}, onSettingsChange = () => {}, devices = [], settings = {}, currentCameraId = null }) => {
  const [selectedTab, setSelectedTab] = useState('CAMERAS');

  const tabs = getCapabilitiesTabs(cameraCapabilities, t);

  const categories = [{ id: 'CAMERAS', icon: faCamera, title: t('Cameras'), properties: [] }, ...tabs.map((e) => ({ icon: e.icon, title: e.title, properties: e.properties }))].map((c, i) => ({
    ...c,
    id: `${c.id || i}`,
    selected: `${c.id || i}` === selectedTab,
  }));

  const selectedCategory = categories.find((e) => Boolean(e.selected)) || categories[0] || null;

  return (
    <div className={style.container}>
      <IconTabs tabs={categories} onClick={(e) => setSelectedTab(e.id)} />
      <div className={style.actions}>
        {selectedCategory.id === 'CAMERAS' && (
          <BasicCameraSettingsTab onDevicesListRefresh={onDevicesListRefresh} onSettingsChange={onSettingsChange} devices={devices} settings={settings} currentCameraId={currentCameraId} />
        )}

        {buildCapabilityRows(selectedCategory.properties, cameraCapabilities).map((row) =>
          row.booleanCapability ? (
            <CameraCapabilityItemGroup key={row.key} booleanCapability={row.booleanCapability} capability={row.capability} booleanLabels={{ on: t('Auto') }} onCapabilityChange={onCapabilityChange} />
          ) : (
            <CameraCapabilityItem key={row.key} {...row.capability} onCapabilityChange={onCapabilityChange} />
          )
        )}
      </div>
    </div>
  );
};

export default withTranslation()(CameraSettingsWindow);
