/**
 * The card table. The engine decides everything: this screen sends it actions, then plays back the events
 * it returns, one at a time. `shown` is what is on screen, and catches up with the real battle event by event.
 * A battle lives in memory, so it survives a visit to another screen but not closing the game.
 */
import { cardElement, cardName, miniCard, STATUS_ICONS } from '../components/battle-card.js';
import { framedCard } from '../components/creature-card.js';
import { abilityList, moveEffects } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { openModal } from '../components/modal.js';
import { getAbility, STATUSES, TARGETS } from '../data/abilities.js';
import { getCharm } from '../data/charms.js';
import { getCreature } from '../data/creatures.js';
import { getOpponent, OPPONENTS } from '../data/opponents.js';
import {
  act, canAttack, canBlock, costOf, createBattle, findOnTable, forecast, fullHealth, hitFor, isSwift, KEEPER_HEALTH, needsTarget, OPPONENT, PLAYER, playBlocked, specialBlocked, specialOf, targetsFor, VEIL_GIFT, VEIL_GIFT_LIMIT,
} from '../systems/battle/engine.js';
import { chooseAction, chooseBlocks } from '../systems/battle/opponent.js';
import { buildDeck, recordBattle } from '../systems/battle/roster.js';
import { cardLook } from '../systems/card-levels.js';
import { html, onAction, render } from '../utils/dom.js';

/** How long each event stays on screen, in milliseconds. Anything missing takes no time. */
const PACE = { turn: 700, draw: 260, discard: 500, wound: 620, hurt: 420, fall: 420, heal: 480, shield: 420, status: 420, tire: 360, ready: 360, arrive: 620, charm: 850, special: 720, attack: 650, clash: 750, over: 600 };
const FAST = 0.4;
const PLAY_REASONS = { energy: 'You need more energy.', full: 'Your side of the table is full.', target: 'It would do nothing right now.' };
const SPECIAL_REASONS = { energy: 'Not enough energy', tired: 'Resting until your next turn', fresh: 'Just arrived', silenced: 'Silenced', target: 'Nothing to use it on' };

let session = null;

/** The opponent of the battle being fought, or null. */
export const currentBattle = () => (session && !session.result ? getOpponent(session.opponentId) : null);

export function startBattle(opponentId, deck) {
  const [seed] = crypto.getRandomValues(new Uint32Array(1));
  const { battle } = createBattle({ decks: [deck, getOpponent(opponentId).deck].map(buildDeck), seed: seed >>> 2, first: seed & 1 });
  session = { opponentId, deck: [...deck], battle, seen: new Set(), played: new Set(), result: null };
}

const listOf = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0] ?? '');
const ownerName = (card) => `${card.side === PLAYER ? 'Your' : 'Their'} ${cardName(card)}`;

/** Only the player's own cards wear the looks they have chosen. */
const lookOf = (card, save) => (card.kind === 'creature' && card.side === PLAYER ? cardLook(save, card.id) : 'classic');

function describe(event, opponent) {
  const { type, side, after, card, amount } = event;
  const mine = side === PLAYER;
  switch (type) {
    case 'turn': return `${mine ? 'Your turn.' : `${opponent.name}’s turn.`}${event.gift ? ` The Veil gives ${mine ? 'you' : 'them'} ${event.gift} extra energy.` : ''}`;
    case 'discard': return mine ? `Your hand is full, so ${cardName(card)} is lost.` : 'Their hand is full, so a card is lost.';
    case 'arrive': return `${mine ? 'You play' : `${opponent.name} plays`} ${cardName(after)}.`;
    case 'charm': return `${mine ? 'You use' : `${opponent.name} uses`} ${cardName(card)}. ${getCharm(card.id).text}`;
    case 'special': return `${ownerName(after)} uses ${getAbility(event.abilityId).name}.`;
    case 'attack': return `${mine ? 'You attack' : `${opponent.name} attacks`} with ${event.attackerIds.length}.`;
    case 'clash': return event.blocker ? `${ownerName(event.blocker)} blocks ${cardName(after)}.` : `${ownerName(after)} gets through.`;
    case 'wound': return event.cause === 'empty' ? `${mine ? 'Your' : 'Their'} deck is empty, so ${mine ? 'you lose' : 'they lose'} ${amount}.` : `${mine ? 'You take' : `${opponent.name} takes`} ${amount}.`;
    case 'fall': return `${ownerName(after)} is out of the battle.`;
    case 'status': return `${ownerName(after)} is ${event.status}. ${STATUSES[event.status]}`;
    case 'tire': return `${ownerName(after)} is pushed aside and cannot block.`;
    default: return '';
  }
}

