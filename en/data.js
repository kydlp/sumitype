export const CATS = [
    { key: "nature", label: "Nature Resonance", icon: "🌿" },
    { key: "urban", label: "Urban Vibes", icon: "🏙️" },
    { key: "roots", label: "Rooted Spirit", icon: "🌳" },
    { key: "quiet", label: "Quiet Recharge", icon: "🤫" },
    { key: "social", label: "Community Love", icon: "👥" },
    { key: "future", label: "Future Forward", icon: "🔮" },
    { key: "stable", label: "Stability Anchor", icon: "⚓" },
    { key: "fluid", label: "Flow Explorer", icon: "🌊" },
];

export const TYPES = [
    {
        id: "nomad", name: "Nomad Wanderer", emoji: "🌏", color: "#6bcb77", catch: "The one who can thrive anywhere",
        weights: { nature: 18, urban: 10, roots: 5, quiet: 14, social: 10, future: 16, stable: 5, fluid: 22 },
        compat: ["urban", "startup"], spark: ["roots"]
    },
    {
        id: "urban", name: "Urban Pioneer", emoji: "🏙️", color: "#4d96ff", catch: "The one who feeds off the city's energy",
        weights: { nature: 5, urban: 28, roots: 8, quiet: 8, social: 14, future: 14, stable: 18, fluid: 5 },
        compat: ["startup", "social"], spark: ["hermit"]
    },
    {
        id: "roots", name: "Deeply Rooted", emoji: "🌳", color: "#ff9f43", catch: "The one who genuinely believes their hometown is the best",
        weights: { nature: 14, urban: 8, roots: 28, quiet: 10, social: 22, future: 6, stable: 10, fluid: 2 },
        compat: ["social", "cospa"], spark: ["nomad"]
    },
    {
        id: "cospa", name: "Cost-Performance Sage", emoji: "💴", color: "#ffd93d", catch: "The one who explains everything with cost-performance",
        weights: { nature: 12, urban: 10, roots: 14, quiet: 16, social: 8, future: 8, stable: 28, fluid: 4 },
        compat: ["roots", "hermit"], spark: ["urban"]
    },
    {
        id: "social", name: "People Magnet", emoji: "👥", color: "#ff6bbd", catch: "The one who loves people so much they can't leave",
        weights: { nature: 10, urban: 12, roots: 16, quiet: 4, social: 32, future: 10, stable: 12, fluid: 4 },
        compat: ["roots", "urban"], spark: ["hermit"]
    },
    {
        id: "hermit", name: "Mountain Hermit", emoji: "🏔️", color: "#48dbfb", catch: "The one quietly trying to ditch civilization",
        weights: { nature: 36, urban: 4, roots: 10, quiet: 28, social: 8, future: 4, stable: 8, fluid: 2 },
        compat: ["cospa", "nomad"], spark: ["social"]
    },
    {
        id: "startup", name: "Startup Soul", emoji: "🚀", color: "#ff6b6b", catch: "The one who'll probably start a company in 3 years",
        weights: { nature: 6, urban: 20, roots: 4, quiet: 8, social: 10, future: 30, stable: 8, fluid: 14 },
        compat: ["urban", "nomad"], spark: ["roots"]
    },
    {
        id: "harmony", name: "Harmonious Adapter", emoji: "☯️", color: "#a06bff", catch: "The one who finds joy anywhere",
        weights: { nature: 12, urban: 12, roots: 14, quiet: 14, social: 14, future: 12, stable: 14, fluid: 8 },
        compat: ["roots", "social"], spark: ["startup"]
    },
];

