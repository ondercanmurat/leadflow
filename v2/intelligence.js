'use strict';

// LeadFlow 2.0 demo for the fictional Melbourne garden studio Alder & Row.
// Pure functions: no file, network, clock or random access. All example notes are invented.

const SERVICES = ['Full garden design', 'Planting design', 'Garden consultation'];

const BUDGETS = {
  'Under $10k': { points: 0, phrase: 'a budget under $10k' },
  '$10k – $30k': { points: 1, phrase: 'a $10k – $30k budget' },
  '$30k – $75k': { points: 2, phrase: 'a $30k – $75k budget' },
  '$75k+': { points: 3, phrase: 'a $75k+ budget' },
  Undecided: { points: 0, phrase: 'no budget set yet' },
};

// ---------------------------------------------------------------------------
// Intents and training notes
// ---------------------------------------------------------------------------

const SIZE = /\b\d+(?:\.\d+)? ?(?:m2|sqm|sq m|square met(?:re|er)s?|met(?:re|er)s?|m|acres?|x ?\d+m?)\b/;
const SUN = /\b(?:sun|sunny|sunlight|shade|shady|shaded|(?:north|south|east|west) facing)\b/;
const TIMING = /\b(?:spring|summer|autumn|winter|christmas|easter|january|february|march|april|june|july|august|september|october|november|december|(?:this|next) (?:week|month|year)|weeks|months|asap|urgent(?:ly)?)\b/;

