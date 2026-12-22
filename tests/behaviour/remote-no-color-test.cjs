/**
 * The controls for remotes without colour or number buttons, against the built
 * bundle: Up, Up, Down, Down opens the settings (only quickly, only with the
 * panel closed, not from the mod's own key presses, and it ends the OLED black
 * screen); the Remote Actions buttons on the Shortcuts page close the panel and
 * run their action, a player-only one saying so off a video; and Audio-Only
 * mode, from its button or a key bound to it, hides the picture and back.
 *
 * Run: node tests/behaviour/remote-no-color-test.cjs [bundle] [legacy|modern]
 */
const { createPage } = require('../harness/page.cjs');
const { createReport } = require('../harness/report.cjs');
const {
  wait,
  waitFor,
  KEYS,
  DIGIT,
  press: pressOn,
  toasts: toastsOf,
  clock
} = require('../harness/fixtures.cjs');

const report = createReport();
const t = report.check;

/** A watch page (or `bodyClass`) with a video, the panel closed. */
function boot(cfg, bodyClass) {
  const page = createPage({
    html: `<!doctype html><html><body class="${bodyClass || 'WEB_PAGE_TYPE_WATCH'}"><ytlr-app>
       <div id="ytlr-player__player-container"><video></video></div>
     </ytlr-app></body></html>`,
    url: 'https://www.youtube.com/tv#/watch?v=vid00000001',
    config: Object.assign({ enableSponsorBlock: false }, cfg),
    // The panel ignores toggles for 500 ms after its first build: 50 ms here.
    timers: { scale: 10, from: 500 }
  });
  const win = page.win;
  const d = win.document;
  const panel = () => d.querySelector('.ytaf-ui-container');
  return {
    page,
    win,
    d,
    press: (code, target) => pressOn(win, code, target || d.body),
    toasts: () => toastsOf(win),
    panel,
    isOpen: () => !!panel() && panel().style.display === 'block',
    audioOnly: () => d.documentElement.classList.contains('ytaf-audio-only')
  };
}

/** Presses Up, Up, Down, Down; returns the last press's event. */
function sequence(press) {
  press(KEYS.UP);
  press(KEYS.UP);
  press(KEYS.DOWN);
  return press(KEYS.DOWN);
}

/** The Remote Actions button labelled `label`. */
function actionButton(d, label) {
  return Array.from(d.querySelectorAll('#ytaf-page-shortcuts .ytaf-action-btn')).find(
    (b) => b.textContent === label
  );
}

/** Opens the panel with the sequence and shows its Shortcuts page. */
async function openShortcuts(b) {
  sequence(b.press);
  await waitFor(() => b.isOpen());
  const tabs = b.d.querySelectorAll('.ytaf-tab-btn');
  tabs[3].click();
  await waitFor(() => !!b.d.querySelector('#ytaf-page-shortcuts .ytaf-action-btn'));
  // The panel ignores toggles for its first 500 ms after a build (50 ms here).
  await wait(80);
}