/* ══ 32 COMBO: { desc, aruaru[3], quadrant_hint } ══ */
export const COMBO = {
    nomad_NT: {
        desc: "Picks cities with data and hypotheses. The type who optimizes even relocation — 'Live there for 3 months, if it sucks, move on.' Books flights only after comparing Wi-Fi speeds and rent prices in a spreadsheet. Super rational, yet still gets unexpectedly hooked on a place. And they enjoy that too.",
        aruaru: ["Spends 30 minutes walking around the destination on Google Street View before deciding", "First thing they do in any new city is run a Wi-Fi speed test", "Has tried to statistically verify the phrase 'home is where you make it'"],
    },
    nomad_NF: {
        desc: "The 'I feel called here' mover. Chooses places with intuition rather than logic, yet somehow always lands in amazing spots. People shape their impression of a city. The type who walks into a random café in an unknown town, befriends the owner, and ends up staying for half a year.",
        aruaru: ["Says 'I want to live here' an absurd number of times while traveling", "Has moved because 'the air just felt different'", "Makes a regular spot in a completely new city within 3 days"],
    },
    nomad_SJ: {
        desc: "The methodical, well-planned nomad. Does incredibly thorough research and has their daily routine set from day one after moving. Their move-out and move-in paperwork is flawless. Looks like a free spirit but is actually extremely organized — and that structure gives them the confidence to keep moving.",
        aruaru: ["Has an Excel checklist for every move", "Always optimizes belongings to fit in just 5 cardboard boxes", "Sends forwarding address forms ridiculously early"],
    },
    nomad_SP: {
        desc: "The impulsive true wanderer. Decides on Friday night 'I'm moving to Okinawa next month' — and actually does it. Makes friends at lightning speed; within a week locals are saying 'Haven't you always lived here?' No plan, but their body somehow always finds the right answer.",
        aruaru: ["Bought plane tickets before deciding on the destination", "'Let's just go' has decided most of their life", "Has so little luggage that moving companies are shocked"],
    },
    urban_NT: {
        desc: "Uses the city as a high-performance tool. Chooses their current home after optimizing commute time, distance to stations, supermarket hours — everything. Prioritizes efficiency and growth, so big cities like Tokyo, Osaka, or Fukuoka become the optimal choice. Doesn't get emotional about the city, but the rational pick ends up feeling the most comfortable.",
        aruaru: ["Has calculated their own rent-to-convenience score", "Chose a new place because it reduced transfers by one", "Has three favorite cafés, each used for different purposes"],
    },
    urban_NF: {
        desc: "Wants to live in a city, but for different reasons. Not for efficiency or money, but for cafés, museums, and tiny bookstores within walking distance. Feels the 'temperature' of the streets and settles where it feels right. Loves back alleys more than main roads. Skilled at finding their own quiet spots inside the city.",
        aruaru: ["Chooses where to live based on favorite shops", "Has 5+ different weekend walking routes", "Lives by the feeling 'this city's air matches me'"],
    },
    urban_SJ: {
        desc: "Loves the 'reliability' of the city. Trains run on time, convenience stores are 24/7, hospitals are close. Truly appreciates that these 'normal things' are all in place. Doesn't seek adventure, but steadily builds life in the chosen location. Moves rarely, but has high satisfaction.",
        aruaru: ["Wants to live near a big hospital 'just in case'", "Prefers improving their current place over moving", "Can shop at the same supermarket for 10 years"],
    },
    urban_SP: {
        desc: "A genius at turning the city into their playground. Goes to new shops on opening day. Shows up at trending events. Can casually move to the next station when bored. The city's 'something is always happening' energy is their fuel — quiet residential areas make them restless.",
        aruaru: ["Has usually already been to any shop someone mentions", "Chooses where to live based on 'is it fun to walk around?'", "Action radius barely changes even when address does"],
    },
    roots_NT: {
        desc: "The rare type who can talk about their hometown with data. Turns their home into the optimal solution with logic like 'best QOL per rent' and 'highest happiness per commute time.' Says 'this place is best' based on calculation, not emotion — so it’s convincing.",
        aruaru: ["Can give a 3-minute presentation on why their hometown is great", "Has 5 counterarguments to 'You should move to Tokyo'", "Somehow knows local statistics"],
    },
    roots_NF: {
        desc: "Connected to people so deeply that the land itself feels rooted. Lives with 'people' more than 'place.' Moving would feel like being uprooted. Seeing childhood friends regularly, having parents nearby, being called by name at favorite shops — all of these are reasons to stay.",
        aruaru: ["When thinking about moving, worries first about 'leaving that person'", "Remembers every local friend's birthday", "Thinks of returning home as 'going home,' not 'visiting'"],
    },
    roots_SJ: {
        desc: "Actively participates in local festivals and neighborhood association activities. Prepares for festivals, circulates bulletins, takes garbage duty. Finds it meaningful rather than annoying. Their steady effort builds trust, so they get help when they really need it.",
        aruaru: ["Has never turned down a neighborhood association role", "Has family evacuation plans and meeting points ready", "Circulates the bulletin faster than anyone in the area"],
    },
    roots_SP: {
        desc: "The type who fully enjoys their hometown. Knows 20 hidden gems tourists don't. Understands seasonal pleasures: 'This mountain is best this time of year,' 'That shop has a summer-only special.' Not uninterested in the outside world — just that their hometown still has so much left to discover.",
        aruaru: ["Has a perfected sightseeing route for guests", "Has at least three local restaurants where they order 'the usual'", "Has set places they go each season"],
    },
    cospa_NT: {
        desc: "Calculates the optimal rent-to-disposable-income ratio in a spreadsheet. Evaluates moving destinations by ROI. Goes all the way: 'Saving ¥30k a month = ¥360k a year = ¥3.6M in 10 years. If I invest that…' Optimization isn’t just saving money — it’s basically a hobby.",
        aruaru: ["Always knows their rent-to-take-home-pay ratio", "Has calculated the payback period for moving costs", "'How much is rent there?' is their version of small talk"],
    },
    cospa_NF: {
        desc: "Looks at 'mental margin' more than money. Lives cheaply so the saved cash can go toward what they love. Saving isn’t the goal — protecting their 'likes' is the strategy. Looks modest but actually lives richly.",
        aruaru: ["Pours every yen saved on rent straight into hobbies", "Declutters with 'I don’t need this' rather than 'I can’t afford it'", "Believes cheap living = more free time"],
    },
    cospa_SJ: {
        desc: "Manages fixed costs perfectly. Cheap SIM, furusato tax donation, flawless household accounts. Chooses where to live based first on rent. Doesn’t splurge, but spends properly on what matters. Solid yet high quality of life. That balance is their superpower.",
        aruaru: ["Compares rent prices across 3+ sites before moving", "Knows their average monthly utility bills", "Switches payment methods based on reward rates"],
    },
    cospa_SP: {
        desc: "Lives cheaply and splurges on experiences. Extreme contrast in spending — minimal on housing, huge on fun. 'Home is just for sleeping' in practice; they’re barely ever home. And because they’re happy, it’s the correct cost-performance move.",
        aruaru: ["Cheap rent but absurdly high dining-out budget", "Doesn’t mind a tiny room at all", "'Home is less fun than outside' is their motto"],
    },
    social_NT: {
        desc: "Uses networks strategically. Chooses where to live based on access to people they want to meet. Sees community as an asset. First thing after moving: map out the key people in the city. Rational but not antisocial — great at gathering info through people.",
        aruaru: ["Has chosen a place through 'geographic optimization of my network'", "Finds 3 community events in the first month", "Has a wide 'ask this person' network"],
    },
    social_NF: {
        desc: "Pure type who loves people too much to leave. Other people’s happiness is directly tied to their own. Moves to be near someone, stays because they don’t want to be apart. Their human relationships literally form the map of their life.",
        aruaru: ["Researches a friend’s move like it’s their own", "'Come live closer!' is their strongest expression of love", "Prefers staying at someone’s house over traveling"],
    },
    social_SJ: {
        desc: "Values neighborly relationships. Circulates bulletins, shares food, always says hello. Naturally practices old-school proper neighbor etiquette. Finds it comforting rather than bothersome. Knows in their bones that life is built on trust.",
        aruaru: ["Greets all neighbors on moving day", "Has great taste in omiyage when sharing food", "Always participates in local disaster drills"],
    },
    social_SP: {
        desc: "Party host or regular. Lives where people gather because 'it’s fun.' Never turns down an invitation and loves inviting others. Chooses housing based on 'easy to have people over.' Tends to pick station-nearby apartments with bigger living rooms.",
        aruaru: ["Their place is the local hangout spot", "Sends 'you free today?' messages at least 3 times a day", "First thing they check in floor plans is living room size"],
    },
    hermit_NT: {
        desc: "Extremely skilled at enjoying solitude. Can keep producing intellectually even deep in the mountains as long as there’s Wi-Fi. Knows from data that fewer people = better focus, and casually drops stats like 'urban noise reduces productivity by 23%.' Still goes to the city a few times a year to recharge through people.",
        aruaru: ["Casually talks about 'the inverse correlation between population density and productivity'", "Dream house includes a server room", "Feels calm when it’s so quiet they can hear the clock ticking"],
    },
    hermit_NF: {
        desc: "Time facing themselves in nature is their lifeline. Just seeing green from the window makes their breathing deeper. Feels something slowly chipped away in the city — and it’s not their imagination. In mountains or by the sea, they feel their own outline clearly again.",
        aruaru: ["Gets happy when they open the window and hear birds", "Feels slightly off after long periods in the city", "Has cried (good tears) in nature"],
    },
    hermit_SJ: {
        desc: "Perfect preparation for countryside living. Has researched firewood chopping, home gardening, local government relocation support — everything. Not 'someday' but 'moving in Year X, Month Y.' The long prep makes the actual move incredibly polished.",
        aruaru: ["Knows at least 3 relocation support programs for their target area", "Set a concrete deadline like 'move by age 35' instead of 'when I retire'", "Owns DIY tools but still lives in the city"],
    },
    hermit_SP: {
        desc: "Fishing, camping, surfing, DIY. Has so many things they want to do in nature that city time feels wasted. Weekends aren’t enough anymore, so they end up moving near nature. Didn’t consciously decide — their body just moved.",
        aruaru: ["All weekend plans are outdoor activities", "Back seat of car is always packed with camping gear", "'Sea within 30 minutes' is a must for housing"],
    },
    startup_NT: {
        desc: "Wanders between startup holy lands: Shibuya, Fukuoka, maybe Singapore next. Chooses places based on ecosystem quality — VC density, meetup frequency, active founder community. Knows opportunities come to you when you’re in the right environment.",
        aruaru: ["Checks coworking space monthly fees before rent", "First question when considering a move: 'How many startups are here?'", "Business card exchanges turn into friendships"],
    },
    startup_NF: {
        desc: "Wants to solve social issues. Tech × regional revitalization, education × IT, agriculture × AI. Actively trying to change the places themselves. Driven by 'I want to make this place better,' not just profit. Naturally drawn to places with real challenges rather than big cities.",
        aruaru: ["Every business plan includes 'local challenges'", "Sees potential move destinations as markets", "Has thought 'What would change if I lived here?'"],
    },
    startup_SJ: {
        desc: "Wants to start a company but builds a solid foundation first. Uses every available grant, startup loan, incubator. Looks risky but has excellent safety nets. Chooses locations based on 'which municipality offers the best startup support.'",
        aruaru: ["Has a spreadsheet comparing local government startup support", "Prefers 'start in the countryside and get subsidies' over Tokyo", "Finishes financial planning before writing the business plan"],
    },
    startup_SP: {
        desc: "Acts the moment an idea hits. Lives at the front line of whatever project they’re on right now. This week Shibuya, next month Fukuoka, half a year later back in Tokyo. Not settled, but never stagnant. Speed is their greatest weapon.",
        aruaru: ["Actually started a company on 'let’s just try it'", "Has changed addresses more than anyone in their friend group", "Receptionists at WeWork recognize their face"],
    },
    harmony_NT: {
        desc: "Adapts anywhere because they unconsciously analyze the environment. When arriving in a new city, they first grasp the structure — supermarket locations, station crowds, local vibe. Not optimizing, but 'understanding then blending in.' It’s actually a product of intelligence.",
        aruaru: ["Grasps an entire new city in one day", "Genuinely believes and proves 'home is where you make it'", "Establishes a full daily rhythm within a week anywhere"],
    },
    harmony_NF: {
        desc: "Extremely good at developing attachment to places. Develops a 'I kinda like it here' feeling within six months anywhere. Not dull — just naturally finds small joys everywhere. A flowerbed found on a walk, a bakery they became a regular at, the grandma next door who says hello. Those things pile up into 'my place.'",
        aruaru: ["First thing they find after moving is a nice walking path", "Can honestly say they liked every place they’ve lived", "Starts talking about 'that bakery here…' and can’t stop"],
    },
    harmony_SJ: {
        desc: "Makes the best of whatever environment they’re given. Low attachment to specific places because they can create stability anywhere. First things after moving: learn garbage days, greet neighbors, find a family doctor. That steadiness creates the feeling of 'properly living' no matter where.",
        aruaru: ["Fully understands garbage rules on moving day", "Has a regular spot within 3 months anywhere", "Can prove 'home is where you make it' with actual results"],
    },
    harmony_SP: {
        desc: "Quickly enjoys any new environment. Finds regular spots incredibly fast after moving. Can talk about 'that ramen place…' within two weeks. Doesn’t choose places because they have a nose for discovering fun anywhere. That’s a real talent.",
        aruaru: ["Starts exploring the neighborhood on day 2 after moving", "High success rate with 'let’s just go in'", "Friends are shocked: 'You already know so much about this place?'"],
    },
};

