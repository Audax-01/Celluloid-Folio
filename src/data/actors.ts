import { ActorProfile } from '../types/cinema';

export const ACTORS: ActorProfile[] = [
  {
    id: 'cillian-murphy',
    name: 'Cillian Murphy',
    nationality: 'Irish',
    activeSpan: '1996–Present',
    biography:
      'Renowned for hypnotic stillness and razor-sharp interior intensity, Murphy moves effortlessly between intimate independent Irish drama, prestige television crime sagas, and monumental IMAX character studies.',
    notableAwards: ['Academy Award — Best Actor (Oppenheimer)', 'BAFTA Best Actor', 'Golden Globe Best Actor'],
    filmography: [
      { year: 2008, title: 'The Dark Knight', format: 'Film', role: 'Dr. Jonathan Crane / Scarecrow', workId: 'the-dark-knight' },
      { year: 2010, title: 'Inception', format: 'Film', role: 'Robert Fischer Jr.', workId: 'inception' },
      { year: 2013, title: 'Peaky Blinders', format: 'Series', role: 'Tommy Shelby', workId: 'peaky-blinders' },
      { year: 2023, title: 'Oppenheimer', format: 'Film', role: 'J. Robert Oppenheimer', workId: 'oppenheimer' },
      { year: 2027, title: '28 Years Later: The Bone Temple', format: 'Film', role: 'Jim', workId: 'bone-temple-2027' },
    ],
  },
  {
    id: 'timothee-chalamet',
    name: 'Timothée Chalamet',
    nationality: 'American-French',
    activeSpan: '2008–Present',
    biography:
      'Combining classical Romantic vulnerability with contemporary kinetic energy, Chalamet has anchored both intimate literary adaptations and multi-hundred-million-dollar sci-fi epics.',
    notableAwards: ['2 Academy Award Nominations', 'SAG Award — Best Actor (A Complete Unknown)', 'BAFTA Nominee'],
    filmography: [
      { year: 2014, title: 'Interstellar', format: 'Film', role: 'Young Tom Cooper', workId: 'interstellar' },
      { year: 2019, title: 'Little Women', format: 'Film', role: 'Theodore "Laurie" Laurence', workId: 'little-women' },
      { year: 2024, title: 'Dune: Part Two', format: 'Film', role: 'Paul Atreides', workId: 'dune-part-two' },
      { year: 2026, title: 'Dune: Messiah', format: 'Film', role: 'Emperor Paul Muad’Dib', workId: 'dune-messiah-2026' },
    ],
  },
  {
    id: 'zendaya',
    name: 'Zendaya',
    nationality: 'American',
    activeSpan: '2009–Present',
    biography:
      'A commanding presence across prestige television and global tentpoles, Zendaya brings tactile realism and emotional volatility to both character-driven drama and mythic science fiction.',
    notableAwards: ['2 Primetime Emmy Awards (Euphoria)', 'Golden Globe Best Actress'],
    filmography: [
      { year: 2019, title: 'Euphoria', format: 'Series', role: 'Rue Bennett' },
      { year: 2024, title: 'Dune: Part Two', format: 'Film', role: 'Chani', workId: 'dune-part-two' },
      { year: 2026, title: 'The Odyssey', format: 'Film', role: 'Athena', workId: 'the-odyssey-2026' },
      { year: 2026, title: 'Dune: Messiah', format: 'Film', role: 'Chani', workId: 'dune-messiah-2026' },
    ],
  },
  {
    id: 'song-kang-ho',
    name: 'Song Kang-ho',
    nationality: 'South Korean',
    activeSpan: '1996–Present',
    biography:
      'Widely regarded as one of world cinema’s finest interpreters of everyday human contradiction, Song anchors Bong Joon-ho’s genre-bending masterworks with effortless warmth and sudden tragic gravity.',
    notableAwards: ['Cannes Best Actor (Broker)', 'SAG Ensemble Winner (Parasite)', 'Blue Dragon Best Actor'],
    filmography: [
      { year: 2003, title: 'Memories of Murder', format: 'Film', role: 'Detective Park Doo-man', workId: 'memories-of-murder' },
      { year: 2013, title: 'Snowpiercer', format: 'Film', role: 'Namgoong Minsoo' },
      { year: 2019, title: 'Parasite', format: 'Film', role: 'Kim Ki-taek', workId: 'parasite' },
    ],
  },
  {
    id: 'tony-leung',
    name: 'Tony Leung Chiu-wai',
    nationality: 'Hong Kong',
    activeSpan: '1982–Present',
    biography:
      'Celebrated for expressing entire chapters of unspoken longing through a single sidelong glance, Leung is the defining screen muse of Hong Kong’s golden arthouse era.',
    notableAwards: ['Cannes Best Actor (In the Mood for Love)', 'Venice Golden Lion for Lifetime Achievement', '5 Hong Kong Film Awards'],
    filmography: [
      { year: 1994, title: 'Chungking Express', format: 'Film', role: 'Cop 663', workId: 'chungking-express' },
      { year: 2000, title: 'In the Mood for Love', format: 'Film', role: 'Chow Mo-wan', workId: 'in-the-mood-for-love' },
      { year: 2002, title: 'Infernal Affairs', format: 'Film', role: 'Chan Wing-yan' },
    ],
  },
  {
    id: 'ryan-gosling',
    name: 'Ryan Gosling',
    nationality: 'Canadian',
    activeSpan: '1993–Present',
    biography:
      'Equally adept at deadpan neo-noir stoicism, musical romanticism, and razor-timed comedic physicality, Gosling specializes in characters caught between stoic isolation and deep yearning.',
    notableAwards: ['3 Academy Award Nominations', 'Golden Globe Best Actor (La La Land)'],
    filmography: [
      { year: 2011, title: 'Drive', format: 'Film', role: 'The Driver' },
      { year: 2017, title: 'Blade Runner 2049', format: 'Film', role: 'Officer K', workId: 'blade-runner-2049' },
      { year: 2023, title: 'Barbie', format: 'Film', role: 'Ken', workId: 'barbie' },
      { year: 2026, title: 'Project Hail Mary', format: 'Film', role: 'Ryland Grace', workId: 'project-hail-mary-2026' },
    ],
  },
  {
    id: 'matthew-mcconaughey',
    name: 'Matthew McConaughey',
    nationality: 'American',
    activeSpan: '1991–Present',
    biography:
      'Transforming from charismatic studio leading man into a fiercely committed dramatic auteur collaborator, McConaughey delivered two of the 2010s’ defining performances in space cinema and Southern Gothic television.',
    notableAwards: ['Academy Award — Best Actor (Dallas Buyers Club)', 'Emmy Nominee (True Detective)'],
    filmography: [
      { year: 2014, title: 'True Detective: Season 1', format: 'Series', role: 'Detective Rust Cohle', workId: 'true-detective-s1' },
      { year: 2014, title: 'Interstellar', format: 'Film', role: 'Joseph Cooper', workId: 'interstellar' },
      { year: 2019, title: 'The Gentlemen', format: 'Film', role: 'Mickey Pearson' },
    ],
  },
  {
    id: 'bryan-cranston',
    name: 'Bryan Cranston',
    nationality: 'American',
    activeSpan: '1980–Present',
    biography:
      'Cranston charted television’s most audacious character metamorphosis, turning physical posture and vocal cadence into instruments of creeping hubris.',
    notableAwards: ['4 Primetime Emmy Awards (Breaking Bad)', '2 Tony Awards', 'Academy Award Nominee'],
    filmography: [
      { year: 2008, title: 'Breaking Bad', format: 'Series', role: 'Walter White / Heisenberg', workId: 'breaking-bad' },
      { year: 2015, title: 'Trumbo', format: 'Film', role: 'Dalton Trumbo' },
      { year: 2022, title: 'Better Call Saul', format: 'Series', role: 'Walter White (Guest)', workId: 'better-call-saul' },
    ],
  },
  {
    id: 'rhea-seehorn',
    name: 'Rhea Seehorn',
    nationality: 'American',
    activeSpan: '1998–Present',
    biography:
      'Master of micro-expressions and moral tension, Seehorn turned Kim Wexler into one of modern drama’s sharpest portraits of ambition and complicity before stepping into Vince Gilligan’s sci-fi lead.',
    notableAwards: ['2 Critics Choice Awards', '2 Primetime Emmy Nominations', 'TCA Award'],
    filmography: [
      { year: 2015, title: 'Better Call Saul', format: 'Series', role: 'Kim Wexler', workId: 'better-call-saul' },
      { year: 2025, title: 'Pluribus', format: 'Series', role: 'Carol Sturka', workId: 'pluribus-2026' },
    ],
  },
  {
    id: 'robert-de-niro',
    name: 'Robert De Niro',
    nationality: 'American',
    activeSpan: '1963–Present',
    biography:
      'An icon of Method immersion whose fifty-year partnership with Martin Scorsese forged the grammar of modern American crime and psychological cinema.',
    notableAwards: ['2 Academy Awards (The Godfather Part II, Raging Bull)', 'Kennedy Center Honor'],
    filmography: [
      { year: 1974, title: 'The Godfather Part II', format: 'Film', role: 'Young Vito Corleone', workId: 'the-godfather-part-ii' },
      { year: 1976, title: 'Taxi Driver', format: 'Film', role: 'Travis Bickle', workId: 'taxi-driver' },
      { year: 1990, title: 'Goodfellas', format: 'Film', role: 'Jimmy Conway', workId: 'goodfellas' },
      { year: 2023, title: 'Killers of the Flower Moon', format: 'Film', role: 'William King Hale' },
    ],
  },
  {
    id: 'ralph-fiennes',
    name: 'Ralph Fiennes',
    nationality: 'British',
    activeSpan: '1990–Present',
    biography:
      'Trained on the Shakespearean stage, Fiennes bridges aristocratic wit, chilling villainy, and crisp screwball melancholy with unmatched vocal precision.',
    notableAwards: ['BAFTA Award', 'Tony Award', '3 Academy Award Nominations'],
    filmography: [
      { year: 1993, title: 'Schindler’s List', format: 'Film', role: 'Amon Göth' },
      { year: 2014, title: 'The Grand Budapest Hotel', format: 'Film', role: 'Monsieur Gustave H.', workId: 'grand-budapest-hotel' },
      { year: 2024, title: 'Conclave', format: 'Film', role: 'Cardinal Lawrence' },
      { year: 2027, title: '28 Years Later: The Bone Temple', format: 'Film', role: 'Dr. Kelson', workId: 'bone-temple-2027' },
    ],
  },
  {
    id: 'adam-scott',
    name: 'Adam Scott',
    nationality: 'American',
    activeSpan: '1994–Present',
    biography:
      'Shifting from nimble comedic timing to haunted corporate existentialism, Scott anchors Severance with a dual performance split cleanly between grief and naive awakening.',
    notableAwards: ['2 Primetime Emmy Nominations (Severance)', 'SAG Award Nominee'],
    filmography: [
      { year: 2009, title: 'Parks and Recreation', format: 'Series', role: 'Ben Wyatt' },
      { year: 2022, title: 'Severance', format: 'Series', role: 'Mark Scout / Mark S.', workId: 'severance' },
      { year: 2027, title: 'Severance: Season 3', format: 'Series', role: 'Mark Scout / Mark S.', workId: 'severance-s3-2027' },
    ],
  },
  {
    id: 'margot-robbie',
    name: 'Margot Robbie',
    nationality: 'Australian',
    activeSpan: '2008–Present',
    biography:
      'Actor and powerhouse producer who balances razor-sharp satirical poise with emotional vulnerability, driving cultural events from independent biopics to billion-dollar phenomena.',
    notableAwards: ['3 Academy Award Nominations', '4 BAFTA Nominations', 'Producers Guild Honor'],
    filmography: [
      { year: 2013, title: 'The Wolf of Wall Street', format: 'Film', role: 'Naomi Lapaglia', workId: 'the-wolf-of-wall-street' },
      { year: 2017, title: 'I, Tonya', format: 'Film', role: 'Tonya Harding' },
      { year: 2023, title: 'Barbie', format: 'Film', role: 'Barbie', workId: 'barbie' },
      { year: 2026, title: 'Wuthering Heights', format: 'Film', role: 'Catherine Earnshaw', workId: 'wuthering-heights-2026' },
    ],
  },
  {
    id: 'jeremy-strong',
    name: 'Jeremy Strong',
    nationality: 'American',
    activeSpan: '2008–Present',
    biography:
      'Known for total psychological immersion, Strong turned Kendall Roy’s tragicomic desperation into the beating, bruised heart of modern prestige television.',
    notableAwards: ['Primetime Emmy Award (Succession)', 'Tony Award', 'Academy Award Nominee (The Apprentice)'],
    filmography: [
      { year: 2015, title: 'The Big Short', format: 'Film', role: 'Vinny Daniel' },
      { year: 2018, title: 'Succession', format: 'Series', role: 'Kendall Roy', workId: 'succession' },
      { year: 2026, title: 'The Social Reckoning', format: 'Film', role: 'Mark Zuckerberg' },
    ],
  },
  {
    id: 'diego-luna',
    name: 'Diego Luna',
    nationality: 'Mexican',
    activeSpan: '1992–Present',
    biography:
      'From breakout New Mexican cinema to gritty espionage television, Luna brings grounded, reluctant heroism and weathered humanity to large-scale mythmaking.',
    notableAwards: ['Venice Marcello Mastroianni Award', 'Golden Globe Nominee (Andor)'],
    filmography: [
      { year: 2001, title: 'Y Tu Mamá También', format: 'Film', role: 'Tenoch Iturbide', workId: 'y-tu-mama-tambien' },
      { year: 2016, title: 'Rogue One', format: 'Film', role: 'Cassian Andor' },
      { year: 2022, title: 'Andor', format: 'Series', role: 'Cassian Andor', workId: 'andor' },
    ],
  },
  {
    id: 'jeremy-allen-white',
    name: 'Jeremy Allen White',
    nationality: 'American',
    activeSpan: '2006–Present',
    biography:
      'Playing nervous culinary genius with coiled physical energy and piercing blue-eyed exhaustion, White became the breakout dramatic anchor of contemporary ensemble television.',
    notableAwards: ['2 Primetime Emmy Awards (The Bear)', '3 Golden Globe Awards', 'SAG Award'],
    filmography: [
      { year: 2011, title: 'Shameless', format: 'Series', role: 'Lip Gallagher' },
      { year: 2022, title: 'The Bear', format: 'Series', role: 'Carmen "Carmy" Berzatto', workId: 'the-bear' },
      { year: 2026, title: 'Deliver Me from Nowhere', format: 'Film', role: 'Bruce Springsteen' },
    ],
  },
];
