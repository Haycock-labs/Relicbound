# RELICBOUND

## Master Game Specification

- Document: MASTER_SPECIFICATION.md
- Project: RELICBOUND
- Status: Authoritative Master Specification
- Platform: iOS, Android and Web
- Development: Claude Code
- Hosting: GitHub Pages
- Backend: Supabase
- Architecture: Vanilla HTML, CSS and JavaScript ES Modules
- Game Type: Creature Collection / Tactical Strategy / Online Competitive RPG

---

## 1. PROJECT VISION

### 1.1 Overview

RELICBOUND is an original creature-collection and tactical strategy game set in a modern world where mysterious supernatural creatures exist alongside humanity.

Players discover, collect, develop, customise and battle original creatures known as Relics.

The game combines:

* A deep creature-collection system.
* Premium illustrated collectible cards.
* Animated 3D creatures.
* Turn-based tactical battles.
* Creature evolution and progression.
* Exploration and story missions.
* Personal creature sanctuaries.
* Competitive multiplayer.
* A continuously expandable world.

RELICBOUND must feel like a complete, professionally developed game rather than a basic mobile collection application.

The project is intended to grow over time through carefully developed systems and content updates.

### 1.2 Core design principles

Every feature must follow these principles:

1. Quality over quantity.
2. Original creature designs and intellectual property.
3. Strategic gameplay rather than automatic combat.
4. Collection must feel rewarding.
5. Fair competitive progression.
6. Premium visual presentation.
7. Excellent mobile usability.
8. Long-term expandability.
9. No runtime generative AI.
10. No pay-to-win systems.

### 1.3 What RELICBOUND is not

RELICBOUND must not become:

* A Pokémon clone.
* A Digimon clone.
* A generic fantasy RPG.
* A copy of an existing card game. Battles are a card game with Relicbound's own rules (Luke, 28 December 2026).
* An idle game where everything happens automatically.
* A game dependent on expensive randomised purchases.
* A game that requires GPS to access important content.
* A game that relies on generative AI to function.

It must establish its own identity, mechanics, creatures, world, terminology and presentation.

---

## 2. WORLD AND LORE

### 2.1 Setting

The game takes place in a fictional modern city called Bellwether City.

The world initially appears ordinary. Beneath everyday human life exists a hidden supernatural ecosystem separated from humanity by a mysterious boundary called The Veil.

The Veil has existed for thousands of years.

Its purpose is to separate the human world from the habitats of extraordinary creatures.

These creatures are known as Relics.

### 2.2 The Fracture

An unexplained phenomenon known as The Fracture is weakening The Veil.

Strange events begin occurring throughout Bellwether City.

Relics are appearing in places where they should not exist. Some are frightened, some aggressive, and others appear to be deliberately seeking humans.

The player gradually discovers that The Fracture is connected to a much larger mystery.

### 2.3 The Relicbound Society

The player joins the Relicbound Society.

The organisation investigates supernatural events, discovers Relics, protects vulnerable creatures and studies the relationship between the two worlds.

The player begins as a new recruit and gradually becomes an important member of the Society.

### 2.4 Story structure

The narrative should be expandable through:

* Main story chapters.
* Optional investigations.
* Character relationships.
* Creature-specific stories.
* Discovery missions.
* Environmental storytelling.
* Seasonal events.
* Major world events.
* Future story expansions.

Story decisions may influence relationships, missions and discoveries.

Important narrative choices should be stored reliably where they affect future content.

---

## 3. CREATURE SYSTEM

### 3.1 Core identity

Creatures are the central identity of RELICBOUND.

Every Relic must have:

* An original name.
* A unique species identity.
* A recognisable silhouette.
* A distinctive personality.
* A visual design.
* A 3D model.
* A 2D illustrated card artwork.
* An elemental affinity.
* A rarity.
* Combat statistics.
* Unique abilities.
* A background and discovery description.
* Progression information.
* Evolution information where applicable.