/* ══ COMPAT REASONS ══ */
export const COMPAT_REASONS = {
    "nomad_urban": "Every time you move, the Urban type gives you city intel. Your different action ranges mean endless conversation.",
    "nomad_startup": "Both always looking at 'the next place.' Being together expands your horizons. Running into each other in the same city again is always fun.",
    "nomad_roots": "Complete opposites make it interesting. The rooted type gives stability, the wanderer gives stimulation. Perfect balance.",
    "urban_startup": "Different reasons for living in the same city, but overlapping action areas. Work talk and private talk mix naturally.",
    "urban_social": "Two people-loving city types together. City events and new shop info come in at double speed.",
    "urban_hermit": "Completely opposite weekend styles. Peeking into each other’s worlds is refreshing and broadens perspective.",
    "roots_social": "Two people who put down roots in the same place. Easy to build deep relationships; your networks naturally connect.",
    "roots_cospa": "Shared language of practicality. Being able to confirm 'this is good enough' brings peace of mind.",
    "cospa_hermit": "Similar direction of 'live richly without spending much.' Easy to align on living cheaply in nature.",
    "nomad_hermit": "One roams the world, the other retreats to the mountains. But both share the root of 'choosing their own place.' Once a year the nomad crashes at the hermit’s mountain cabin.",
    "cospa_urban": "Opposite attitudes toward money. The cost-performance type says 'Isn’t that rent too high?' The urban type replies 'This location is worth it.' You learn from each other’s viewpoints.",
    "social_hermit": "Total opposites. The people-lover drags the hermit outside; the hermit teaches the value of alone time.",
    "startup_roots": "Startup type discovers local resources; rooted type provides local trust networks. The golden combo for regional revitalization.",
    "harmony_roots": "The harmonious type blends into any place, so they fit naturally into the rooted person’s hometown. Calm and stable relationship.",
    "harmony_social": "Two people-lovers. The air around you just feels better when you’re together.",
    "harmony_startup": "Opposite speeds. The harmonious type is initially overwhelmed by the startup energy but grows faster together.",
};

