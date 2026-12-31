/**
 * What fill-venues.ts fills in, by venue slug. Looked up 2026-12-31 on Wikipedia, OpenStreetMap
 * (© OpenStreetMap contributors, ODbL), Cinema Treasures, venues' own pages and news. Capacity is
 * the largest concert or standing figure found; left out where sources had none or didn't agree.
 */
export interface OtherName { name: string; from?: string; until?: string; notes?: string }
export interface VenueFacts {
  at?: [lat: number, lng: number];
  address?: string;
  capacity?: number;
  history: string;
  region?: string;
  /** Today's (or the correctly spelled) name; the one it had becomes an alias. */
  name?: string;
  /** Slugs of other entries for this same place, merged into it. */
  same?: string[];
  aka?: OtherName[];
}

export const VENUES: Record<string, VenueFacts> = {
  // ── Ottawa ──
  "lebreton-flats-ottawa": { at: [45.41535, -75.71855], history: "Open land west of downtown, once a working neighbourhood that was cleared in the 1960s. Home of Ottawa Bluesfest's main stages." },
  "the-bronson-centre": { at: [45.41355, -75.70642], address: "211 Bronson Avenue", capacity: 900, same: ["the-bronson-centre-ottawa"],
    history: "Built as Immaculata High School, which opened in 1928 and moved out in 1994. It became the Bronson Centre two years later; the school's auditorium is the concert theatre." },
  "the-brass-monkey-ottawa": { at: [45.32536, -75.77983], address: "250 Greenbank Road", history: "A punk and metal room in the basement of a Nepean strip mall. It closed in January 2026 after 15 years." },
  "overflow-brewery-ottawa": { at: [45.37621, -75.67017], address: "2477 Kaladar Avenue", capacity: 400, history: "A craft brewery whose taproom has a full stage.", aka: [{ name: "Overflow Brewing Company" }] },
  "the-27-club-ottawa": { at: [45.42798, -75.69397], address: "27 York Street", capacity: 250,
    history: "In the ByWard Market room that was Zaphod Beeblebrox from March 1992 until it closed on May 14, 2017.", aka: [{ name: "Zaphod Beeblebrox", notes: "1992 to 2017" }] },
  "canadian-tire-centre-ottawa": { at: [45.29691, -75.9269], address: "1000 Palladium Drive", capacity: 17000,
    history: "Opened January 15, 1996 as the Palladium, the Ottawa Senators' arena in Kanata.",
    aka: [{ name: "The Palladium", from: "1996-01-15", until: "1996-02-17" }, { name: "Corel Centre", from: "1996-02-17", until: "2006-01-19" }, { name: "Scotiabank Place", from: "2006-01-19", until: "2013-07-01" }] },
  "confederation-park-ottawa": { at: [45.42237, -75.6916], history: "Downtown park at Elgin and Laurier. The Ottawa Jazz Festival's main stage is here." },
  "history-ottawa-ottawa-d92d4834": { at: [45.42603, -75.69334], address: "47 Rideau Street", capacity: 2000, same: ["history-ottawa-ottawa"],
    history: "Opened August 19, 2026 in the former Chapters bookstore (1996 to 2022). Run by Live Nation as the sister of HISTORY in Toronto." },
  "landsdowne-park-ottawa": { name: "Lansdowne Park", at: [45.39917, -75.68431], address: "1015 Bank Street", history: "The park and grounds around the TD Place arena and stadium. CityFolk is held here." },
  "td-place-ottawa": { at: [45.39889, -75.68412], address: "1015 Bank Street", capacity: 8585,
    history: "The arena built under the football stadium's north stands, opened December 29, 1967 as the Ottawa Civic Centre. Rebuilt with the rest of Lansdowne from 2012 and reopened as TD Place in late 2014.",
    aka: [{ name: "Ottawa Civic Centre", notes: "1967 to 2009, and 2012 to 2014" }, { name: "Urbandale Centre", notes: "2009 to 2010" }, { name: "Rona Centre", notes: "2010 to 2011" }, { name: "J. Benson Cartage Centre", notes: "2011 to 2012" }] },
  "club-saw-ottawa-de80f4ae": { address: "67 Nicholas Street", capacity: 289, history: "The performance room of the SAW artist-run centre in Arts Court, started in the early 1980s. Reopened after a two-year expansion of the centre." },
  "rainbow-bistro-ottawa": { at: [45.42946, -75.69378], address: "76 Murray Street", history: "Opened in 1984 by Danny Sivyer and Ottawa's blues room ever since. The Tragically Hip, Colin James and k.d. lang have played its small stage." },
  "dominion-tavern-ottawa": { at: [45.42799, -75.69385], address: "33 York Street", capacity: 120, history: "ByWard Market dive bar, for decades a home of the city's punk and metal shows." },
  "algonquin-commons-theatre-ottawa": { at: [45.3497, -75.756], address: "1385 Woodroffe Avenue", capacity: 835, history: "Opened in fall 2012 in Algonquin College's student commons. Seats 700, or 835 with a standing floor." },
  "mayfair-theatre-ottawa": { at: [45.39458, -75.68376], address: "1074 Bank Street", capacity: 325, history: "Opened December 5, 1932. Ottawa's oldest working movie house, and now and then a concert room." },
  "national-arts-centre-ottawa": { at: [45.42319, -75.69334], address: "1 Elgin Street", capacity: 2065, history: "Opened May 31, 1969. The capacity is for Southam Hall, its largest room." },
  "ra-centre-ottawa": { at: [45.38213, -75.6826], address: "2451 Riverside Drive", history: "Sports and social centre of the public service's Recreation Association, built on an old brickyard." },

  // ── Toronto and Ontario ──
  "the-danforth-music-hall-toronto": { at: [43.6763, -79.35704], address: "147 Danforth Avenue", capacity: 1427,
    history: "Opened August 18, 1919 as Allen's Danforth, a movie palace. Closed 2004 to 2006, then reopened as a full-time concert hall on December 1, 2011.",
    aka: [{ name: "Allen's Danforth Theatre", notes: "1919 to 1923" }, { name: "Century Theatre", notes: "1929 to 1969" }, { name: "Titania Theatre", notes: "1970 to 1978" }, { name: "The Music Hall", notes: "1978 to 2011" }] },
  "scotiabank-arena-toronto": { at: [43.64343, -79.37908], address: "40 Bay Street", capacity: 19800, same: ["air-canada-centre-toronto"],
    history: "Opened February 19, 1999 as the Air Canada Centre, inside the shell of the 1941 Toronto Postal Delivery Building. Renamed July 1, 2018. Home of the Maple Leafs and Raptors.",
    aka: [{ name: "Air Canada Centre", from: "1999-02-19", until: "2018-06-30" }] },
  "budweiser-stage-toronto": { name: "RBC Amphitheatre", at: [43.62933, -79.41528], address: "909 Lake Shore Boulevard West", capacity: 16100, same: ["molson-canadian-amphitheatre-toronto"],
    history: "Opened May 18, 1995 at Ontario Place, replacing the Forum. Renamed RBC Amphitheatre on October 28, 2025; a year-round version is planned for 2030.",
    aka: [{ name: "Budweiser Stage", from: "2017-01-06", until: "2025-10-28" }, { name: "Molson Canadian Amphitheatre", notes: "2010 to 2017" }, { name: "Molson Amphitheatre", notes: "1995 to 2009" }] },
  "phoenix-theatre-toronto": { at: [43.66461, -79.37394], address: "410 Sherbourne Street", capacity: 1350,
    history: "Built for the German-Canadian Club Harmonie, then the Diamond Club from 1984. The Phoenix since 1991. A planned 2025 closure was put off; it is staying through 2027 and hopes to move to Parkdale Hall.",
    aka: [{ name: "Phoenix Concert Theatre" }, { name: "The Diamond", notes: "1984 to 1991" }] },
  "arrow-hall-mississauga": { at: [43.7028, -79.63832], address: "6900 Airport Road", history: "A hall in the International Centre, by Pearson airport. The centre opened in 1972." },
  "history-toronto": { at: [43.6667, -79.31331], address: "1663 Queen Street East", capacity: 2500, history: "Opened November 7, 2021 in the Beaches, by Live Nation and Drake." },
  "massey-hall-toronto": { at: [43.65397, -79.37898], address: "178 Victoria Street", capacity: 2752, history: "Opened June 14, 1894, a gift to the city from Hart Massey. Closed in July 2018 for a long restoration, and reopened in 2021." },
  "queen-elizabeth-theatre-toronto": { at: [43.63277, -79.42132], address: "190 Princes' Boulevard", capacity: 2350, history: "Opened in 1956 on the Exhibition grounds, and renovated around 2010." },
  "rogers-centre-toronto": { at: [43.64166, -79.3892], address: "1 Blue Jays Way", capacity: 55000, history: "Opened June 3, 1989 as SkyDome, with a roof that opens. Renamed in 2005 after Rogers bought it. Renovated 2022 to 2024.", aka: [{ name: "SkyDome", notes: "1989 to 2005" }] },
  "mod-club-toronto": { at: [43.65537, -79.41935], address: "722 College Street", capacity: 618, history: "Opened in 2002 and closed in 2020. Ran as the Axis Club from 2021, and took its old name back in 2025.", aka: [{ name: "The Axis Club", notes: "2021 to 2025" }, { name: "Mod Club Theatre" }] },
  "rebel-toronto": { at: [43.64078, -79.35497], address: "11 Polson Street", capacity: 3900, history: "Opened in June 1996 as the Docks. Became Sound Academy in 2007, and Rebel in October 2016 after a ten-month rebuild.",
    aka: [{ name: "Sound Academy", notes: "2007 to 2016" }, { name: "The Docks", notes: "1996 to 2007" }] },
  "the-garrison-toronto": { at: [43.64915, -79.42234], address: "1197 Dundas Street West", capacity: 300, history: "Opened in 2009 near Ossington: a bar in front, the concert room behind." },
  "downsview-park-toronto": { at: [43.7437, -79.48], address: "70 Canuck Avenue", history: "A large park on the former Downsview air base." },
  "fort-york-garrison-common-toronto": { at: [43.6385, -79.40704], address: "250 Fort York Boulevard", history: "The open field beside Fort York, whose garrison dates from 1793." },
  "kensington-market-toronto": { at: [43.65477, -79.40068], history: "The neighbourhood market, west of Spadina." },
  "lee-s-palace-toronto": { at: [43.66531, -79.40943], address: "529 Bloor Street West", capacity: 600, history: "Opened as a music club on September 5, 1985, in a 1919 cinema.",
    aka: [{ name: "Allen's Bloor Theatre", notes: "1919 to 1923" }, { name: "Bloor Theatre", notes: "1923 to 1957" }, { name: "The Blue Orchid", notes: "1967 to 1976" }, { name: "Oriental Palace", notes: "1976 to 1985" }] },
  "rogers-stadium-toronto": { at: [43.74278, -79.46556], address: "105 Carl Hall Road", capacity: 50000, history: "Temporary open-air stadium at Downsview, opened June 29, 2025 and expected to last about five years." },
  "the-concert-hall-toronto": { at: [43.67308, -79.38829], address: "888 Yonge Street", capacity: 1200, history: "The auditorium of the Masonic Temple, opened January 1, 1918. It was Club 888 and the Rock Pile in the 1960s, and later a CTV studio.",
    aka: [{ name: "Masonic Temple" }, { name: "The Rock Pile", notes: "1960s" }] },
  "the-opera-house-toronto": { at: [43.65899, -79.34879], address: "735 Queen Street East", capacity: 950, history: "An early 1900s vaudeville house, long a cinema called La Plaza. A concert venue since 1989.", aka: [{ name: "La Plaza Theatre", notes: "until the 1960s" }] },
  "velvet-underground-toronto": { at: [43.64784, -79.40148], address: "508 Queen Street West", capacity: 355, history: "A 1990s alternative dance club that reopened as a concert room in February 2016. It closed at the end of October 2025; a nightclub called Hyve is there now." },
  "woodbine-park-toronto": { at: [43.66485, -79.31194], address: "1695 Queen Street East", history: "Park with a bandshell near the Beaches, used for summer festivals." },
  "coca-cola-coliseum-toronto": { at: [43.63565, -79.41484], address: "19 Nunavut Road", capacity: 9250, history: "Opened December 16, 1921 at the Exhibition grounds and rebuilt as an arena in 2003. Home of the Toronto Marlies.",
    aka: [{ name: "CNE Coliseum", notes: "1921 to 2003" }, { name: "Ricoh Coliseum", notes: "2003 to 2018" }] },
  "sound-empire-barrie": { at: [44.38876, -79.69171], address: "46 Dunlop Street West", history: "Opened in 1931 as the Roxy cinema and became the Roxx nightclub in the late 1980s. Sound Empire for a few years from about 2013, then Mavrick's Music Hall from 2016.",
    aka: [{ name: "Roxy Theatre", notes: "1931 to 1975" }, { name: "The Roxx", notes: "late 1980s to about 2013" }, { name: "Mavrick's Music Hall", notes: "from 2016" }] },
  "banting-memorial-high-school-alliston": { at: [44.15515, -79.85843], address: "203 Victoria Street East", history: "A public high school named for Frederick Banting, who came from Alliston." },

  // ── Quebec ──
  "bell-centre-montreal": { at: [45.49604, -73.5692], address: "1909 avenue des Canadiens-de-Montréal", capacity: 19200, history: "Opened March 16, 1996 as the Molson Centre, replacing the Montreal Forum. Renamed September 1, 2002.",
    aka: [{ name: "Molson Centre", from: "1996-03-16", until: "2002-08-31" }, { name: "Centre Bell" }] },
  "parc-jean-drapeau-montreal": { at: [45.51386, -73.53433], history: "The park on Saint Helen's and Notre Dame islands, site of Expo 67. Osheaga and Heavy Montréal have been held here." },
  "mtelus-montreal": { at: [45.51061, -73.5634], address: "59 rue Sainte-Catherine Est", capacity: 2300, history: "A concert hall since 1987 as the Métropolis. Renamed MTELUS in May 2017.", aka: [{ name: "Métropolis", notes: "1987 to 2017" }] },
  "place-bell-laval": { at: [45.55584, -73.72166], address: "1950 rue Claude-Gagné", capacity: 10172, region: "QC", history: "Opened August 31, 2017. Home of the Laval Rocket." },
  "stade-olympique-montreal": { at: [45.5578, -73.55165], address: "4545 avenue Pierre-De Coubertin", capacity: 56040, history: "Built for the 1976 Summer Olympics and opened July 17, 1976. The Expos played here from 1977 to 2004.", aka: [{ name: "Olympic Stadium" }] },
  "theatre-beanfield-montreal": { at: [45.48289, -73.57507], address: "2490 rue Notre-Dame Ouest", history: "Opened in 1912 as the Corona, a silent-film theatre, and restored in 1998. Renamed Théâtre Beanfield in June 2023.",
    aka: [{ name: "Théâtre Corona", notes: "until 2023" }, { name: "Virgin Mobile Corona Theatre", notes: "from 2012, for a few years" }] },
  "club-soda-montreal": { at: [45.50979, -73.56333], address: "1225 boulevard Saint-Laurent", history: "A Montreal club that moved to its present address on March 21, 2000." },
  "les-foufounes-electriques-montreal": { at: [45.51099, -73.56307], address: "87 rue Sainte-Catherine Est", capacity: 615, history: "Opened in 1983 and central to Montreal's alternative scene since. Nirvana and Green Day played here early on. The capacity is for the main room." },
  "pavillon-des-sports-roland-desourdy-cowansville": { at: [45.20749, -72.77627], address: "340 rue Mercier", history: "Cowansville's sports centre. The Soif de Musique festival is held outside it." },
  "rue-des-forges-trois-rivieres": { at: [46.34254, -72.54603], history: "Trois-Rivières' main downtown street, closed to cars for festivals such as FestiVoix." },

  // ── United States ──
  "irving-plaza-new-york": { at: [40.73491, -73.98827], address: "17 Irving Place", capacity: 1200, history: "A ballroom near Union Square, a rock venue since 1978. Renovated and reopened in August 2021.",
    aka: [{ name: "Fillmore New York at Irving Plaza", notes: "2007 to 2010" }] },
  "the-beacham-orlando": { at: [28.54299, -81.37938], address: "46 North Orange Avenue", capacity: 1250, history: "Opened December 9, 1921 as a vaudeville and movie theatre, then a run of clubs from 1976. The Beacham again since 2011.",
    aka: [{ name: "Great Southern Music Hall", notes: "1976 to 1981" }, { name: "Aahz", notes: "1988 to 1992" }, { name: "Zuma Beach Club", notes: "1994 to 2000" }, { name: "Tabu", notes: "2001 to 2010" }] },
};