Creature designs must never be copied from existing franchises.

### 3.2 Creature art direction

RELICBOUND uses a HYBRID presentation system.

#### 2D collectible artwork

Every creature has dedicated illustrated artwork for its collectible card.

The artwork must be:

* High quality.
* Visually distinctive.
* Consistent with the game’s art direction.
* Properly composed for card layouts.
* Recognisable at smaller mobile sizes.
* Suitable for premium collectible presentation.

Card artwork should generally show the creature in a distinctive pose within an environment that reflects its personality, element or habitat.

#### 3D creature presentation

Every playable creature should eventually have a 3D model.

3D models are used for:

* Tactical battles.
* Battle introductions.
* Victory animations.
* Creature inspection.
* Sanctuary interactions.
* Evolution sequences.
* Special events.

Models must support appropriate animations, including idle, movement, attack, ability, damage, defeat and victory.

#### 3D technical standards

Use a consistent model pipeline.

Creature models should have:

* Appropriate mobile polygon budgets.
* Optimised textures.
* Consistent scale conventions.
* Rigging where required.
* Reusable animation systems.
* Appropriate level-of-detail support.
* Compressed delivery formats.

GLB/glTF is the preferred interchange format where suitable.

Do not attempt to load every creature model simultaneously.

Load and release assets according to the current game screen.

### 3.3 Creature elements

Initial elemental system:

| Element | Identity | Typical gameplay |
| --- | --- | --- |
| Verdant | Nature and growth | Defence, healing, control |
| Ember | Fire and aggression | Damage, pressure |
| Tidal | Water and adaptability | Recovery, disruption |
| Volt | Electricity and speed | Mobility, burst damage |
| Umbral | Shadows and deception | Debuffs, disruption |
| Lumen | Light and protection | Support, precision |
| Neutral | Adaptability | Flexible strategies |

Elemental relationships must be carefully balanced.

Do not make any single element universally dominant.

The exact elemental advantage and resistance matrix must be documented separately in BATTLE_SYSTEM.md and implemented through centralised data rather than hardcoded throughout the interface.

### 3.4 Rarity

Initial rarity levels:

1. Common
2. Uncommon
3. Rare
4. Epic
5. Legendary
6. Mythic

Rarity represents discovery significance, presentation and collection prestige.

Rarity must not automatically determine competitive strength.

A well-developed Common creature must remain capable of competing against higher-rarity creatures.

### 3.5 Starter creatures

The initial starters are:

#### Mosskip

Element: Verdant
Role: Defensive / Support

A small, curious, moss-covered quadruped with expressive eyes, leaf-like ears, root-like feet and glowing natural markings.

Personality: Friendly, cautious and protective.

#### Cindrel

Element: Ember
Role: Aggressive / Fast

A small horned creature of cracked black rock with molten light in the gaps, a fiery tail and a lively personality.

Personality: Brave, energetic and competitive.

#### Noxling

Element: Umbral
Role: Disruptive / Tactical

A mysterious shadow creature with an unusual silhouette, expressive glowing eyes and an unpredictable personality.

Personality: Curious, elusive and mischievous.

The player chooses one starter during the introduction.

Starter selection should be meaningful without making the other two permanently inaccessible.

### 3.6 Initial creature roster

Target: 30 original creatures.

Initial design distribution:

* 10 cute creatures.
* 10 strange creatures.
* 10 terrifying creatures.

These are visual design categories, not separate gameplay classes.

The roster should include different sizes, silhouettes, personalities, elemental combinations and tactical roles.

The 30-creature roster is an initial production target, not a requirement to generate all assets before development can begin.

### 3.7 Creature statistics

Each creature has:

* Health.
* Attack.
* Defence.
* Speed.
* Accuracy.
* Resistance.
* Ability energy.

Additional values may be introduced only where they add meaningful strategic depth.

