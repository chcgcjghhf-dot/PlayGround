// Shared constants, palettes and dialogue for Ragdoll City.

export const WORLD = {
  W: 3000,
  H: 900,
  BUILD_BASE: 578,
  SIDEWALK_Y: 640,
  CURB_Y: 662,
  ROAD_Y: 662,
  FAR_GROUND: 758,
  NEAR_GROUND: 858,
  FAR_FLOOR: 758,
  NEAR_FLOOR: 858,
};

export const SHIFT_LENGTH = 100;
export const TARGET_RESCUES = 6;
export const CROSSWALKS = [720, 1480, 2600];
export const DOCTOR_HOME = { x: 1280, min: 1135, max: 1410 };

export const FONT = {
  display: '"Bricolage Grotesque", "Arial Black", Impact, sans-serif',
  body: '"DM Sans", "Trebuchet MS", Arial, sans-serif',
  hand: '"Caveat", "Comic Sans MS", cursive',
};

export const INK = '#211d2e';
export const INK_SOFT = '#3a3348';
export const PAPER = '#fff8e9';
export const COLORS = {
  ink: INK,
  paper: PAPER,
  coral: '#f05b45',
  red: '#e4483b',
  teal: '#1a9e98',
  mint: '#83d6b4',
  mustard: '#f3b53f',
  sky: '#9ccbe0',
  lilac: '#b399d4',
  blue: '#3f71b5',
  cream: '#f3dfb8',
};

export const SKIN_TONES = ['#f6cfad', '#eab68d', '#d39a72', '#b37a56', '#8c5c41', '#6e4936'];
export const HAIR_COLORS = ['#2b2531', '#4b3227', '#74462d', '#a8673f', '#d8b77d', '#b7b0ab', '#9d3f3f', '#2d5260'];
export const TOPS = ['#e85d47', '#2b9792', '#ecb443', '#50659c', '#b45980', '#5e9160', '#f0e1c4', '#dd7d4c', '#444e78', '#7cb9b2', '#d06684'];
export const BOTTOMS = ['#333750', '#495a79', '#5d4c46', '#3f5a54', '#694a62', '#2d3040', '#7b624c'];
export const SHOES = ['#24202c', '#f2e2c8', '#c8553f', '#e4b24c', '#476b8a'];

