// Runs a shortcut action from a button rather than a key: the Remote Actions
// on the Shortcuts page (panel/pages.js), for remotes without colour or number
// buttons. The buttons send an event, as the panel cannot import this file.
import { showNotification } from '../toast/index.js';
import { getVideo } from '../../core/dom.js';
import { isWatchPage, isShortsPage } from '../../core/page-state.js';
import { showOptionsPanel } from '../panel/panel.js';
import { ACTIONS } from './actions.js';
import { RUN_ACTION_EVENT } from '../panel/pages.js';

/**
 * Closes the settings and runs action `name`, as its key would: a global one
 * anywhere, the others only with a video playing (said otherwise).
 */
export function runActionFromPanel(name) {
  const action = ACTIONS[name];
  if (!action) return;
  showOptionsPanel(false);
  if (action.global) {
    action.run();
    return;
  }
  const video = (isWatchPage() || isShortsPage()) && getVideo();
  if (video) action.run(video);
  else showNotification('Open a video first');
}

document.addEventListener(RUN_ACTION_EVENT, (evt) => runActionFromPanel(evt.detail));
