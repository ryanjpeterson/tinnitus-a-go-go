/**
 * The dev seed's 50 concerts: real, famous ones, 1962 to 2025. Bills are partial
 * (the acts most people would name) and setlists list songs, not every detail.
 * Everything personal (who went, prices, notes) is made up by seed-dev.ts.
 */

export type Style = "letterpress" | "psychedelic" | "punk" | "metal" | "arena" | "modern";

export interface SeedVenue { name: string; city: string; region?: string; country: string; lat: number; lng: number; capacity?: number }
export interface SeedFestival { name: string; brand: string; year: number; venue: string; start: string; end: string; style: Style }
export interface SeedShow {
  date: string;
  /** The first act headlines. "+" before an act makes it a co-headliner, along with the first. */
  acts: string[];
  /** A key of VENUES; festival days use their festival's. */
  venue?: string;
  festival?: string;
  style?: Style;
  note?: string;
}

const US = "US", GB = "GB";

export const VENUES: Record<string, SeedVenue> = {
  apollo:      { name: "Apollo Theater", city: "New York", region: "NY", country: US, lat: 40.8100, lng: -73.9501, capacity: 1506 },
  shea:        { name: "Shea Stadium", city: "New York", region: "NY", country: US, lat: 40.7554, lng: -73.8480, capacity: 55600 },
  freetrade:   { name: "Free Trade Hall", city: "Manchester", country: GB, lat: 53.4777, lng: -2.2472, capacity: 2500 },
  monterey:    { name: "Monterey County Fairgrounds", city: "Monterey", region: "CA", country: US, lat: 36.5945, lng: -121.8630 },
  folsom:      { name: "Folsom State Prison", city: "Folsom", region: "CA", country: US, lat: 38.6950, lng: -121.1620 },
  savilerow:   { name: "Apple Corps Rooftop", city: "London", country: GB, lat: 51.5108, lng: -0.1397 },
  bethel:      { name: "Yasgur's Farm", city: "Bethel", region: "NY", country: US, lat: 41.7014, lng: -74.8802 },
  altamont:    { name: "Altamont Speedway", city: "Tracy", region: "CA", country: US, lat: 37.7382, lng: -121.5622 },
  leeds:       { name: "University of Leeds Refectory", city: "Leeds", country: GB, lat: 53.8067, lng: -1.5550, capacity: 2100 },
  msg:         { name: "Madison Square Garden", city: "New York", region: "NY", country: US, lat: 40.7505, lng: -73.9934, capacity: 20000 },
  newtemple:   { name: "New Temple Missionary Baptist Church", city: "Los Angeles", region: "CA", country: US, lat: 33.9470, lng: -118.2560 },
  hammersmith: { name: "Hammersmith Odeon", city: "London", country: GB, lat: 51.4908, lng: -0.2246, capacity: 3500 },
  cbgb:        { name: "CBGB", city: "New York", region: "NY", country: US, lat: 40.7252, lng: -73.9920, capacity: 350 },
  lyceum:      { name: "Lyceum Theatre", city: "London", country: GB, lat: 51.5117, lng: -0.1198, capacity: 2100 },
  roundhouse:  { name: "Roundhouse", city: "London", country: GB, lat: 51.5432, lng: -0.1519, capacity: 3300 },
  winterland:  { name: "Winterland Ballroom", city: "San Francisco", region: "CA", country: US, lat: 37.7851, lng: -122.4333, capacity: 5400 },
  barton:      { name: "Barton Hall", city: "Ithaca", region: "NY", country: US, lat: 42.4459, lng: -76.4808, capacity: 8500 },
  palladium:   { name: "The Palladium", city: "New York", region: "NY", country: US, lat: 40.7335, lng: -73.9882, capacity: 3400 },
  highhall:    { name: "High Hall", city: "Birmingham", country: GB, lat: 52.4560, lng: -1.9290 },
  mosport:     { name: "Mosport Park", city: "Bowmanville", region: "ON", country: "CA", lat: 44.0540, lng: -78.6750 },
  glenhelen:   { name: "Glen Helen Regional Park", city: "San Bernardino", region: "CA", country: US, lat: 34.2060, lng: -117.4060 },
  redrocks:    { name: "Red Rocks Amphitheatre", city: "Morrison", region: "CO", country: US, lat: 39.6654, lng: -105.2057, capacity: 9525 },
  lansburgh:   { name: "Lansburgh Cultural Center", city: "Washington", region: "DC", country: US, lat: 38.8947, lng: -77.0225 },
  greystone:   { name: "Greystone Hall", city: "Detroit", region: "MI", country: US, lat: 42.3300, lng: -83.1240 },
  studio54:    { name: "Studio 54", city: "New York", region: "NY", country: US, lat: 40.7642, lng: -73.9839, capacity: 1000 },
  wembley:     { name: "Wembley Stadium", city: "London", country: GB, lat: 51.5560, lng: -0.2795, capacity: 82000 },
  marquee:     { name: "Marquee Club", city: "London", country: GB, lat: 51.5135, lng: -0.1335, capacity: 700 },
  wilson:      { name: "Wilson Center", city: "Washington", region: "DC", country: US, lat: 38.9303, lng: -77.0325 },
  gilman:      { name: "924 Gilman Street", city: "Berkeley", region: "CA", country: US, lat: 37.8796, lng: -122.2996, capacity: 225 },
  spike:       { name: "Spike Island", city: "Widnes", country: GB, lat: 53.3530, lng: -2.7400, capacity: 27000 },
  tushino:     { name: "Tushino Airfield", city: "Moscow", country: "RU", lat: 55.8230, lng: 37.4300 },
  paramount:   { name: "Paramount Theatre", city: "Seattle", region: "WA", country: US, lat: 47.6130, lng: -122.3317, capacity: 2807 },
  winston:     { name: "Winston Farm", city: "Saugerties", region: "NY", country: US, lat: 42.0930, lng: -73.9870 },
  bataclan:    { name: "Le Bataclan", city: "Paris", country: "FR", lat: 48.8630, lng: 2.3708, capacity: 1700 },
  knebworth:   { name: "Knebworth Park", city: "Stevenage", country: GB, lat: 51.8680, lng: -0.2080, capacity: 125000 },
  worthy:      { name: "Worthy Farm", city: "Pilton", country: GB, lat: 51.1550, lng: -2.5860 },
  roseland:    { name: "Roseland Ballroom", city: "New York", region: "NY", country: US, lat: 40.7639, lng: -73.9842, capacity: 3200 },
  empire:      { name: "Empire Polo Club", city: "Indio", region: "CA", country: US, lat: 33.6803, lng: -116.2370 },
  o2:          { name: "The O2 Arena", city: "London", country: GB, lat: 51.5030, lng: 0.0032, capacity: 20000 },
  krock:       { name: "Rogers K-Rock Centre", city: "Kingston", region: "ON", country: "CA", lat: 44.2330, lng: -76.4797, capacity: 6700 },
  villapark:   { name: "Villa Park", city: "Birmingham", country: GB, lat: 52.5092, lng: -1.8848, capacity: 42000 },
};