export const CURATED_LOOKS = [
  { name: 'Mabel', skin: 0, hair: 5, hairStyle: 'bun', top: 2, topStyle: 'jacket', accent: '#b33f33', bottom: 3, shoes: 1, glasses: true },
  { name: 'Gus', skin: 1, hair: 5, hairStyle: 'cap', hat: '#3c5680', top: 0, topStyle: 'jacket', accent: '#8d3227', bottom: 0, shoes: 0, beard: true, hatAccent: '#f3b53f' },
  { name: 'Pip', skin: 2, hair: 1, hairStyle: 'short', top: 2, topStyle: 'tee', accent: '#2b6f8c', bottom: 1, shoes: 2, backpack: '#2b9792' },
  { name: 'Rosa', skin: 3, hair: 6, hairStyle: 'long', top: 4, topStyle: 'dress', accent: '#f6d18b', bottom: 4, shoes: 1, bag: '#ecb443', bareLegs: true },
  { name: 'Theo', skin: 4, hair: 0, hairStyle: 'spiky', top: 7, topStyle: 'hoodie', accent: '#8e3a26', bottom: 0, shoes: 1, headphones: '#2b9792' },
  { name: 'Nana Jo', skin: 5, hair: 5, hairStyle: 'bun', top: 9, topStyle: 'jacket', accent: '#e2d3b6', bottom: 4, shoes: 0, glasses: true, scarf: '#f05b45' },
  { name: 'Dex', skin: 3, hair: 0, hairStyle: 'beanie', hat: '#3d7f5e', top: 5, topStyle: 'jacket', accent: '#f3b53f', bottom: 6, shoes: 0, beard: true },
  { name: 'Fern', skin: 0, hair: 6, hairStyle: 'bob', top: 5, topStyle: 'tee', accent: '#f3b53f', bottom: 3, shoes: 2, glasses: true },
  { name: 'Otis', skin: 5, hair: 5, hairStyle: 'bald', top: 3, topStyle: 'jacket', accent: '#f3dfb8', bottom: 2, shoes: 0, beard: true, cap: false },
  { name: 'Bea', skin: 1, hair: 4, hairStyle: 'ponytail', top: 10, topStyle: 'tee', accent: '#fff3df', bottom: 1, shoes: 1, bag: '#50659c' },
  { name: 'Sal', skin: 2, hair: 0, hairStyle: 'short', top: 8, topStyle: 'hoodie', accent: '#f05b45', bottom: 0, shoes: 3, headphones: '#f3b53f' },
  { name: 'Ivy', skin: 4, hair: 0, hairStyle: 'long', top: 1, topStyle: 'jacket', accent: '#f3dfb8', bottom: 2, shoes: 2, scarf: '#f3b53f' },
  { name: 'Moe', skin: 2, hair: 3, hairStyle: 'beanie', hat: '#b64737', top: 2, topStyle: 'hoodie', accent: '#6b452c', bottom: 0, shoes: 1, glasses: true },
  { name: 'Lulu', skin: 1, hair: 7, hairStyle: 'bob', top: 6, topStyle: 'dress', accent: '#e85d47', bottom: 5, shoes: 2, bag: '#e85d47' },
  { name: 'Chip', skin: 0, hair: 2, hairStyle: 'cap', hat: '#e85d47', top: 4, topStyle: 'tee', accent: '#f6d18b', bottom: 1, shoes: 0, backpack: '#ecb443' },
  { name: 'Tilly', skin: 4, hair: 4, hairStyle: 'bun', top: 8, topStyle: 'jacket', accent: '#f3b53f', bottom: 4, shoes: 1 },
];