Statistics must use a centralised, documented balancing system.

Avoid giving creatures unnecessarily large or confusing collections of numerical attributes.

### 3.8 Creature abilities

Each creature initially receives:

* One basic attack.
* Two active abilities.
* One passive ability.

Abilities must have clearly defined:

* Name.
* Description.
* Element.
* Targeting rules.
* Range.
* Damage or effect.
* Energy cost or cooldown.
* Status effects.
* Animation references.
* Visual effects.
* Upgrade information.

Abilities must be data-driven.

Never implement every creature’s abilities as separate duplicated battle-system code.

### 3.9 Personality

Creatures should feel alive outside combat.

Each creature should have personality characteristics that influence:

* Idle animations.
* Reactions.
* Expressions.
* Sanctuary behaviour.
* Inspection animations.
* Special interactions.

These behaviours must use authored rules and animation states, not generative AI.

---

## 4. COLLECTIBLE CARD SYSTEM

### 4.1 Primary collection experience

Collectible cards are the primary presentation of the creature collection.

The player should feel that discovering a new creature is an exciting collectible achievement.

Every creature has a unique card.

The card system must be designed as a reusable component rather than individually coded screens.

### 4.2 Card information

Every card displays:

* Creature artwork.
* Creature name.
* Element.
* Rarity.
* Level.
* Creature identifier.
* Selected combat statistics.
* Card description.
* Special visual effects where appropriate.

The interface must remain readable on small phones.

### 4.3 Card visual identity

Card designs must have:

* Distinct rarity frames.
* Elemental visual accents.
* Carefully controlled lighting effects.
* Premium typography.
* Consistent spacing.
* Responsive sizing.
* High-quality artwork presentation.

Rarity frames should feel prestigious without making lower-rarity cards look unfinished.

Legendary and Mythic cards may have more elaborate presentation effects.

### 4.4 Card interactions

Players can:

* Open a card.
* Inspect it.
* View creature information.
* View abilities.
* Compare creatures.
* Favourite cards.
* Filter cards.
* Sort cards.
* View evolution stages.
* Select creatures for battle.
* Display selected cards in their profile.

### 4.5 Card acquisition

Cards are obtained through:

* Story discoveries.
* Exploration.
* Missions.
* Rescue activities.
* Research.
* Events.
* Evolution.
* Special achievements.

The primary acquisition model should reward playing the game.

Avoid creating an economy that requires purchasing random card packs to obtain competitive creatures.

### 4.6 Card duplicates

Duplicate discoveries must have a meaningful purpose.

Possible uses include:

* Creature research progression.
* Cosmetic card variants.
* Collection achievements.
* Optional development materials.

Duplicates must not create an unfair competitive advantage through excessive spending.

### 4.7 Card variants

Future card variants may include:

* Alternate artwork.
* Seasonal artwork.
* Special frames.
* Animated presentation.
* Achievement editions.

Variants should be cosmetic unless explicitly balanced and approved.

---

## 5. COLLECTION AND CODEX

The card collection is the primary interface, with the Codex providing deeper creature information.

The collection must include:

* Owned cards.
* Undiscovered entries.
* Search.
* Element filters.
* Rarity filters.
* Role filters.
* Level sorting.
* Favourites.
* Team selection.
* Creature comparisons.

The Codex should contain:

* Creature descriptions.
* Discovery information.
* Habitat information.
* Element information.
* Evolution history.
* Ability descriptions.
* Discovery status.
* Research progression.

Undiscovered entries may reveal silhouettes or partial information without revealing the entire creature.

The collection must support future expansion without needing a redesign.

---

## 6. TACTICAL BATTLE SYSTEM

### 6.1 Core combat identity

RELICBOUND uses turn-based tactical combat.

Combat must reward planning, positioning, ability timing and team composition.

Battles must not become simple button-mashing or automatic damage calculations.

