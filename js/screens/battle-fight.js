/**
 * The battle itself. The engine decides everything: this screen sends it actions, then plays back the
 * events it returns, one at a time. A battle lives in memory, so it survives a visit to another screen
 * but not closing the game.
 */
import { abilityList, creatureArt, elementTag } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { openModal } from '../components/modal.js';
import { getAbility, STATUSES, TARGETS } from '../data/abilities.js';
import { getCreature } from '../data/creatures.js';
import { getOpponent, OPPONENTS } from '../data/opponents.js';
import { isAttack, MAX_HEALTH } from '../systems/battle-rules.js';
import {
  act, activeUnit, createBattle, forecast, getUnit, GUARD_REDUCTION, moveBlocked, moveOf, PLAYER, reserves, stepsFor, targetTiles, unitAt, walkableTiles,
} from '../systems/battle/engine.js';
import { columnOf, GRID_SIZE, rowOf, TILE_COUNT } from '../systems/battle/grid.js';
import { chooseTurn } from '../systems/battle/opponent.js';
import { recordBattle } from '../systems/battle/roster.js';
import { html, onAction, render } from '../utils/dom.js';

const STATUS_ICONS = { burning: 'ember', dazzled: 'lumen', rooted: 'verdant', silenced: 'lock', slowed: 'evening' };
/** How long each event stays on screen, in milliseconds. Anything missing takes no time. */
const PACE = { round: 650, turn: 260, move: 380, use: 620, hurt: 560, heal: 520, shield: 480, status: 420, guard: 480, fall: 620, leave: 320, enter: 480, over: 500 };
const FAST = 0.4;

let session = null;

/** The opponent of the battle being fought, or null. */
export const currentBattle = () => (session && !session.result ? getOpponent(session.opponentId) : null);

export function startBattle(opponentId, team) {
  const opponent = getOpponent(opponentId);
  const { battle } = createBattle({ teams: [team, opponent.team], obstacles: opponent.obstacles });
  session = { opponentId, team: [...team], battle, undo: null, result: null };
}

const nameOf = (unit) => getCreature(unit.creatureId).name;
const sideName = (unit) => (unit.side === PLAYER ? 'yours' : 'theirs');
const listOf = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0] ?? '');

const piece = (unit) => {
  const creature = getCreature(unit.creatureId);
  return html`<div class="piece" id="piece-${unit.id}" data-side="${unit.side}" data-element="${creature.element}" aria-hidden="true">
    <span class="piece__base"></span>${creatureArt(creature)}
    <span class="piece__marks"></span><span class="piece__health"><span></span><b></b></span></div>`;
};

const tileButton = (obstacles) => (_, tile) => html`<button type="button" class="tile" id="tile-${tile}" data-action="tile" data-tile="${tile}"
  ${obstacles.includes(tile) ? 'data-obstacle' : ''}><span class="tile__badge"></span></button>`;

const moveButton = (battle, unit, slot, selected) => {
  const ability = moveOf(unit, slot);
  const blocked = moveBlocked(unit, slot);
  const targets = targetTiles(battle, slot);
  const main = ability.effects.find(({ type }) => ['damage', 'heal', 'shield'].includes(type));
  const verb = { damage: 'Power', heal: 'Heals', shield: 'Shields' }[main.type];
  const reach = ['enemies', 'allies', 'self'].includes(ability.target) ? TARGETS[ability.target].toLowerCase() : `reach ${ability.range}`;
  const reason = { energy: `Needs ${ability.energy} energy`, silenced: 'Silenced this turn' }[blocked]
    ?? (targets.length ? null : isAttack(ability) ? 'Nobody in reach' : 'Nobody needs it');
  return html`<button type="button" class="command" id="command-${slot}" data-action="aim" data-slot="${slot}" data-element="${ability.element}"
    aria-pressed="${String(selected === slot)}" ${reason ? html`aria-disabled="true"` : ''}>${icon(isAttack(ability) ? 'attack' : main.type === 'heal' ? 'health' : 'defence')}
    <span><strong>${ability.name}</strong><small>${verb} ${main.power}, ${reach}${ability.energy ? `, costs ${ability.energy}` : ''}</small>${reason ? html`<small class="command__reason">${reason}</small>` : ''}</span></button>`;
};

