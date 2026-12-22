// Up, Up, Down, Down on the arrow keys opens the settings, for remotes with
// no colour buttons (the newer Magic Remotes of webOS 25 and 26 TVs) and for
// TVs where apps get no number keys. Only while the panel is closed: open, it
// owns the arrows (panel/keyboard.js), and Back closes it.
import { REMOTE_KEYS, SYNTHETIC_KEY_FLAG } from '../../core/remote.js';
import { isOptionsPanelVisible } from '../panel/panel.js';
import { ACTIONS } from './actions.js';

export const MENU_SEQUENCE = [
  REMOTE_KEYS.UP.code,
  REMOTE_KEYS.UP.code,
  REMOTE_KEYS.DOWN.code,
  REMOTE_KEYS.DOWN.code
];
// Each press must follow the one before within this, so slow browsing (up two
// rows, a look, down two rows) does not open the panel.
export const MENU_SEQUENCE_GAP_MS = 700;

let matched = 0;
let lastPress = 0;

/**
 * How much of the sequence the presses so far end with, after `keyCode` broke
 * a match of `count`: the longest start of the sequence that the last presses
 * spell (Up, Up, Up is still Up, Up).
 */
function rematch(count, keyCode) {
  for (let n = count; n > 0; n--) {
    // The last n presses: the matched ones from count - n + 1 on, then keyCode.
    let ok = MENU_SEQUENCE[n - 1] === keyCode;
    for (let i = 0; ok && i < n - 1; i++) {
      ok = MENU_SEQUENCE[i] === MENU_SEQUENCE[count - n + 1 + i];
    }
    if (ok) return n;
  }
  return 0;
}

/**
 * Advances the sequence with one keydown; true when it completes. A key
 * outside the sequence, or a pause, starts it over.
 */
export function advanceMenuSequence(keyCode, now) {
  if (now - lastPress > MENU_SEQUENCE_GAP_MS) matched = 0;
  lastPress = now;
  matched = keyCode === MENU_SEQUENCE[matched] ? matched + 1 : rematch(matched, keyCode);
  if (matched < MENU_SEQUENCE.length) return false;
  matched = 0;
  return true;
}

/** Opens the settings on the last press of the sequence; that press is kept from YouTube. */
function onKeyDown(evt) {
  // Presses this mod sends (the OLED keep-alive's Ups) are not the user's.
  if (evt[SYNTHETIC_KEY_FLAG] || evt.repeat || isOptionsPanelVisible()) return;
  if (!advanceMenuSequence(evt.keyCode, Date.now())) return;
  evt.preventDefault();
  evt.stopPropagation();
  // The menu action also ends the OLED overlay, which would cover the panel.
  ACTIONS.config_menu.run();
}

document.addEventListener('keydown', onKeyDown, true);