export const FESTIVALS: Record<string, SeedFestival> = {
  monterey67:  { name: "Monterey Pop 1967", brand: "Monterey Pop", year: 1967, venue: "monterey", start: "1967-06-16", end: "1967-06-18", style: "psychedelic" },
  woodstock69: { name: "Woodstock 1969", brand: "Woodstock", year: 1969, venue: "bethel", start: "1969-08-15", end: "1969-08-18", style: "psychedelic" },
  heatwave80:  { name: "Heatwave 1980", brand: "Heatwave", year: 1980, venue: "mosport", start: "1980-08-23", end: "1980-08-23", style: "arena" },
  us83:        { name: "US Festival 1983", brand: "US Festival", year: 1983, venue: "glenhelen", start: "1983-05-28", end: "1983-05-30", style: "arena" },
  liveaid85:   { name: "Live Aid 1985", brand: "Live Aid", year: 1985, venue: "wembley", start: "1985-07-13", end: "1985-07-13", style: "arena" },
  woodstock94: { name: "Woodstock 1994", brand: "Woodstock", year: 1994, venue: "winston", start: "1994-08-12", end: "1994-08-14", style: "psychedelic" },
  glasto97:    { name: "Glastonbury 1997", brand: "Glastonbury", year: 1997, venue: "worthy", start: "1997-06-27", end: "1997-06-29", style: "modern" },
  coachella04: { name: "Coachella 2004", brand: "Coachella", year: 2004, venue: "empire", start: "2004-05-01", end: "2004-05-02", style: "modern" },
  coachella06: { name: "Coachella 2006", brand: "Coachella", year: 2006, venue: "empire", start: "2006-04-29", end: "2006-04-30", style: "modern" },
};

