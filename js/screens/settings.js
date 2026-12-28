/** Settings: display options, installing, and looking after the save. */
import { openModal } from '../components/modal.js';
import { screenHeader } from '../components/screen-header.js';
import { showToast } from '../components/toast.js';
import { APP_VERSION } from '../config.js';
import { SETTING_OPTIONS } from '../save/schema.js';
import { installState, promptInstall } from '../systems/pwa.js';
import { parseSaveFile } from '../storage.js';
import { html, onAction } from '../utils/dom.js';
import { dayKey, formatDateTime } from '../utils/formatting.js';

const CHOICES = [
  { key: 'motion', label: 'Motion', hint: 'Reduced turns off floating, fades and sliding.', names: { system: 'Match device', reduced: 'Reduced', full: 'Full' } },
  { key: 'textSize', label: 'Text size', names: { standard: 'Standard', large: 'Large' } },
  { key: 'ambience', label: 'Lighting effects', hint: 'Turn off to save battery.', names: { on: 'On', off: 'Off' } },
  { key: 'battleSpeed', label: 'Battle speed', names: { normal: 'Normal', fast: 'Fast' } },
];
const PREVIEW = { key: 'codexPreview', label: 'Codex preview', hint: 'For testing. Shows every creature card without changing your progress.', names: { off: 'Off', on: 'On' } };

const STORAGE_NAMES = {
  indexeddb: 'Saved on this device.',
  localstorage: 'Saved on this device, in basic storage.',
  memory: 'This browser is blocking storage, so progress will be lost when you close the game.',
};

const choice = ({ key, label, hint, names }, settings) => html`
  <fieldset class="setting"><legend>${label}</legend>${hint ? html`<p class="hint">${hint}</p>` : ''}
    <div class="segments">${SETTING_OPTIONS[key].map((value) => html`<label><input type="radio" name="${key}" value="${value}"
      ${settings[key] === value ? 'checked' : ''}><span>${names[value]}</span></label>`)}</div></fieldset>`;

const installSection = () => ({
  installed: html`<p>Relicbound is installed on this device.</p>`,
  prompt: html`<p>Play full screen, and offline, from your home screen.</p><button type="button" class="button button--secondary" data-action="install">Install Relicbound</button>`,
  ios: html`<p>In Safari, tap Share, then Add to Home Screen.</p>`,
  manual: html`<p>Open your browser menu and choose Install or Add to Home Screen.</p>`,
}[installState()]);

export const settingsScreen = {
  title: 'Settings',
  scene: 'plain',
  render({ store, repository, cloud }) {
    const save = store.state;
    const back = save.starter ? { path: 'home', label: 'Home' } : { path: 'title', label: 'main menu' };
    return html`<section class="page page--narrow settings">
      ${screenHeader({ title: 'Settings', back })}
      <section><h2>Display</h2>${CHOICES.map((item) => choice(item, save.settings))}</section>
      <section id="install"><h2>Install</h2>${installSection()}</section>
      <section><h2>Your save</h2>
        <p>${STORAGE_NAMES[repository.kind]}${save.revision ? ` Last saved ${formatDateTime(save.updatedAt)}.` : ''}</p>
        <p>${cloud.status === 'not-connected' ? 'Cloud saves do not exist yet. Clearing your browser data also clears the game, so keep a backup file.' : ''}</p>
        <div class="button-row">
          <button type="button" class="button button--secondary" data-action="export">Download backup</button>
          <button type="button" class="button button--secondary" data-action="import">Restore backup</button>
          <input type="file" id="import-file" accept="application/json,.json" hidden></div>
        <button type="button" class="button button--danger" data-action="erase">Erase progress</button></section>
      <section><h2>Early build</h2>${choice(PREVIEW, save.settings)}</section>
      <footer class="settings__footer"><a class="button button--ghost" href="#/title">Main menu</a><p>Relicbound ${APP_VERSION}</p></footer>
    </section>`;
  },
  mount(root, { store, refresh, replaceSave, eraseSave }) {
    const section = root.querySelector('.settings');
    section.addEventListener('change', async ({ target }) => {
      if (target.id === 'import-file') {
        const [file] = target.files;
        if (file) await restore(await file.text());
        target.value = '';
      } else if (Object.hasOwn(SETTING_OPTIONS, target.name)) {
        store.update((save) => { save.settings[target.name] = target.value; });
      }
    });

    async function restore(text) {
      const result = parseSaveFile(text);
      if (!result.save) {
        await openModal({
          title: 'That file cannot be restored',
          body: html`<p>${result.status === 'newer' ? 'It was made by a newer version of Relicbound. Update the game and try again.' : result.issues[0]}</p><p>Your current progress has not changed.</p>`,
          actions: [{ label: 'Close', value: 'close' }],
        });
        return;
      }
      const { value } = await openModal({
        title: 'Restore this backup?',
        body: html`<p>It was saved ${formatDateTime(result.save.updatedAt)}. It will replace the progress on this device.</p>`,
        actions: [{ label: 'Restore backup', value: 'restore', variant: 'primary' }, { label: 'Cancel', value: 'cancel' }],
      });
      if (value === 'restore' && await replaceSave(result.save)) showToast('Backup restored.');
    }

    onAction(section, {
      async install() { await promptInstall(); refresh(); },
      import: () => root.querySelector('#import-file').click(),
      export() {
        const url = URL.createObjectURL(new Blob([JSON.stringify(store.state, null, 2)], { type: 'application/json' }));
        const link = Object.assign(document.createElement('a'), { href: url, download: `relicbound-save-${dayKey()}.json` });
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      async erase() {
        const { value } = await openModal({
          title: 'Erase all progress?',
          body: html`<p>This removes your companion, Codex and settings from this device. It cannot be undone unless you have a backup file.</p>`,
          actions: [{ label: 'Keep my progress', value: 'cancel' }, { label: 'Erase progress', value: 'erase', variant: 'danger' }],
        });
        if (value === 'erase') await eraseSave();
      },
    });

    const onInstallable = () => refresh();
    window.addEventListener('relicbound:installable', onInstallable);
    return () => window.removeEventListener('relicbound:installable', onInstallable);
  },
};
