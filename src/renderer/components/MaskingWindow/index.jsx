import Button from '@components/Button';
import CustomSlider from '@components/CustomSlider';
import DesktopNavigation from '@components/DesktopNavigation';
import MaskingEditor from '@components/MaskingEditor';
import MobileNavigation from '@components/MobileNavigation';
import PageLayout from '@components/PageLayout';
import Tooltip from '@components/Tooltip';
import faArrowLeft from '@icons/faArrowLeft';
import faBroom from '@icons/faBroom';
import faEraser from '@icons/faEraser';
import faEye from '@icons/faEye';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { withTranslation } from 'react-i18next';

import * as style from './style.module.css';

const MaskingWindow = forwardRef(function MaskingWindow({ backgroundLayer = null, foregroundLayer = null, transparentLayer = null, isSaving = false, onClose = () => {}, t }, ref) {
  const [tool, setTool] = useState('REMOVE');
  const [isPreview, setIsPreview] = useState(false);
  const [brushSize, setBrushSize] = useState(50);
  const [brushBlurSize, setBrushBlurSize] = useState(25);

  const editorRef = useRef(null);

  // The saved frame lands in the project before the window closes, reloading the layers then would be wasted work
  const layersRef = useRef({ backgroundLayer, foregroundLayer, transparentLayer });
  if (!isSaving) {
    layersRef.current = { backgroundLayer, foregroundLayer, transparentLayer };
  }
  const layers = layersRef.current;

  useImperativeHandle(ref, () => ({
    exportLayers() {
      return editorRef.current.exportLayers();
    },
  }));

  const handleToolToggle = () => {
    const mode = tool === 'REMOVE' ? 'RESTORE' : 'REMOVE';
    setTool(mode);
    window.track('masking', { feature: 'eraser_change', mode });
  };

  const handlePreviewToggle = () => {
    setIsPreview(!isPreview);
    window.track('masking', { feature: 'change_tab', mode: isPreview ? tool : 'PREVIEW' });
  };

  const handleFlush = () => {
    editorRef.current.flush();
    window.track('masking', { feature: 'flush' });
  };

  const leftActions = [{ title: t('Back'), icon: faArrowLeft, onClick: onClose }];
  const rightActions = [{ title: t('Preview'), icon: faEye, onClick: handlePreviewToggle, selected: isPreview }];

  return (
    <div className={style.container}>
      <PageLayout hasMobileLeftBar={true} hasMobileRightBar={true}>
        <DesktopNavigation leftActions={leftActions} rightActions={rightActions} title={t('Masking editor')} />
        <MobileNavigation topLeftActions={leftActions} topRightActions={rightActions} showLeftActions={true} showRightActions={true} />

        <div className={style.editor}>
          <MaskingEditor
            brushSize={brushSize}
            brushBlurSize={brushBlurSize}
            backgroundLayer={layers.backgroundLayer}
            foregroundLayer={layers.foregroundLayer}
            transparentLayer={layers.transparentLayer}
            mode={isPreview ? 'PREVIEW' : tool}
            ref={editorRef}
          />
        </div>

        <div className={style.band}>
          <div className={`${style.navbar} ${isPreview ? style.hidden : ''}`}>
            <div className={`${style.navbarItemLeft} ${style.navbarItemSmall}`}>
              <Button icon={faEraser} selected={tool === 'REMOVE'} onClick={handleToolToggle} title={tool === 'REMOVE' ? t('Anti-Eraser') : t('Eraser')} />
            </div>

            <div className={style.navbarItemLeft}>
              <div className={style.navbarItemRange} data-tooltip-id="size">
                <div className={style.roundSize1} />
                <CustomSlider step={1} min={1} max={100} value={brushSize} onChange={setBrushSize} maxWidth="150px" />
                <div className={style.roundSize2} />
              </div>
              <Tooltip id="size" content={t('Brush size')} />
            </div>

            <div className={style.navbarItemRight}>
              <div className={style.navbarItemRange} data-tooltip-id="blur">
                <div className={style.roundBlur1} />
                <CustomSlider step={1} min={1} max={100} value={brushBlurSize} onChange={setBrushBlurSize} maxWidth="150px" />
                <div className={style.roundBlur2} />
              </div>
              <Tooltip id="blur" content={t('Blur size')} />
            </div>

            <div className={`${style.navbarItemRight} ${style.navbarItemSmall}`}>
              <Button icon={faBroom} onClick={handleFlush} title={t('Flush')} />
            </div>
          </div>
        </div>
      </PageLayout>

      {isSaving && (
        <div className={style.savingOverlay}>
          <span className={style.loader} />
          <div className={style.savingText}>{t('Saving...')}</div>
        </div>
      )}
    </div>
  );
});

export default withTranslation()(MaskingWindow);