/* ══ QUADRANT DESCRIPTIONS ══ */
export const QUADRANT_DESC = {
    "nature_community": "🏔️ Wants to live with everyone in nature. Values rural communities and local connections. Human relationships become the greatest asset after moving.",
    "nature_individual": "🌿 Wants to live at their own pace in nature. Quiet time and personal space are top priority. Ideal is remote work with a mountain view.",
    "urban_community": "👥 Wants to connect with people in the city. Feels energy from events, parties, and communities. Good access directly expands your network.",
    "urban_individual": "🏙️ Wants to polish themselves in the city. Prioritizes career, future potential, and efficiency. Abundance of options equals freedom. Personal quiet time exists even in the city.",
};

/* ══ QUESTIONS ══ */
// (scoring helpers and QUESTIONS array remain exactly the same)
const bp = (l, r) => [{ [l]: 3, [r]: -1 }, { [l]: 2, [r]: -0.5 }, {}, { [r]: 2, [l]: -0.5 }, { [r]: 3, [l]: -1 }];
const sc = (c) => [{ [c]: 2 }, { [c]: 2 }, { [c]: 1 }, { [c]: 2 }, { [c]: 2 }];

export const QUESTIONS = [
    // Phase 1: Nature × Urban (7 questions)
    { left: "I want to live near the ocean", right: "I want to live near the mountains", scoring: sc('nature') },
    { left: "I want to live under a sky full of stars", right: "I want to live where city lights sparkle at night", scoring: bp('nature', 'urban') },
    { left: "Being in nature makes me feel restored", right: "I feel settled in a convenient urban environment", scoring: [{ nature: 3, quiet: 1, urban: -2 }, { nature: 2, urban: -0.5 }, { nature: 1, urban: 1 }, { urban: 2, nature: -0.5 }, { urban: 3, stable: 1, nature: -2 }] },
    { left: "I want to live within walking distance of restaurants and cafés", right: "I want to live where I can eat simple meals with local ingredients", scoring: bp('urban', 'nature') },
    { left: "Life feels richer with museums and live venues nearby", right: "Life feels richer with nature walks and local festivals", scoring: bp('urban', 'nature') },
    { left: "I feel safer with good train and bus access", right: "I feel safer with wide open land where I can drive freely", scoring: bp('stable', 'fluid') },
    { left: "I love waking up to the sounds of nature", right: "I love waking up to the buzz of the city", scoring: bp('nature', 'urban') },

    // Phase 2: Roots × Fluid (6 questions)
    { left: "I’m drawn to the idea of living in the same town forever", right: "I want to regularly change where I live", scoring: bp('roots', 'fluid') },
    { left: "I’m attracted to places with history and culture", right: "I’m attracted to brand-new places still being created", scoring: bp('roots', 'future') },
    { left: "I want to find a place where I can say 'this is my place'", right: "I’m myself no matter where I am — location doesn’t matter", scoring: bp('roots', 'fluid') },
    { left: "I think lifestyle matters more than location", right: "I think where you live determines your lifestyle", scoring: bp('fluid', 'roots') },
    { left: "I often think 'I want to live here' when traveling", right: "Travel is travel — where I live is a different story", scoring: bp('fluid', 'stable') },
    { left: "I’ve seriously considered moving overseas or to the countryside", right: "It’s hard for me to imagine making a big change in where I live", scoring: bp('fluid', 'stable') },

    // Phase 3: Quiet × Community (8 questions)
    { left: "Time alone restores me", right: "Time with others restores me", scoring: bp('quiet', 'social') },
    { left: "Surrounding noise greatly affects my concentration and mood", right: "A bit of noise doesn’t bother me — liveliness is better", scoring: bp('quiet', 'urban') },
    { left: "I want nights to be quiet", right: "I want the city to still be alive at night", scoring: bp('quiet', 'urban') },
    { left: "I want to belong to a community with deep neighborly ties", right: "I prefer a comfortable distance with neighbors", scoring: bp('social', 'quiet') },
    { left: "I want to actively participate in local festivals and events", right: "I don’t mind skipping local events", scoring: bp('social', 'quiet') },
    { left: "I want a place where I can think 'I want to do something for this town'", right: "If I like it here, that’s enough", scoring: bp('social', 'roots') },
    { left: "I feel peace in wide open land with few people", right: "I feel peace in compact towns with lots of people", scoring: bp('quiet', 'urban') },
    { left: "Having close friends nearby increases my life satisfaction", right: "Online connection is enough even if friends are far", scoring: bp('social', 'fluid') },

    // Phase 4: Future × Stability (7 questions)
    { left: "I choose where to live imagining life 10 years from now", right: "I choose based on whether it feels good right now", scoring: bp('future', 'stable') },
    { left: "I want to find a place where I can think 'let’s grow old here together'", right: "Where I live should change with life stages", scoring: bp('future', 'fluid') },
    { left: "I like environments where my rhythms and routines are protected", right: "I like environments where something different happens every day", scoring: bp('stable', 'fluid') },
    { left: "Moving causes stress until I get used to it", right: "I adapt relatively quickly after moving", scoring: bp('stable', 'fluid') },
    { left: "Having supermarkets and hospitals is a basic requirement", right: "A bit of inconvenience actually enriches life", scoring: bp('stable', 'nature') },
    { left: "Predictable security gives me energy", right: "Unpredictable change gives me energy", scoring: bp('stable', 'fluid') },
    { left: "I want to choose a place now considering medical and educational environment", right: "I can think about those when I actually need them", scoring: bp('future', 'fluid') },

    // Phase 5: Auxiliary (4 questions)
    { left: "I like places where casual conversations with strangers happen", right: "I like places where I connect deeply only with people I already know", scoring: bp('urban', 'roots') },
    { left: "New shops opening excites me", right: "Long-standing shops and unchanging scenery give me peace", scoring: bp('urban', 'roots') },
    { left: "I want to choose where to live together with someone important", right: "I want to decide where to live based on my own will", scoring: [{ future: 3, social: 1 }, { future: 2, social: 1 }, { future: 1 }, { future: 1, fluid: 1 }, { fluid: 2, future: -1 }] },
    { left: "I want to live in a place where I can naturally interact with many generations", right: "I want to live where people of similar age and values gather", scoring: [{ social: 2, roots: 1 }, { social: 2 }, { social: 1 }, { social: 2, urban: 1 }, { social: 2, urban: 2 }] },

    // Phase 6: Contradiction Check (3 questions)
    { left: "I feel secure knowing I can move anytime", right: "I feel secure having roots somewhere", scoring: bp('fluid', 'roots') },
    { left: "I want a place where I can protect my alone time", right: "I want a place where I can be with someone anytime", scoring: bp('quiet', 'social') },
    { left: "I think I’ll still be in the same town 10 years from now", right: "I think I’ll be living somewhere else 10 years from now", scoring: bp('roots', 'fluid') },
];