const energyDots = (unit) => {
  const { energy } = getCreature(unit.creatureId).attributes;
  return html`<span class="energy"><span class="sr-only">Energy ${unit.energy} of ${energy}</span><span aria-hidden="true">${icon('volt')}${Array.from({ length: energy }, (_, i) => html`<i class="${i < unit.energy ? 'is-lit' : ''}"></i>`)}</span></span>`;
};

/** The words for an event, or an empty string when it speaks for itself. */
function describe({ type, unitId, after, ...event }, battle) {
  const name = after && `${after.side === PLAYER ? '' : 'Their '}${nameOf(after)}`;
  switch (type) {
    case 'round': return `Round ${event.round}`;
    case 'use': return `${name} uses ${getAbility(event.abilityId).name}.`;
    case 'hurt': {
      if (event.cause === 'burn') return `${name} is burning and loses ${event.amount}.`;
      return event.blocked ? `${name} takes ${event.amount}. The shield stops ${event.blocked}.` : `${name} takes ${event.amount}.`;
    }
    case 'heal': return `${name} gets ${event.amount} health back.`;
    case 'shield': return `${name} has a shield of ${event.amount}.`;
    case 'status': return `${name} is ${event.status}. ${STATUSES[event.status]}`;
    case 'guard': return `${name} is on guard.`;
    case 'fall': return `${name} is out of the battle.`;
    case 'enter': return `${name} steps in.`;
    case 'leave': return `${name} steps back.`;
    case 'move': return event.pushed ? `${name} is pushed back.` : '';
    default: return '';
  }
}

const resultPanel = ({ winner, met }, opponent) => {
  const won = winner === PLAYER;
  const next = OPPONENTS[OPPONENTS.indexOf(opponent) + 1];
  const title = won ? 'You won' : winner === null ? 'Nobody won' : `${opponent.name} won`;
  return html`<div class="fight__result"><h2 id="result-title" tabindex="-1">${title}</h2>
    <p>${won ? `“${opponent.beaten}”` : 'Your Relics are all right, and nothing is lost. Try a different team, or keep hurt Relics out of reach.'}</p>
    ${met.length ? html`<p>New in your Codex: <strong>${listOf(met.map((id) => getCreature(id).name))}</strong>. The Society can now lend ${met.length > 1 ? 'them' : 'it'} to you.</p>` : ''}
    <div class="fight__choices">
      ${won && next ? html`<a class="button button--primary" href="#/battle/${next.id}">Next: ${next.name}</a>` : ''}
      <button type="button" class="button ${won && next ? 'button--secondary' : 'button--primary'}" data-action="again">Fight again</button>
      <a class="button button--secondary" href="#/battle/${opponent.id}">Change team</a>
      <a class="button button--quiet" href="#/battle">All opponents</a></div></div>`;
};

function showUnit(unit) {
  const creature = getCreature(unit.creatureId);
  const { attack, defence, speed } = creature.attributes;
  const conditions = Object.keys(unit.statuses).map((id) => html`<li>${icon(STATUS_ICONS[id])}<span><strong>${id[0].toUpperCase() + id.slice(1)}.</strong> ${STATUSES[id]}</span></li>`);
  return openModal({
    title: creature.name, element: creature.element, className: 'modal--unit',
    body: html`<div class="facts">${elementTag(creature.element)}<span>${unit.side === PLAYER ? 'Your team' : 'Their team'}</span></div>
      <p>Health ${unit.health} of ${MAX_HEALTH}${unit.shield ? `, shield ${unit.shield}` : ''}. Attack ${attack}, defence ${defence}, speed ${speed}. Moves ${stepsFor(creature)} tiles a turn. Energy ${unit.energy} of ${creature.attributes.energy}.</p>
      ${unit.guarding ? html`<p>On guard, so each hit does ${GUARD_REDUCTION} less.</p>` : ''}
      ${conditions.length ? html`<ul class="conditions">${conditions}</ul>` : ''}
      ${abilityList(creature.abilities)}`,
    actions: [{ label: 'Close', value: 'close', variant: 'primary' }],
  });
}