**Luke's decision, 28 December 2026: battles are a full card game.** Players build a deck, draw cards, spend energy, attack and block. This replaces the team format, the 5 × 5 battlefield and the turn system in 6.2 to 6.4, and the grid and movement items in Phase 4. `docs/BATTLE_SYSTEM.md` has the rules. Each creature has its own health. The rules may be similar to other card games, but the wording, names, art and card layout must be Relicbound's own.

### 6.2 Team format

Each team contains:

* Three active creatures.
* Two reserve creatures.

The player chooses a team before entering a battle.

The team selection interface should display:

* Creature cards.
* Current levels.
* Elements.
* Roles.
* Combat statistics.
* Team compatibility information.

### 6.3 Battlefield

Initial battlefield:

5 × 5 tactical grid.

The grid must support:

* Creature positioning.
* Movement.
* Range calculations.
* Target selection.
* Terrain.
* Obstacles.
* Area effects.
* Status effects.
* Tactical positioning.

The battlefield should be visually presented using 3D creatures and an appropriate environment.

### 6.4 Turn system

Combat uses alternating turns with turn order determined by speed and battle rules.

A turn may involve:

* Movement.
* Basic attack.
* Active ability.
* Defensive action.
* Switching creatures.
* Using an approved battle item where applicable.

The rules must clearly define how actions interact and when a turn ends.

### 6.5 Combat mechanics

The system should support:

* Elemental advantages.
* Elemental resistance.
* Critical effects if approved.
* Status conditions.
* Area attacks.
* Healing.
* Shields.
* Damage reduction.
* Movement effects.
* Ability energy.
* Cooldowns.
* Terrain modifiers.

Every mechanic must be documented and tested.

### 6.6 Battle presentation

Battles use animated 3D creatures.

The presentation should include:

* Creature entrance animations.
* Idle animations.
* Movement.
* Attack animations.
* Ability animations.
* Damage reactions.
* Status effects.
* Victory animations.
* Defeat animations.

Animations must not unnecessarily slow down competitive play.

Players should have appropriate animation speed and skip options.

### 6.7 Opponents

Single-player battles use scripted and rule-based opponent behaviour.

Opponent behaviour may evaluate:

* Available targets.
* Elemental matchups.
* Creature health.
* Ability availability.
* Positioning.
* Defensive opportunities.

This is conventional programmed game logic, not generative AI.

### 6.8 Competitive integrity

Competitive battle outcomes must be validated by trusted backend systems.

The browser must never be trusted as the authority for:

* Damage calculations.
* Final battle results.
* Competitive ratings.
* Rewards.
* Ranked progression.

Use deterministic battle rules and server-side verification.

The exact online battle architecture must be documented before multiplayer implementation.

---

## 7. CREATURE PROGRESSION AND EVOLUTION

**Luke's decisions, 28 December 2026: creatures do not evolve, and none are related to each other. Levels change how a card looks, never its strength in battle.** These replace the evolution parts of this section and every other mention of evolution in this document.

Creatures develop through normal gameplay.

Progression includes:

* Experience.
* Levels.
* Ability development.
* Evolution.
* Research.
* Special achievements.
* Creature-specific discoveries.

Evolution should be visually meaningful.

Evolution requirements may include:

* Level thresholds.
* Story milestones.
* Discovery requirements.
* Research materials.
* Specific environmental conditions.
* Creature-specific achievements.

Not every creature needs to evolve.

Alternative forms and unique progression paths may be introduced where appropriate.

All evolution data must be stored centrally.

---

## 8. EXPLORATION AND ACTIVITIES

Exploration must give players meaningful reasons to return to the game.

Activities include:

* Main story missions.
* Side missions.
* Creature investigations.
* Expeditions.
* Rescue missions.
* Research activities.
* Special encounters.
* Daily challenges.
* Weekly challenges.
* Limited-time events.

GPS must not be mandatory.

Players should be able to access important content regardless of their physical location.