export const ROLE_LOOKS = {
  doctor: {
    name: 'Dr. Wren', role: 'doctor', skin: 1, hair: 5, hairStyle: 'bun', top: '#f4f7f0', topStyle: 'coat', accent: '#2b9792',
    bottom: 1, shoes: 1, glasses: true, stethoscope: true, coat: true, badge: true, title: 'DOCTOR',
  },
  paramedicA: {
    name: 'Remy', role: 'paramedic', skin: 2, hair: 1, hairStyle: 'short', top: '#2c4c7e', topStyle: 'uniform', accent: '#f3c43f',
    bottom: '#263f6a', shoes: 0, cap: '#2c4c7e', hatAccent: '#f05b45', hiVis: true, title: 'PARAMEDIC', kit: true,
  },
  paramedicB: {
    name: 'Nova', role: 'paramedic', skin: 4, hair: 0, hairStyle: 'ponytail', top: '#2c4c7e', topStyle: 'uniform', accent: '#f3c43f',
    bottom: '#263f6a', shoes: 0, cap: '#2c4c7e', hatAccent: '#f05b45', hiVis: true, title: 'PARAMEDIC', kit: true,
  },
  delivery: {
    name: 'Dashing Dan', role: 'delivery', skin: 0, hair: 3, hairStyle: 'beanie', hat: '#f3b53f', top: 5, topStyle: 'jacket', accent: '#f3dfb8',
    bottom: 0, shoes: 2, backpack: '#a85432', satchel: true,
  },
  police: [
    {
      name: 'Officer Hart', role: 'police', skin: 0, hair: 2, hairStyle: 'cap', hat: '#294a7c', cap: '#294a7c', hatAccent: '#f3c43f',
      top: '#355b91', topStyle: 'uniform', accent: '#223a60', bottom: '#24395c', shoes: 0, badge: true, dutyBelt: true, moustache: true,
    },
    {
      name: 'Officer Okafor', role: 'police', skin: 4, hair: 0, hairStyle: 'cap', hat: '#294a7c', cap: '#294a7c', hatAccent: '#f3c43f',
      top: '#355b91', topStyle: 'uniform', accent: '#223a60', bottom: '#24395c', shoes: 0, badge: true, dutyBelt: true,
    },
    {
      name: 'Officer Quill', role: 'police', skin: 2, hair: 6, hairStyle: 'ponytail', hat: '#294a7c', cap: '#294a7c', hatAccent: '#f3c43f',
      top: '#355b91', topStyle: 'uniform', accent: '#223a60', bottom: '#24395c', shoes: 0, badge: true, dutyBelt: true,
    },
    {
      name: 'Officer Boone', role: 'police', skin: 5, hair: 1, hairStyle: 'short', hat: '#294a7c', cap: '#294a7c', hatAccent: '#f3c43f',
      top: '#355b91', topStyle: 'uniform', accent: '#223a60', bottom: '#24395c', shoes: 0, badge: true, dutyBelt: true, beard: true,
    },
    {
      name: 'Officer Sato', role: 'police', skin: 1, hair: 0, hairStyle: 'bun', hat: '#294a7c', cap: '#294a7c', hatAccent: '#f3c43f',
      top: '#355b91', topStyle: 'uniform', accent: '#223a60', bottom: '#24395c', shoes: 0, badge: true, dutyBelt: true, glasses: true,
    },
  ],
  criminal: [
    {
      name: 'Sly Sid', role: 'criminal', skin: 1, hair: 0, hairStyle: 'beanie', hat: '#3b3f58', top: '#d7d2c4', topStyle: 'tee', striped: '#2b2531',
      bottom: '#2b2d3a', shoes: 0, mask: 'domino', maskColor: '#23202c', title: 'SUSPECT',
    },
    {
      name: 'Muggsy Mo', role: 'criminal', skin: 3, hair: 0, hairStyle: 'cap', hat: '#4a3b57', cap: '#4a3b57', top: '#4c566d', topStyle: 'hoodie',
      accent: '#332f46', bottom: '#2d3040', shoes: 3, mask: 'bandana', maskColor: '#d94f4f', title: 'SUSPECT',
    },
    {
      name: 'Vex', role: 'criminal', skin: 0, hair: 7, hairStyle: 'spiky', top: '#5a3d70', topStyle: 'jacket', accent: '#f0b43c',
      bottom: '#333750', shoes: 1, sunglasses: true, title: 'SUSPECT',
    },
    {
      name: 'Nimble Nia', role: 'criminal', skin: 2, hair: 0, hairStyle: 'bob', top: '#3e8d8a', topStyle: 'tee', striped: '#f4e6c8',
      bottom: '#3b3150', shoes: 2, mask: 'bandana', maskColor: '#2b2531', title: 'SUSPECT',
    },
    {
      name: 'Bruiser Bo', role: 'criminal', skin: 5, hair: 2, hairStyle: 'bald', top: '#7a3d3d', topStyle: 'jacket', accent: '#f2c14e',
      bottom: '#322b3d', shoes: 4, beard: true, title: 'SUSPECT',
    },
    {
      name: 'Pickpocket Pia', role: 'criminal', skin: 1, hair: 6, hairStyle: 'ponytail', top: '#c28a3d', topStyle: 'hoodie', accent: '#3d334a',
      bottom: '#30344a', shoes: 2, mask: 'domino', maskColor: '#352b3e', title: 'SUSPECT',
    },
    {
      name: 'Fingers Finn', role: 'criminal', skin: 3, hair: 1, hairStyle: 'short', top: '#4a6b5d', topStyle: 'jacket', accent: '#f0b43c',
      bottom: '#2d3040', shoes: 3, mask: 'domino', maskColor: '#20222c', title: 'SUSPECT',
    },
    {
      name: 'Madame Moxie', role: 'criminal', skin: 0, hair: 5, hairStyle: 'bun', top: '#8e3f5b', topStyle: 'dress', accent: '#f3c43f',
      bottom: '#3b3150', shoes: 2, mask: 'bandana', maskColor: '#2d6b73', title: 'SUSPECT',
    },
    {
      name: 'Two-Bit Tino', role: 'criminal', skin: 4, hair: 3, hairStyle: 'beanie', hat: '#5c7a45', top: '#b0a48a', topStyle: 'hoodie', accent: '#333750',
      bottom: '#30344a', shoes: 0, title: 'SUSPECT',
    },
  ],
  driver: [
    { name: 'Artie', role: 'driver', skin: 1, hair: 3, hairStyle: 'short', top: 0, topStyle: 'jacket', accent: '#f3dfb8', bottom: 1, shoes: 0, moustache: true },
    { name: 'Greta', role: 'driver', skin: 0, hair: 6, hairStyle: 'bob', top: 1, topStyle: 'jacket', accent: '#f3dfb8', bottom: 0, shoes: 2, scarf: '#ecb443' },
    { name: 'Big Lou', role: 'driver', skin: 4, hair: 0, hairStyle: 'bald', top: 8, topStyle: 'hoodie', accent: '#ecb443', bottom: 2, shoes: 1, beard: true },
    { name: 'Trixie', role: 'driver', skin: 1, hair: 4, hairStyle: 'ponytail', top: 4, topStyle: 'tee', accent: '#fff3df', bottom: 3, shoes: 3, glasses: true },
  ],
};