/** One line for each level reached, however many cards reached it. */
const raisedNews = (raised) => [...new Set(raised.map(({ level }) => level))].map((level) => {
  const cards = raised.filter((card) => card.level === level);
  const links = cards.map(({ id }, index) => html`${index === 0 ? '' : index === cards.length - 1 ? ' and ' : ', '}<a href="#/collection/${id}">${getCreature(id).name}</a>`);
  return html`<p class="duel__raised">${links} ${cards.length > 1 ? 'are' : 'is'} now level ${level}. New look to choose: ${listOf(cards[0].looks)}.</p>`;
});

const resultPanel = ({ winner, met, raised }, opponent) => {
  const won = winner === PLAYER;
  const next = OPPONENTS[OPPONENTS.indexOf(opponent) + 1];
  return html`<div class="duel__result"><h2 id="result-title" tabindex="-1">${won ? 'You won' : winner === null ? 'Nobody won' : `${opponent.name} won`}</h2>
    <p>${won ? `“${opponent.beaten}”` : 'Your Relics are all right, and nothing is lost. Try holding a creature back to block, or change your deck.'}</p>
    ${met.length ? html`<p>New in your Codex: <strong>${listOf(met.map((id) => getCreature(id).name))}</strong>. The Society can now lend ${met.length > 1 ? 'them' : 'it'} to you.</p>` : ''}
    ${raisedNews(raised)}
    <div class="duel__choices">
      ${won && next ? html`<a class="button button--primary" href="#/battle/${next.id}">Next: ${next.name}</a>` : ''}
      <button type="button" class="button ${won && next ? 'button--secondary' : 'button--primary'}" data-action="again">Fight again</button>
      <a class="button button--secondary" href="#/battle/${opponent.id}">Change deck</a>
      <a class="button button--quiet" href="#/battle">All opponents</a></div></div>`;
};

function showCard(card, save) {
  if (card.kind === 'charm') {
    const charm = getCharm(card.id);
    return openModal({ title: charm.name, element: charm.element, body: html`<p>Costs ${charm.cost} energy. ${charm.text}</p><p>A charm is used once and then gone.</p>`, actions: [{ label: 'Close', value: 'close', variant: 'primary' }] });
  }
  const creature = getCreature(card.id);
  const statuses = Object.keys(card.statuses ?? {});
  return openModal({
    title: creature.name, element: creature.element, className: 'modal--card',
    body: html`${framedCard({ creature, look: lookOf(card, save) })}
      <p>Costs ${costOf(card)} energy to play.${card.statuses ? ` Health ${card.health} of ${fullHealth(card)}${card.shield ? `, shield ${card.shield}` : ''}.` : ''}${isSwift(creature) ? ' Swift: it can act on the turn it arrives.' : ''}</p>
      ${statuses.length ? html`<ul class="conditions">${statuses.map((id) => html`<li>${icon(STATUS_ICONS[id])}<span><strong>${id[0].toUpperCase() + id.slice(1)}.</strong> ${STATUSES[id]}</span></li>`)}</ul>` : ''}
      ${abilityList(creature.abilities)}`,
    actions: [{ label: 'Close', value: 'close', variant: 'primary' }],
  });
}