Activities should reward different styles of play rather than requiring constant grinding.

---

## 9. PERSONAL SANCTUARY

Every player eventually receives a personal creature sanctuary.

The sanctuary is a major long-term feature.

Players can:

* Display collected creatures.
* Build habitats.
* Decorate environments.
* Interact with creatures.
* Unlock new areas.
* View creature development.
* Show visitors their sanctuary.

Creatures should use authored behaviours and animations.

The sanctuary should feel like a living environment rather than a static inventory screen.

Sanctuary customisation must not affect competitive creature statistics.

---

## 10. MULTIPLAYER AND COMPETITIVE SYSTEMS

Multiplayer is a later development phase.

It must not be simulated through fake local data.

Planned modes:

#### Friendly battles

Players challenge other players.

#### Ranked Arena

Competitive matchmaking and rating progression.

#### Asynchronous PvP

Players compete against saved defensive teams.

#### Championships

Scheduled competitive events.

#### Guilds

Players form groups and participate in shared activities.

#### Guild wars

A future large-scale competitive feature.

Competitive systems require server-side validation, secure matchmaking and reliable result storage.

Do not build fake matchmaking interfaces that suggest real online functionality exists when it does not.

---

## 11. PLAYER PROGRESSION

The player has an account-level progression system separate from creature levels.

Potential progression includes:

* Society rank.
* Story progression.
* Research reputation.
* Exploration achievements.
* Collection milestones.
* Competitive rank.
* Profile customisation.

Progression should reward different activities.

Do not make one activity the only efficient way to advance.

---

## 12. ECONOMY AND MONETISATION

### 12.1 Core currencies

Initial currencies:

#### Credits

Standard gameplay currency.

#### Research Materials

Used for creature development and research.

#### Prestige

Earned through competitive achievements and accomplishments.

Avoid introducing unnecessary currencies.

Every currency must have a clear purpose and reliable transaction history.

### 12.2 Monetisation philosophy

RELICBOUND is free to play with fair optional purchases.

Monetisation must not compromise competitive integrity.

Possible purchases:

* Creature cosmetics.
* Card artwork variants.
* Card frames.
* Battle effects.
* Sanctuary decorations.
* Profile customisation.
* Optional story expansions.
* Premium membership.

Do not sell direct competitive advantages.

Do not create artificial frustration to pressure purchases.

Do not make important story progression dependent on payment.

Avoid paid randomised creature packs in the initial design.

### 12.3 Payment architecture

Payments must be verified by trusted backend systems.

Never trust a client-side payment confirmation.

Web purchases may use Stripe.

If native App Store or Google Play distribution is introduced, implement the payment systems and policies required by those platforms.

All purchases and entitlements must be recorded securely.

---

## 13. USER INTERFACE AND EXPERIENCE

### 13.1 Design direction

RELICBOUND must have a premium visual identity.

The interface should feel modern, atmospheric and carefully designed.

Avoid generic game templates.

Avoid excessive gradients, clutter and unnecessary animations.

### 13.2 Main navigation

The proposed primary navigation is:

1. Home
2. Collection
3. Battle
4. Explore
5. Sanctuary
6. Profile

Navigation must adapt to available screen space.

Mobile interfaces should prioritise important actions and avoid overcrowding.

### 13.3 Main home screen

The home screen should provide:

* Player identity.
* Current Society rank.
* Featured creature.
* Important missions.
* Current events.
* Collection progress.
* Quick access to battles.
* Relevant notifications.

The home screen must not become a wall of unrelated cards.

### 13.4 Responsive layouts

Support:

* iPhone portrait.
* iPhone landscape.
* Android portrait.
* Android landscape.
* Tablets.
* Desktop browsers.

Portrait and landscape are both supported.

Battle layouts should make sensible use of landscape space while remaining usable in portrait.

### 13.5 Accessibility

Include:

