const answers = rows => rows.map(([text, points, aliases = '']) => ({text, points, aliases}));
const question = (prompt, rows) => ({prompt, answers: answers(rows)});
export const ORIGINAL_PACKS = [
  {
    id: 'christmas-feud', title: 'Christmas Feud', subtitle: 'The holiday original', icon: 'tree', color: 'green',
    description: 'Festive favorites, Christmas trees, and the scents of the season.',
    rounds: [
      question('Other than “Christmas,” name a word that’s in almost every Christmas song.', [['Merry',39],['Santa',26],['Snow',17],['Bells',11]]),
      question('Other than presents, what might you find under a Christmas tree?', [['Tree skirt',31],['Fallen ornaments',21],['Train',20,'Train / toys'],['Needles',14],['Pet',11]]),
      question('Name a smell associated with Christmas.', [['Evergreen',45,'Evergreen / Christmas tree / pine'],['Cinnamon',33],['Peppermint',13],['Cookies',9]])
    ],
    fast: [
      question('Name a kind of bell.', [['Liberty Bell',27],['Doorbell',22],['Church bell',12],['Wedding bells',9],['School bell',9],['Jingle bells',9],['Cowbell',7]]),
      question('Name an article of clothing people put on their dog at Christmas.', [['Sweater',64],['Santa hat',26],['Antlers',3],['Bells',3]]),
      question('What complaints do people make about the Christmas holiday?', [['Expensive',27],['Nosy / pesky relatives',24],['Traffic / traveling',20],['Crowds',13],['Food',10]]),
      question('Other than a shopping center or mall, name a place where you see long lines around the holidays.', [['Grocery store',38],['Bank',22],['Post office',10],['Movie theater',10],['Restaurants',9],['Airport',9]]),
      question('Name a gift you might buy if you’re a Secret Santa.', [['Candles',19],['Cookies / candy',18],['Clothes',13],['Gift certificate',12],['Toys',12],['Perfume / cologne',10],['Jewelry',6],['Ornament',3]])
    ]
  },
  {
    id: 'christmas-feud-2', title: 'Christmas Feud 2', subtitle: 'More merry matchups', icon: 'gift', color: 'red',
    description: 'Reindeer, holiday cartoons, and a sweater you might return.',
    rounds: [
      question('Name an animal typically associated with Christmas time.', [['Reindeer',48],['Dove',25],['Penguin',16],['Polar bear',11]]),
      question('Which holiday cartoon is played most often during Christmas?', [['Rudolph',35],['The Grinch',23],['Frosty the Snowman',20],['Charlie Brown',11],['The Polar Express',11]]),
      question('Name a reason you might return the sweater you got for Christmas.', [['Ugly',45],['Wrong size',27],['Uncomfortable',13],['Already own it',4]])
    ],
    fast: [
      question('Name a job that may require someone to work on Christmas.', [['Nurse',22],['Doctor',17],['Police',15],['Work in a store',15],['Santa Claus',8],['Pilot',5],['Firefighter',4]]),
      question('If Santa had a Christmas party, name someone he might invite.', [['Elves',29],['Reindeer / Rudolph',23],['Easter Bunny',18],['Mrs. Claus',15],['Tooth Fairy',4],['Frosty',3],['Children',3]]),
      question('Name a Christmas decoration that was once alive.', [['Tree',60],['Wreath',25],['Mistletoe',3]]),
      question('Name an item stores probably have a hard time selling after Christmas.', [['Trees',40],['Ornaments',21],['Toys',12],['Lights',9],['Wrapping paper',8],['Christmas cards',4]]),
      question('What’s an advantage to owning a fake Christmas tree?', [['Less mess',36],['No fire hazard',23],['Reuse it',19],['Get it on sale',8],['It doesn’t die',4],['Don’t have to water it',3]])
    ]
  },
  {
    id: 'christmas-songs', title: 'Christmas Songs Feud', subtitle: 'A little musical competition', icon: 'music', color: 'gold',
    description: 'Holiday hits, familiar lyrics, and a very musical Fast Money round.',
    rounds: [
      question('Name a topic most Christmas songs have in common.', [['Snow',42],['Santa Claus',27],['Bells',18],['Joy',11]]),
      question('Name a bird given as a gift in the song “The Twelve Days of Christmas.”', [['Partridge',40],['Swans',36],['Turtle doves',10],['Geese',8],['French hens',5]]),
      question('Name a song with “Christmas” in the title.', [['White Christmas',45],['Oh, Christmas Tree',27],['Wish You a Merry Christmas',13],['All I Want for Christmas',4]])
    ],
    fast: [
      question('Name a Christmas song that most people forget some of the words to.', [['Jingle Bells',41],['Silent Night',28],['First Noel',12],['White Christmas',9],['12 Days of Christmas',4],['O Christmas Tree',4]]),
      question('Name an instrument used in Christmas music more than pop music.', [['Bells',43],['Harp',34],['Flute',14],['Violin',4],['Chimes',3]]),
      question('Name a Christmas song with a fictional character.', [['Rudolph',40],['Frosty the Snowman',38],['Santa’s Coming to Town',8],['Mean One Mr. Grinch',7],['Grandma Got Run Over',3],['Here Comes Santa Claus',3]]),
      question('Besides Rudolph, name another reindeer mentioned in the song “Rudolph the Red-Nosed Reindeer.”', [['Dasher',30],['Dancer',21],['Vixen',16],['Prancer',10],['Comet',8],['Blitzen',6],['Cupid',5],['Donner',4]]),
      question('Other than a Christmas tree, what plant do you often hear about in Christmas songs?', [['Mistletoe',63],['Holly',18],['Pear tree',6],['Poinsettias',2]])
    ]
  }
];
