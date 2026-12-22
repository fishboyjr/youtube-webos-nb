// Audio-Only mode: the video picture is hidden (the sound keeps playing) until
// it is toggled off again, from a shortcut key or the Remote Actions buttons
// on the Shortcuts page. The look is a class on <html> (audio-only.css).
import './audio-only.css';
import { showNotification } from '../toast/index.js';

const CLASS = 'ytaf-audio-only';

/** Whether Audio-Only mode is on. */
export function isAudioOnly() {
  return document.documentElement.classList.contains(CLASS);
}

/** Turns Audio-Only mode on or off, and says which. */
export function toggleAudioOnly() {
  const on = !isAudioOnly();
  document.documentElement.classList.toggle(CLASS, on);
  showNotification(on ? 'Audio-Only mode on' : 'Audio-Only mode off');
}