/* ══ CITIES DATA ══ */
export const CITIES = [
    {
        id: 1, name: "Hokkaido", cat: "nature", vibe: "Vast nature and great cost-performance",
        rent: "¥42k", diff: "-53%", fact: "Central Sapporo runs on one subway",
        story: "Live in central Sapporo for less than half of Tokyo rent. Summers at a cool 25°C, the Snow Festival and powder snow in winter, morning walks in Maruyama Park. Once you get used to this much space, going back is hard.",
        scores: { nature: 84, urban: 43, roots: 51, quiet: 58, social: 44, future: 42, stable: 46, fluid: 49 }
    },
    {
        id: 4, name: "Miyagi (Sendai)", cat: "regional", vibe: "Tohoku’s capital — balanced type",
        rent: "¥55k", diff: "-39%", fact: "Tokyo in 90 min by Shinkansen",
        story: "The 'City of Trees', with the zelkova avenue of Jozenji-dori running through its heart. Tokyo is 90 minutes by bullet train; gyutan, imoni parties and the winter Pageant of Starlight are local life. Searching for 'just the right amount of city' usually ends in Sendai.",
        scores: { nature: 56, urban: 61, roots: 50, quiet: 43, social: 56, future: 56, stable: 64, fluid: 50 }
    },
    {
        id: 11, name: "Saitama", cat: "bed", vibe: "Best access to central Tokyo",
        rent: "¥65k", diff: "-28%", fact: "Omiya → Shinjuku in 30 min",
        story: "Thirty minutes from Omiya to Shinjuku, rent ¥20–30k cheaper than inside Tokyo, and everything you need at the station. Saitama laughs along with the jokes about itself — and quietly wins on livability.",
        scores: { nature: 38, urban: 68, roots: 48, quiet: 43, social: 54, future: 58, stable: 76, fluid: 52 }
    },
    {
        id: 12, name: "Chiba", cat: "bed", vibe: "Ocean and city both available",
        rent: "¥62k", diff: "-31%", fact: "Tokyo Station in 40 min + beaches",
        story: "Makuhari's beach, surfing on the outer coast, and Tokyo Station 40 minutes away — all real. The only part of Greater Tokyo where 'wanna hit the beach?' is a casual weekend line.",
        scores: { nature: 50, urban: 66, roots: 48, quiet: 44, social: 52, future: 56, stable: 72, fluid: 52 }
    },
    {
        id: 13, name: "Tokyo", cat: "metro", vibe: "The capital where everything gathers",
        rent: "¥90k", diff: "base", fact: "Rent ~2× the national average",
        story: "Unmatched in choice — and in rent, at roughly double the national average for a studio. Whether you truly need the things 'only Tokyo has' is exactly what this quiz is asking.",
        scores: { nature: 22, urban: 92, roots: 35, quiet: 23, social: 62, future: 92, stable: 92, fluid: 65 }
    },
    {
        id: 14, name: "Kanagawa (Yokohama)", cat: "metro", vibe: "City and sea coexisting",
        rent: "¥74k", diff: "-18%", fact: "Minato Mirai & Shonan within 30 min",
        story: "Minato Mirai's night views, Motomachi shopping streets, and Shonan's beaches 30 minutes away. Urban convenience plus sea air — and a classic soft landing for people burnt out on Tokyo.",
        scores: { nature: 44, urban: 81, roots: 41, quiet: 33, social: 58, future: 76, stable: 86, fluid: 59 }
    },
    {
        id: 17, name: "Ishikawa (Kanazawa)", cat: "culture", vibe: "Treasure trove of culture and food",
        rent: "¥52k", diff: "-42%", fact: "21st Century Museum & Omicho Market on foot",
        story: "The 21st Century Museum, Omicho Market, Kenrokuen and the Higashi Chaya district — all within walking or cycling range. Cultural density rivaling Tokyo at nearly half the rent. The teahouse streets under snow are a residents-only reward.",
        scores: { nature: 62, urban: 50, roots: 54, quiet: 48, social: 56, future: 48, stable: 52, fluid: 46 }
    },
    {
        id: 20, name: "Nagano", cat: "nature", vibe: "#1 most popular for relocation — nature",
        rent: "¥48k", diff: "-47%", fact: "Top-class relocation support programs",
        story: "A perennial #1 in relocation-destination rankings. Matsumoto's castle town, Karuizawa's forests, morning mist over Tateshina. Generous municipal relocation grants — and yes, some people really do Shinkansen-commute to Tokyo jobs.",
        scores: { nature: 84, urban: 44, roots: 55, quiet: 51, social: 56, future: 46, stable: 46, fluid: 45 }
    },
    {
        id: 22, name: "Shizuoka", cat: "balance", vibe: "Mt. Fuji, ocean, and hot springs",
        rent: "¥53k", diff: "-41%", fact: "1h by Shinkansen to both Tokyo & Nagoya",
        story: "A life where Mt. Fuji is part of your daily commute view. Atami and Izu hot springs are day-trip range, Suruga Bay seafood is everyday food, and both Tokyo and Nagoya are an hour away by Shinkansen. Quietly powerful location.",
        scores: { nature: 68, urban: 58, roots: 51, quiet: 45, social: 54, future: 52, stable: 60, fluid: 49 }
    },
    {
        id: 23, name: "Aichi (Nagoya)", cat: "metro", vibe: "Kingdom of manufacturing",
        rent: "¥60k", diff: "-33%", fact: "60% of Tokyo rent, big-city job market",
        story: "Rent at 60% of Tokyo with a metro network and job market of a true big city. Morning-set café culture, miso katsu, tebasaki — and the Toyota economic zone as a very solid foundation for life.",
        scores: { nature: 42, urban: 79, roots: 40, quiet: 33, social: 56, future: 76, stable: 80, fluid: 60 }
    },
    {
        id: 25, name: "Shiga", cat: "balance", vibe: "Lake Biwa and Kansai access",
        rent: "¥54k", diff: "-40%", fact: "Otsu → Kyoto in 9 min by train",
        story: "Watch the sunrise over Lake Biwa, then commute to Kyoto in 9 minutes (Otsu → Kyoto Station). Rent about ¥20k below Kyoto City. The lakeside scenery of Kosei gets called 'Japan's Switzerland' — a true insider's optimal solution.",
        scores: { nature: 66, urban: 56, roots: 51, quiet: 45, social: 56, future: 54, stable: 58, fluid: 49 }
    },
    {
        id: 26, name: "Kyoto", cat: "culture", vibe: "Ancient capital of culture × nature",
        rent: "¥63k", diff: "-30%", fact: "Kamo River, sento baths, kissaten culture",
        story: "Tourist Kyoto and resident Kyoto are different places. Evening breezes at the Kamo River delta, a stop at the sento, morning sets at an old kissaten. The density of everyday culture packed into its back lanes is unreal.",
        scores: { nature: 68, urban: 68, roots: 49, quiet: 36, social: 64, future: 66, stable: 72, fluid: 51 }
    },
    {
        id: 27, name: "Osaka", cat: "metro", vibe: "Food and laughter capital",
        rent: "¥66k", diff: "-27%", fact: "Tokyo-class city power at 70% of the rent",
        story: "The Umeda–Namba corridor is basically Tokyo-class urban power at 70% of the rent. Shotengai prices and the famously short distance between strangers. 'Great food, great laughs, cheap' compounds the longer you live here.",
        scores: { nature: 28, urban: 87, roots: 42, quiet: 26, social: 64, future: 80, stable: 90, fluid: 58 }
    },
    {
        id: 28, name: "Hyogo (Kobe)", cat: "regional", vibe: "Sophisticated port town",
        rent: "¥62k", diff: "-31%", fact: "Sea and mountains both within 30 min",
        story: "The slopes of Kitano's old foreign quarter, Harborland's night views, hiking on Mt. Rokko — all within 30 minutes. A major city with both sea and mountains is genuinely rare. The bread and pâtisserie level is national-class, too.",
        scores: { nature: 60, urban: 68, roots: 49, quiet: 39, social: 58, future: 60, stable: 72, fluid: 51 }
    },
    {
        id: 34, name: "Hiroshima", cat: "regional", vibe: "Excellent regional core city",
        rent: "¥56k", diff: "-38%", fact: "Daily life runs on the streetcar",
        story: "A compact city where life runs on streetcars. The tree-lined Peace Boulevard, Miyajima 30 minutes away, ferries to the Setouchi islands. Okonomiyaki shifts from 'occasional treat' to 'weekly routine'.",
        scores: { nature: 58, urban: 64, roots: 49, quiet: 41, social: 56, future: 58, stable: 66, fluid: 51 }
    },
    {
        id: 40, name: "Fukuoka", cat: "metro", vibe: "Best cost-performance major city",
        rent: "¥57k", diff: "-37%", fact: "Airport → Tenjin in 11 min by subway",
        story: "Airport to Tenjin in 11 minutes by subway — absurd by world standards. Rent at 60% of Tokyo, yatai food-stall culture, and a fast-growing startup scene. Transplants love it so much that 'Fukuoka evangelism' is a real phenomenon.",
        scores: { nature: 50, urban: 75, roots: 45, quiet: 30, social: 66, future: 76, stable: 76, fluid: 55 }
    },
    {
        id: 43, name: "Kumamoto", cat: "balance", vibe: "Mt. Aso and semiconductor town",
        rent: "¥49k", diff: "-46%", fact: "All tap water is natural groundwater",
        story: "One of the only major cities on earth where tap water is pure natural groundwater. The Aso caldera an hour away, and TSMC's arrival pumping jobs and energy into the region. Possibly the fastest-changing part of regional Japan right now.",
        scores: { nature: 72, urban: 48, roots: 52, quiet: 50, social: 54, future: 50, stable: 50, fluid: 48 }
    },
    {
        id: 44, name: "Oita", cat: "nature", vibe: "Japan’s hot spring capital",
        rent: "¥45k", diff: "-50%", fact: "Japan's #1 in hot spring volume & sources",
        story: "Home to Beppu and Yufuin, Japan's #1 in hot-spring output. 'Onsen after work' stops being a figure of speech. Municipal baths cost a few hundred yen, with sea and mountains close by. A life optimized for recovery.",
        scores: { nature: 72, urban: 41, roots: 57, quiet: 55, social: 52, future: 38, stable: 44, fluid: 43 }
    },
    {
        id: 47, name: "Okinawa", cat: "nature", vibe: "Ocean, sky, and warm people",
        rent: "¥55k", diff: "-39%", fact: "That ocean, 15 min by car from Naha",
        story: "Live in Naha and that ocean is still 15 minutes away by car. No winter, the Yui Rail, lunar-calendar festivals and island time. Wages are lower — which makes it close to paradise for anyone bringing remote-work income.",
        scores: { nature: 90, urban: 42, roots: 56, quiet: 49, social: 66, future: 54, stable: 48, fluid: 44 }
    },
];