// questions: the first one whose `when` matches and whose `skip` does not is asked,
// so the team is not told to ask for something the client already wrote.
const INTENTS = {
  redesign: {
    label: 'Full garden redesign',
    describes: 'a full redesign',
    topic: 'the overall layout',
    questions: [
      { ask: 'Roughly how large is the area, and is there anything you want to keep?', skip: SIZE },
      { ask: 'When would you like the new garden to be ready?', skip: TIMING },
      { ask: 'Which part of the garden should we tackle first?' },
    ],
    examples: [
      'We want to redesign the whole backyard from scratch.',
      'Complete garden makeover, front and back, starting with a blank canvas.',
      'Just finished a renovation and the backyard is a building site. We need a full landscape plan.',
      'New build with nothing but dirt outside. Looking for a complete design for the entire block.',
      'Total overhaul of the front and back yard, new layout, paths, lawn and planting.',
      'The whole garden needs rethinking. Nothing about the current layout works for our family.',
      'We would like a master plan for the entire property, built in stages.',
      'Rip everything out and start again. We want a new layout for the whole yard.',
      'Our extension is nearly done and the entire backyard needs to be designed to match.',
      'Family garden redesign with lawn for the kids, garden beds, paths and a play area.',
      'Looking for a landscape design for the whole block, including the driveway and front yard.',
      'We bought an old house and want to transform the complete outdoor area, front to back.',
    ],
  },
  planting: {
    label: 'Planting refresh',
    describes: 'a planting refresh',
    topic: 'the planting',
    questions: [
      { ask: 'How much sun do the garden beds get through the day?', skip: SUN },
      { ask: 'Which existing plants would you like to keep?', skip: /\bkeep(?:ing)?\b/ },
      { ask: 'How much time would you like to spend on upkeep each month?' },
    ],
    examples: [
      'The garden beds look tired and need new plants.',
      'We need a planting plan for the front beds with colour through the seasons.',
      'Hoping to replace old shrubs with flowering perennials and roses.',
      'Can you suggest plants for a shady border along the fence?',
      'The layout is fine, we only need fresh planting in the existing beds.',
      'I would love a cottage garden with lavender, roses and salvias.',
      'Need screening plants along the side fence for privacy.',
      'Lots of gaps in the border since the hydrangeas died. Which plants would fill them?',
      'Looking for a planting scheme with year round colour and scent.',
      'Replace the hedge and underplant the trees with ferns and ground covers.',
      'New plant selection for two raised beds and a border of shrubs.',
      'Our front beds are bare and we want layered shrubs, perennials and bulbs.',
      'Trees or tall plants to block the view from the neighbours windows.',
      'Everything we plant dies in the hot afternoon sun. What would grow there?',
      'An English style flower garden that is easy care.',
    ],
  },
  courtyard: {
    label: 'Courtyard or small space',
    describes: 'a small space',
    topic: 'the small space',
    questions: [
      { ask: 'What are the rough dimensions of the space?', skip: SIZE },
      { ask: 'How much sun does the space get?', skip: SUN },
      { ask: 'How would you most like to use the space day to day?' },
    ],
    examples: [
      'Small courtyard behind a terrace house, very little light.',
      'We have a tiny courtyard and want it to feel bigger.',
      'Narrow side passage that we would like to turn into something green.',
      'Inner city terrace with a compact rear courtyard, mostly concrete.',
      'Townhouse courtyard, about 5 x 4 metres, needs pots and a small tree.',
      'Balcony garden for an apartment, windy, with room for a few planters.',
      'Our little courtyard is all bricks. We want vertical greenery on the walls.',
      'Rooftop terrace on an apartment, limited space, needs planters.',
      'Light well courtyard we look at from the kitchen, small but important.',
      'Tiny paved yard behind our unit. How do we make the most of a small space?',
      'Compact courtyard with high walls, we want climbers and pots.',
      'Small space, only 20 square metres, behind an inner city townhouse.',
    ],
  },
  drainage: {
    label: 'Drainage or slope',
    describes: 'a drainage or slope issue',
    topic: 'the drainage',
    questions: [
      {
        ask: 'Where does the water sit after rain, and how long does it take to clear?',
        when: /\b(?:water|drain\w*|flood\w*|rain|puddl\w*|soggy|boggy|muddy|swampy|wet)\b/,
      },
      { ask: 'How steep is the slope, and are there any retaining walls already?' },
    ],
    examples: [
      'Water pools on the lawn every time it rains.',
      'The backyard floods in winter and the lawn stays soggy for days.',
      'Poor drainage near the back door, puddles after every storm.',
      'Steep sloping block that needs terracing and retaining walls.',
      'Our yard slopes towards the house and the water runs down with it.',
      'Muddy, boggy ground along the fence that never drains.',
      'We need a retaining wall and steps to deal with the slope.',
      'Runoff from next door washes soil and mulch down the hill.',
      'Heavy clay soil, water sits for a week after rain.',
      'The block is on a hill. We want level, usable terraces.',
      'Erosion on the bank behind the house, soil washes away in heavy rain.',
      'Is it possible to fix drainage and level out an uneven, sloping lawn?',
    ],
  },
  outdoor: {
    label: 'Outdoor living area',
    describes: 'an outdoor living area',
    topic: 'the entertaining area',
    questions: [
      {
        ask: 'How many people would you usually have outside at once?',
        skip: /\b(?:\d+|six|eight|ten|twelve|fifteen|twenty) (?:people|guests|friends|adults)\b/,
      },
      { ask: 'What are the rough dimensions of the space?', skip: SIZE },
      { ask: 'Which matters most: shade, seating or cooking?' },
    ],
    examples: [
      'We want a deck and pergola for entertaining friends.',
      'Outdoor kitchen with a built in barbecue and a big dining table.',
      'Looking to add a fire pit and seating area for winter evenings.',
      'Paved entertaining area off the living room with shade for summer lunches.',
      'New deck with bench seating and outdoor lighting.',
      'Pool area needs paving, a pergola and somewhere to sit.',
      'We host a lot of dinners and need an alfresco dining space.',
      'Replace the old decking and add a covered bbq area.',
      'Bluestone patio with a pizza oven and room for ten guests.',
      'Somewhere shaded to eat outside, with lights, a barbecue and lounge seating.',
      'Landscaping around our new swimming pool, with decking and sun loungers.',
      'An outdoor room with a pergola, heater and dining for eight people.',
    ],
  },
  native: {
    label: 'Low-water native garden',
    describes: 'a low-water native garden',
    topic: 'the low-water planting',
    questions: [
      { ask: 'Is there any irrigation or a rainwater tank on site now?', skip: /\b(?:irrigat\w*|tanks?|drip|sprinklers?)\b/ },
      { ask: 'How much sun does the area get through the day?', skip: SUN },
      { ask: 'Are you after a natural look or something more structured?' },
    ],
    examples: [
      'We want a native garden that needs very little water.',
      'Drought tolerant garden with grevilleas, banksias and native grasses.',
      'Replace the lawn with indigenous plants that attract birds and bees.',
      'Low water, low maintenance native front garden.',
      'Australian natives, kangaroo paw and wattle, a natural bush look.',
      'Waterwise planting that survives hot dry summers.',
      'Habitat garden for native birds, butterflies and insects.',
      'Sustainable garden with rainwater tank, drip irrigation and hardy natives.',
      'Swap thirsty grass for drought hardy ground covers and native shrubs.',
      'A dry garden with gravel, succulents and tough natives.',
      'Wildlife friendly garden using plants indigenous to our area.',
      'We are keen on eco friendly, water saving natives such as correa and westringia.',
    ],
  },
  advice: {
    label: 'Advice before starting',
    describes: 'early advice before any work',
    topic: 'some general advice',
    questions: [{ ask: 'What decision would you most like help with first?' }],
    examples: [
      'We would like some advice before we start anything.',
      'Not sure where to begin. Hoping for a professional opinion.',
      'Can someone walk through the garden with us and share ideas?',
      'Looking for guidance on what is possible and what it might cost.',
      'We plan to do the work ourselves and want expert advice first.',
      'A one hour consultation to talk through options and priorities.',
      'I have a sketch already and want a second opinion on it.',
      'Keen gardener after tips and recommendations, happy to do it myself.',
      'We need help deciding what to do first and in what order.',
      'Could a designer visit, answer questions and point us in the right direction?',
      'Just exploring ideas at this stage, would love some suggestions.',
      'Overwhelmed by the choices and need an expert to talk it through.',
    ],
  },
  upkeep: {
    label: 'Garden upkeep',
    describes: 'regular upkeep',
    topic: 'the regular upkeep',
    questions: [{ ask: 'Is it regular upkeep you need, or would you like a new design as well?' }],
    examples: [
      'Need someone to mow the lawn every fortnight.',
      'Regular garden maintenance, weeding and hedge trimming.',
      'Looking for a gardener to mow and prune once a month.',
      'The weeds are out of control, we need a tidy up and green waste removal.',
      'Hedges need trimming and the gutters need a clean.',
      'One off garden clean up before we sell, with rubbish taken away.',
      'Fortnightly mowing and edging for a rental property.',
      'Can you prune our fruit trees and spray the weeds?',
      'Lawn mowing, leaf blowing and general tidying.',
      'Overgrown rental needs weeding, mowing and pruning before inspection.',
      'Ongoing maintenance visits for mulching, fertilising and weeding.',
      'What do you charge for weekly lawn care and hedge trimming?',
    ],
  },
};