export const AMBIENT_LINES = [
  'Lovely evening for a stroll!',
  'Rush hour already?',
  'I\'m walking here!',
  'Coffee at the diner is unbeatable.',
  'Have you seen my other shoe?',
  'The clinic has a new doctor, I hear.',
  'Book club at Pocket Books tonight!',
  'I should NOT have had that second slice.',
  'Taxi! ...Oh. I\'m walking.',
  'Maple Street is looking spiffy today.',
  'Just picking up a few plums.',
  'Do not feed the pigeons. They remember.',
  'My knees have seen better days.',
  'I love the smell of fresh pizza.',
  'They\'re showing "Ragdolls in Love" at the Starlite!',
  'La la la, what a nice—',
];

export const IDLE_LINES = [
  'Hmm hm hmm~',
  'Now where did I park my bicycle?',
  'Wait for me, legs!',
  'What a view.',
];

export const HIT_LINES = [
  'OOF!', 'MY LEG!', 'CALL 911!', 'Owwww!', 'NOT AGAIN!', 'I\'m okay... ish.', 'WHO PARKED THAT CAR THERE?!',
];

export const LIMP_LINES = [
  'I\'ll walk it off... ouch.',
  'Just a scratch. A very hurty scratch.',
  'Limping it off!',
  'I need a doctor. Or a snack.',
  'Left foot, right foot... mostly.',
  'No painkillers, just vibes.',
];

export const RECOVERED_LINES = [
  'Good as new! Mostly.',
  'Back on my feet!',
  'Ten out of ten, would not recommend.',
  'I feel fantastic! Relatively.',
];

export const DOWN_LINES = [
  'A little help over here?',
  'I\'ll just... lie here a moment.',
  'Everything is spinning.',
  'Ragdoll life chose me.',
  'Somebody call 911!',
];

export const DRIVER_CRASH_LINES = [
  'Airbag? Never heard of her!',
  'MY BACK! Also, my car!',
  'Did somebody get the plate?',
  'I\'m calling my insurance... and my chiropractor.',
  'Who put that car there?!',
];

export const BYSTANDER_LINES = [
  'Somebody call 911!',
  'Oh my stars!',
  'Did you see that?!',
  'Stay with me, buddy!',
  'Yikes! That\'s gonna leave a mark.',
  'Not the paint job!',
  'GET DOWN!',
  'Paintballs?! Again?!',
  'My new jacket!',
];

