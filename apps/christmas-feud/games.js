import {ORIGINAL_PACKS} from './data.js';

// These are published figures for selected categories. The classroom questions
// are adaptations. Keep each measure with its board for the printed teacher key.
export const POLLS = {
  w23: {name:'OnePoll for Stuffed Puffs, 2021', url:'https://swns-research.medium.com/warming-up-by-the-fire-sipping-hot-chocolate-and-watching-the-first-snowfall-make-winter-magical-168746d2cc1b'},
  board: {name:'YouGov, 2026', url:'https://yougov.com/en-us/articles/54943-what-americans-think-about-board-games'},
  pizzas: {name:'YouGov, 2023', url:'https://yougov.com/en-us/articles/45715-americans-favorite-pizza-topping-pepperoni-poll'},
  bfast: {name:'YouGov Profiles, 2025', url:'https://yougov.com/en-us/articles/51614-gen-zs-breakfast-habits-how-the-youngest-generation-approaches-the-first-meal-of-the-day'},
  olympics: {name:'Economist / YouGov, 2026', url:'https://yougov.com/en-us/articles/54026-half-americans-plan-watch-2026-super-bowl-slightly-more-will-tune-in-to-2026-winter-olympics-january-30-february-2-2026-economist-yougov-poll'},
  movies: {name:'YouGov, 2025', url:'https://yougov.com/en-us/articles/53732-which-christmas-movies-have-been-most-widely-seen-and-loved'},
  transport: {name:'YouGov, 2022', url:'https://docs.cdn.yougov.com/yyaxr3da18/crosstabs_Holiday_Plans_December_1_5_2022.pdf'},
  monmouth: {name:'Monmouth University, 2023', url:'https://www.monmouth.edu/polling-institute/documents/monmouthpoll_us_120723.pdf/#page=2'},
  xmas: {name:'YouGov, 2020', url:'https://yougov.com/en-us/articles/33463-most-popular-christmas-dinner'},
  pies: {name:'YouGov, 2022', url:'https://yougov.com/en-us/articles/44484-united-states-favorite-thanksgiving-pies-pumpkin-p'},
  drinks: {name:'YouGov, 2022', url:'https://d3nkl3psvxxpe9.cloudfront.net/documents/Combined_Holiday_Drinks_December_12_16_2022.pdf'},
  ginger1: {name:'Dunkin’ / PSB, 2010', url:'https://www.prnewswire.com/news-releases/which-part-of-the-gingerbread-man-cookie-do-you-eat-first-dunkin-donuts-survey-shows-most-people-start-at-the-top-111208229.html'},
  ice: {name:'YouGov, 2022', url:'https://yougov.com/en-us/articles/43178-americas-favorite-ice-cream-vanilla-chocolate'},
  sweets: {name:'National Confectioners Association, 2026', url:'https://candyusa.com/cst/nca-survey-reveals-americans-holiday-candy-traditions/'},
  santa: {name:'YouGov, 2022', url:'https://docs.cdn.yougov.com/j412hx5zyh/poll_Winter_Holidays_and_Santa_Claus_December_6_12_2022.pdf'},
  hiding2: {name:'Neighbor via Tinybeans, 2023', url:'https://tinybeans.com/neighbor-gift-hiding-survey/'},
  instrument: {name:'YouGov, 2022', url:'https://docs.cdn.yougov.com/56fionouhd/crosstabs_Musical%20Instrument%20Experiences.pdf'},
  toys1: {name:'JLL, 2024', url:'https://www.jll.com/content/dam/legacy/jll-com/documents/pdf/research/americas/us/jll-2024-holiday-shopping-report.pdf#page=22'},
  musicgenre: {name:'YouGov Profiles, 2021', url:'https://docs.cdn.yougov.com/ng2sdqzczs/best-music-decades-poll-yougov.pdf#page=4'},
  songs: {name:'YouGov, 2019', url:'https://yougov.com/en-us/articles/27016-americas-favorite-christmas-song'},
};