function showRules() {
  return openModal({
    title: 'How to play',
    body: html`<ul class="rules">
      <li><strong>Win</strong> by taking the other Keeper from ${KEEPER_HEALTH} health to nothing.</li>
      <li><strong>Energy</strong> refills every turn, and you have one more each time. Spend it on cards and special moves.</li>
      <li><strong>New creatures</strong> wait a turn before they attack, unless they are swift.</li>
      <li><strong>Attack</strong> once a turn, with as many creatures as you like. They rest afterwards, so they cannot block.</li>
      <li><strong>Block</strong> by putting one of yours in front of an attacker. They hit each other. An attacker nobody blocks hits the Keeper.</li>
      <li><strong>Damage stays.</strong> A creature with no health left is out of the battle.</li>
      <li><strong>The Veil gives back.</strong> For each creature you lose, you have ${VEIL_GIFT} extra energy on your next turn, up to ${VEIL_GIFT_LIMIT}.</li></ul>`,
    actions: [{ label: 'Got it', value: 'close', variant: 'primary' }],
  });
}

const keeperBar = (side, name) => html`<div class="keeper" data-side="${side}" id="keeper-${side}">
  <strong class="keeper__name">${name}</strong><span class="keeper__health">${icon('health')}<span class="sr-only">Health </span><b></b></span>
  <span class="keeper__energy">${icon('volt')}<span class="sr-only">Energy </span><b></b></span>
  <span class="keeper__cards">${icon('collection')}<span class="sr-only">${side === PLAYER ? 'Cards left to draw ' : 'Cards in hand '}</span><b></b></span></div>`;

