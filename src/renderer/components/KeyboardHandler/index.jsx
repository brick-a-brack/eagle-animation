import SHORTCUTS from '@core/shortcuts';
import KeyboardEventHandler from 'react-keyboard-event-handler';

const KeyboardHandler = ({ onAction = null, disabled = false }) => {
  const handleAction = (action) => (key, evt) => {
    if (onAction) {
      onAction(action, !!evt?.repeat);
    }
  };

  return (
    <>
      {Object.keys(SHORTCUTS).map((action) => (
        <KeyboardEventHandler key={`KEY-${action}`} handleKeys={SHORTCUTS[action]} onKeyEvent={handleAction(action)} handleFocusableElements disabled={disabled} />
      ))}
    </>
  );
};

export default KeyboardHandler;