export const battleFightScreen = {
  title: () => (session ? getOpponent(session.opponentId).name : 'Battle'),
  scene: 'battle',
  render({ store }) {
    if (!session) {
      return html`<section class="page page--narrow"><h1>No battle is going on</h1>
        <p>Closing the game ends a battle. Nothing else is lost.</p><a class="button button--primary" href="#/battle">Choose an opponent</a></section>`;
    }
    const { battle, opponentId } = session;
    return html`<section class="fight">
      <h1 class="sr-only">Battle against ${getOpponent(opponentId).name}</h1>
      <header class="fight__bar">
        <button type="button" class="icon-button" data-action="leave" aria-label="Leave the battle">${icon('close')}</button>
        <ol class="fight__order" aria-label="Still to act this round"></ol>
        <button type="button" class="icon-button" data-action="speed" aria-label="Fast battles" aria-pressed="${String(store.state.settings.battleSpeed === 'fast')}">${icon('speed')}</button>
      </header>
      <div class="board" role="group" aria-label="Battlefield, five rows of five">
        <div class="board__tiles">${Array.from({ length: TILE_COUNT }, tileButton(battle.obstacles))}</div>
        ${battle.units.map(piece)}</div>
      <div class="fight__panel">
        <p class="fight__message" id="message" role="status"></p>
        <div class="fight__controls"></div></div>
    </section>`;
  },

  mount(root, { store, router }) {
    if (!session) return undefined;
    const game = session;
    const opponent = getOpponent(game.opponentId);
    const section = root.querySelector('.fight');
    const controls = section.querySelector('.fight__controls');
    const message = section.querySelector('#message');
    const tiles = [...section.querySelectorAll('.tile')];
    let left = false;
    let playing = false;
    /** The move being aimed, and for an area the tile it would land on. */
    let aim = null;

    const say = (text) => { if (text) message.textContent = text; };
    const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms * (store.state.settings.battleSpeed === 'fast' ? FAST : 1)); });

    function drawPiece(unit) {
      const element = section.querySelector(`#piece-${unit.id}`);
      element.dataset.place = unit.place;
      if (unit.place === 'field') {
        element.style.setProperty('--row', rowOf(unit.tile));
        element.style.setProperty('--column', columnOf(unit.tile));
      }
      element.querySelector('.piece__health').style.setProperty('--health', `${(unit.health / MAX_HEALTH) * 100}%`);
      element.querySelector('.piece__health b').textContent = unit.health;
      render(element.querySelector('.piece__marks'), html`${unit.shield ? html`<span class="mark mark--shield">${icon('defence')}${unit.shield}</span>` : ''}
        ${unit.guarding ? html`<span class="mark mark--guard">${icon('defence')}</span>` : ''}
        ${Object.keys(unit.statuses).map((id) => html`<span class="mark">${icon(STATUS_ICONS[id])}</span>`)}`);
      return element;
    }

    function drawOrder(battle) {
      const waiting = [battle.activeId, ...battle.queue].map((id) => getUnit(battle, id)).filter((unit) => unit?.place === 'field');
      render(section.querySelector('.fight__order'), html`${waiting.map((unit, index) => html`<li data-side="${unit.side}" ${index === 0 ? html`aria-current="true"` : ''}>
        ${creatureArt(getCreature(unit.creatureId))}<span class="sr-only">${nameOf(unit)}, ${sideName(unit)}</span></li>`)}`);
    }

    const yourTurn = () => !playing && !game.battle.over && activeUnit(game.battle).side === PLAYER;

    /** Marks what each tile would do if tapped, and labels it for screen readers. */
    function drawTiles() {
      const { battle } = game;
      const walk = yourTurn() && !aim ? walkableTiles(battle) : new Map();
      const targets = new Set(yourTurn() && aim ? targetTiles(battle, aim.slot) : []);
      const area = aim && moveOf(activeUnit(battle), aim.slot).target === 'area';
      const badges = new Map();
      if (yourTurn() && aim) {
        for (const tile of aim.tile === null ? (area ? [] : targets) : [aim.tile]) {
          for (const result of forecast(battle, aim.slot, tile)) badges.set(getUnit(battle, result.unitId).tile, result);
        }
      }
      tiles.forEach((button, tile) => {
        const unit = unitAt(battle, tile);
        const kind = walk.has(tile) ? 'walk' : targets.has(tile) ? 'target' : '';
        const badge = badges.get(tile);
        button.dataset.kind = kind;
        button.toggleAttribute('data-active', !battle.over && unit?.id === battle.activeId);
        button.toggleAttribute('data-aimed', aim?.tile === tile);
        button.dataset.side = unit?.side ?? '';
        const badgeText = badge ? (badge.damage ? (badge.falls ? 'Out' : `−${badge.damage}`) : badge.heal ? `+${badge.heal}` : `+${badge.shield}`) : '';
        const label = button.querySelector('.tile__badge');
        label.textContent = badgeText;
        label.dataset.good = String(Boolean(badge && !badge.damage));
        const holds = unit ? `${nameOf(unit)}, ${sideName(unit)}, ${unit.health} health` : battle.obstacles.includes(tile) ? 'blocked' : 'empty';
        const use = { walk: ', move here', target: ', choose as target' }[kind] ?? '';
        button.setAttribute('aria-label', `Row ${rowOf(tile) + 1}, column ${columnOf(tile) + 1}, ${holds}${badge?.damage ? `, would ${badge.falls ? 'fall' : `lose ${badge.damage}`}` : ''}${use}`);
      });
    }

    function drawControls() {
      const { battle } = game;
      const focused = controls.contains(document.activeElement) ? document.activeElement.id : null;
      if (game.result) {
        controls.inert = false;
        render(section.querySelector('.fight__order'), '');
        render(controls, resultPanel(game.result, opponent));
        message.textContent = '';
        controls.querySelector('#result-title').focus({ preventScroll: true });
        return;
      }
      if (!yourTurn()) {
        controls.inert = true;
        return;
      }
      controls.inert = false;
      const unit = activeUnit(battle);
      const bench = reserves(battle, PLAYER);
      const ability = aim && moveOf(unit, aim.slot);
      const ready = aim && aim.tile !== null;
      if (aim) say(ready ? `Use ${ability.name}?` : ability.target === 'area' ? 'Choose where it lands. It also hits the tiles beside it.' : 'Choose who to aim at.');
      else {
        const canWalk = walkableTiles(battle).size > 0;
        say(unit.statuses.rooted ? 'Rooted, so it cannot move this turn.' : canWalk ? 'Tap a lit tile to move, then choose what to do.' : 'Choose what to do.');
      }
      render(controls, html`<p class="fight__who"><strong>${nameOf(unit)}</strong>${energyDots(unit)}</p>
        <div class="fight__moves">${['basic', 'active'].map((slot) => moveButton(battle, unit, slot, aim?.slot))}</div>
        <div class="fight__more">${aim
          ? html`<button type="button" class="button button--small button--secondary" id="command-cancel" data-action="cancel">Cancel</button>
            ${ready ? html`<button type="button" class="button button--small button--primary" id="command-confirm" data-action="confirm">Use it</button>` : ''}`
          : html`${game.undo ? html`<button type="button" class="button button--small button--secondary" id="command-undo" data-action="undo">Undo move</button>` : ''}
            <button type="button" class="button button--small button--secondary" id="command-guard" data-action="guard">Guard</button>
            ${bench.length ? html`<button type="button" class="button button--small button--secondary" id="command-swap" data-action="swap">Swap</button>` : ''}
            <button type="button" class="button button--small button--secondary" id="command-wait" data-action="wait">End turn</button>`}</div>`);
      if (focused) (controls.querySelector(`#${focused}`) ?? controls.querySelector('.command')).focus({ preventScroll: true });
    }

    function drawAll() {
      game.battle.units.forEach(drawPiece);
      if (!game.battle.over) drawOrder(game.battle);
      drawTiles();
      drawControls();
    }

    function flash(element, name) {
      element.classList.remove(name);
      void element.offsetWidth; // restarts the animation
      element.classList.add(name);
      element.addEventListener('animationend', (event) => { if (event.target === element) element.classList.remove(name); }, { once: true });
    }

    function float(element, text, kind) {
      const label = document.createElement('span');
      label.className = `float float--${kind}`;
      label.textContent = text;
      label.addEventListener('animationend', () => label.remove());
      element.append(label);
    }

    async function playEvents(events) {
      for (const event of events) {
        if (left) return;
        say(describe(event, game.battle));
        if (event.after) {
          const element = drawPiece(event.after);
          if (event.type === 'use') {
            section.querySelector('.board').dataset.element = getAbility(event.abilityId).element;
            flash(element, 'is-acting');
          } else if (event.type === 'hurt') {
            flash(element, 'is-hurt');
            float(element, event.amount ? `−${event.amount}` : 'Blocked', 'hurt');
          } else if (event.type === 'heal') float(element, `+${event.amount}`, 'heal');
        }
        if (PACE[event.type]) await pause(PACE[event.type]);
      }
    }

    /** Carries out one action. The battle moves on at once and the screen catches up. */
    async function perform(action) {
      const { battle, events } = act(game.battle, action);
      game.undo = action.type === 'move' && activeUnit(game.battle).side === PLAYER ? game.battle : null;
      game.battle = battle;
      aim = null;
      playing = true;
      drawTiles();
      controls.inert = true;
      await playEvents(events);
      playing = false;
    }

    /** Plays opponents' turns until it is the player's turn or the battle is over. */
    async function carryOn() {
      while (!left && !game.battle.over && activeUnit(game.battle).side !== PLAYER) {
        drawOrder(game.battle);
        drawTiles();
        for (const action of chooseTurn(game.battle, opponent.skill)) {
          if (left) return;
          await perform(action);
        }
      }
      if (left) return;
      if (game.battle.over && !game.result) {
        let met = [];
        store.update((save) => { met = recordBattle(save, game.opponentId, game.battle.winner); });
        game.result = { winner: game.battle.winner, met };
      }
      drawAll();
    }
    const take = async (action) => { await perform(action); await carryOn(); };

    onAction(section, {
      tile({ dataset }) {
        const tile = Number(dataset.tile);
        const { kind } = dataset;
        if (kind === 'walk') { take({ type: 'move', tile }); return; }
        if (kind === 'target') {
          if (aim.tile === tile || moveOf(activeUnit(game.battle), aim.slot).target !== 'area') take({ type: 'use', slot: aim.slot, tile });
          else { aim.tile = tile; drawTiles(); drawControls(); }
          return;
        }
        const unit = unitAt(game.battle, tile);
        if (unit && !playing) showUnit(unit);
      },
      aim(button) {
        if (!yourTurn() || button.getAttribute('aria-disabled') === 'true') return;
        const { slot } = button.dataset;
        const targets = targetTiles(game.battle, slot);
        const whole = ['enemies', 'allies', 'self'].includes(moveOf(activeUnit(game.battle), slot).target);
        aim = aim?.slot === slot ? null : { slot, tile: whole ? targets[0] : null };
        drawTiles();
        drawControls();
      },
      cancel() { aim = null; drawTiles(); drawControls(); },
      confirm() { if (yourTurn()) take({ type: 'use', slot: aim.slot, tile: aim.tile }); },
      undo() {
        if (!yourTurn() || !game.undo) return;
        Object.assign(game, { battle: game.undo, undo: null });
        drawAll();
      },
      guard() { if (yourTurn()) take({ type: 'guard' }); },
      wait() { if (yourTurn()) take({ type: 'wait' }); },
      async swap() {
        if (!yourTurn()) return;
        const { value } = await openModal({
          title: 'Bring in a reserve',
          body: html`<p>They take this place, and the turn ends. ${nameOf(activeUnit(game.battle))} can come back later.</p>`,
          actions: [...reserves(game.battle, PLAYER).map((unit) => ({ label: `${nameOf(unit)}, ${unit.health} health`, value: unit.id })), { label: 'Cancel', value: '', variant: 'quiet' }],
        });
        if (value && yourTurn()) take({ type: 'swap', unitId: value });
      },
      speed(button) {
        const fast = store.state.settings.battleSpeed !== 'fast';
        store.update((save) => { save.settings.battleSpeed = fast ? 'fast' : 'normal'; });
        button.setAttribute('aria-pressed', String(fast));
      },
      async leave() {
        if (game.result) { router.go('battle'); return; }
        const { value } = await openModal({
          title: 'Leave this battle?', body: html`<p>It ends here and does not count as won or lost.</p>`,
          actions: [{ label: 'Keep fighting', value: 'stay', variant: 'primary' }, { label: 'Leave', value: 'leave', variant: 'danger' }],
        });
        if (value !== 'leave' || session !== game) return;
        session = null;
        router.go('battle', { replace: true });
      },
      again() { startBattle(game.opponentId, game.team); router.go('battle/fight'); },
    });

    drawAll();
    carryOn();
    return () => { left = true; };
  },
};