// Fit 100 game points to the selected percentages, preserving ranks and ties.
// Start with the smallest possible descending scores, then add a point to
// the most underrepresented group that can move up without changing rank.
function board(prompt, poll, measure, rows) {
  const total = rows.reduce((sum,[,pct]) => sum+pct,0);
  const counts = new Map();
  for (const [,pct] of rows) counts.set(pct,(counts.get(pct)||0)+1);
  const groups = [...counts].map(([pct,size],i) =>
    ({pct,size,quota:100*pct/total,points:counts.size-i}));
  let left = 100 - groups.reduce((sum,g) => sum+g.points*g.size,0);
  while (left>0) {
    let best;
    for (const [i,g] of groups.entries()) {
      if (g.size>left || (i>0 && g.points+1>=groups[i-1].points)) continue;
      if (!best || g.quota-g.points>best.quota-best.points) best=g;
    }
    if (!best) throw new Error('Cannot allocate points for '+prompt);
    best.points++;
    left -= best.size;
  }
  const scores = new Map(groups.map(g => [g.pct,g.points]));
  const answers = rows.map(([text,percent,aliases='']) =>
    ({text,percent,aliases,points:scores.get(percent)}));
  return {prompt, poll, measure, answers};
}

export const SURVEY_PACKS = [
  {
    id:'snow-day-feud', title:'Snow Day Feud', subtitle:'School’s out for snow', icon:'tree', color:'green',
    description:'A day off school, family games and a pizza delivery.',
    rounds:[
      board('School’s closed! What could you do outside in the snow or on the ice?', 'w23', 'Favorite parts of winter', [
        ['Build a snowman',40,'Snow sculpture'],
        ['Ski or snowboard',31], ['Ice skate',31], ['Have a snowball fight',30,'Throw snowballs'], ['Go sledding',28,'Sled or toboggan']
      ]),
      board('Your mittens are drying. What game could you pull off the shelf and play at the table?', 'board', 'Games played many times', [
        ['Monopoly',53], ['Checkers',46], ['Scrabble',37], ['Connect Four',30,'Connect 4'], ['Yahtzee',30]
      ]),
      board('The snowplow finally came! What topping should go on the pizza you order?', 'pizzas', 'Favorite pizza topping', [
        ['Pepperoni',24], ['Sausage',13], ['Extra cheese',11,'Cheese'], ['Mushrooms',9], ['Chicken',6]
      ])
    ],
    fast:[
      board('You got to sleep in. What’s for breakfast?', 'bfast', 'Breakfast foods eaten by Gen Z', [
        ['Eggs',46], ['Fruit',33], ['Toast',30], ['Pancakes',28], ['Cereal',26,'Cold cereal'], ['Yogurt',25]
      ]),
      board('Name a sport you could watch at the Winter Olympics.', 'olympics', 'Among five favorite winter events', [
        ['Figure skating',38,'Ice skating'], ['Ski jumping',21], ['Snowboarding',20], ['Bobsled',20,'Bobsleigh'], ['Ice hockey',20,'Hockey']
      ]),
      board('You’re back inside. How could you get cozy after playing in the snow?', 'w23', 'Favorite parts of winter', [
        ['Drink hot cocoa',48,'Hot chocolate'], ['Sit by the fire',44,'Fireplace'], ['Bake treats',34,'Bake cookies'], ['Watch a holiday movie',28], ['Wear fuzzy socks',28]
      ]),
      board('Name a Christmas movie with live actors that you could watch on a snow day.', 'movies', 'Have seen any version', [
        ['Home Alone',89], ['The Grinch',78,'How the Grinch Stole Christmas'], ['A Christmas Carol',76,'Scrooge'], ['Elf',71]
      ]),
      board('The snow has cleared. What could you ride in to visit family for the holidays?', 'transport', 'Transport for holiday travelers', [
        ['Car',72,'Drive, truck or van'], ['Airplane',32,'Fly or plane'], ['Train',11], ['Boat',5,'Ship']
      ])
    ]
  },
  {
    id:'christmas-kitchen', title:'Christmas Kitchen', subtitle:'From the oven to the table', icon:'gift', color:'red',
    description:'A cookie swap, a holiday feast and one last slice of pie.',
    rounds:[
      board('Santa has room for one more cookie. What kind is he reaching for?', 'monmouth', 'Favorite among those who picked one Christmas cookie', [
        ['Frosted sugar',32,'Sugar cookie'], ['Gingerbread',12,'Gingerbread man'], ['Chocolate chip',11],
        ['Snickerdoodle',6], ['Butter',4,'Butter cookie'], ['Peanut butter',4]
      ]),
      board('The holiday platter is heavy! What kind of meat could be on it?', 'xmas', 'Christmas dinner matchup win rate', [
        ['Turkey',73], ['Roast beef',66,'Beef roast'], ['Chicken',64], ['Ham',62], ['Duck',33], ['Goose',28]
      ]),
      board('The last slice of holiday pie has your name on it. What kind of pie is it?', 'pies', 'Favorite Thanksgiving pie', [
        ['Pumpkin',23], ['Pecan',14], ['Apple',12], ['Sweet potato',8]
      ])
    ],
    fast:[
      board('What holiday drink would you pour into a mug?', 'drinks', 'Favorite holiday drink', [
        ['Hot chocolate',28,'Cocoa'], ['Eggnog',12], ['Tea',9], ['Apple cider',8,'Cider'], ['Horchata',2]
      ]),
      board('Which part of a gingerbread person do you bite first?', 'ginger1', 'First bite, ages 18–49', [
        ['Head',64,'Face'], ['Leg',20,'Foot'], ['Arm',16,'Hand']
      ]),
      board('Name a vegetable you might serve with Christmas dinner.', 'xmas', 'Christmas dinner matchup wins', [
        ['Roast potatoes',76,'Potatoes'], ['Sweet potatoes',61,'Yams'], ['Green beans',58,'String beans'], ['Collard greens',32,'Greens'], ['Cabbage',29]
      ]),
      board('What flavor of ice cream would you scoop onto warm pie?', 'ice', 'Ice cream flavors people like', [
        ['Vanilla',59], ['Chocolate',51], ['Strawberry',43], ['Cookies and cream',43,'Cookies & cream']
      ]),
      board('How do you start eating a candy cane?', 'sweets', 'First bite', [
        ['Straight end',54,'Bottom or stick'], ['Curved end',30,'Hook or top'], ['Break it up',16,'Pieces']
      ])
    ]
  },
  {
    id:'north-pole-party', title:'North Pole Party', subtitle:'A party for the elves', icon:'music', color:'gold',
    description:'Santa’s visit, secret hiding places and the elves’ band.',
    rounds:[
      board('What’s something kids do to get ready for Santa’s visit?', 'santa', 'Parents’ plans for their children, question 6', [
        ['Hang a stocking',66], ['Leave milk and cookies',54,'Milk or cookies'], ['Visit Santa',52,'Photo with Santa'],
        ['Write Santa a letter',48,'Make a wish list'], ['Track Santa’s sleigh',41,'Santa tracker']
      ]),
      board('The elves delivered a present early. Where could you hide it until Christmas?', 'hiding2', 'Places people hide presents', [
        ['Bedroom closet',53,'Closet'], ['Spare room',30,'Guest room'], ['Under the bed',26], ['Car trunk',25,'In the car']
      ]),
      board('The elves are starting a band for the party. Name an instrument they could learn.', 'instrument', 'Instruments people learned to play', [
        ['Piano',29,'Keyboard'], ['Guitar',18], ['Drums',10,'Drum set'], ['Flute',9], ['Violin',8,'Fiddle']
      ])
    ],
    fast:[
      board('What Christmas decoration might the elves put up at home?', 'santa', 'Holiday plans, question 2', [
        ['Christmas tree',61,'Tree'], ['Christmas lights',54,'Lights'], ['Wreath on the door',49,'Wreath'], ['Nativity scene',30,'Manger']
      ]),
      board('Name a kind of present the elves could wrap for someone.', 'toys1', 'Gifts shoppers planned to buy', [
        ['Clothes or shoes',62], ['Electronics',50.1,'Phone or tablet'], ['Accessories',48.7,'Jewelry'], ['Toys',39.3], ['Games',38.2], ['Gift cards',37.9]
      ]),
      board('Name a style of music for the elves’ dance party.', 'musicgenre', 'Favorite styles of music', [
        ['Rock',48], ['Pop',38], ['R&B',32,'Rhythm and blues'], ['Country',31], ['Rap or hip-hop',28], ['Jazz',20]
      ]),
      board('What could the elves go out and do on a festive December evening?', 'santa', 'Holiday plans, question 2', [
        ['Look at lights',65,'See light displays'], ['Go to a party',42], ['See a concert or play',27,'Holiday show'], ['Go caroling',16,'Sing carols'], ['Take a sleigh ride',15,'Hayride']
      ]),
      board('Name a Christmas song with “bell” or “bells” in the title.', 'songs', 'Favorite Christmas song', [
        ['Jingle Bells',6], ['Silver Bells',3], ['Jingle Bell Rock',2], ['Carol of the Bells',2]
      ])
    ]
  }
];

export const BUILTIN_PACKS = [...ORIGINAL_PACKS, ...SURVEY_PACKS];