export const battleFightScreen = {
  title: () => (session ? getOpponent(session.opponentId).name : 'Battle'),
  scene: 'battle',
  render({ store }) {
    if (!session) {
      return html`<section class="page page--narrow"><h1>No battle is going on</h1>
        <p>Closing the game ends a battle. Nothing else is lost.</p><a class="button button--primary" href="#/battle">Choose an opponent</a></section>`;
    }
    const opponent = getOpponent(session.opponentId);
    return html`<section class="duel">
      <h1 class="sr-only">Battle against ${opponent.name}</h1>
      <header class="duel__bar">
        <button type="button" class="icon-button" data-action="leave" aria-label="Leave the battle">${icon('close')}</button>
        ${keeperBar(OPPONENT, opponent.name)}
        <button type="button" class="icon-button" data-action="speed" aria-label="Fast battles" aria-pressed="${String(store.state.settings.battleSpeed === 'fast')}">${icon('speed')}</button>
      </header>
      <ul class="row row--theirs" id="row-1" aria-label="Their creatures"></ul>
      <div class="duel__middle"><p class="duel__message" id="message" role="status"></p><div class="duel__detail" id="detail"></div></div>
      <ul class="row row--mine" id="row-0" aria-label="Your creatures"></ul>
      <div class="duel__mine">${keeperBar(PLAYER, 'You')}<button type="button" class="button button--small button--quiet" data-action="rules">Rules</button></div>
      <ul class="hand" id="hand" aria-label="Your hand"></ul>
      <div class="duel__buttons" id="buttons"></div>
    </section>`;
  },

  mount(root, { store, router }) {
    if (!session) return undefined;
    const game = session;
    const opponent = getOpponent(game.opponentId);
    const section = root.querySelector('.duel');
    const find = (id) => section.querySelector(`#${id}`);
    const [message, detail, buttons, hand] = ['message', 'detail', 'buttons', 'hand'].map(find);
    /** Card elements stay in place between draws, so they can move and keep focus. */
    const elements = new Map();
    let shown = structuredClone(game.battle);
    let left = false;
    let playing = false;
    /** What the player is part-way through. `mode` is idle, aim, attack or block. */
    let plan = { mode: 'idle', selected: null };
    const resetPlan = () => { plan = { mode: 'idle', selected: null }; };

    const say = (text) => { if (text) message.textContent = text; };
    const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms * (store.state.settings.battleSpeed === 'fast' ? FAST : 1)); });
    const yourTurn = () => !playing && !game.battle.over && game.battle.phase === 'main' && game.battle.active === PLAYER;
    const yourBlock = () => !playing && !game.battle.over && game.battle.phase === 'block' && game.battle.active === OPPONENT;
    const me = () => game.battle.keepers[PLAYER];
    const cardAt = (id) => me().hand.find(({ cardId }) => cardId === id) ?? findOnTable(game.battle, id);

    /* Drawing. */

    function elementFor(card) {
      let element = elements.get(card.cardId);
      if (!element) {
        element = document.createElement('li');
        element.className = 'mini-slot is-new';
        render(element, html`<button type="button" class="mini" id="card-${card.cardId}" data-action="card" data-card="${card.cardId}" data-kind="${card.kind}" data-element="${cardElement(card)}" data-look="${lookOf(card, store.state)}">${miniCard(card)}<span class="mini__badge"></span></button>`);
        element.addEventListener('animationend', (event) => { if (event.target === element) element.classList.remove('is-new'); });
        elements.set(card.cardId, element);
      }
      return element;
    }

    function place(list, cards) {
      const wanted = cards.map(elementFor);
      for (const child of [...list.children]) if (!wanted.includes(child)) child.remove();
      wanted.forEach((element, index) => { if (list.children[index] !== element) list.insertBefore(element, list.children[index] ?? null); });
    }

    /** Numbers over cards: what the thing being planned would do. */
    function planBadges() {
      const badges = new Map();
      const loses = (card, amount) => badges.set(card.cardId, { text: amount >= card.health + card.shield ? 'Out' : `−${amount}`, good: false });
      if (plan.mode === 'aim') {
        const source = cardAt(plan.selected);
        for (const target of targetsFor(game.battle, source)) {
          const result = forecast(game.battle, { type: plan.type, cardId: source.cardId, targetId: target.cardId }).get(target.cardId);
          if (result?.damage) badges.set(target.cardId, { text: result.falls ? 'Out' : `−${result.damage}`, good: false });
          else if (result) badges.set(target.cardId, { text: `+${result.heal || result.shield}`, good: true });
        }
      } else if (plan.mode === 'block') {
        for (const [attackerId, blockerId] of Object.entries(plan.blocks)) {
          const [attacker, blocker] = [findOnTable(game.battle, attackerId), findOnTable(game.battle, blockerId)];
          loses(attacker, hitFor(blocker, attacker));
          loses(blocker, hitFor(attacker, blocker));
        }
      }
      return badges;
    }

    /** What tapping each card would mean now: usable, target, chosen or nothing special. */
    function cardState(card, inHand) {
      if (plan.mode === 'aim') return targetsFor(game.battle, cardAt(plan.selected)).some(({ cardId }) => cardId === card.cardId) && !inHand ? 'target' : '';
      if (plan.mode === 'attack') return plan.attackers.has(card.cardId) ? 'chosen' : !inHand && card.side === PLAYER && canAttack(game.battle, card) ? 'usable' : '';
      if (plan.mode === 'block') {
        if (card.side === PLAYER) return Object.values(plan.blocks).includes(card.cardId) ? 'chosen' : !inHand && canBlock(card) ? 'usable' : '';
        return plan.selected && game.battle.attackerIds.includes(card.cardId) ? 'target' : '';
      }
      if (!yourTurn() || card.side !== PLAYER) return '';
      if (inHand) return playBlocked(game.battle, card) ? '' : 'usable';
      return canAttack(game.battle, card) || !specialBlocked(game.battle, card) ? 'usable' : '';
    }

    function drawCard(card, inHand, badge, order) {
      const button = elementFor(card).firstElementChild;
      const state = cardState(card, inHand);
      button.dataset.state = state;
      button.dataset.place = inHand ? 'hand' : 'table';
      button.toggleAttribute('data-selected', plan.selected === card.cardId);
      const badgeElement = button.querySelector('.mini__badge');
      badgeElement.textContent = badge?.text ?? '';
      badgeElement.dataset.good = String(Boolean(badge?.good));
      if (inHand) { button.setAttribute('aria-label', `${cardName(card)}, ${card.kind}, costs ${costOf(card)}${state ? ', can be played' : ''}`); return; }
      const waiting = card.fresh && !isSwift(getCreature(card.id));
      button.toggleAttribute('data-tired', card.tired);
      button.toggleAttribute('data-waiting', waiting && !card.tired);
      button.toggleAttribute('data-attacking', shown.attackerIds.includes(card.cardId) || (plan.mode === 'attack' && plan.attackers.has(card.cardId)));
      button.querySelector('.mini__health b').textContent = card.health;
      button.querySelector('.mini__health').toggleAttribute('data-hurt', card.health < fullHealth(card));
      render(button.querySelector('.mini__marks'), html`${card.shield ? html`<span class="mark mark--shield">${icon('defence')}${card.shield}</span>` : ''}
        ${Object.keys(card.statuses).map((id) => html`<span class="mark">${icon(STATUS_ICONS[id])}</span>`)}${order ? html`<span class="mark mark--pair">${order}</span>` : ''}`);
      const extras = [card.shield && `shield ${card.shield}`, ...Object.keys(card.statuses), card.tired && 'resting', waiting && 'just arrived',
        shown.attackerIds.includes(card.cardId) && 'attacking', state === 'chosen' && 'chosen', state === 'target' && 'can be chosen', badge && `would change by ${badge.text}`].filter(Boolean);
      button.setAttribute('aria-label', `${ownerName(card)}, ${card.health} health${extras.length ? `, ${extras.join(', ')}` : ''}`);
    }

    function drawTable() {
      const badges = planBadges();
      const pairs = plan.mode === 'block' ? Object.entries(plan.blocks) : [];
      const orderOf = (id) => pairs.findIndex((pair) => pair.includes(id)) + 1;
      for (const side of [PLAYER, OPPONENT]) {
        const { table, health, energy, energyLimit, deck, hand: cards } = shown.keepers[side];
        const row = find(`row-${side}`);
        row.style.setProperty('--count', Math.max(3, table.length));
        place(row, table);
        for (const card of table) drawCard(card, false, badges.get(card.cardId), orderOf(card.cardId));
        const bar = find(`keeper-${side}`);
        bar.querySelector('.keeper__health b').textContent = health;
        bar.querySelector('.keeper__energy b').textContent = `${energy}/${energyLimit}`;
        bar.querySelector('.keeper__cards b').textContent = side === PLAYER ? deck.length : cards.length;
        bar.toggleAttribute('data-active', shown.active === side && !shown.over);
      }
      place(hand, shown.keepers[PLAYER].hand);
      hand.style.setProperty('--count', shown.keepers[PLAYER].hand.length);
      for (const card of shown.keepers[PLAYER].hand) drawCard(card, true);
    }

    function specialText(card) {
      const ability = specialOf(card);
      return `${ability.name}: ${moveEffects(ability).map(({ label, power }) => `${label.toLowerCase()} ${power}`).join(', ')}, ${TARGETS[ability.target].toLowerCase()}`;
    }

    function selectedDetail() {
      const card = plan.selected && cardAt(plan.selected);
      if (!card) return '';
      const heading = html`<p class="duel__card"><strong>${cardName(card)}</strong><button type="button" class="link" id="command-view" data-action="view">View card</button></p>`;
      if (plan.mode !== 'idle') return heading;
      const inHand = me().hand.includes(card);
      if (inHand) {
        const blocked = playBlocked(game.battle, card);
        const text = card.kind === 'charm' ? getCharm(card.id).text : `${specialText(card)}.`;
        return html`${heading}<p class="hint">${text}${blocked && PLAY_REASONS[blocked] ? html` <b>${PLAY_REASONS[blocked]}</b>` : ''}</p>
          <button type="button" class="button button--small button--primary" id="command-play" data-action="play" ${blocked ? html`aria-disabled="true"` : ''}>Play for ${costOf(card)} energy</button>`;
      }
      const { attack, defence } = getCreature(card.id).attributes;
      if (card.side !== PLAYER) return html`${heading}<p class="hint">Strength ${attack}, defence ${defence}. ${specialText(card)}.</p>`;
      const blocked = specialBlocked(game.battle, card);
      return html`${heading}<p class="hint">${specialText(card)}.${blocked && SPECIAL_REASONS[blocked] ? html` <b>${SPECIAL_REASONS[blocked]}.</b>` : ''}</p>
        <button type="button" class="button button--small button--secondary" id="command-special" data-action="special" ${blocked ? html`aria-disabled="true"` : ''}>${specialOf(card).name} for ${specialOf(card).energy} energy</button>`;
    }

    function drawButtons() {
      const command = (action, label, variant = 'secondary', disabled = false) => html`<button type="button" class="button button--${variant}" id="command-${action}" data-action="${action}" ${disabled ? html`aria-disabled="true"` : ''}>${label}</button>`;
      if (plan.mode === 'aim') return command('cancel', 'Cancel');
      if (plan.mode === 'attack') return html`${command('cancel', 'Cancel')}${command('send', plan.attackers.size ? `Attack with ${plan.attackers.size}` : 'Choose attackers', 'primary', !plan.attackers.size)}`;
      if (plan.mode === 'block') {
        const count = Object.keys(plan.blocks).length;
        return command('defend', count ? `Block with ${count}` : 'Do not block', 'primary');
      }
      const able = me().table.some((card) => canAttack(game.battle, card));
      return html`${command('attack', game.battle.attacked ? 'Attacked' : 'Attack', able ? 'primary' : 'secondary', !able)}${command('end', 'End turn', able ? 'secondary' : 'primary')}`;
    }

    function prompt() {
      if (plan.mode === 'aim') return 'Choose who to use it on.';
      if (plan.mode === 'attack') return 'Tap to choose who attacks. They rest afterwards and cannot block.';
      if (plan.mode === 'block') {
        const through = game.battle.attackerIds.filter((id) => !plan.blocks[id]).reduce((sum, id) => sum + hitFor(findOnTable(game.battle, id), null), 0);
        const guards = me().table.filter(canBlock).length;
        const spare = guards > Object.keys(plan.blocks).length;
        const lead = plan.selected ? 'Now tap the attacker to block. ' : !guards ? 'You have nobody ready to block. ' : spare && through ? 'Tap one of yours to block with. ' : '';
        return `${lead}${through ? `You will take ${through}${through >= me().health ? ', and that would beat you' : ''}.` : 'Nothing will get through.'}`;
      }
      if (plan.selected) return '';
      const playable = me().hand.some((card) => !playBlocked(game.battle, card));
      return `Your turn. ${playable ? 'Tap a lit card to play it.' : me().table.some((card) => canAttack(game.battle, card)) ? 'You can attack.' : 'Nothing left to do, so end your turn.'}`;
    }

    function draw() {
      const focused = section.contains(document.activeElement) ? document.activeElement.id : null;
      drawTable();
      section.dataset.mode = game.result ? 'over' : plan.mode;
      const waiting = playing || !(yourTurn() || yourBlock());
      if (game.result) {
        message.textContent = '';
        render(detail, resultPanel(game.result, opponent));
        buttons.textContent = '';
        find('result-title').focus({ preventScroll: true });
        return;
      }
      buttons.inert = waiting;
      if (waiting) detail.textContent = '';
      else {
        message.textContent = prompt();
        render(detail, selectedDetail());
        render(buttons, drawButtons());
      }
      if (focused && focused !== document.activeElement?.id) (find(focused) ?? buttons.querySelector('button'))?.focus({ preventScroll: true });
    }

    /* Playing events back. */

    function float(element, text, kind) {
      const label = document.createElement('span');
      label.className = `float float--${kind}`;
      label.textContent = text;
      label.addEventListener('animationend', () => label.remove());
      element.append(label);
    }

    function flash(element, name) {
      if (!element) return;
      element.classList.remove(name);
      void element.offsetWidth; // restarts the animation
      element.classList.add(name);
      element.addEventListener('animationend', (event) => { if (event.target === element) element.classList.remove(name); }, { once: true });
    }

    /** Sends a card towards whatever it is hitting. */
    function lunge(card, target) {
      const from = elements.get(card)?.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      if (!from || !to) return;
      const element = elements.get(card);
      element.style.setProperty('--dx', `${(to.x + to.width / 2 - from.x - from.width / 2) * 0.7}px`);
      element.style.setProperty('--dy', `${(to.y + to.height / 2 - from.y - from.height / 2) * 0.7}px`);
      flash(element, 'is-lunging');
    }

    function apply(event) {
      const { type, side, cardId, after, card } = event;
      if (type === 'turn') {
        Object.assign(shown, { active: side, turn: event.turn, attackerIds: [], phase: 'main' });
        const { energy, energyLimit } = game.battle.keepers[side];
        Object.assign(shown.keepers[side], { energy, energyLimit });
        for (const other of shown.keepers[side].table) Object.assign(other, { tired: false, fresh: false });
      } else if (type === 'draw') {
        shown.keepers[side].hand.push(card);
        shown.keepers[side].deck.shift();
      } else if (type === 'discard') shown.keepers[side].deck.shift();
      else if (type === 'wound') shown.keepers[side].health = event.health;
      else if (type === 'arrive' || type === 'charm') {
        const keeper = shown.keepers[side];
        const id = cardId ?? card.cardId;
        keeper.hand = keeper.hand.filter((other) => other.cardId !== id);
        keeper.energy -= costOf(after ?? card);
        if (after) { keeper.table.push({ ...after }); game.seen.add(after.id); if (event.side === PLAYER) game.played.add(after.id); }
        if (side === PLAYER && after) elements.delete(id); // drawn afresh on the table
      } else if (type === 'attack') {
        shown.attackerIds = event.attackerIds;
        for (const id of event.attackerIds) findOnTable(shown, id).tired = true;
      } else if (type === 'fall') {
        for (const keeper of shown.keepers) keeper.table = keeper.table.filter((other) => other.cardId !== cardId);
      } else if (after) {
        const shownCard = findOnTable(shown, cardId);
        if (shownCard) Object.assign(shownCard, after);
        if (type === 'special') shown.keepers[after.side].energy -= getAbility(event.abilityId).energy;
      }
    }

    async function playEvents(events) {
      for (const event of events) {
        if (left) return;
        const { type, cardId, amount } = event;
        say(describe(event, opponent));
        if (type === 'fall') {
          elements.get(cardId)?.classList.add('is-falling');
          await pause(PACE.fall);
          apply(event);
          elements.delete(cardId);
          drawTable();
          continue;
        }
        apply(event);
        drawTable();
        const element = elements.get(cardId);
        if (type === 'clash') lunge(cardId, event.blockerId ? elements.get(event.blockerId) : find(`keeper-${1 - event.after.side}`));
        else if (type === 'special') flash(element, 'is-acting');
        else if (type === 'charm') showCharm(event);
        else if (type === 'hurt') { flash(element, 'is-hurt'); float(element, amount ? `−${amount}` : 'Blocked', 'hurt'); }
        else if (type === 'heal') float(element, `+${amount}`, 'heal');
        else if (type === 'wound') { flash(find(`keeper-${event.side}`), 'is-hurt'); float(find(`keeper-${event.side}`), `−${amount}`, 'hurt'); }
        if (PACE[type] && !(type === 'draw' && event.side === OPPONENT)) await pause(PACE[type]);
      }
    }

    /** A charm has no place on the table, so it is held up for a moment instead. */
    function showCharm({ card }) {
      const held = document.createElement('div');
      held.className = 'held';
      held.setAttribute('aria-hidden', 'true');
      render(held, html`<div class="mini" data-kind="charm" data-element="${cardElement(card)}" data-look="${lookOf(card, store.state)}">${miniCard(card)}</div>`);
      held.addEventListener('animationend', () => held.remove());
      section.append(held);
    }

    async function perform(action) {
      const { battle, events } = act(game.battle, action);
      game.battle = battle;
      resetPlan();
      playing = true;
      draw();
      await playEvents(events);
      playing = false;
      if (!left) shown = structuredClone(battle);
    }

    /** Plays for the opponent until the player has something to decide or the battle is over. */
    async function carryOn() {
      for (;;) {
        const { battle } = game;
        if (left || battle.over || yourTurn() || yourBlock()) break;
        playing = true;
        draw();
        playing = false;
        await perform(battle.phase === 'block' ? { type: 'block', blocks: chooseBlocks(battle, opponent.skill) } : chooseAction(battle, opponent.skill));
      }
      if (left) return;
      if (game.battle.over && !game.result) {
        const { winner } = game.battle;
        let news;
        store.update((save) => { news = recordBattle(save, game.opponentId, { winner, seen: game.seen, played: game.played }); });
        game.result = { winner, ...news };
      }
      if (yourBlock()) plan = { mode: 'block', selected: null, blocks: {} };
      draw();
    }
    const take = async (action) => { await perform(action); await carryOn(); };

    function begin(type, card) {
      if (needsTarget(card) && (type === 'special' || card.kind === 'charm')) {
        plan = { mode: 'aim', selected: card.cardId, type };
        draw();
      } else take({ type, cardId: card.cardId });
    }

    onAction(section, {
      card({ dataset }) {
        const id = dataset.card;
        const card = cardAt(id);
        if (!card) return;
        if (!yourTurn() && !yourBlock()) return;
        const { state } = dataset;
        if (plan.mode === 'aim') {
          if (state === 'target') take({ type: plan.type, cardId: plan.selected, targetId: id });
          return;
        }
        if (plan.mode === 'attack') {
          if (plan.attackers.has(id)) plan.attackers.delete(id);
          else if (state === 'usable') plan.attackers.add(id);
        } else if (plan.mode === 'block') {
          if (state === 'target') {
            for (const [attackerId, blockerId] of Object.entries(plan.blocks)) if (blockerId === plan.selected) delete plan.blocks[attackerId];
            plan.blocks[id] = plan.selected;
            plan.selected = null;
          } else if (state === 'chosen') {
            for (const [attackerId, blockerId] of Object.entries(plan.blocks)) if (blockerId === id) delete plan.blocks[attackerId];
          } else if (state === 'usable') plan.selected = plan.selected === id ? null : id;
          else if (card.side === OPPONENT) { showCard(card, store.state); return; }
        } else plan.selected = plan.selected === id ? null : id;
        draw();
      },
      play() { const card = cardAt(plan.selected); if (card && yourTurn() && !playBlocked(game.battle, card)) begin('play', card); },
      special() { const card = cardAt(plan.selected); if (card && yourTurn() && !specialBlocked(game.battle, card)) begin('special', card); },
      view() { const card = cardAt(plan.selected); if (card) showCard(card, store.state); },
      attack(button) {
        if (!yourTurn() || button.getAttribute('aria-disabled') === 'true') return;
        plan = { mode: 'attack', selected: null, attackers: new Set() };
        draw();
      },
      send() { if (yourTurn() && plan.attackers?.size) take({ type: 'attack', attackerIds: [...plan.attackers] }); },
      defend() { if (yourBlock()) take({ type: 'block', blocks: plan.blocks }); },
      cancel() { resetPlan(); draw(); },
      end() { if (yourTurn()) take({ type: 'end' }); },
      rules: showRules,
      speed(button) {
        const fast = store.state.settings.battleSpeed !== 'fast';
        store.update((save) => { save.settings.battleSpeed = fast ? 'fast' : 'normal'; });
        button.setAttribute('aria-pressed', String(fast));
      },
      async leave() {
        if (game.result) { router.go('battle'); return; }
        const { value } = await openModal({
          title: 'Leave this battle?', body: html`<p>It ends here and does not count as won or lost.</p>`,
          actions: [{ label: 'Keep playing', value: 'stay', variant: 'primary' }, { label: 'Leave', value: 'leave', variant: 'danger' }],
        });
        if (value !== 'leave' || session !== game) return;
        session = null;
        router.go('battle', { replace: true });
      },
      again() { startBattle(game.opponentId, game.deck); router.go('battle/fight'); },
    });

    for (const keeper of game.battle.keepers) for (const { id } of keeper.table) game.seen.add(id);
    if (!game.result && store.state.battles.fought === 0 && !game.explained) {
      game.explained = true;
      showRules().then(() => { if (!left) carryOn(); });
      draw();
    } else carryOn();
    return () => { left = true; };
  },
};