* Readable typography.
* Adequate contrast.
* Touch-friendly controls.
* Reduced-motion support.
* Clear visual feedback.
* Colour-independent indicators.
* Appropriate sound controls.

Do not communicate essential information using colour alone.

---

## 14. AUDIO AND VISUAL EFFECTS

The game should use original or properly licensed audio.

Audio categories:

* Main soundtrack.
* Exploration ambience.
* Battle music.
* Creature sounds.
* Attack sounds.
* Ability sounds.
* Interface sounds.
* Victory and defeat sounds.

Visual effects include:

* Elemental particles.
* Ability effects.
* Environmental effects.
* Creature highlights.
* Evolution effects.
* Card presentation effects.

Effects must be optimised for mobile hardware.

Players should have controls for music, sound effects and other appropriate audio settings.

---

## 15. TECHNICAL ARCHITECTURE

### 15.1 Frontend

Use:

* HTML.
* CSS.
* JavaScript ES Modules.

Do not introduce a frontend framework or build system without a clear technical requirement and approval.

The project should remain suitable for GitHub Pages hosting.

### 15.2 PWA

RELICBOUND must be installable as a Progressive Web App.

Include:

* Web app manifest.
* Service worker.
* Application icons.
* Offline fallback.
* Asset caching.
* Versioned cache management.
* Install support where available.
* Appropriate mobile safe-area handling.

The application must work correctly when hosted under a GitHub Pages repository subdirectory.

Never assume the application is hosted at the domain root.

### 15.3 Local data

Use IndexedDB for appropriate local game data.

Local data may include:

* Settings.
* Cached content.
* Offline progress where supported.
* Temporary battle state.
* Non-authoritative player interface state.

Local data must not become the trusted authority for online rewards or competitive results.

### 15.4 Backend

Use Supabase for:

* Authentication.
* Player accounts.
* PostgreSQL data.
* Cloud saves.
* Creature ownership.
* Player progression.
* Secure game operations.
* Competitive records.
* Entitlements.

Use Edge Functions for trusted operations.

### 15.5 Security

Never expose:

* Supabase service-role keys.
* Stripe secret keys.
* Payment secrets.
* Administrative credentials.

Use Row Level Security.

Validate all important game operations server-side.

Validate player ownership before allowing creatures into teams or battles.

Use secure, auditable reward transactions.

### 15.6 Data-driven architecture

Creature data must be separate from rendering and battle logic.

Create reusable systems for:

* Creature definitions.
* Card definitions.
* Abilities.
* Elements.
* Rarities.
* Evolution.
* Battle rules.
* Rewards.
* Missions.
* Items.

Adding a new creature should not require rewriting the collection or battle engine.

### 15.7 Asset management

Use an organised asset structure.

Suggested structure:

assets/

* creatures/
    * mosskip/
        * mosskip-card.webp
        * mosskip-model.glb
        * mosskip-icon.webp
        * mosskip-animations/
    * cindrel/
    * noxling/
* cards/
    * frames/
    * effects/
* environments/
* icons/
* audio/
* ui/
* effects/

Use consistent naming conventions.

Use optimised formats.

Avoid unnecessarily large images and 3D assets.

All assets must be locally hosted or delivered through an approved controlled asset system.

---

## 16. INITIAL DATABASE DESIGN

The following is the proposed logical data model. Actual SQL schemas, relationships, constraints and policies must be documented in DATABASE_SCHEMA.md before implementation.

Potential tables:

* profiles
* player_settings
* creature_definitions
* player_creatures
* creature_abilities
* ability_definitions
* creature_evolutions
* player_teams
* player_team_members
* battle_sessions
* battle_actions
* battle_results
* player_inventory
* currency_ledger
* player_missions
* mission_progress
* player_discoveries
* player_sanctuaries
* sanctuary_items
* player_entitlements
* purchases
* competitive_ratings
* player_achievements

Important rules:

1. Player-owned data must be protected with RLS.
2. Static game definitions should be controlled by the game developer.
3. Competitive results must be validated.
4. Currency changes must be auditable.
5. Purchases must be verified.
6. Save migrations must be versioned.
7. Deleted or changed content must not silently destroy player progress.

Do not create every database table during the first development milestone.

Introduce database functionality when the relevant feature is ready.

---

## 17. DEVELOPMENT ROADMAP

RELICBOUND must be developed in controlled milestones.

### PHASE 1 — FOUNDATION

Build:

* Repository structure.
* Main application entry point.
* PWA foundation.
* Responsive interface.
* Main navigation.
* Design system.
* Asset loading system.
* Local save foundation.
* Basic documentation.

Deliverable: A working, installable application shell.

### PHASE 2 — CREATURE COLLECTION

Build:

* Creature data system.
* Initial 30 creature definitions.
* Starter selection.
* Card rendering system.
* Rarity frames.
* Elemental card presentation.
* Collection grid.
* Card inspection.
* Filters and sorting.
* Creature Codex.
* Local collection saving.

Deliverable: A functional card-led creature collection game.

### PHASE 3 — 3D CREATURE FOUNDATION

Build:

* 3D model loading.
* Creature viewer.
* Model lighting.
* Camera controls.
* Idle animations.
* Animation management.
* Asset optimisation.

Deliverable: Creatures can be viewed as animated 3D models.

### PHASE 4 — BATTLE ENGINE

Build:

* Tactical grid.
* Team selection.
* Turn order.
* Movement.
* Targeting.
* Basic attacks.
* Abilities.
* Elemental interactions.
* Status effects.
* Scripted opponents.
* Battle results.

Deliverable: Complete playable single-player battles.

### PHASE 5 — PROGRESSION

Build:

* Player progression.
* Creature experience.
* Creature levels.
* Ability development.
* Evolution.
* Rewards.
* Research progression.

Deliverable: A working progression loop.

### PHASE 6 — EXPLORATION

Build:

* Story chapters.
* Missions.
* Investigations.
* Expeditions.
* Discoveries.
* Events.
* Reward systems.

Deliverable: A meaningful single-player world.

### PHASE 7 — SANCTUARY

Build:

* Sanctuary environment.
* Creature habitats.
* Creature interactions.
* Decorations.
* Unlockable areas.

Deliverable: A personal space for collected creatures.

### PHASE 8 — ONLINE FOUNDATION

Build:

* Supabase integration.
* Authentication.
* Cloud saves.
* Server-side game operations.
* Secure rewards.
* Data validation.

Deliverable: Secure online player accounts.

### PHASE 9 — COMPETITIVE FEATURES

Build:

* Friendly battles.
* Matchmaking.
* Ranked Arena.
* Competitive ratings.
* Asynchronous PvP.
* Championships.

Deliverable: Real competitive multiplayer.

### PHASE 10 — COMMERCIAL RELEASE

Build:

* Payment integration.
* Entitlements.
* Store preparation.
* Privacy controls.
* Performance optimisation.
* Accessibility review.
* Security review.
* Release testing.

Deliverable: Production-ready release.

---

## 18. TESTING AND QUALITY REQUIREMENTS

Every significant system must have tests.

Required testing categories:

* Creature data validation.
* Card rendering.
* Collection ownership.
* Save and load.
* Save migrations.
* Battle calculations.
* Ability effects.
* Elemental interactions.
* Evolution requirements.
* Reward calculations.
* Currency transactions.
* Authentication.
* RLS policies.
* Offline behaviour.
* Responsive layouts.
* Mobile installation.
* Asset loading.
* Performance.

Competitive battle and economy calculations must have dedicated automated tests.

Do not mark a feature complete simply because its interface looks finished.

A feature is complete only when its underlying functionality works and has been tested.

---

## 19. DEVELOPMENT RULES FOR CLAUDE CODE

These instructions are mandatory.