/* ══ 47-prefecture tile map ══ */
export const PREF_TILES = [
    { n: "Hokkaido", x: 15, y: 1, cityId: 1 },
    { n: "Aomori", x: 15, y: 3 }, { n: "Akita", x: 14, y: 4 }, { n: "Iwate", x: 15, y: 4 },
    { n: "Yamagata", x: 14, y: 5 }, { n: "Miyagi", x: 15, y: 5, cityId: 4 },
    { n: "Niigata", x: 13, y: 6 }, { n: "Fukushima", x: 14, y: 6 },
    { n: "Gunma", x: 12, y: 7 }, { n: "Tochigi", x: 13, y: 7 }, { n: "Ibaraki", x: 14, y: 7 },
    { n: "Saitama", x: 13, y: 8, cityId: 11 }, { n: "Chiba", x: 14, y: 8, cityId: 12 },
    { n: "Tokyo", x: 13, y: 9, cityId: 13 }, { n: "Kanagawa", x: 12, y: 9, cityId: 14 },
    { n: "Yamanashi", x: 12, y: 8 }, { n: "Nagano", x: 11, y: 7, cityId: 20 },
    { n: "Toyama", x: 10, y: 6 }, { n: "Ishikawa", x: 9, y: 6, cityId: 17 }, { n: "Fukui", x: 9, y: 7 },
    { n: "Gifu", x: 10, y: 7 }, { n: "Aichi", x: 10, y: 8, cityId: 23 }, { n: "Shizuoka", x: 11, y: 9, cityId: 22 },
    { n: "Mie", x: 9, y: 9 }, { n: "Shiga", x: 8, y: 7, cityId: 25 }, { n: "Kyoto", x: 7, y: 7, cityId: 26 },
    { n: "Nara", x: 8, y: 9 }, { n: "Osaka", x: 7, y: 8, cityId: 27 }, { n: "Wakayama", x: 7, y: 9 },
    { n: "Hyogo", x: 6, y: 7, cityId: 28 }, { n: "Tottori", x: 5, y: 7 }, { n: "Shimane", x: 4, y: 7 },
    { n: "Okayama", x: 5, y: 8 }, { n: "Hiroshima", x: 4, y: 8, cityId: 34 }, { n: "Yamaguchi", x: 3, y: 8 },
    { n: "Kagawa", x: 5, y: 9 }, { n: "Tokushima", x: 6, y: 9 }, { n: "Ehime", x: 4, y: 9 }, { n: "Kochi", x: 5, y: 10 },
    { n: "Fukuoka", x: 2, y: 8, cityId: 40 }, { n: "Saga", x: 1, y: 8 }, { n: "Nagasaki", x: 1, y: 9 },
    { n: "Oita", x: 2, y: 9, cityId: 44 }, { n: "Kumamoto", x: 2, y: 10, cityId: 43 }, { n: "Miyazaki", x: 3, y: 10 },
    { n: "Kagoshima", x: 2, y: 11 }, { n: "Okinawa", x: 1, y: 12, cityId: 47 },
];

