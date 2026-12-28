// Astartes Forge 4.2 preview. Concise reference cards, not roster selections.
// See docs/NECRONS-v4.2.md for sources, scope and validation.
(function(global){
  'use strict';
  const base=global.ASTARTES_RULES_LIBRARY;
  const copy=value=>JSON.parse(JSON.stringify(value));
  const key=base.normalise;
  const armyRules=[
    {kind:'army',name:'Reanimation Protocols',text:'At the end of your Command phase each friendly unit on the battlefield with this ability heals D3 wounds.'},
    {kind:'army',name:'Strategic Commander',text:'Gain 1 CP at the start of each battle round if your Warlord has this ability.'}
  ];
  // e: name, points, effect. s: name, CP, timing, target/trigger, effect.
  const cards=[
    {
      "name": "Awakened Dynasty",
      "dp": 3,
      "disposition": "Take and Hold / Priority Assets",
      "e": [
        [
          "Veil of Darkness",
          20,
          "Once per army per battle, at enemy turn end, send the unengaged unit to Strategic Reserves. It gains Deep Strike until your next Shooting phase and must ingress in your next Movement phase, even on turn one."
        ],
        [
          "Nether-realm Casket",
          20,
          "While leading, grant Stealth to the unit."
        ],
        [
          "Phasal Subjugator (Aura)",
          35,
          "Non-Character Necrons units within 6\" gain +1 to hit."
        ],
        [
          "Enaegic Dermal Bond",
          30,
          "Bearer gains Feel No Pain 4+."
        ]
      ],
      "s": [
        [
          "Protocol of the Eternal Revenant",
          1,
          "Any phase",
          "Just destroyed Necrons Infantry Character",
          "Once per model per battle, return alone at phase end, unengaged near the loss point, with half wounds and starting strength one."
        ],
        [
          "Protocol of the Undying Legions",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Unit losing models to the just-resolved attack",
          "Reanimate D3 wounds, or D3+1 with a Necrons Character leading."
        ],
        [
          "Protocol of the Hungry Void",
          1,
          "Fight phase",
          "Unit yet to fight",
          "Melee gains +1 Strength this phase. With a Character leading, also improve AP by one, non-stacking."
        ],
        [
          "Protocol of the Sudden Storm",
          1,
          "Your Movement phase",
          "Necrons unit",
          "Assault until turn end. If Character-led, reroll Advances this phase."
        ],
        [
          "Protocol of the Conquering Tyrant",
          1,
          "Your Shooting phase",
          "Unit yet to shoot",
          "At half range or closer reroll hit rolls of one this phase, or any hits if Character-led."
        ],
        [
          "Protocol of the Vengeful Stars",
          2,
          "Your opponent’s Shooting phase",
          "Character unit within 6\" of a just-destroyed friendly Necrons unit",
          "After attacks finish, shoot back at the killer if eligible."
        ]
      ],
      "rule": "Command Protocols",
      "summary": "Led by a Necrons Character: attacks gain +1 to hit."
    },
    {
      "name": "Annihilation Legion",
      "dp": 2,
      "disposition": "Purge the Foe",
      "e": [
        [
          "Eternal Madness",
          20,
          "In melee, each slain model in the unit that has yet to fight can fight after the attacker on 4+ before removal."
        ],
        [
          "Ingrained Superiority",
          5,
          "Critical wounds by the unit improve AP by one."
        ],
        [
          "Soulless Reaper",
          15,
          "Destroyer Cult bearer. On 3+ an engaged enemy attempting Fall Back must remain stationary instead."
        ],
        [
          "Eldritch Nightmare",
          10,
          "Destroyer Cult bearer. Enemies engaged with the bearer test for Battle-shock at Fight phase start."
        ]
      ],
      "s": [
        [
          "Masks of Death",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted Destroyer Cult or Flayed Ones",
          "Incoming hit rolls suffer −1 this phase."
        ],
        [
          "The Spoor of Frailty",
          1,
          "Your Shooting phase or the Fight phase",
          "Destroyer Cult or Flayed Ones yet to act",
          "This phase gain +1 to hit below starting strength and also +1 to wound below half strength."
        ],
        [
          "Murderous Reanimation",
          1,
          "Fight phase",
          "Destroyer Cult or Flayed Ones just destroying or reducing an enemy below half",
          "Trigger Reanimation Protocols."
        ],
        [
          "Pitiless Hunters",
          1,
          "Fight phase",
          "Destroyer Cult or Flayed Ones yet to fight",
          "Pile in and consolidate up to 6\" this phase."
        ],
        [
          "Blood-Fuelled Cruelty",
          1,
          "Your opponent’s Movement phase",
          "Destroyer Cult or Flayed Ones engaged at phase start with an enemy that just fell back",
          "On 2–5 deal D3 mortal wounds, on 6 deal three. May then move normally as close as possible to that enemy."
        ],
        [
          "Insanity’s Ire",
          1,
          "Your opponent’s Shooting phase",
          "Unengaged Destroyer Cult or Flayed Ones after the attacker shoots them",
          "Surge up to D6\"."
        ]
      ],
      "rule": "Annihilation Protocol",
      "summary": "Destroyer Cult and Flayed Ones reroll charges and add one against a target below half strength. Destroyer Cult improves ranged AP by one against the closest eligible target. Nekrosor Ammentar gains Strategic Commander."
    },
    {
      "name": "Canoptek Court",
      "dp": 2,
      "disposition": "Take and Hold",
      "e": [
        [
          "Dimensional Sanctum",
          20,
          "Cryptek bearer. Unit gains Infiltrators."
        ],
        [
          "Hyperphasic Fulcrum",
          15,
          "Cryptek bearer. While leading wholly inside the matrix, the unit rerolls wound rolls of one."
        ],
        [
          "Autodivinator",
          15,
          "Cryptek bearer. When an enemy ability generates CP, gain one CP on 2+."
        ],
        [
          "Metalodermal Tesla Weave",
          10,
          "Cryptek bearer. Once per phase when charged, deal D3 mortal wounds to the charging unit on 2–5 or three on 6."
        ]
      ],
      "s": [
        [
          "Curse of the Cryptek",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Cryptek slain by the resolved attacks",
          "Canoptek models gain +1 to hit and wound against the killer for the battle."
        ],
        [
          "Cynosure of Eradication",
          2,
          "The start of your Shooting phase or Fight phase",
          "Cryptek or Canoptek unit wholly inside the matrix",
          "Cryptek and Canoptek models gain Devastating Wounds this phase."
        ],
        [
          "Solar Pulse",
          1,
          "Start of your Shooting phase",
          "Cryptek model",
          "Pick an objective within 18\". Necrons ignore cover against units in range of it this phase."
        ],
        [
          "Reactive Subroutines",
          1,
          "Your opponent’s Movement phase",
          "Canoptek unit within 8\" of an enemy after its normal move, advance or fall back",
          "Make a normal move up to 6\"."
        ],
        [
          "Countertemporal Shift",
          1,
          "Your opponent’s Shooting phase",
          "Targeted Canoptek unit",
          "Only models within 18\" may target it with ranged attacks this phase."
        ],
        [
          "Suboptimal Facade",
          1,
          "Your opponent’s Charge phase",
          "Canoptek charge target wholly inside the matrix",
          "Activate Reanimation Protocols."
        ]
      ],
      "rule": "Power Matrix",
      "summary": "Cryptek and Canoptek units reroll hit rolls of one, or all hits if wholly inside the matrix. Always include your deployment zone. Check no man's land and enemy deployment separately each phase start, adding each zone for that phase if you hold at least half its objectives."
    },
    {
      "name": "Obeisance Phalanx",
      "dp": 2,
      "disposition": "Disruption",
      "e": [
        [
          "Honourable Combatant",
          10,
          "Overlord bearer. When the unit destroys a Character unit, the opponent loses one available CP."
        ],
        [
          "Unflinching Will",
          20,
          "Overlord bearer. Melee gains Precision and Anti-Infantry 5+."
        ],
        [
          "Warrior Noble",
          15,
          "Overlord bearer. Melee attacks against the unit suffer −1 to hit."
        ],
        [
          "Eternal Conqueror",
          25,
          "Overlord bearer. Unit rerolls hits against enemies on objectives."
        ]
      ],
      "s": [
        [
          "Your Time Is Nigh",
          1,
          "Any phase",
          "Your Necrons Warlord when the enemy Warlord dies",
          "Enemy Leadership and Battle-shock results suffer −1 for the battle."
        ],
        [
          "Enslaved Artifice",
          1,
          "Your Shooting phase or the Fight phase",
          "Non-Titanic Necrons unit yet to act",
          "Unmodified hits of 5+ are critical this phase."
        ],
        [
          "Nanoassembly Protocols",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted Necrons Vehicle",
          "Reduce incoming Damage by one this phase."
        ],
        [
          "Sentinels of Eternity",
          1,
          "Fight phase",
          "Targeted Lychguard or Triarch Praetorians",
          "Slain models yet to fight may fight after the attacker on 4+ before removal this phase."
        ],
        [
          "Suffer No Rival",
          1,
          "Fight phase",
          "Lychguard or Triarch yet to fight",
          "Melee gains Precision this phase."
        ],
        [
          "Territorial Obsession",
          1,
          "Your Command phase",
          "Lychguard or Triarch",
          "Gain +1 OC per model until your next Command phase, or +3 for Vehicles."
        ]
      ],
      "rule": "Worthy Foes",
      "summary": "Mark one enemy in your Command phase. Noble, Lychguard and Triarch units gain +1 to wound it until your next Command phase."
    },
    {
      "name": "Hypercrypt Legion",
      "dp": 2,
      "disposition": "Reconnaissance",
      "e": [
        [
          "Dimensional Overseer",
          25,
          "While on the field or in Strategic Reserves allow one extra Hyperphasing unit."
        ],
        [
          "Arisen Tyrant",
          25,
          "Unit rerolls hit rolls of one, or all hits if set up this turn."
        ],
        [
          "Hyperspatial Transfer Node",
          15,
          "When advancing add 6\" instead of rolling."
        ],
        [
          "Osteoclave Fulcrum",
          20,
          "Unit gains Deep Strike."
        ]
      ],
      "s": [
        [
          "Hyperphasic Recall",
          2,
          "Your opponent’s Shooting phase or the Fight phase",
          "Infantry losing models to the resolved attacks and a friendly Monolith",
          "Redeploy the Infantry unengaged wholly within 6\" of the Monolith."
        ],
        [
          "Quantum Deflection",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted Necrons Vehicle",
          "Gain a 4+ invulnerable save this phase."
        ],
        [
          "Reanimation Crypts",
          1,
          "Your Command phase",
          "Necrons Warlord",
          "Activate Reanimation Protocols for all Necrons units in Reserves."
        ],
        [
          "Cosmic Precision",
          1,
          "Your Movement phase",
          "Non-Monster Necrons unit making ingress",
          "Set up more than 6\" horizontally from enemies. No charge this turn."
        ],
        [
          "Dimensional Corridor",
          2,
          "Your Charge phase",
          "Unit arriving this turn through a Monolith on the field at turn start",
          "May charge after using Eternity Gate."
        ],
        [
          "Entropic Damping",
          1,
          "Your opponent’s Shooting phase",
          "Targeted Titanic model within 18\" of its attacker",
          "Attacker weapons gain Hazardous this phase."
        ]
      ],
      "rule": "Hyperphasing",
      "summary": "At enemy turn end move unengaged Necrons units to Strategic Reserves. Maximum one in Incursion, two in Strike Force or three in Onslaught."
    },
    {
      "name": "Starshatter Arsenal",
      "dp": 3,
      "disposition": "Priority Assets / Purge the Foe",
      "e": [
        [
          "Dread Majesty (Aura)",
          30,
          "Overlord or Catacomb Command Barge. Within 6\", non-Monster, non-Titanic units reroll hit and wound rolls of one."
        ],
        [
          "Miniaturised Nebuloscope",
          15,
          "Unit ignores cover when shooting."
        ],
        [
          "Demanding Leader",
          10,
          "In your Command phase pick a non-Titanic Vehicle or Mounted unit within 6\". It can fall back and shoot until your next Command phase."
        ],
        [
          "Chrono-impedance Fields",
          25,
          "In your Command phase pick a non-Titanic Vehicle or Mounted unit within 6\". Reduce incoming Damage by one until your next Command phase."
        ]
      ],
      "s": [
        [
          "Merciless Reclamation",
          2,
          "Your Shooting phase or the Fight phase",
          "Non-Monster, non-Titanic unit yet to act",
          "Gain +1 to wound enemies on objectives this phase."
        ],
        [
          "Unyielding Forms",
          2,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted non-Titanic Vehicle or Mounted unit",
          "Incoming attacks with Strength above Toughness suffer −1 to wound this phase."
        ],
        [
          "Chronoshift",
          1,
          "Your Movement phase",
          "Non-Titanic Vehicle or Mounted unit yet to move",
          "Advance 6\" instead of rolling this phase."
        ],
        [
          "Dimensional Tunnel",
          1,
          "Your Movement phase",
          "Non-Titanic Vehicle or Mounted unit",
          "Move horizontally through models and terrain this phase."
        ],
        [
          "Endless Servitude",
          1,
          "End of your Fight phase",
          "Non-Monster, non-Titanic unit on a controlled objective",
          "Activate Reanimation Protocols."
        ],
        [
          "Reactive Reposition",
          1,
          "Your opponent’s Shooting phase",
          "Non-Monster, non-Titanic unit after being shot",
          "Move normally up to D6\"."
        ]
      ],
      "rule": "Relentless Onslaught",
      "summary": "Non-Monster Necrons gain +1 to hit targets on objectives. Non-Titanic Vehicle and Mounted models gain Assault on ranged weapons."
    },
    {
      "name": "Cryptek Conclave",
      "dp": 2,
      "disposition": "Priority Assets",
      "e": [
        [
          "Quantum Abacus",
          15,
          "When your Stratagem targets this unit gain one CP on 4+, adding one to the roll on an objective."
        ],
        [
          "Atomic Disintegrators",
          10,
          "Cryptek bearer. Add Anti-Monster 5+ and Anti-Vehicle 5+ to the available choices."
        ],
        [
          "Gauntlet of Compression",
          20,
          "Unit gains 6\" ranged reach."
        ],
        [
          "Gravitic Bolas",
          15,
          "Cryptek bearer. After shooting in your phase pin one non-Titanic unit hit by the bearer until your next turn. Reduce Move and charge rolls by two."
        ]
      ],
      "s": [
        [
          "Molecular Targeting",
          1,
          "Your Shooting phase or the Fight phase",
          "Unit yet to act",
          "Ignore hit and BS/WS modifiers this phase. Cryptek units may also ignore wound modifiers."
        ],
        [
          "Microscarab Swarm",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted Cryptek Infantry",
          "This phase grant Warriors a 5+ invulnerable save or Immortals a 4+."
        ],
        [
          "Animus Curse",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Cryptek killed by the resolved attacks",
          "Necrons reroll hits against the killer for the rest of the battle."
        ],
        [
          "Synergistic Empowerment",
          1,
          "Start of your Shooting phase",
          "Cryptek unit",
          "Give one friendly non-Monster, non-Vehicle Necrons model within 12\" of its Cryptek the Cryptek keyword this phase."
        ],
        [
          "Untapped Power",
          1,
          "Your Shooting phase",
          "Cryptek unit yet to shoot",
          "Choose one more augmentation when shooting this phase."
        ],
        [
          "Potentiality Syphon",
          1,
          "Your opponent’s Command phase",
          "Necrons unit on an objective",
          "Reanimate, adding one wound for a Cryptek unit."
        ]
      ],
      "rule": "Technosorcerous Augmentations",
      "summary": "Cryptek models shoot with Assault. Each Cryptek unit selected in your Shooting phase adds one ranged ability for the phase: Anti-Infantry 3+, Anti-Mounted 4+, Assault, Heavy or Ignores Cover."
    },
    {
      "name": "Cursed Legion",
      "dp": 2,
      "disposition": "Purge the Foe",
      "e": [
        [
          "Destroyer Ankh",
          20,
          "Overlord gains Destroyer Cult and two melee attacks. Unit gains 2\" Move."
        ],
        [
          "Murdermind",
          15,
          "Cryptek bearer gains Destroyer Cult and 3\" Move."
        ],
        [
          "Mark of the Nekrosor",
          20,
          "Destroyer Cult bearer. Unit gains +1 to hit."
        ],
        [
          "Cursed Circlet",
          25,
          "Destroyer Cult bearer. After enemy shooting kills a model in the unit it may surge D6\"."
        ]
      ],
      "s": [
        [
          "Methodical Murder",
          1,
          "Your Shooting phase or the Fight phase",
          "Non-Monster, non-Vehicle unit yet to act",
          "Gain Sustained Hits 1 this phase."
        ],
        [
          "Image of Death",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted Destroyer Cult unit",
          "Incoming hits suffer −1 this phase."
        ],
        [
          "Mortis Protocols",
          1,
          "Your Shooting phase or the Fight phase",
          "Non-Monster, non-Vehicle unit within 9\" of the Destroyer Cult unit scoring its first kill this turn",
          "Activate Reanimation Protocols immediately after that kill."
        ],
        [
          "Driven to Butchery",
          1,
          "Your Shooting phase or your Charge phase",
          "Destroyer Cult unit",
          "May shoot and charge after advancing this turn. Once per turn."
        ],
        [
          "Spreading Madness",
          1,
          "Your Charge phase",
          "Non-Monster, non-Vehicle unit yet to charge",
          "Add two to charges against at least one enemy already engaged by friendlies this phase."
        ],
        [
          "Unnatural Aggression",
          2,
          "End of your opponent’s Charge phase",
          "Non-Monster, non-Vehicle unit with eligible enemies within 6\"",
          "Immediately charge one or more of those enemies."
        ]
      ],
      "rule": "Cold Fervour",
      "summary": "Destroyer Cult weapons gain +2 Strength. After the first Destroyer Cult attacks each turn that kill a unit or push it below half strength, other Necrons except Monsters and Titanic models gain +2 Strength until turn end. Nekrosor Ammentar gains Strategic Commander."
    },
    {
      "name": "Pantheon of Woe",
      "dp": 2,
      "disposition": "Disruption",
      "e": [
        [
          "Singularity Matrix",
          45,
          "Deceiver. Once per turn raise the cost of an enemy Stratagem targeting their unit within 12\" by one CP."
        ],
        [
          "Quantum Goad",
          45,
          "Nightbringer. May charge after advancing."
        ],
        [
          "Animus Damper",
          35,
          "Void Dragon. At enemy Shooting phase start once per turn, a visible enemy Vehicle tests Leadership. It suffers −1 to hit this phase and −1 to wound on failure."
        ],
        [
          "Reletavistic Tether",
          40,
          "Transcendent C’tan. During your turn Transdimensional Displacement can end beyond 6\" horizontally instead of 8\". No charge this turn if ending within 8\"."
        ]
      ],
      "s": [
        [
          "Disharmonisation Cascade",
          1,
          "Any phase",
          "Destroyed Monster before Deadly Demise",
          "Trigger Deadly Demise on 3+ this phase."
        ],
        [
          "Molecular Erosion",
          1,
          "Command phase",
          "Necrons Monster",
          "One visible unravelling enemy tests Battle-shock at −1 and suffers D3+1 mortal wounds on failure. Once per round."
        ],
        [
          "Mass Transmogrification",
          1,
          "Your Shooting phase or the Fight phase",
          "Non-Monster within 6\" of a Monster that just killed a unit",
          "Reanimate if the victim was unravelling at phase start. Once per turn."
        ],
        [
          "Entrophasic Aura Targeting",
          1,
          "Your Shooting phase or the Fight phase",
          "Non-Monster yet to act",
          "Reroll hits of one this phase. Against unravelling targets also reroll wounds of one."
        ],
        [
          "Chronodistortion",
          1,
          "Fight phase",
          "Unit targeted in melee",
          "Slain models yet to fight may fight after the attacker on 4+ this phase. Add one to the test against an unravelling attacker."
        ],
        [
          "Phase Melding",
          1,
          "Your opponent’s Movement phase",
          "Unit engaged with an unravelling enemy attempting Fall Back",
          "Each fleeing model tests Desperate Escape at −1 if Battle-shocked, otherwise normally."
        ]
      ],
      "rule": "Cosmic Distortion",
      "summary": "Monsters make enemies within 6\" unravelling, improving AP against them by one. At phase start each Monster may take three mortal wounds to extend its aura to 9\" this phase. Each Monster must pay for its corresponding binding, including every Transcendent C’tan."
    },
    {
      "name": "Hand of the Dynasty",
      "dp": 1,
      "disposition": "Take and Hold",
      "e": [
        [
          "Enlivened Sentinels (Upgrade)",
          20,
          "Warriors gain Scouts 5\"."
        ],
        [
          "Tools of Dominion (Upgrade)",
          15,
          "Immortals gain Rapid Fire 1 when shooting."
        ]
      ],
      "s": [
        [
          "Dominance Protocols",
          1,
          "Command phase",
          "Immortals",
          "Gain +1 OC until turn end."
        ],
        [
          "Will of the Conqueror",
          1,
          "End of your Movement phase",
          "Immortals or Warriors",
          "Secure an objective the unit controls."
        ],
        [
          "Nanosaturation",
          1,
          "Your opponent’s Shooting phase",
          "Immortals or Warriors after being shot",
          "Snap shoot only at the attacker."
        ]
      ],
      "rule": "Hypermotility Protocols",
      "summary": "Immortals and Necron Warriors have Assault when shooting and can start actions after advancing."
    },
    {
      "name": "Skyshroud Spearhead",
      "dp": 1,
      "disposition": "Reconnaissance",
      "e": [
        [
          "Recursive Reanimation (Upgrade)",
          5,
          "Tomb Blades add one to their Reanimation Protocols roll."
        ],
        [
          "Deepening Madness (Upgrade)",
          20,
          "Mounted Destroyer Cult unit gains Assault when shooting."
        ]
      ],
      "s": [
        [
          "Omnilocked Strafing",
          1,
          "Your Movement phase",
          "Mounted unit selected to fall back",
          "That move allows subsequent shooting."
        ],
        [
          "Swift as Death",
          1,
          "Your opponent’s Movement phase",
          "Unengaged Mounted unit after an enemy ends a move within 8\"",
          "Make a normal move up to D3+3\"."
        ],
        [
          "Evasive Protocols",
          1,
          "Your opponent’s Shooting phase",
          "Targeted Mounted unit",
          "Ranged attacks stronger than its Toughness suffer −1 to wound."
        ]
      ],
      "rule": "Transdimensional Deployment",
      "summary": "Tomb Blades gain Deep Strike and +1 to ranged hits when shooting after ingress this turn."
    },
    {
      "name": "The Phaeron's Armoury",
      "dp": 1,
      "disposition": "Priority Assets",
      "e": [
        [
          "Relocational Optimiser",
          25,
          "When shooting after Eternity Gate arrival this turn choose Lethal Hits or Sustained Hits 1 for the unit."
        ],
        [
          "Mortality Shroud (Aura) (Upgrade)",
          10,
          "Obelisk. In the enemy Battle-shock step, damaged enemy units below starting strength within 8\" test for Battle-shock."
        ]
      ],
      "s": [
        [
          "Subsurface Quantumweave",
          1,
          "Your opponent’s Shooting phase or the Fight phase",
          "Targeted Titanic Fly unit",
          "Worsen incoming AP by one until the attacker finishes."
        ],
        [
          "Particle Pulse",
          1,
          "Start of your Shooting phase",
          "Titanic Fly unit",
          "Increase the detection range of one visible enemy within 12\" by 3\"."
        ],
        [
          "Cosmic Storm",
          1,
          "Your Shooting phase",
          "Obelisk or Tesseract Vault selected to shoot",
          "Improve Tesla Sphere AP by one."
        ]
      ],
      "rule": "Empowered Engines",
      "summary": "Necrons units with both Titanic and Fly gain 6\" Move."
    }
  ];
  const detachments={}, expectations={};
  for(const {name,dp,disposition,rule,summary,e,s} of cards){
    const id=key(name);
    if(base.detachments[id] || detachments[id]) throw Error('Duplicate detachment '+id);
    const binding=id==='pantheon-of-woe';
    const tags=['awakened-dynasty','hand-of-the-dynasty'].includes(id)?['Dynasty']:
      ['hypercrypt-legion','the-phaerons-armoury'].includes(id)?['Hypercrypt']:[];
    const upgrades=e.map(([name,points,text])=>({id:id+'-'+key(name),name,points,text,kind:binding?'binding':'enhancement'}));
    const enhancements=binding?[]:upgrades;
    const stratagems=s.map(([name,cp,phase,target,effect])=>({
      name,kind:'stratagem',cp,phase,when:phase,target,effect,
      text:'WHEN: '+phase+'\nTARGET: '+target+'\nEFFECT: '+effect
    }));
    const rules=[{kind:'detachment',name:rule,text:summary}];
    const enhancementNames=enhancements.map(x=>x.name), stratagemNames=stratagems.map(x=>x.name);
    expectations[id]={detachmentRules:{min:1},enhancements:enhancements.length,stratagems:s.length,enhancementNames,stratagemNames};
    detachments[id]={id,name,dp,disposition,tags,faction:'Necrons',status:'ready',availability:'faction-pack',
      sourceType:'reference-summary',rules,enhancements,bindings:binding?upgrades:[],stratagems,
      verification:{expected:{rules:1,enhancements:enhancements.length,stratagems:s.length},enhancementNames,stratagemNames}};
  }
  const combined={...base.detachments,...detachments};
  const lookup=value=>copy(detachments[key(value)]||null);
  global.ASTARTES_NECRONS_RULES_LIBRARY=Object.freeze({faction:'Necrons',armyRules,detachments,lookup,list:()=>copy(Object.values(detachments))});
  global.ASTARTES_RULES_LIBRARY=Object.freeze({...base,detachments:combined,
    armyRulesByFaction:{...base.armyRulesByFaction,necrons:armyRules},
    manifest:{...base.manifest,version:'4.2.0-necrons-preview',updated:'2026-12-28',necronsDetachments:cards.length,
      totalDetachments:Object.keys(combined).length,readyDetachments:Object.values(combined).filter(d=>d.status==='ready').length},
    verificationExpectations:{...base.verificationExpectations,...expectations},
    lookupDetachment:value=>lookup(value)||base.lookupDetachment(value),
    listDetachments:()=>copy(Object.values(combined))
  });
})(window);
