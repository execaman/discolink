# Changelog

## [7.0.1](https://github.com/execaman/discolink/compare/v7.0.0...v7.0.1) (2027-01-01)


### Bug Fixes

* **Queue:** remove current track if stopped in clear() ([#181](https://github.com/execaman/discolink/issues/181)) ([a8b9a6c](https://github.com/execaman/discolink/commit/a8b9a6c1c5b9c97ad663eab05238ee1bd16629d3))

## [7.0.0](https://github.com/execaman/discolink/compare/v6.3.0...v7.0.0) (2027-01-01)


### ⚠ BREAKING CHANGES

* **VoiceManager:** replace voice internals with internal queue hooks
* **Queue:** replace 'jump' with 'play'
* **Queue:** replace 'previousTracks' and 'tracks' with 'history' and 'upcoming'

### Features

* **Player:** add 'add' and 'addRelated' methods ([5826a13](https://github.com/execaman/discolink/commit/5826a13b685deeab7f6796d0cfc29744657ab3c4))
* **Player:** add 'jump' method for queue index navigation ([5826a13](https://github.com/execaman/discolink/commit/5826a13b685deeab7f6796d0cfc29744657ab3c4))
* **Player:** add 'remove' and 'clearQueue' methods ([5826a13](https://github.com/execaman/discolink/commit/5826a13b685deeab7f6796d0cfc29744657ab3c4))
* **PlayerOptions:** add 'remoteSyncDelay' and 'relocationDelay' options ([36edb6b](https://github.com/execaman/discolink/commit/36edb6b64e2210e72621c4d3745fbf23effd93dd))
* **PlayerOptions:** add 'useSameNode' option ([36edb6b](https://github.com/execaman/discolink/commit/36edb6b64e2210e72621c4d3745fbf23effd93dd))
* **Queue:** add 'startTime', 'endTime', and 'noReplace' options to 'play' ([ca76b3a](https://github.com/execaman/discolink/commit/ca76b3a9f37ebc0e2065caf466a1f135d0beaadd))
* **Track:** add 'position' and 'formattedPosition' properties ([ca76b3a](https://github.com/execaman/discolink/commit/ca76b3a9f37ebc0e2065caf466a1f135d0beaadd))


### Bug Fixes

* **Player:** apply play options when starting a stopped queue ([5826a13](https://github.com/execaman/discolink/commit/5826a13b685deeab7f6796d0cfc29744657ab3c4))
* **Player:** preserve existing queue context on 'play' ([5826a13](https://github.com/execaman/discolink/commit/5826a13b685deeab7f6796d0cfc29744657ab3c4))
* **Queue:** handle queue repeat and autoplay after track end ([ca76b3a](https://github.com/execaman/discolink/commit/ca76b3a9f37ebc0e2065caf466a1f135d0beaadd))
* **Queue:** preserve upcoming positions when removing current track ([ca76b3a](https://github.com/execaman/discolink/commit/ca76b3a9f37ebc0e2065caf466a1f135d0beaadd))
* **VoiceManager:** serialize voice updates per guild ([918ddbd](https://github.com/execaman/discolink/commit/918ddbd9e79688f0336f636d41323ffc34e5c11c))


### Code Refactoring

* **Queue:** replace 'jump' with 'play' ([ca76b3a](https://github.com/execaman/discolink/commit/ca76b3a9f37ebc0e2065caf466a1f135d0beaadd))
* **Queue:** replace 'previousTracks' and 'tracks' with 'history' and 'upcoming' ([ca76b3a](https://github.com/execaman/discolink/commit/ca76b3a9f37ebc0e2065caf466a1f135d0beaadd))
* **VoiceManager:** replace voice internals with internal queue hooks ([918ddbd](https://github.com/execaman/discolink/commit/918ddbd9e79688f0336f636d41323ffc34e5c11c))

## [6.3.0](https://github.com/execaman/discolink/compare/v6.2.1...v6.3.0) (2026-12-25)


### Features

* **PlayerOptions:** add optional 'autoFetchInfo' boolean ([#170](https://github.com/execaman/discolink/issues/170)) ([787db0c](https://github.com/execaman/discolink/commit/787db0ceb427ef94473c76f96c190564154860a8))
* **QueueManager:** emit and return sync/relocate op reports ([#176](https://github.com/execaman/discolink/issues/176)) ([603a4cd](https://github.com/execaman/discolink/commit/603a4cdac735b76edcc339966893e4da56bcf967))
* **Track:** add 'uid' prop ([#174](https://github.com/execaman/discolink/issues/174)) ([20b72cc](https://github.com/execaman/discolink/commit/20b72cc3cea0b674836d136dbec62eb1653c135a))
* **VoiceState:** add token, endpoint, and sessionId props ([#175](https://github.com/execaman/discolink/issues/175)) ([5f92eec](https://github.com/execaman/discolink/commit/5f92eec7367cd93cbe1d3c812a7954fdef17a111))


### Bug Fixes

* **exports:** do not export symbols ([#169](https://github.com/execaman/discolink/issues/169)) ([caeeb59](https://github.com/execaman/discolink/commit/caeeb59e2e8352d6e79392bd58e096d82db59017))
* **Node:** harden state transition ([#172](https://github.com/execaman/discolink/issues/172)) ([3ae5249](https://github.com/execaman/discolink/commit/3ae52498b6d6edc1cdf5a4e468d56f7942ae4370))
* **Player:** use the same node for queue create as search ([#173](https://github.com/execaman/discolink/issues/173)) ([668ceb9](https://github.com/execaman/discolink/commit/668ceb9f4c3a48dc2e9c62f0b5df192a4cfeb3e3))
* **Queue:** throw if instance is unusable in sync() ([603a4cd](https://github.com/execaman/discolink/commit/603a4cdac735b76edcc339966893e4da56bcf967))

## [6.2.1](https://github.com/execaman/discolink/compare/v6.2.0...v6.2.1) (2026-12-03)


### Bug Fixes

* **regex:** update to match stage channel endpoints ([#162](https://github.com/execaman/discolink/issues/162)) ([b4a4d72](https://github.com/execaman/discolink/commit/b4a4d72ba505b5ba4a7a57bd08f530a9fa22e49d))

## [6.2.0](https://github.com/execaman/discolink/compare/v6.1.1...v6.2.0) (2026-11-21)


### Features

* **Player:** add node and voice penalty options ([#151](https://github.com/execaman/discolink/issues/151)) ([7c19ef1](https://github.com/execaman/discolink/commit/7c19ef18c9ea2ed0f4e48196aaef7ad1f81b477d))
* **VoiceRegion:** add 'windowSize' getter and hasNode(), getMedianPing() ([7c19ef1](https://github.com/execaman/discolink/commit/7c19ef18c9ea2ed0f4e48196aaef7ad1f81b477d))


### Bug Fixes

* **NodeManager:** always sort nodes without data last in relevant() ([7c19ef1](https://github.com/execaman/discolink/commit/7c19ef18c9ea2ed0f4e48196aaef7ad1f81b477d))
* **Node:** use performance instead of Date for ping ([#152](https://github.com/execaman/discolink/issues/152)) ([172a846](https://github.com/execaman/discolink/commit/172a846a8f3f42b4951274c32290d84c118b3707))
* **VoiceRegion:** return -1 for insufficient ping data ([7c19ef1](https://github.com/execaman/discolink/commit/7c19ef18c9ea2ed0f4e48196aaef7ad1f81b477d))

## [6.1.1](https://github.com/execaman/discolink/compare/v6.1.0...v6.1.1) (2026-11-02)


### Bug Fixes

* **Queue:** do not stop or move the only current track on next() ([#144](https://github.com/execaman/discolink/issues/144)) ([2bb82b2](https://github.com/execaman/discolink/commit/2bb82b22531d3a0fbbf6ea4a076cf70cba9aeb63))

## [6.1.0](https://github.com/execaman/discolink/compare/v6.0.0...v6.1.0) (2026-10-26)


### Features

* **VoiceRegion:** add 'exclude' param to getRelevantNode() ([c846ad5](https://github.com/execaman/discolink/commit/c846ad5b864c69b5c7ebd760b467c402288731f2))
* **VoiceState:** make 'name' param optional for changeNode() ([#140](https://github.com/execaman/discolink/issues/140)) ([c846ad5](https://github.com/execaman/discolink/commit/c846ad5b864c69b5c7ebd760b467c402288731f2))


### Bug Fixes

* **VoiceManager:** cleanup properly on errs from forwardVoiceUpdate() ([#139](https://github.com/execaman/discolink/issues/139)) ([5856743](https://github.com/execaman/discolink/commit/5856743a5e277a583a35f4384e832c418ec3cf82))

## [6.0.0](https://github.com/execaman/discolink/compare/v5.6.0...v6.0.0) (2026-10-11)


### ⚠ BREAKING CHANGES

* **Player:** remove 'inQueue' flag from track events ([#130](https://github.com/execaman/discolink/issues/130))
* **VoiceState:** remove destroy() method
* **VoiceManager:** remove destroy() method
* **Player:** remove voiceDestroy event ([#129](https://github.com/execaman/discolink/issues/129))

### Features

* **Player:** best-effort orphan remote player prevention ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))
* **Queue:** add 'unusable' and 'destroying' props ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))
* **QueueManager:** make sync() idempotent ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))
* **VoiceState:** add 'unusable' prop ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))


### Bug Fixes

* **Player:** remove 'inQueue' flag from track events ([#130](https://github.com/execaman/discolink/issues/130)) ([6b7239c](https://github.com/execaman/discolink/commit/6b7239c2e9acd11972dbcc63ef6e90a07817541b))
* **Player:** remove voiceDestroy event ([#129](https://github.com/execaman/discolink/issues/129)) ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))
* **VoiceManager:** remove destroy() method ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))
* **VoiceState:** remove destroy() method ([8cd7c47](https://github.com/execaman/discolink/commit/8cd7c47bb4a65405d86bf918d436c61ceadf000d))

## [5.6.0](https://github.com/execaman/discolink/compare/v5.5.0...v5.6.0) (2026-10-04)


### Features

* **Player:** add 'node' prop on search results ([#122](https://github.com/execaman/discolink/issues/122)) ([df794c2](https://github.com/execaman/discolink/commit/df794c25cfc0f661f13821819192e60f4c0f232e))
* **Player:** add getQueue(guildId, error) overload ([df794c2](https://github.com/execaman/discolink/commit/df794c25cfc0f661f13821819192e60f4c0f232e))


### Bug Fixes

* **Player:** throw early on invalid clientId arg for init() ([df794c2](https://github.com/execaman/discolink/commit/df794c25cfc0f661f13821819192e60f4c0f232e))
* **validation:** refactor certain checks based on context ([#125](https://github.com/execaman/discolink/issues/125)) ([3a4811b](https://github.com/execaman/discolink/commit/3a4811bc8868d3846e15e5ca1ac3a38c1f070644))
* **VoiceManager:** connect node without waiting ([#124](https://github.com/execaman/discolink/issues/124)) ([c59cb0e](https://github.com/execaman/discolink/commit/c59cb0ecfda5fc3367d39d088069e79afb8dc76d))

## [5.5.0](https://github.com/execaman/discolink/compare/v5.4.1...v5.5.0) (2026-09-19)


### Features

* **REST:** add 'node' prop on errors ([#116](https://github.com/execaman/discolink/issues/116)) ([b35c3eb](https://github.com/execaman/discolink/commit/b35c3eb77605de50f52da6b9b2057e66ec23a646))


### Bug Fixes

* **VoiceManager:** add early return condition in connect() ([#118](https://github.com/execaman/discolink/issues/118)) ([ec8ec4a](https://github.com/execaman/discolink/commit/ec8ec4ad2ff7e44d1f003cb79da9c86059f04d84))

## [5.4.1](https://github.com/execaman/discolink/compare/v5.4.0...v5.4.1) (2026-08-28)


### Bug Fixes

* **VoiceManager:** correct when voice connect/disconnect events should emit ([9ec8a47](https://github.com/execaman/discolink/commit/9ec8a47e3662528981b5897fc1f040f8693527da))

## [5.4.0](https://github.com/execaman/discolink/compare/v5.3.0...v5.4.0) (2026-08-25)


### Features

* **VoiceManager:** rework voice update handling ([#106](https://github.com/execaman/discolink/issues/106)) ([d5ef0a0](https://github.com/execaman/discolink/commit/d5ef0a0d4a7fdce1bc6362084eb940337921e144))
* **VoiceManager:** emit disconnect event instead of destroying ([d5ef0a0](https://github.com/execaman/discolink/commit/d5ef0a0d4a7fdce1bc6362084eb940337921e144))
* **VoiceState:** add 'joined' prop and reconnect() method ([d5ef0a0](https://github.com/execaman/discolink/commit/d5ef0a0d4a7fdce1bc6362084eb940337921e144))
* **QueueManager:** finish queue with reason instead of destroying ([d5ef0a0](https://github.com/execaman/discolink/commit/d5ef0a0d4a7fdce1bc6362084eb940337921e144))
* **Typings:** add 'QueueEndReason' enum and missing complementary types ([d5ef0a0](https://github.com/execaman/discolink/commit/d5ef0a0d4a7fdce1bc6362084eb940337921e144))

## [5.3.0](https://github.com/execaman/discolink/compare/v5.2.0...v5.3.0) (2026-07-26)


### Features

* **FilterManager:** add 'current' prop for active filters ([#93](https://github.com/execaman/discolink/issues/93)) ([82cd748](https://github.com/execaman/discolink/commit/82cd748ab3c04ab1b05b4e7f3113a300583595a3))


### Bug Fixes

* **NodeManager:** sort nodes without stats last in relevant() ([#92](https://github.com/execaman/discolink/issues/92)) ([78900aa](https://github.com/execaman/discolink/commit/78900aa54be943faf1c4c6713230358ba3c525c3))

## [5.2.0](https://github.com/execaman/discolink/compare/v5.1.0...v5.2.0) (2026-07-12)


### Features

* export everything ([#81](https://github.com/execaman/discolink/issues/81)) ([a1e3e74](https://github.com/execaman/discolink/commit/a1e3e740077c9489e5e18b6a877e32a7d447240b))

## [5.1.0](https://github.com/execaman/discolink/compare/v5.0.0...v5.1.0) (2026-06-23)


### Features

* **Player:** make init nodes optional ([#72](https://github.com/execaman/discolink/issues/72)) ([a714371](https://github.com/execaman/discolink/commit/a714371acad469f7ffd71185e03875a8025be61f))
* **Player:** optional 'nodes' param for init() ([a714371](https://github.com/execaman/discolink/commit/a714371acad469f7ffd71185e03875a8025be61f))

## [5.0.0](https://github.com/execaman/discolink/compare/v4.7.0...v5.0.0) (2026-06-06)


### ⚠ BREAKING CHANGES

* **Plugins:** all built-in plugins have been removed
* **Plugins:** enforce structure via interface instead of class ([#68](https://github.com/execaman/discolink/issues/68))

### Features

* **Functions:** add isPlugin() for plugin validation ([e2e2718](https://github.com/execaman/discolink/commit/e2e271871b682b97879153a06bc3a5f71d01651b))
* **Plugins:** enforce structure via interface instead of class ([#68](https://github.com/execaman/discolink/issues/68)) ([e2e2718](https://github.com/execaman/discolink/commit/e2e271871b682b97879153a06bc3a5f71d01651b))

## [4.7.0](https://github.com/execaman/discolink/compare/v4.6.2...v4.7.0) (2026-05-18)


### Features

* **Managers:** expose queue and voice manager caches ([#65](https://github.com/execaman/discolink/issues/65)) ([8468a73](https://github.com/execaman/discolink/commit/8468a7395ff6fe7d5574e7e4bf457e91a6dad73e))
* **Queue:** typed track user data param for 'add' methods ([#63](https://github.com/execaman/discolink/issues/63)) ([aa7bb18](https://github.com/execaman/discolink/commit/aa7bb188f06295a36616ec5301fde272e0a22378))

## [4.6.2](https://github.com/execaman/discolink/compare/v4.6.1...v4.6.2) (2026-05-09)


### Bug Fixes

* package metadata ([#61](https://github.com/execaman/discolink/issues/61)) ([eee5953](https://github.com/execaman/discolink/commit/eee59535c7333dca41adc99402d9fcf2cd043380))

## [4.6.1](https://github.com/execaman/discolink/compare/v4.6.0...v4.6.1) (2026-04-16)


### Bug Fixes

* **VoiceRegion:** use stats interval from default node options ([#51](https://github.com/execaman/discolink/issues/51)) ([4c91117](https://github.com/execaman/discolink/commit/4c91117f05405b6cc91eae6de3a146aba30ef1d5))

## [4.6.0](https://github.com/execaman/discolink/compare/v4.5.0...v4.6.0) (2026-04-06)


### Features

* **QueueManager:** new arg 'inQueue' for track events ([62ad965](https://github.com/execaman/discolink/commit/62ad965dde4e19dbfd6d2e7844a2b71c6fe94484))
* **QueueManager:** prefer local track objects in events ([#48](https://github.com/execaman/discolink/issues/48)) ([62ad965](https://github.com/execaman/discolink/commit/62ad965dde4e19dbfd6d2e7844a2b71c6fe94484))

## [4.5.0](https://github.com/execaman/discolink/compare/v4.4.0...v4.5.0) (2026-03-23)


### Features

* **VoiceRegion:** add forgetAllNodes() method ([ebf4357](https://github.com/execaman/discolink/commit/ebf435781485795c35e73d0e1c54558a377daa20))
* **VoiceRegion:** improve latency based node selection ([#46](https://github.com/execaman/discolink/issues/46)) ([ebf4357](https://github.com/execaman/discolink/commit/ebf435781485795c35e73d0e1c54558a377daa20))


### Bug Fixes

* **QueueManager:** do not add ineligible queue load to node in relocate() ([#44](https://github.com/execaman/discolink/issues/44)) ([8d11e02](https://github.com/execaman/discolink/commit/8d11e026a6bb300c9d037002d0606f0503789862))

## [4.4.0](https://github.com/execaman/discolink/compare/v4.3.0...v4.4.0) (2026-03-16)


### Features

* **QueueManager:** account for different loads in relocate() ([00445b3](https://github.com/execaman/discolink/commit/00445b390958ffed501c5021174a4b70af4126c1))
* **QueueManager:** improve sync and relocate methods ([#42](https://github.com/execaman/discolink/issues/42)) ([00445b3](https://github.com/execaman/discolink/commit/00445b390958ffed501c5021174a4b70af4126c1))


### Bug Fixes

* **QueueManager:** make relocate() send requests sequentially ([00445b3](https://github.com/execaman/discolink/commit/00445b390958ffed501c5021174a4b70af4126c1))
* **QueueManager:** make remote sync() send requests sequentially ([00445b3](https://github.com/execaman/discolink/commit/00445b390958ffed501c5021174a4b70af4126c1))

## [4.3.0](https://github.com/execaman/discolink/compare/v4.2.0...v4.3.0) (2026-03-06)


### Features

* **VoiceCloseCodes:** add enum for DAVE protocol required ([5891b91](https://github.com/execaman/discolink/commit/5891b91122b5fef950064fc93853ca995b489183))


### Bug Fixes

* **REST:** format error response correctly ([584aea9](https://github.com/execaman/discolink/commit/584aea90839e7b9d50d97f8e6d67563797f743e1))

## [4.2.0](https://github.com/execaman/discolink/compare/v4.1.0...v4.2.0) (2026-02-28)


### Features

* **voice:** include channelId required for DAVE ([#34](https://github.com/execaman/discolink/issues/34)) ([782d686](https://github.com/execaman/discolink/commit/782d686caca9e87178df849508960e90cc98dab7))

## [4.1.0](https://github.com/execaman/discolink/compare/v4.0.0...v4.1.0) (2026-02-25)


### Features

* **HttpStatusCode:** add some http status codes ([d9c88bf](https://github.com/execaman/discolink/commit/d9c88bf2749bdd6df6c29c896eeb0e383fdf930e))
* **Queue:** add 'clear' method ([4f0f32c](https://github.com/execaman/discolink/commit/4f0f32c7a2f7b0bbe2beb731997e8d391bb16f32))
* **RequestOptions:** add 'headers' field ([d9c88bf](https://github.com/execaman/discolink/commit/d9c88bf2749bdd6df6c29c896eeb0e383fdf930e))
* **REST:** replace axios with native fetch ([#35](https://github.com/execaman/discolink/issues/35)) ([d9c88bf](https://github.com/execaman/discolink/commit/d9c88bf2749bdd6df6c29c896eeb0e383fdf930e))


### Bug Fixes

* **FilterManager:** use object has-own instead of 'in' for has() ([1f8fac9](https://github.com/execaman/discolink/commit/1f8fac9dd05a430a8739ba418fa079e5ecd511e8))
* **LavaLyrics:** mark plugin name as readonly ([7d31e17](https://github.com/execaman/discolink/commit/7d31e1793284fd1f8a08d1c7720123c222d20ea3))
* **NodeManager:** prevent deletion of nodes with active queues ([ccff57d](https://github.com/execaman/discolink/commit/ccff57d60478c91104e3c376df2da6d84228cf77))
* **Queue:** allow remove() to remove current track if queue is stopped ([71af92d](https://github.com/execaman/discolink/commit/71af92df95c2296c908fe59d7978db59bd77d7fc))

## [4.0.0](https://github.com/execaman/discolink/compare/v3.0.0...v4.0.0) (2026-02-19)


### ⚠ BREAKING CHANGES

* **Plugins:** improve event system ([#32](https://github.com/execaman/discolink/issues/32))

### Features

* **Plugins:** improve event system ([#32](https://github.com/execaman/discolink/issues/32)) ([3bdbd90](https://github.com/execaman/discolink/commit/3bdbd90dc896ea4f09b0afbcbfcd44b8ce90bb00))
* **types:** add commonly used augmentable types ([#31](https://github.com/execaman/discolink/issues/31)) ([f211709](https://github.com/execaman/discolink/commit/f211709f55ca39f157fe034b378b7cab7b518f86))


### Bug Fixes

* **isArray:** no implicit non-empty check when check is a predicate ([#29](https://github.com/execaman/discolink/issues/29)) ([547006a](https://github.com/execaman/discolink/commit/547006a4ac5389b108ad9d3964f6867fc7d36c5f))

## [3.0.0](https://github.com/execaman/discolink/compare/v2.1.0...v3.0.0) (2026-02-15)


### ⚠ BREAKING CHANGES

* typings and queue sync ([#27](https://github.com/execaman/discolink/issues/27))

### Bug Fixes

* typings and queue sync ([#27](https://github.com/execaman/discolink/issues/27)) ([2821059](https://github.com/execaman/discolink/commit/28210592f38ee2acdbeb4bdb1b04e602f67bbcba))

## [2.1.0](https://github.com/execaman/discolink/compare/v2.0.1...v2.1.0) (2026-02-15)


### Features

* **Player:** add options to toggle queue sync and relocation ([ef33034](https://github.com/execaman/discolink/commit/ef3303489c7971a4b248996d672afb85d2850e18))
* queue sync and relocation options ([#26](https://github.com/execaman/discolink/issues/26)) ([ef33034](https://github.com/execaman/discolink/commit/ef3303489c7971a4b248996d672afb85d2850e18))
* **Queue:** implement sync method ([ef33034](https://github.com/execaman/discolink/commit/ef3303489c7971a4b248996d672afb85d2850e18))
* **QueueManager:** implement sync and relocate methods ([ef33034](https://github.com/execaman/discolink/commit/ef3303489c7971a4b248996d672afb85d2850e18))
* **VoiceState:** new property for 'disconnected' state ([#25](https://github.com/execaman/discolink/issues/25)) ([4fb06a0](https://github.com/execaman/discolink/commit/4fb06a04badd8019a02c242e1b7b8842d6d0c911))


### Bug Fixes

* **Node:** prevent immediate connect on initial failure ([#23](https://github.com/execaman/discolink/issues/23)) ([3d5bd22](https://github.com/execaman/discolink/commit/3d5bd227f4c87753bb5e0977089284614dc16cb1))

## [2.0.1](https://github.com/execaman/discolink/compare/v2.0.0...v2.0.1) (2026-02-04)


### Bug Fixes

* **Queue:** do not construct if one already exists ([5eb1036](https://github.com/execaman/discolink/commit/5eb10361e1b3a7928cfb5b8cebdbab32de02b096))

## [2.0.0](https://github.com/execaman/discolink/compare/v1.3.0...v2.0.0) (2026-02-03)


### ⚠ BREAKING CHANGES

* **Plugins:** better plugin system ([#11](https://github.com/execaman/discolink/issues/11))
* **Player:** removed `relocateQueues` option ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **Player:** removed `nodes` and `plugins` from instance options ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **Player:** renamed `initialized` property to `ready` ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **REST:** removed `retryLimit` option ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **REST:** removed request queue and `dropSessionRequests()` ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **Node:** removed `handshakeTimeout` property ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **FilterManager:** removed `data` property ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **QueueManager:** removed `cache` and `relocate()` ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **VoiceManager:** removed `cache` property ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **VoiceManager:** removed queue auto-destroy feature on guild/channel delete ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **NodeManager:** removed queue auto-relocation feature on close/disconnect ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **VoiceRegion:** removed `nodes` property ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **VoiceRegion:** `getAveragePing()` now returns `null` for insufficient data ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **VoiceState:** removed `valid`, `sessionId`, `token`, `endpoint`, `muted`, `deafened`, and `reconnect()` ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))

### Features

* **Plugins:** better plugin system ([#11](https://github.com/execaman/discolink/issues/11)) ([e0a791e](https://github.com/execaman/discolink/commit/e0a791e54adae982cbc97a921231801b5b28c888))
* **Player:** `autoInit` option to control initialization ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **REST:** directly usable common http methods ([#16](https://github.com/execaman/discolink/issues/16)) ([0415148](https://github.com/execaman/discolink/commit/04151484d41d808f408d079eee39bc08db7e3c81))
* **Node:** `reconnectLimit` can now be an integer, 0 for none, positive for limit, negative for no limit ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **Node:** exposed `reconnectLimit` property ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **NodeManager:** exposed `metrics` and `supports()` ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **REST:** exposed `baseUrl` and `userAgent` properties ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **FilterManager:** included `pluginFilters` as a valid filter key ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **FilterManager:** added clear filter types `native` and `plugin` for `clear()` ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))


### Bug Fixes

* **Node:** record timestamp before sending ping ([#15](https://github.com/execaman/discolink/issues/15)) ([b510b3c](https://github.com/execaman/discolink/commit/b510b3cc75caee2de0b4c69cccfdfc00ede5b5df))
* **Node:** persist `sessionId` when reconnecting ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))
* **Playlist:** mandate track(s) in raw api data ([e5077c2](https://github.com/execaman/discolink/commit/e5077c2f8a49fe258bb1aefe9b7047b4eb320e73))

## [1.3.0](https://github.com/execaman/discolink/compare/v1.2.1...v1.3.0) (2025-11-14)


### Features

* **Node:** immediate connect attempt before reconnect cycle ([#8](https://github.com/execaman/discolink/issues/8)) ([d5ee6b5](https://github.com/execaman/discolink/commit/d5ee6b5677d69f1e52368c6c1e158a521b694a0a))


### Bug Fixes

* **VoiceRegionIdRegex:** redos vulnerability ([#10](https://github.com/execaman/discolink/issues/10)) ([4188355](https://github.com/execaman/discolink/commit/418835559863d588414ae82ce3cd29a73e347e9f))

## [1.2.1](https://github.com/execaman/discolink/compare/v1.2.0...v1.2.1) (2025-10-19)


### Bug Fixes

* **FilterManager:** do not allow getting pluginFilters ([#6](https://github.com/execaman/discolink/issues/6)) ([446538c](https://github.com/execaman/discolink/commit/446538c4027946c05ef9bf817dc53bf4d040c121))
* **voice:** do not destroy on arbitrary close codes ([#4](https://github.com/execaman/discolink/issues/4)) ([d11225e](https://github.com/execaman/discolink/commit/d11225eebb015ef1082705cecdbf6f4365e5d560))

## [1.2.0](https://github.com/execaman/discolink/compare/1.1.0...v1.2.0) (2025-10-09)

### Features

- auto-destroy player on guild or channel delete ([#2](https://github.com/execaman/discolink/issues/2)) ([20398ad](https://github.com/execaman/discolink/commit/20398adc78a436267a51065214f3bc5c6efe71d5))