export const SHOWS: SeedShow[] = [
  { date: "1962-10-24", venue: "apollo", acts: ["James Brown"] },
  { date: "1965-08-15", venue: "shea", acts: ["The Beatles", "Brenda Holloway", "King Curtis", "Sounds Incorporated", "Cannibal & the Headhunters"], note: "Couldn't hear a note over the screaming. Worth it." },
  { date: "1966-05-17", venue: "freetrade", acts: ["Bob Dylan", "The Hawks"], note: "Somebody yelled \"Judas!\"" },
  { date: "1967-06-17", festival: "monterey67", acts: ["Otis Redding", "Jefferson Airplane", "Big Brother and the Holding Company", "Canned Heat", "Booker T. & the M.G.'s", "The Byrds"] },
  { date: "1967-06-18", festival: "monterey67", acts: ["The Mamas & the Papas", "The Jimi Hendrix Experience", "The Who", "Grateful Dead", "Ravi Shankar"], note: "He set the guitar on fire." },
  { date: "1968-01-13", venue: "folsom", style: "letterpress", acts: ["Johnny Cash", "June Carter", "Carl Perkins", "The Statler Brothers"] },
  { date: "1969-01-30", venue: "savilerow", acts: ["The Beatles"], note: "Lunch break on a roof. The police shut it down." },
  { date: "1969-08-15", festival: "woodstock69", acts: ["Joan Baez", "Arlo Guthrie", "Melanie", "Ravi Shankar", "Tim Hardin", "Richie Havens"] },
  { date: "1969-08-16", festival: "woodstock69", acts: ["The Who", "Jefferson Airplane", "Sly and the Family Stone", "Janis Joplin", "Creedence Clearwater Revival", "Grateful Dead", "Mountain", "Canned Heat", "Santana"] },
  { date: "1969-08-17", festival: "woodstock69", acts: ["Jimi Hendrix", "Crosby, Stills, Nash & Young", "The Band", "Johnny Winter", "Ten Years After", "Joe Cocker", "Sha Na Na"], note: "Hendrix didn't go on until Monday morning." },
  { date: "1969-12-06", venue: "altamont", style: "psychedelic", acts: ["The Rolling Stones", "Jefferson Airplane", "The Flying Burrito Brothers", "Crosby, Stills, Nash & Young", "Santana"] },
  { date: "1970-02-14", venue: "leeds", acts: ["The Who"] },
  { date: "1971-08-01", venue: "msg", acts: ["George Harrison", "Bob Dylan", "Ringo Starr", "Eric Clapton", "Leon Russell", "Billy Preston", "Ravi Shankar"] },
  { date: "1972-01-13", venue: "newtemple", style: "letterpress", acts: ["Aretha Franklin", "James Cleveland"] },
  { date: "1973-07-03", venue: "hammersmith", style: "arena", acts: ["David Bowie"], note: "The last Ziggy show. Nobody told the band." },
  { date: "1974-08-16", venue: "cbgb", acts: ["Ramones", "Angel and the Snake"] },
  { date: "1975-07-18", venue: "lyceum", style: "arena", acts: ["Bob Marley & The Wailers"] },
  { date: "1976-07-04", venue: "roundhouse", acts: ["Flamin' Groovies", "Ramones", "The Stranglers"] },
  { date: "1976-11-25", venue: "winterland", style: "letterpress", acts: ["The Band", "Bob Dylan", "Neil Young", "Joni Mitchell", "Van Morrison", "Muddy Waters"], note: "Turkey dinner first, then five hours of music." },
  { date: "1977-05-08", venue: "barton", style: "psychedelic", acts: ["Grateful Dead"] },
  { date: "1979-09-21", venue: "palladium", acts: ["The Clash", "The Undertones", "Sam & Dave"] },
  { date: "1980-05-02", venue: "highhall", style: "modern", acts: ["Joy Division", "A Certain Ratio"] },
  { date: "1980-08-23", festival: "heatwave80", acts: ["Elvis Costello", "Talking Heads", "The Pretenders", "The B-52's", "Rockpile", "Teenage Head"] },
  { date: "1982-12-24", venue: "cbgb", acts: ["Bad Brains"] },
  { date: "1983-05-28", festival: "us83", acts: ["The Clash", "Men at Work", "Stray Cats", "A Flock of Seagulls", "The English Beat", "Oingo Boingo", "INXS", "Divinyls"] },
  { date: "1983-05-29", festival: "us83", acts: ["Van Halen", "Scorpions", "Triumph", "Judas Priest", "Ozzy Osbourne", "Quiet Riot"] },
  { date: "1983-06-05", venue: "redrocks", acts: ["U2", "The Alarm", "Divinyls"], note: "Rain, fog and torches. Half the crowd stayed home." },
  { date: "1983-09-23", venue: "lansburgh", acts: ["Minor Threat", "Trouble Funk", "Big Boys"] },
  { date: "1983-10-29", venue: "greystone", acts: ["Misfits", "Necros"] },
  { date: "1985-04-03", venue: "studio54", style: "metal", acts: ["Venom", "Slayer"] },
  { date: "1985-07-13", festival: "liveaid85", acts: ["Paul McCartney", "Queen", "David Bowie", "The Who", "Elton John", "U2", "Status Quo"] },
  { date: "1986-07-12", venue: "wembley", acts: ["Queen", "Status Quo", "The Alarm", "INXS"] },
  { date: "1986-07-19", venue: "msg", acts: ["Run-DMC", "LL Cool J", "Whodini", "Beastie Boys"] },
  { date: "1987-06-19", venue: "marquee", style: "metal", acts: ["Guns N' Roses"] },
  { date: "1987-09-03", venue: "wilson", acts: ["Fugazi"] },
  { date: "1989-05-28", venue: "gilman", style: "punk", acts: ["Operation Ivy"], note: "Their last show. The floor was moving." },
  { date: "1990-05-27", venue: "spike", style: "psychedelic", acts: ["The Stone Roses"] },
  { date: "1991-09-28", venue: "tushino", style: "metal", acts: ["AC/DC", "Pantera", "The Black Crowes", "E.S.T."] },
  { date: "1991-10-31", venue: "paramount", style: "punk", acts: ["Nirvana", "Bikini Kill"] },
  { date: "1994-08-13", festival: "woodstock94", acts: ["Aerosmith", "Rollins Band", "Melissa Etheridge", "Blind Melon", "Joe Cocker"] },
  { date: "1995-02-11", venue: "bataclan", style: "modern", acts: ["Jeff Buckley"] },
  { date: "1996-08-10", venue: "knebworth", acts: ["Oasis", "The Prodigy", "Manic Street Preachers", "Ocean Colour Scene", "The Chemical Brothers", "The Bootleg Beatles"] },
  { date: "1997-06-28", festival: "glasto97", acts: ["Radiohead"], note: "Mud to the knees. The monitors died and it didn't matter." },
  { date: "1997-07-24", venue: "roseland", acts: ["Portishead"] },
  { date: "2004-05-01", festival: "coachella04", acts: ["Radiohead", "Kraftwerk"] },
  { date: "2006-04-29", festival: "coachella06", acts: ["Depeche Mode", "+Daft Punk", "Franz Ferdinand", "Sigur Rós", "Kanye West"], note: "The pyramid." },
  { date: "2007-12-10", venue: "o2", acts: ["Led Zeppelin", "Foreigner", "Paolo Nutini", "Bill Wyman's Rhythm Kings"] },
  { date: "2014-08-26", venue: "hammersmith", acts: ["Kate Bush"] },
  { date: "2016-08-20", venue: "krock", acts: ["The Tragically Hip"] },
  { date: "2025-07-05", venue: "villapark", style: "metal", acts: ["Black Sabbath", "Ozzy Osbourne", "Slayer", "Tool", "Guns N' Roses", "Pantera", "Alice in Chains", "Mastodon"] },
];