export const DOCTOR_LINES = [
  'I\'m a doctor. Let me take a look.',
  'Hold still, please.',
  'Bandage, lollipop, good as new.',
  'You\'ll live to jaywalk another day.',
  'Just a little bump. And a large bruise.',
  'Doctor\'s orders: no more cars.',
];

export const DOCTOR_IDLE_LINES = [
  'Stay healthy, Maple Street!',
  'Remember to hydrate!',
  'Walk, don\'t run. Actually, please do both safely.',
  'Clinic\'s open! Bring snacks.',
];

export const MEDIC_LINES = [
  'Paramedics! Make some room.',
  'Let\'s get you stabilized.',
  'Vitals are... colorful. You\'ll live.',
  'On three: one, two, wobble up!',
  'We\'ve got you. Deep breaths.',
  'Another one for the bandage budget!',
];

export const MEDIC_ARRIVE_LINES = [
  'Paramedics on scene!',
  'Coming through!',
  'Who called for a ride?',
];

export const DRIVEBY_LINES = [
  'GET DOWN!',
  'PAINTBALLS?! In this economy?!',
  'My eyes! My beautiful eyes!',
  'Splat! Right in the cardigan!',
  'Tell my plants I love them.',
  'Who does a drive-by with a paintball gun?!',
];

export const PAINT_COLORS = ['#ff5d8f', '#2ad4c8', '#ffd23f', '#a56bff', '#ff8c42'];

export const POLICE_PATROL_LINES = [
  'All quiet on Maple Street. Too quiet.',
  'Keep moving, folks. Nothing to see.',
  'I\'ve got my eye on you, Sid.',
  'Stay on the sidewalk, please.',
  'Coffee break? Not on my watch.',
  'Maple Street\'s finest, reporting in.',
];

export const POLICE_CHASE_LINES = [
  'Stop! Maple Street PD!',
  'You\'re nicked, sunshine!',
  'Freeze! Hands where I can see \'em!',
  'That\'s far enough, pal!',
  'Police! Stop right there!',
];

export const POLICE_ARREST_LINES = [
  'You\'re under arrest!',
  'Cuffs on. Nice and easy.',
  'Book \'em, Maple Street style!',
  'Tell it to the judge, pal.',
  'Gotcha! You have the right to remain wobbly.',
];

export const CRIMINAL_LINES = [
  'Heh heh heh...',
  'Stick \'em up! ...Just kidding. Mostly.',
  'This street\'s mine now!',
  'Ooh, shiny!',
  'Run! It\'s the fuzz!',
  'I would\'ve gotten away with it too!',
  'Cheese it!',
  'You\'ll never take me— oh, you did.',
];

export const CRIMINAL_CRIME_LINES = {
  snatch: ['Yoink! That\'s mine now!', 'Finders keepers, pal!', 'Thanks for the donation!'],
  shakedown: ['Empty the pockets, pal!', 'Hand over the good stuff!', 'This is a toll street now!'],
  spook: ['Boo! Heh heh heh!', 'Outta my way, Maple Street!', 'Rawr! Guess who!'],
};

export const CRIMINAL_CAUGHT_LINES = [
  'Aw, crumbs!',
  'I demand a lawyer!',
  'Wrong street, huh?',
  'Can I at least keep the loot?',
  'I was just returning this bag!',
];

export const CITIZEN_ROBBED_LINES = [
  'My bag!',
  'Help! A mugger!',
  'Somebody call the police!',
  'Not my groceries!',
  'That\'s my lunch money!',
  'Yikes! A crook!',
];

export const CITIZEN_BUSTED_LINES = [
  'Busted!',
  'About time, officer!',
  'Book \'em!',
  'That\'s what you get, crook!',
  'Hooray for Maple Street PD!',
];

export const CITIZEN_PANIC_LINES = [
  'Help! A criminal!',
  'Run!',
  'Somebody stop them!',
  'Police! Over here!',
  'Eek! Not today!',
  'Save my purse!',
];