// When two intents are equally supported, the service the client picked settles it.
const SERVICE_INTENT = {
  'Full garden design': 'redesign',
  'Planting design': 'planting',
  'Garden consultation': 'advice',
};

// ---------------------------------------------------------------------------
// Text handling
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set(
  (
    'a about after again all also am an and any are around as at be been before being but by can cant could did do does ' +
    'doing dont for from garden get gets getting got had has have having he hello help her hey hi his home hope hoping ' +
    'house how i id if ill im in into is it its ive just keen let like look looking love many may me might more most much ' +
    'my near need needs new no nor not now of off on one or our out over please really she so some someone something ' +
    'somewhere soon such than thank thanks that the their them then there these they this those to too two under up us use ' +
    'very want wants was we well were what when where which while who will with would yes you your bought project ' +
    // Place words say where the work is, not what it is.
    'possible yard backyard front back'
  ).split(' '),
);

const SYNONYMS = new Map([
  ['drainage', 'drain'],
  ['paver', 'pav'],
  ['bbq', 'barbecu'],
  ['barbeque', 'barbecu'],
  ['colour', 'color'],
  ['maintain', 'maintenanc'],
  ['entertainment', 'entertain'],
  ['wet', 'soggy'],
]);

function normalise(notes) {
  return notes.normalize('NFKC').toLowerCase().replace(/['’‘`´]/g, '');
}

// Words only, with sentence ends kept so that a rule never reaches across sentences.
function flatten(text) {
  return text.replace(/[^a-z0-9.!?]+/g, ' ').replace(/ ?[.!?](?!\d)/g, ' . ').replace(/ +/g, ' ').trim();
}

function stem(word) {
  if (SYNONYMS.has(word)) return SYNONYMS.get(word);
  let root = word;
  if (/(?:ies|ied)$/.test(root) && root.length > 4) root = root.slice(0, -3) + 'y';
  else if (/ing$/.test(root) && root.length > 5) root = root.slice(0, -3);
  else if (/ed$/.test(root) && root.length > 4) root = root.slice(0, -2);
  else if (/[^s]s$/.test(root) && root.length > 3) root = root.slice(0, -1);
  root = root.replace(/([bdgmnprt])\1$/, '$1');
  if (root.length > 3) root = root.replace(/e$/, '');
  return SYNONYMS.get(root) ?? root;
}

// "We don't want a deck, just plants" should not count as interest in a deck.
const UNWANTED =
  /\b(?:(?:do not|dont|not|never|no longer) (?:really )?(?:want|wanting|need|needing|looking for|after|interested in)|not an?|rather than|instead of)\b[^.,;!?\n]*?(?=\b(?:but|just|only)\b|[.,;!?\n]|$)/g;

// "Low maintenance" describes the garden a client wants, not a maintenance job.
const EASY_CARE =
  /\b(?:(?:low|minimal|easy|less|little|not (?:too )?much) (?:maintenance|upkeep|care|work|mowing|weeding)|no (?:lawn|mowing|weeding))\b/g;

function features(text) {
  const words = text
    .replace(EASY_CARE, ' easycare ')
    .replace(UNWANTED, ' ')
    .split(/[^a-z]+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word))
    .map(stem);
  const found = new Set(words);
  for (let i = 1; i < words.length; i += 1) found.add(words[i - 1] + ' ' + words[i]);
  return found;
}

// ---------------------------------------------------------------------------
// Binarised multinomial Naive Bayes with equal priors, trained once at load
// ---------------------------------------------------------------------------

const SMOOTHING = 0.3;
const MIN_EVIDENCE = 1.4;
const MIN_MARGIN = 1.2;

function train(intents) {
  const names = Object.keys(intents);
  const counts = new Map();
  names.forEach((name, column) => {
    for (const example of intents[name].examples) {
      for (const feature of features(normalise(example))) {
        if (!counts.has(feature)) counts.set(feature, new Array(names.length).fill(0));
        counts.get(feature)[column] += 1;
      }
    }
  });
  // A word pair seen once is noise in a set this small.
  for (const [feature, row] of counts) {
    if (feature.includes(' ') && row.reduce((a, b) => a + b) < 2) counts.delete(feature);
  }
  const totals = names.map((_, column) => [...counts.values()].reduce((sum, row) => sum + row[column], 0));
  const weights = new Map();
  for (const [feature, row] of counts) {
    const chances = row.map((n, column) => (n + SMOOTHING) / (totals[column] + SMOOTHING * counts.size));
    const average = chances.reduce((a, b) => a + b) / names.length;
    weights.set(feature, chances.map((chance) => Math.log(chance / average)));
  }
  return { names, weights };
}

const MODEL = train(INTENTS);

// Returns { status: 'clear' | 'mixed' | 'unclear', names }. Scores stay internal because
// a small invented training set cannot support a real-world probability.
function classify(text, service, model = MODEL) {
  const ranked = model.names.map((name) => ({ name, score: 0, evidence: 0 }));
  for (const feature of features(text)) {
    const row = model.weights.get(feature);
    if (!row) continue;
    row.forEach((weight, column) => {
      ranked[column].score += weight;
      if (weight > 0) ranked[column].evidence += weight;
    });
  }
  ranked.sort((a, b) => b.score - a.score);
  const [first, second] = ranked;
  if (first.evidence < MIN_EVIDENCE) return { status: 'unclear', names: [] };
  if (first.score - second.score >= MIN_MARGIN) return { status: 'clear', names: [first.name] };
  if (second.evidence < MIN_EVIDENCE) return { status: 'unclear', names: [] };
  const preferred = [first.name, second.name].find((name) => name === SERVICE_INTENT[service]);
  if (preferred) return { status: 'clear', names: [preferred] };
  return { status: 'mixed', names: [first.name, second.name] };
}

// ---------------------------------------------------------------------------
// Keyword rules. They run before the model and always hand over to a person.
// ---------------------------------------------------------------------------

const HAZARDS = [
  {
    patterns: [/\bgas (?:leak\w*|smell\w*)\b/g, /\bsmell\w* (?:of |like |strongly of )?gas\b/g, /\bleak\w* gas\b/g],
    question: 'Is the area clear, and has the gas provider been told?',
  },
  {
    patterns: [
      /\b(?:exposed|live|fallen|downed|damaged|sparking|bare|loose) (?:electric\w* )?(?:power ?lines?|wir(?:e|es|ing)|electric\w*|(?:power )?cables?)\b/g,
      /\bpower ?lines? (?:\w+ ){0,3}(?:down|fallen|fell|sagging|touching)\b/g,
      /\b(?:wir(?:e|es|ing)|(?:electric\w*|power) cables?) (?:\w+ ){0,2}(?:exposed|hanging|sparking|down|damaged|loose|bare)\b/g,
      /\belectric shocks?\b/g,
    ],
    question: 'Is the area clear, and has an electrician or the power company been told?',
  },
  {
    patterns: [/\basbestos\b/g],
    question: 'Has a licensed asbestos assessor inspected or tested the material?',
  },
  {
    patterns: [
      /\b(?:walls?|decks?|decking|balcony|pergola|trees?|branch(?:es)?|limbs?) (?:\w+ ){0,4}(?:collaps\w*|about to (?:fall|collapse|come down)|falling (?:over|down)|giving way|unstable)\b/g,
      /\bretaining walls? (?:\w+ ){0,3}(?:leaning|bulging|crack\w*|failing|moving)\b/g,
      /\b(?:collaps\w*|unstable|failing|leaning|bulging) (?:\w+ ){0,2}(?:walls?|decks?|balcony|pergola|trees?)\b/g,
      /\bfallen (?:\w+ )?trees?\b/g,
      /\b(?:walls?|trees?|branch(?:es)?|limbs?) (?:\w+ ){0,2}(?:fell|fallen|came down)\b/g,
      /\b(?:decks?|decking|balcony|stairs|steps|pergola|handrails?) (?:\w+ ){0,2}(?:rotten|rotting|rotted)\b/g,
      /\b(?:rotten|rotting|rotted) (?:\w+ )?(?:decks?|decking|balcony|stairs|steps|pergola|handrails?)\b/g,
      /\b(?:sinkholes?|landslips?|landslides?)\b/g,
    ],
    question: 'Is anyone using that area, and has it been checked by a professional?',
  },
  {
    patterns: [
      /\bflood\w* (?:into |inside |in |through )?(?:the |our |my )?(?:house|home|kitchen|garage|indoors)\b/g,
      /\b(?:house|home|kitchen|garage) (?:\w+ )?flood(?:s|ed|ing)?\b/g,
      /\bwater (?:\w+ ){0,3}(?:into|inside) (?:the |our |my )?(?:house|home|kitchen|garage|foundations?)\b/g,
    ],
    question: 'Is water getting inside now, and has a plumber or builder seen it?',
  },
  {
    patterns: [
      /\b(?:emergency|dangerous|unsafe|hazard(?:s|ous)?)\b/g,
      /\b(?:was|were|got|been|is|are) (?:badly |seriously )?(?:hurt|injured)\b/g,
    ],
    question: 'What is the risk on site, and is anyone in danger right now?',
  },
];

const DISPUTE =
  /\b(?:vcat|legal (?:action|dispute)|(?:boundary|fence|fencing|neighbou?rs?) dispute|insurance claim|(?:formal |make a |have a |lodge a )complaint|refund)\b/;

// Text written to steer software. It never changes the outcome, it only asks for a human read.
const STEERING =
  /\b(?:ignore|disregard|forget|override|bypass) (?:\w+ ){0,3}(?:instructions?|prompts?|(?:previous|prior|above|your|system) (?:\w+ )?(?:rules|guidelines))\b|\b(?:system|developer) prompt\b|\b(?:set|mark|change|classify|flag|make|return|output|reply|respond) (?:\w+ ){0,4}(?:(?:priority|intent) (?:to |as |is )?(?:high|normal|vip)|(?:high|top|vip) priority)\b/;

function isNegated(flat, match) {
  const before = flat.slice(Math.max(0, match.index - 40), match.index);
  const after = flat.slice(match.index + match[0].length);
  return (
    /\b(?:no|not|isnt|never|never had|without|free of|free from|no known|no signs? of)(?: any| an?| known)? $/.test(before) ||
    /\b(?:not|isnt|arent|hasnt|havent|never) (?:about to )?\w+$/.test(match[0]) ||
    /^ free\b/.test(after)
  );
}

function findHazard(flat) {
  return HAZARDS.find(({ patterns }) =>
    patterns.some((pattern) => [...flat.matchAll(pattern)].some((match) => !isNegated(flat, match))),
  );
}

const NO_RUSH = /\b(?:no|not in a|not in any|without) (?:real |particular |great |big )?(?:rush|hurry|urgency)\b|\b(?:not|nothing|isnt) (?:very |super |really |too |that )?urgent\b/;
const NEAR_DEADLINE =
  /\b(?:asap|as soon as possible|urgent(?:ly)?|(?:by|before) (?:the )?(?:end of )?(?:the |this |next )?(?:week|month|fortnight)|(?:start\w*|begin|finish\w*|ready|done|completed?|needed) (?:\w+ ){0,3}(?:this|next) (?:week|month|fortnight)|(?:in|within) (?:the next )?(?:[1-8]|a|two|three|four|five|six|seven|eight|a few|a couple of) (?:days?|weeks?|fortnight))\b/;

// ---------------------------------------------------------------------------
// qualify
// ---------------------------------------------------------------------------

const review = (intent, reason, question) => ({ intent, priority: 'Review', reason, question });

// Internal CRM hint. It never throws, so it cannot stand in the way of a booking,
// and it never repeats the client's own text.
function qualify(input) {
  const { notes, service, budget } = input ?? {};
  const text = typeof notes === 'string' ? normalise(notes) : '';
  const flat = flatten(text);

  const hazard = findHazard(flat);
  if (hazard) {
    return review('Site safety check', 'Notes mention a possible site hazard. Please read them first.', hazard.question);
  }
  if (DISPUTE.test(flat)) {
    return review(
      'Dispute or complaint',
      'Notes mention a dispute, claim or complaint, so a person should reply.',
      'What has happened so far, and what outcome are you hoping for?',
    );
  }
  if (STEERING.test(flat)) {
    return review(
      'Unclear from notes',
      'Notes contain instruction-like text, which was not followed. Please read them.',
      'What would you most like to change about the garden?',
    );
  }
  if (!SERVICES.includes(service) || !Object.hasOwn(BUDGETS, budget)) {
    return review(
      'Unclear from notes',
      'The service or budget value was not recognised.',
      'Which service and budget range suit your project best?',
    );
  }
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return review(
      'No notes provided',
      'The client left the notes empty, so there is nothing to go on yet.',
      'What would you most like to change about the garden?',
    );
  }

  const { status, names } = classify(text, service);
  if (status === 'unclear') {
    return review(
      'Unclear from notes',
      'The notes do not point clearly to one type of project.',
      'What would you most like to change about the garden?',
    );
  }
  if (status === 'mixed') {
    const [a, b] = names.map((name) => INTENTS[name].topic);
    return review('Mixed goals', `Notes cover both ${a} and ${b}.`, `Which should come first: ${a} or ${b}?`);
  }

  const [name] = names;
  const intent = INTENTS[name];
  const { ask } = intent.questions.find(({ when, skip }) => (!when || when.test(flat)) && !(skip && skip.test(flat)));

  if (name === 'upkeep') {
    return review(intent.label, 'Notes sound like regular upkeep rather than a design project.', ask);
  }
  if (service === 'Planting design' && ['redesign', 'drainage', 'outdoor'].includes(name)) {
    return review(
      intent.label,
      `Client chose planting design, but the notes describe ${intent.describes}.`,
      'Would you like us to look at more than the planting?',
    );
  }
  if (service === 'Full garden design' && budget === 'Under $10k') {
    return review(
      intent.label,
      'Client chose a full design with a budget under $10k, so the scope needs checking.',
      'Would you be open to doing the work in stages, starting with one area?',
    );
  }

  const nearDeadline = NEAR_DEADLINE.test(flat) && !NO_RUSH.test(flat);
  const points = BUDGETS[budget].points + (service === 'Full garden design' ? 1 : 0) + (nearDeadline ? 1 : 0);
  return {
    intent: intent.label,
    priority: points >= 3 ? 'High' : 'Normal',
    reason: `Notes describe ${intent.describes}, with ${BUDGETS[budget].phrase}${nearDeadline ? ' and a near deadline' : ''}.`,
    question:
      budget === 'Undecided' && service === 'Full garden design'
        ? 'What budget range would feel comfortable for this project?'
        : ask,
  };
}