const GENRES: Record<string, string> = {
  "soul, funk, r&b": "James Brown|Otis Redding|Aretha Franklin|Sam & Dave|Brenda Holloway|King Curtis|Booker T. & the M.G.'s|Sly and the Family Stone|Billy Preston",
  "gospel, soul": "James Cleveland",
  "rock, pop, british invasion": "The Beatles|Sounds Incorporated|George Harrison|Ringo Starr|Paul McCartney|Elton John|The Bootleg Beatles",
  "chicano rock, garage rock": "Cannibal & the Headhunters",
  "folk rock, singer-songwriter": "Bob Dylan|The Hawks|The Band|Neil Young|Joni Mitchell|Van Morrison|Crosby, Stills, Nash & Young|The Byrds|The Mamas & the Papas|Arlo Guthrie|Joan Baez|Melanie|Tim Hardin|Richie Havens",
  "psychedelic rock, rock": "Grateful Dead|Jefferson Airplane|The Jimi Hendrix Experience|Jimi Hendrix|Big Brother and the Holding Company|Janis Joplin|Santana",
  "blues rock, blues": "Canned Heat|Johnny Winter|Ten Years After|Joe Cocker|Muddy Waters|Eric Clapton|Leon Russell|Mountain|Bill Wyman's Rhythm Kings",
  "country, rockabilly": "Johnny Cash|June Carter|Carl Perkins|The Statler Brothers|The Flying Burrito Brothers",
  "indian classical, sitar": "Ravi Shankar",
  "classic rock, hard rock": "The Who|The Rolling Stones|Led Zeppelin|Queen|Status Quo|Aerosmith|AC/DC|Foreigner|Creedence Clearwater Revival|Triumph|Guns N' Roses|The Black Crowes|Van Halen",
  "glam rock, art rock": "David Bowie|Kate Bush",
  "rock and roll, doo-wop": "Sha Na Na",
  "punk, punk rock": "Ramones|The Clash|The Undertones|The Stranglers|Teenage Head|Flamin' Groovies",
  "new wave, post-punk": "Angel and the Snake|Elvis Costello|Talking Heads|The Pretenders|The B-52's|Rockpile|U2|The Alarm|Divinyls|INXS|Men at Work|A Flock of Seagulls|Oingo Boingo|Joy Division|A Certain Ratio",
  "reggae, roots reggae": "Bob Marley & The Wailers",
  "ska, ska punk": "The English Beat|Operation Ivy",
  "rockabilly, psychobilly": "Stray Cats",
  "hardcore punk, hardcore": "Bad Brains|Minor Threat|Big Boys|Necros",
  "horror punk, hardcore punk": "Misfits",
  "post-hardcore, punk": "Fugazi|Rollins Band",
  "go-go, funk": "Trouble Funk",
  "heavy metal, hard rock": "Black Sabbath|Ozzy Osbourne|Judas Priest|Scorpions|Quiet Riot|E.S.T.",
  "thrash metal, heavy metal": "Slayer|Pantera|Venom",
  "progressive metal, alternative metal": "Tool|Mastodon",
  "hip-hop, rap": "Run-DMC|LL Cool J|Whodini|Beastie Boys|Kanye West",
  "madchester, indie rock": "The Stone Roses",
  "grunge, alternative rock": "Nirvana|Alice in Chains|Blind Melon",
  "riot grrrl, punk": "Bikini Kill",
  "britpop, rock": "Oasis|Ocean Colour Scene|Manic Street Preachers",
  "alternative rock, indie": "Radiohead|Franz Ferdinand|Jeff Buckley|The Tragically Hip",
  "singer-songwriter, rock": "Melissa Etheridge|Paolo Nutini",
  "trip-hop, electronic": "Portishead",
  "electronic, dance": "The Prodigy|The Chemical Brothers|Daft Punk|Kraftwerk|Depeche Mode",
  "post-rock, ambient": "Sigur Rós",
};
export const GENRE_OF = new Map(Object.entries(GENRES).flatMap(([genre, acts]) => acts.split("|").map((a) => [a, genre] as const)));