/* ══ CITY STORY TEMPLATES ══ */
// temperament × city_cat → story function
export const CITY_STORIES = {
    // ── Analyst NT ──
    NT_metro: (c, t) => `Uses the ${c.vibe} at maximum efficiency. Commute routes and lunch spots already optimized. Thinks “I know everything about this city” after 3 months, but still discovers new things after half a year. That’s the depth of a big city.`,

    NT_regional: (c, t) => `Initially feels the “just right” size of ${c.name} is a bit lacking. But the moment they calculate rent-to-income balance, they realize “Wait, isn’t this place rationally the strongest?” Their eye for hidden gems shines here.`,

    NT_nature: (c, t) => `Wi-Fi and nature. With both, intellectual output never stops. ${c.name} has them. Without city noise, the quality of thinking completely changes. Looks at the stars on weekends and thinks “Moving here was the right call.”`,

    NT_culture: (c, t) => `The cultural depth of ${c.name} can’t be understood until you live here. History and logic coexist — adding one more axis to your analytical ability. A rare place that keeps feeding your intellectual curiosity.`,

    NT_balance: (c, t) => `${c.name} isn’t flashy, but when you look at the data it has no weaknesses. Living cost, nature, access — everything is “above average.” Many people who choose rationally end up here.`,

    NT_bed: (c, t) => `Secures access to the center while optimizing rent. ${c.name} is one of the optimal solutions. The life that goes exactly as calculated surprisingly feels the most comfortable.`,

    // ── Diplomat NF ──
    NF_metro: (c, t) => `Initially overwhelmed by the crowds. But conversations with the owner of a tiny back-alley gallery or your new regular café become your place. The real charm of ${c.name} isn’t on the main streets.`,

    NF_regional: (c, t) => `Time flows without rush in ${c.name}. When you feel the warmth of the locals, you think “I was called here.” That intuition is probably right. This city matches your sensitivity.`,

    NF_nature: (c, t) => `Birdsong when you open the window. Morning coffee tastes 30% better. ${c.name}’s nature quietly repairs something inside you that was being worn down. You don’t need words for why you live here. Your body already knows.`,

    NF_culture: (c, t) => `The very air of ${c.name} stimulates your creativity. Old buildings, artisan shops, seasonal events — just living here cultivates your sensitivity. A privilege only residents get.`,

    NF_balance: (c, t) => `${c.name} isn’t a “wow” city. But once you live here you find nice walking paths, regular shops, and think “I like it here.” Treasure that feeling.`,

    NF_bed: (c, t) => `Stimulation from the center + quiet when you return. ${c.name} has that switch. Around the time the station-front bakery knows your “usual,” you realize this is your town.`,

    // ── Sentinel SJ ──
    SJ_metro: (c, t) => `Trains on time, 24-hour convenience stores, nearby hospitals. The solid infrastructure of ${c.name} fully supports your steady lifestyle. You truly understand the value of these “normal things” being in place.`,

    SJ_regional: (c, t) => `The day you move to ${c.name}, you learn the garbage rules. Within a week you have a regular supermarket. Within a month you’ve greeted all the neighbors. Your careful approach definitely raises the quality of life in this town.`,

    SJ_nature: (c, t) => `Leave countryside living prep to you. You’ve researched ${c.name}’s relocation support programs, medical facilities, winter snow amounts — everything. That’s why you won’t fail. Your steadiness makes country life comfortable.`,

    SJ_culture: (c, t) => `The type who properly participates in ${c.name}’s traditional events. Respects local rules while building your own solid lifestyle. That attitude earns trust from locals. You and this town actually match surprisingly well.`,

    SJ_balance: (c, t) => `${c.name} is a town where “you never get stuck.” Supermarkets, hospitals — everything is there. Nothing dramatic happens, but daily life is stable. Exactly what you’re looking for.`,

    SJ_bed: (c, t) => `Commuting to the center from ${c.name} while properly belonging to the local community. You handle the bulletin, neighborhood association, PTA. It’s a hassle but you don’t skip it. You know that’s what “living here” really means.`,

    // ── Explorer SP ──
    SP_metro: (c, t) => `Becomes a genius at turning ${c.name} into a playground. Goes to new shops on opening day. Shows up at any trending event. The city’s constant “something is happening” energy becomes your fuel. Never a dull moment.`,

    SP_regional: (c, t) => `Living in ${c.name} is completely different from visiting as a tourist. You discover hidden spots not in any guidebook every week. You become the person who can answer every local’s “Do you know that place?”`,

    SP_nature: (c, t) => `Fishing, camping, surfing, hot springs. Once you live in ${c.name}, there are too many things you want to do and weekends aren’t enough. “Sea in 30 minutes,” “Mountains in an hour” becomes everyday life. Only people who live here understand how luxurious that is.`,

    SP_culture: (c, t) => `Festivals, food, crafts in ${c.name} — tons of experiential content. Since you’re the type who prefers “doing” over “seeing,” you learn this town’s culture with your body. In a year you’ll be the one giving tours.`,

    SP_balance: (c, t) => `${c.name} is an easy “let’s just try living here” kind of town. Rent is reasonable, nature is reasonable, city is reasonable. But you’re a master at finding treasure inside “reasonable.”`,

    SP_bed: (c, t) => `Play in the center during the week, explore around ${c.name} on weekends. Even if you get bored of where you live, the “just a short trip and there’s something” distance is perfect. A position where you can make full use of your lightness.`,

};