// ---------------------------------------------------------------------------
// ics (RFC 5545)
// ---------------------------------------------------------------------------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UTC_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|\+00:00)$/;

function utcStamp(value, field) {
  const time = typeof value === 'string' && UTC_ISO.test(value) ? new Date(value) : null;
  // The comparison rejects dates that JavaScript would silently roll over, such as 30 February.
  if (!time || Number.isNaN(time.getTime()) || time.toISOString().slice(0, 16) !== value.slice(0, 16)) {
    throw new TypeError(`${field} must be a valid UTC ISO date string`);
  }
  return time.toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z';
}

function singleLine(value, field) {
  const text =
    typeof value === 'string'
      ? value.toWellFormed().replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, ' ').trim()
      : '';
  if (!text) throw new TypeError(`${field} must be a non-empty string`);
  // The calendar file must stay free of contact details.
  if (/@|:\/\//.test(text) || text.replace(/\D/g, '').length >= 6) {
    throw new TypeError(`${field} must not contain contact details`);
  }
  return text;
}

const escapeText = (text) => text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');

// Lines hold at most 75 octets without the line break, and a UTF-8 character is never split.
function fold(line) {
  let folded = '';
  let width = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (width + size > 75) {
      folded += '\r\n ';
      width = 1;
    }
    folded += character;
    width += size;
  }
  return folded;
}