/** Songs by date (or date and act), "|" between songs, "Song ~ Artist" for a cover, "||" before an encore. */
export const SETLISTS: { date: string; act: string; songs: string }[] = [
  { date: "1965-08-15", act: "The Beatles", songs: "Twist and Shout ~ The Isley Brothers|She's a Woman|I Feel Fine|Dizzy Miss Lizzy ~ Larry Williams|Ticket to Ride|Everybody's Trying to Be My Baby ~ Carl Perkins|Can't Buy Me Love|Baby's in Black|Act Naturally ~ Buck Owens|A Hard Day's Night|Help!|I'm Down" },
  { date: "1966-05-17", act: "Bob Dylan", songs: "She Belongs to Me|4th Time Around|Visions of Johanna|It's All Over Now, Baby Blue|Desolation Row|Just Like a Woman|Mr. Tambourine Man|Tell Me, Momma|I Don't Believe You|Baby, Let Me Follow You Down|Just Like Tom Thumb's Blues|Leopard-Skin Pill-Box Hat|One Too Many Mornings|Ballad of a Thin Man|Like a Rolling Stone" },
  { date: "1968-01-13", act: "Johnny Cash", songs: "Folsom Prison Blues|Busted|Dark as the Dungeon ~ Merle Travis|I Still Miss Someone|Cocaine Blues|25 Minutes to Go|Orange Blossom Special|The Long Black Veil|Jackson|Give My Love to Rose|I Got Stripes|Greystone Chapel" },
  { date: "1969-01-30", act: "The Beatles", songs: "Get Back|Don't Let Me Down|I've Got a Feeling|One After 909|Dig a Pony|Get Back" },
  { date: "1969-08-17", act: "Jimi Hendrix", songs: "Message to Love|Spanish Castle Magic|Red House|Foxy Lady|Voodoo Child (Slight Return)|The Star-Spangled Banner|Purple Haze|Villanova Junction||Hey Joe" },
  { date: "1970-02-14", act: "The Who", songs: "Heaven and Hell|I Can't Explain|Fortune Teller|Tattoo|Young Man Blues ~ Mose Allison|Substitute|Happy Jack|I'm a Boy|A Quick One, While He's Away|Summertime Blues ~ Eddie Cochran|Shakin' All Over|My Generation|Magic Bus" },
  { date: "1973-07-03", act: "David Bowie", songs: "Hang On to Yourself|Ziggy Stardust|Watch That Man|All the Young Dudes|Moonage Daydream|Changes|Space Oddity|My Death ~ Jacques Brel|Cracked Actor|Time|The Width of a Circle|Let's Spend the Night Together ~ The Rolling Stones|Suffragette City|White Light/White Heat ~ The Velvet Underground||Rock 'n' Roll Suicide" },
  { date: "1975-07-18", act: "Bob Marley & The Wailers", songs: "Trenchtown Rock|Burnin' and Lootin'|Them Belly Full|Lively Up Yourself|No Woman, No Cry|I Shot the Sheriff|Get Up, Stand Up" },
  { date: "1977-05-08", act: "Grateful Dead", songs: "New Minglewood Blues|Loser|El Paso ~ Marty Robbins|They Love Each Other|Jack Straw|Deal|Brown-Eyed Women|Mama Tried ~ Merle Haggard|Row Jimmy|Dancing in the Street ~ Martha and the Vandellas|Scarlet Begonias|Fire on the Mountain|Estimated Prophet|St. Stephen|Not Fade Away ~ The Crickets|Morning Dew ~ Bonnie Dobson||One More Saturday Night" },
  { date: "1980-05-02", act: "Joy Division", songs: "Ceremony|Shadowplay|A Means to an End|Passover|New Dawn Fades|Twenty Four Hours|Transmission|Disorder|Isolation|Decades||Digital" },
  { date: "1983-06-05", act: "U2", songs: "Out of Control|Seconds|Sunday Bloody Sunday|The Electric Co.|Gloria|I Will Follow|Party Girl|11 O'Clock Tick Tock|40" },
  { date: "1985-07-13", act: "Queen", songs: "Bohemian Rhapsody|Radio Ga Ga|Hammer to Fall|Crazy Little Thing Called Love|We Will Rock You|We Are the Champions" },
  { date: "1986-07-12", act: "Queen", songs: "One Vision|Tie Your Mother Down|Seven Seas of Rhye|A Kind of Magic|Under Pressure|Another One Bites the Dust|Who Wants to Live Forever|I Want to Break Free|Love of My Life|Bohemian Rhapsody|Hammer to Fall|Crazy Little Thing Called Love||Radio Ga Ga|We Will Rock You|Friends Will Be Friends|We Are the Champions" },
  { date: "1991-10-31", act: "Nirvana", songs: "Jesus Doesn't Want Me for a Sunbeam ~ The Vaselines|Aneurysm|Drain You|School|Floyd the Barber|Smells Like Teen Spirit|About a Girl|Polly|Breed|Sliver|Love Buzz ~ Shocking Blue|Lithium|Been a Son|Negative Creep|On a Plain|Blew||Rape Me|Territorial Pissings|Endless, Nameless" },
  { date: "1996-08-10", act: "Oasis", songs: "Columbia|Acquiesce|Supersonic|Hello|Some Might Say|Roll With It|Slide Away|Morning Glory|Round Are Way|Cigarettes & Alcohol|Whatever|Cast No Shadow|Wonderwall|The Masterplan|Don't Look Back in Anger|Live Forever|Champagne Supernova||I Am the Walrus ~ The Beatles" },
  { date: "1997-06-28", act: "Radiohead", songs: "Lucky|My Iron Lung|Airbag|Planet Telex|Exit Music (for a Film)|The Bends|Paranoid Android|Karma Police|Creep|Climbing Up the Walls|No Surprises|Just|Fake Plastic Trees||High and Dry|Street Spirit (Fade Out)" },
  { date: "1997-07-24", act: "Portishead", songs: "Humming|Cowboys|All Mine|Half Day Closing|Over|Only You|Numb|Undenied|Mysterons|Sour Times|Glory Box|Roads|Strangers|Western Eyes" },
  { date: "2007-12-10", act: "Led Zeppelin", songs: "Good Times Bad Times|Ramble On|Black Dog|In My Time of Dying|For Your Life|Trampled Under Foot|Nobody's Fault but Mine|No Quarter|Since I've Been Loving You|Dazed and Confused|Stairway to Heaven|The Song Remains the Same|Misty Mountain Hop|Kashmir||Whole Lotta Love|Rock and Roll" },
  { date: "2025-07-05", act: "Black Sabbath", songs: "War Pigs|N.I.B.|Iron Man|Paranoid" },
];