/* ══ DNA LABELS ══ */
// top1_top2 → label
export const DNA_LABELS = {
    nature_quiet: { name: "Quiet Guardian of Nature", emoji: "🏔️", desc: "A person whose lifeline is the quiet of nature." },
    nature_roots: { name: "Rooted in the Earth", emoji: "🌳", desc: "Someone who puts down deep roots in a place surrounded by nature." },
    nature_social: { name: "Host of the Satoyama", emoji: "🏕️", desc: "Someone who finds joy in connecting with people in nature." },
    nature_fluid: { name: "Wanderer of Nature", emoji: "🌿", desc: "A traveler who loves nature while moving between places." },
    nature_future: { name: "Creator of the Future in Nature", emoji: "🌱", desc: "Someone looking toward the next era from within nature." },
    nature_stable: { name: "Bearer of Peace in the Land", emoji: "🏡", desc: "Someone who values both nature’s richness and life’s stability." },
    nature_urban: { name: "Bridge Between Nature and City", emoji: "🌆", desc: "Someone who knows the good of both and can move between them." },
    urban_social: { name: "Urban Humanist", emoji: "🏙️", desc: "Someone who amplifies the city’s energy through connections with people." },
    urban_future: { name: "Dream Chaser in the City", emoji: "🚀", desc: "Someone who uses the city’s resources to realize their envisioned future." },
    urban_stable: { name: "Steady Urban Dweller", emoji: "🏢", desc: "Someone who builds a solid life on the foundation of city convenience." },
    urban_quiet: { name: "Quiet Observer of the City", emoji: "🌃", desc: "Someone who lives in the city while protecting their quiet personal time." },
    urban_fluid: { name: "City Hopper", emoji: "✈️", desc: "Someone constantly seeking the next stage, moving from city to city." },
    urban_roots: { name: "Rooted in the City", emoji: "🌇", desc: "Someone who finds their place deep inside the city." },
    urban_nature: { name: "Nature-Loving City Resident", emoji: "🌸", desc: "Someone who lives in the city but never loses their eye for nature." },
    roots_social: { name: "Core of the Community", emoji: "🏘️", desc: "Someone who puts down roots and becomes central to the local community." },
    roots_stable: { name: "Grounded Settler", emoji: "⚓", desc: "Someone who lives with deep roots on a stable foundation." },
    roots_quiet: { name: "Quiet Settler", emoji: "🕯️", desc: "Someone who finds value in quietly continuing to live in one place." },
    roots_nature: { name: "Living with the Land", emoji: "🌾", desc: "Someone who wants to live long-term in a place rooted in nature." },
    roots_future: { name: "Builder of Local Future", emoji: "🌿", desc: "Someone with deep roots who looks ahead for the region." },
    roots_fluid: { name: "Rooted Bird in Flight", emoji: "🦅", desc: "Someone who has attachment to their base but can still fly." },
    quiet_nature: { name: "Guardian of Silent Nature", emoji: "🌲", desc: "Someone who creates their own time deep in quiet nature." },
    quiet_roots: { name: "Quiet Dweller", emoji: "🕯️", desc: "Someone who values deep rest in a familiar, peaceful place." },
    quiet_stable: { name: "Quietly Stable", emoji: "🏡", desc: "Someone who finds great richness in a predictable, quiet daily life." },
    quiet_fluid: { name: "Quiet World Traveler", emoji: "🌙", desc: "Someone who moves at their own pace while avoiding noise." },
    quiet_social: { name: "Deep Connector", emoji: "💫", desc: "Someone who prefers deep, quiet relationships with a few people." },
    quiet_future: { name: "Quiet Future Designer", emoji: "🔮", desc: "Someone who carefully designs the future from inner silence." },
    social_roots: { name: "Rooted Socialite", emoji: "🏘️", desc: "Someone for whom connection with people and love of place are equally important." },
    social_future: { name: "Future Builder with Others", emoji: "🤝", desc: "Someone whose biggest motivation is building the future with important people." },
    social_nature: { name: "Nature Connector", emoji: "🏕️", desc: "Someone who finds relationships deepen best in nature." },
    social_stable: { name: "Builder of Stable Bonds", emoji: "💞", desc: "Someone who nurtures deep relationships in a secure environment." },
    social_quiet: { name: "Deep Connector with Few", emoji: "🫂", desc: "Someone who prefers rich connections with a small number of people." },
    social_urban: { name: "Urban Connector", emoji: "👥", desc: "Someone who lives on diverse encounters in the city." },
    future_fluid: { name: "Adventurer Toward the Future", emoji: "🚀", desc: "Someone always facing forward to the next place and next stage." },
    future_social: { name: "Future with Important People", emoji: "🌟", desc: "Someone whose biggest drive is the future with people they care about." },
    future_roots: { name: "Local Future Builder", emoji: "🌳", desc: "Someone who creates long-term change from a deeply rooted place." },
    future_stable: { name: "Steadily Building the Future", emoji: "📈", desc: "Someone who advances toward their vision from a solid foundation." },
    future_urban: { name: "Grasping the Future in the City", emoji: "🏙️", desc: "Someone who uses the city’s resources to open up the future." },
    stable_roots: { name: "Settled Root Person", emoji: "⚓", desc: "Someone who lives with deep roots in a stable environment." },
    stable_quiet: { name: "Quietly Stable", emoji: "🏡", desc: "Someone who finds joy in a quiet, certain life without seeking change." },
    stable_social: { name: "Stable Community Person", emoji: "👪", desc: "Someone who lives with unchanging friends in an unchanging place." },
    stable_nature: { name: "Peaceful in Nature", emoji: "🌿", desc: "Someone who wants to live long-term in a nature-rich and stable place." },
    stable_future: { name: "Seeing the Future from Stability", emoji: "🔭", desc: "Someone who draws their future on an unshakable foundation." },
    fluid_nature: { name: "Nature Explorer", emoji: "🌊", desc: "Someone freely moving through nature while searching for their way of life." },
    fluid_future: { name: "Adventurer Toward the Future", emoji: "🌍", desc: "Someone constantly seeking and moving toward the next stage." },
    fluid_social: { name: "Friend-Maker on the Road", emoji: "✈️", desc: "Someone with the power to make friends wherever they go." },
    fluid_roots: { name: "Rooted Bird in Flight", emoji: "🦅", desc: "Someone who holds both attachment to a base and desire for freedom." },
    fluid_stable: { name: "Safe Explorer", emoji: "🗺️", desc: "Someone who steps into new places while maintaining a secure foundation." },
};