### 19.1 General rules

* Read MASTER_SPECIFICATION.md before implementing features.
* Read CLAUDE.md before modifying the project.
* Inspect existing files before changing them.
* Preserve working functionality.
* Avoid unnecessary rewrites.
* Use modular, maintainable JavaScript.
* Keep documentation updated.
* Follow existing naming conventions.
* Do not introduce unnecessary dependencies.
* Do not fabricate completed features.
* Do not silently change established game rules.

### 19.2 Feature implementation

Before implementing a major feature:

1. Identify its dependencies.
2. Inspect existing architecture.
3. Explain the proposed implementation.
4. Identify files that need changing.
5. Implement in manageable steps.
6. Test the implementation.
7. Document important decisions.

Do not attempt to build every planned feature in one enormous change.

### 19.3 Design rules

* Follow the approved visual direction.
* Keep mobile usability central.
* Reuse design components.
* Maintain consistent spacing and typography.
* Avoid generic placeholder interfaces in completed features.
* Do not use temporary artwork as finished creature artwork.
* Do not introduce copyrighted material.

### 19.4 Backend and deployment rules

* Never expose secrets.
* Never bypass RLS.
* Never trust the client for competitive outcomes.
* Never pretend a backend operation succeeded.
* Never deploy a live database migration without explicit approval.
* Never deploy Edge Functions without explicit approval.
* Keep development and production environments separate.

### 19.5 No runtime AI

The finished game must not depend on generative AI.

Do not implement:

* AI chatbots.
* AI-generated missions.
* AI-generated creatures at runtime.
* AI-generated battles.
* AI-generated dialogue.
* AI-dependent NPC systems.

Conventional programmed opponent logic and scripted creature behaviours are permitted.

AI tools may be used during development to create static artwork or other development assets. Those assets must become ordinary project files. The shipped game must not need an AI provider or AI API.

---

## 20. PROJECT DOCUMENTATION

Maintain these supporting documents:

* MASTER_SPECIFICATION.md — authoritative game blueprint.
* CLAUDE.md — development instructions.
* README.md — project overview and setup.
* GAME_DESIGN.md — detailed gameplay systems.
* CREATURE_DATABASE.md — creature roster and definitions.
* BATTLE_SYSTEM.md — combat rules.
* PROGRESSION_SYSTEM.md — levelling and evolution.
* WORLD_AND_STORY.md — lore and narrative.
* UI_DESIGN_SYSTEM.md — visual and interaction rules.
* TECHNICAL_ARCHITECTURE.md — software architecture.
* DATABASE_SCHEMA.md — backend data design.
* DEVELOPMENT_ROADMAP.md — milestones and status.
* CHANGELOG.md — changes by version.

Update the appropriate documentation whenever a system changes.

The master specification should only change through deliberate, documented design decisions.

---

## 21. DEFINITION OF DONE

A feature is complete only when:

* Its requirements are satisfied.
* It works on supported mobile layouts.
* It does not break existing features.
* Data is saved correctly where required.
* Errors are handled appropriately.
* Security requirements are satisfied.
* Tests have passed.
* Documentation is updated.

A visually convincing mock-up is not a completed game feature.

---

## 22. FINAL PROJECT OBJECTIVE

RELICBOUND should ultimately become a complete, expandable creature-collection and tactical strategy game with:

* An original supernatural world.
* A substantial roster of unique creatures.
* Premium illustrated collectible cards.
* Animated 3D creatures.
* Deep tactical combat.
* Meaningful creature progression.
* Exploration and story.
* A personal sanctuary.
* Secure online accounts.
* Fair competitive multiplayer.
* A sustainable optional-purchase model.

The game must be built carefully, one stable milestone at a time.

The long-term objective is not simply to release a small playable prototype.

It is to establish the foundation for a polished, original game that can continue growing for years.

RELICBOUND — Discover what lies beyond The Veil.