(async () => {
  // ---- the sequence opens the settings -------------------------------------------
  {
    const b = boot();
    await wait(80);
    const first = b.press(KEYS.UP);
    t('the first Up is YouTube’s', !first.defaultPrevented && !b.isOpen());
    b.press(KEYS.UP);
    b.press(KEYS.DOWN);
    const last = b.press(KEYS.DOWN);
    await waitFor(() => b.isOpen());
    t('Up, Up, Down, Down opens the settings', b.isOpen());
    t('and its last press is kept from YouTube', last.defaultPrevented);
    // Inside the panel the arrows are its own: the sequence does not close it.
    sequence(b.press);
    t('the sequence inside the open panel leaves it open', b.isOpen());
    // The panel ignores toggles for its first 500 ms (50 ms here).
    await wait(80);
    b.press(KEYS.BACK);
    t('Back closes it', !b.isOpen());
    await wait(80);
    sequence(b.press);
    await waitFor(() => b.isOpen());
    t('and the sequence opens it again', b.isOpen());
  }

  // ---- what does not open it ------------------------------------------------------
  {
    const b = boot();
    await wait(80);
    b.press(KEYS.UP);
    b.press(KEYS.DOWN);
    b.press(KEYS.UP);
    b.press(KEYS.DOWN);
    await wait(80);
    t('Up, Down, Up, Down does not open the settings', !b.panel());

    b.press(KEYS.UP);
    b.press(KEYS.UP);
    b.press(KEYS.LEFT);
    b.press(KEYS.DOWN);
    b.press(KEYS.DOWN);
    await wait(80);
    t('another key in the middle starts it over', !b.panel());

    const c = clock(b.win);
    b.press(KEYS.UP);
    b.press(KEYS.UP);
    c.offset += 1000;
    b.press(KEYS.DOWN);
    b.press(KEYS.DOWN);
    await wait(80);
    t('a pause in the middle starts it over', !b.panel());

    // The OLED keep-alive sends Ups of its own (SYNTHETIC_KEY_FLAG).
    const synthetic = (code) => {
      const evt = new b.win.KeyboardEvent('keydown', {
        keyCode: code,
        bubbles: true,
        cancelable: true
      });
      evt.__ytafSynthetic = true;
      b.d.body.dispatchEvent(evt);
    };
    synthetic(KEYS.UP);
    synthetic(KEYS.UP);
    b.press(KEYS.DOWN);
    b.press(KEYS.DOWN);
    await wait(80);
    t('the mod’s own Up presses do not count', !b.panel());

    b.press(KEYS.UP);
    b.press(KEYS.UP);
    b.press(KEYS.UP);
    b.press(KEYS.DOWN);
    b.press(KEYS.DOWN);
    await waitFor(() => b.isOpen());
    t('an extra Up first still counts as the start', b.isOpen());
  }

  // ---- the buttons ----------------------------------------------------------------
  {
    const b = boot();
    await wait(80);
    await openShortcuts(b);
    const labels = Array.from(b.d.querySelectorAll('#ytaf-page-shortcuts .ytaf-action-btn')).map(
      (el) => el.textContent
    );
    t(
      'the Remote Actions offer Audio-Only, OLED and the SponsorBlock skips',
      ['Audio-Only Mode', 'OLED Black Screen', 'SponsorBlock Skip / Highlight']
        .concat(['Back to Last Segment'])
        .every((l) => labels.indexOf(l) !== -1),
      labels.join(' | ')
    );
    t(
      'and come before the key rows',
      b.d
        .querySelector('#ytaf-page-shortcuts')
        .firstElementChild.classList.contains('ytaf-section-actions')
    );

    actionButton(b.d, 'Audio-Only Mode').click();
    t('a button closes the settings', !b.isOpen());
    t('Audio-Only mode is on', b.audioOnly());
    await waitFor(() => b.toasts().indexOf('Audio-Only mode on') !== -1);
    t('and says so', b.toasts().indexOf('Audio-Only mode on') !== -1, b.toasts().join(' | '));
    t(
      'the picture is hidden by the stylesheet',
      Array.from(b.d.querySelectorAll('style')).some(
        (s) => s.textContent.indexOf('.ytaf-audio-only video') !== -1
      )
    );

    await wait(80);
    await openShortcuts(b);
    actionButton(b.d, 'Audio-Only Mode').click();
    t('the button again turns it off', !b.audioOnly());

    await wait(80);
    await openShortcuts(b);
    actionButton(b.d, 'OLED Black Screen').click();
    t('the OLED button puts the black screen up', !!b.d.getElementById('ytaf-oled-overlay'));
    await wait(80);
    sequence(b.press);
    await waitFor(() => b.isOpen());
    t(
      'Up, Up, Down, Down ends it and opens the settings',
      !b.d.getElementById('ytaf-oled-overlay') && b.isOpen()
    );
  }

  // ---- a player action off a video ------------------------------------------------
  {
    const b = boot({}, 'WEB_PAGE_TYPE_BROWSE');
    await wait(80);
    await openShortcuts(b);
    actionButton(b.d, 'Back to Last Segment').click();
    await waitFor(() => b.toasts().indexOf('Open a video first') !== -1);
    t(
      'a player action on a browse page says to open a video',
      !b.isOpen() && b.toasts().indexOf('Open a video first') !== -1,
      b.toasts().join(' | ')
    );
  }

  // ---- Audio-Only on a key ----------------------------------------------------------
  {
    const b = boot({ shortcut_key_2: 'audio_only' });
    await wait(80);
    b.press(DIGIT(2));
    t('a key bound to Audio-Only toggles it on', b.audioOnly());
    await wait(150);
    b.press(DIGIT(2));
    t('and off', !b.audioOnly());
  }

  report.finish();
})();