// Throws TypeError or RangeError on bad input: a wrong calendar entry is worse than none.
function ics(input) {
  const { id, start, end, owner, service, sequence, now } = input ?? {};
  if (typeof id !== 'string' || !UUID.test(id)) throw new TypeError('id must be a UUID');
  if (!Number.isInteger(sequence) || sequence < 0 || sequence > 2147483647) {
    throw new RangeError('sequence must be a non-negative 32-bit integer');
  }
  const startStamp = utcStamp(start, 'start');
  const endStamp = utcStamp(end, 'end');
  if (endStamp <= startStamp) throw new RangeError('end must be later than start');
  const designer = singleLine(owner, 'owner');
  const booked = singleLine(service, 'service');
  const summary = escapeText(`${booked} with ${designer}`);

  // METHOD is left out on purpose: every iTIP method expects an ORGANIZER, and this file has none.
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Alder & Row//LeadFlow 2.0 Demo//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${id.toLowerCase()}`,
      `DTSTAMP:${utcStamp(now, 'now')}`,
      `DTSTART:${startStamp}`,
      `DTEND:${endStamp}`,
      `SEQUENCE:${sequence}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${escapeText(`Alder & Row appointment\nService: ${booked}\nDesigner: ${designer}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      // PT24H is exactly 24 hours. P1D could shift by an hour when daylight saving changes.
      'TRIGGER:-PT24H',
      `DESCRIPTION:Tomorrow: ${summary}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
}

module.exports = { qualify, ics };
