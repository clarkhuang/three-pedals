# Real-world detail for the seven roads (researched 23 December 2026)

> **Checked on 23 December 2026.** Road America's published 30 ft (9.1 m) was not adopted: kerb traces left in our aerial photo at turns 3 and 5 are about 11 to 12 m apart, closer to the game's 12.2 m. VIR's green and yellow kerbs rest on one driving guide; the kerb traces in our photo are too faint to confirm it. Everything else is as the sources give it, not checked again.

Marks: **[1]** single source. **[S]** read only as a search-result summary, page not opened. **[?]** uncertain or sources disagree. "Not found" means not found in this pass, not that it does not exist. "Game" values are computed from `assets/geo/*.json` or read from `js/`.

Not found for any road unless listed below: marshal post positions, distance board positions, exact kerb profile shapes, a full runoff survey per corner. Check these against onboard video or aerial photos.

## Source keys
| Key | URL |
|---|---|
| W-RING | https://en.wikipedia.org/wiki/N%C3%BCrburgring |
| DW | https://dewiki.de/Lexikon/Nordschleife |
| P-KAR | https://newsroom.porsche.com/de/2020/motorsport/porsche-nuerburgring-nordschleife-caracciola-karussell-22454.html |
| AMS | https://www.auto-motor-und-sport.de/formel-1/asphaltsanierung-nuerburgring-2026/ |
| NR25 | https://nuerburgring.de/news/bauarbeiten-am-nuerburgring-haben-begonnen?locale=en |
| P-LAP | https://newsroom.porsche.com/en_US/2025/products/porsche-911gt3-nordschleife-nuerburgring-39265.html |
| LS-TI | https://weathertechraceway.com/pages/track-information |
| W-LS | https://en.wikipedia.org/wiki/Laguna_Seca |
| LS-RUN | https://www.thedrive.com/news/photos-showing-newly-paved-run-offs-at-laguna-seca-cause-uproar |
| LS-PAVE | https://racer.com/2023/06/14/laguna-seca-completes-repaving-project/ |
| W-SEB | https://en.wikipedia.org/wiki/Sebring_International_Raceway |
| SEB-KD | https://www.kevindonahue.com/2025/05/turns-13-sebring-international-raceway/ |
| SEB-TC | https://autos.yahoo.com/track-clinic-everything-know-master-152100390.html |
| W-VIR | https://en.wikipedia.org/wiki/Virginia_International_Raceway |
| VIR-PCA | https://nnjr-pca.com/wp-content/uploads/2019/10/VIR-Turn-by-Turn-2019.pdf |
| VIR-PAVE | https://racer.com/2014/08/15/vir-repaving-offers-a-faster-level-playing-field/ |
| RA-TN | https://www.roadamerica.com/sites/main/files/file-attachments/road_america_track_notes_2025.pdf |
| RA-VT | https://roadamerica.com/homepage-redirect-not-included-search/virtual-track-tour-guide |
| RA-FS | https://RoadAmerica.com/sites/main/files/file-attachments/trackopportunities8_5x11_2018.pdf |
| CA-CHMP | https://dot.ca.gov/-/media/dot-media/programs/environmental-analysis/documents/env/chmp-aesthetics-guidelines-a11y.pdf |
| CA-45 | https://dot.ca.gov/caltrans-near-me/district-5/d5-news/d5-news-4-13-2026-2 |
| W-DG | https://en.wikipedia.org/wiki/Deals_Gap,_North_Carolina |
| RT | https://roadtrippers.com/magazine/tail-of-the-dragon-stops/ |

## Game data at a glance
| id | length m | width m | height range m | steepest 100 m grades % | note |
|---|---|---|---|---|---|
| ring | 20,749 | 9.0 | 286.8 | +16.5 / about -12.6 | 16.9 m height step at lap seam is spread over last 1.2 km (`js/track.js` l.11) |
| laguna | 3,601 | 12.2 | 54.9 | +12.3 / -14.4 | 18.1 m drop in 137 m at the Corkscrew |
| sebring | 5,866 | 13.4 | 2.5 | +0.6 / -0.8 | |
| vir | 5,262 | 12.2 | 38.0 | +7.7 / -8.8 | |
| roadamerica | 6,438 | 12.2 | 53.4 | +10.9 / -6.0 | |
| bigsur | 12,788 | 7.0 | 155.9 | +10.6 / -6.8 | |
| drag | 10,004 | 6.6 | 181.2 | +11.6 / -6.8 | |

---
## Nürburgring Nordschleife

### Facts
| Item | Fact | Source |
|---|---|---|
| Length | 20.832 km (also 20.830) | W-RING |
| Corners | 154 (W-RING) vs 73 (a Porsche-guide search summary) [?], counting methods differ | W-RING, https://www.porsche.com/stories/experience/how-to-drive-the-nuerburgring-nordschleife/ |
| Height range | about 290 m (DW) / "more than 300 m" (W-RING) | DW, W-RING |
| High/low | high: T13 grandstand area and Hohe Acht; low: Breidscheid exit (km 7.9) | DW |
| Grades | up to 18% up (Karussell to Hohe Acht), up to 11% down (Fuchsröhre). W-RING: over 16% to Hohe Acht | DW, W-RING |
| Width | not found for the Nordschleife (pre-1971 full circuit 8-9 m) | W-RING |
| Caracciola-Karussell | km 12.04; inner concrete slab part banked **a good 30°**; outer part flatter, asphalt | DW |
| Karussell detail | slabs poured 1932, uneven joints, narrow tarmac strip inside the slabs, about 95 km/h in 2nd (GT3 R), about 2 g; blind entry, about 180-210° | P-KAR, W-RING |
| Kleines Karussell | about km 16.9; inner concrete slabs, tighter radius, much less banking, about 90° | DW, W-RING |
| Resurfaced winter 2024/25 | Pflanzgarten 1.15 km from Eiskurve; 180 m at Kesselchen before Steilstrecke | NR25 |
| Planned winter 2026/27 | Galgenkopf and Döttinger Höhe about 1.6 km; Hatzenbach about 100 m | AMS |
| Döttinger Höhe | straight of about 2.1 km | W-RING |
| Kerbs | first fitted 1970/71 with verges and guard rails. Colours not found | DW |
| Fencing | heavy FIA mesh fence at Brünnchen | DW [1][S] |

### Section order with km (from T13)
| km | name | km | name |
|---|---|---|---|
| 0.00 | T13 | 9.28 | Bergwerk |
| 0.70 | Hatzenbach | 10.44 | Kesselchen |
| 1.95 | Quiddelbacher Höhe | 11.18 | Klostertal |
| 2.99 | Schwedenkreuz | 12.04 | Caracciola-Karussell |
| 3.35 | Aremberg | 13.39 | Hohe Acht |
| 4.45 | Fuchsröhre | 14.02 | Eschbach |
| 5.75 | Metzgesfeld | 15.36 | Pflanzgarten |
| 6.35 | Kallenhard | 16.89 | Galgenkopf |
| 7.20 | Wehrseifen | 17.26 | Döttinger Höhe |
| 7.93 | Breidscheid | 19.46 | Antoniusbuche |
| | | 20.24 | Hohenrain |

Source: DW. The game's names sit at matching places after removing a start offset of about 2.09 km.

### Landmarks
| Thing | Where | Source |
|---|---|---|
| Road bridge at Antoniusbuche | on Döttinger Höhe | DW |
| Advertising gantry bridge (scaffold) | Döttinger Höhe, between Antoniusbuche and Galgenkopf | DW |
| Postbrücke (old post road over the track) | between Aremberg and Fuchsröhre | DW, W-RING |
| Bridge over the B257 road | Quiddelbacher Höhe (track crosses over) | W-RING |
| Road paint/graffiti | painted on the surface by fans; memorial messages at Bergwerk. Which stretches carry most: not found | https://oversteer48.com/nurburgring-graffiti/ [S] |
| Nürburg castle | the loop runs round it. Which corners see it: not found | W-RING |
| Brünnchen | the most popular spectator spot | search summary [1][S] |

### Laps, weather
| Item | Fact | Source |
|---|---|---|
| GT3 992.2 manual, Weissach | 6:56.294 (20.832 km), 12 °C air, 27 °C track | P-LAP |
| Carrera S 992.2 | 7:33.52 (sport auto) | https://www.youtube.com/watch?v=U_X4eBa3HnM [S] |
| Carrera T 992.2 | none found | |
| Climate | cold drier winters, warm wetter summers; June about 93 mm, May about 84 mm | https://www.weerplaza.nl/wereldweer/europa/duitsland/nurburg/14774/klimaat/neerslag/ [S] |

### Game vs real
- Karussell: `js/track.js` bowl slope 0.34 m/m is about 19°; real inner slabs are about 30° (0.58). Mini-Karussell 0.20 is about 11°; real figure not found.
- No concrete slab surface in either bowl (`js/road.js` only draws slabs for Sebring).
- No Antoniusbuche bridge, gantry bridge or Postbrücke (`docs/status.md`: "There are no bridges").
- Road paint is random along the lap (`paintTex` in `js/road.js`), not concentrated at known spots.
- A "Nürburgring Nordschleife" entry and a doubled "Antoniusbuche" in `ring.json` names each get a corner sign.

---
## WeatherTech Raceway Laguna Seca

| Item | Fact | Source |
|---|---|---|
| Length / turns | 2.238 mi (3.602 km), 11 | W-LS |
| Height range | 180 ft (55 m) | W-LS |
| Corkscrew (8, 8A) | 59 ft (18 m) over 450 ft; 12% at the T8 apex, 18% at the T8A apex (steepest). W-LS says "up to 16%" [?] | LS-TI, W-LS |
| T8 to T9 | falls 109 ft (33 m) | LS-TI [1] |
| Order / names | 1; 2 Andretti Hairpin; 3; 4; 5; 6; (Rahal Straight); 7; 8-8A Corkscrew (to be renamed Zanardi Corkscrew, 2026); 9 Rainey; 10; 11 | W-LS |
| Width | disagreeing third-party figures: 11.5 m; 9.1-23.8 m; 6-9 m [?] | search summary [S] |
| Surface | repaved, finished June 2023 (first since 2007) | LS-PAVE |
| Start/finish | new steel Mission Foods pedestrian bridge (2023) and a new flag stand | LS-PAVE, https://racer.com/2023/08/31/weathertech-raceway-laguna-seca-hit-refresh/ [S] |
| Runoff | gravel traps outside 1, 2, 5, 6, 8, 9, 10 [S][1]; at 5 and 9 about 8 ft of new paved strip now lies between kerb and gravel | https://weathertechraceway.com/pages/track-information, LS-RUN |
| Kerb colour | a red kerb mid-corner is mentioned; full scheme not confirmed | search summary [1][S] |
| Weather | marine-layer fog on some mornings, usually clearing late morning (regional, not track-specific) | search summary [S] |
| Laps | no 992.2 lap found | |

Game vs real: length, drop and grade match well. No gravel-strip-after-paved-runoff detail at 5/9 is modelled explicitly (check the ground masks). The start/finish footbridge is a generic concrete deck.

---
## Sebring International Raceway

| Item | Fact | Source |
|---|---|---|
| Length / turns | 3.74 mi (6.019-6.021 km), 17 | W-SEB, https://www.imsa.com/events/2026-sebring-international-raceway/ |
| Surface split | 3.04 mi asphalt, 0.7 mi concrete; WW2 airfield slabs with wide seams and rough joints | W-SEB |
| Elevation | essentially flat, little camber | W-SEB |
| T1 | fast, blind left; very bumpy wide concrete; wall close to the apex | https://news.racecontrol.gg/?p=865 [S] |
| T7 | Hairpin, very slow | SEB-TC [S] |
| T13 | Tower Turn, right angle; three different pavements meet in a "T" shape on the line | SEB-TC [S][1] |
| T14 / T15 / T16 | Bishop Bend / Gendebien Bend (brake) / Le Mans (wide 90° right; kerb end is the brake cue) | SEB-KD |
| Ulmann Straight | 3,082 ft, after T16 | SEB-KD [1] |
| T17 (Sunset Bend) | long, very wide, fast, bumpy right; three cars wide | W-SEB |
| Other names | Fangio, Gurney Bend, Cunningham Corner, Collier Curve also in use | https://au.motorsport.com/alms/news/racing-legends-help-shape-sebring-raceway-s-character/1022487/ [S] |
| Pit straight terraces | named Gurney and Fangio | https://goodwood.com/grr/race/historic/sebrings-iconic-turn-seventeen [S][?] |
| Kerb colours | not found | |
| Resurfacing | nothing recent found; some asphalt work around T6-T7 in 2016 | https://rennlist.com/forums/racing-and-drivers-education-forum/962092-sebring-repaving.html [1][S] |
| Weather (March) | high about 26 °C, low 15 °C, about 57 mm rain | https://www.weatherapi.com/history/march/q/sebring-2558159 [1][S] |
| Laps | no 992.2 lap found | |

Game vs real:
- Length 2.5% short (known, in `docs/status.md`).
- Spelled "Ullman Straight" in `tools/assets/roads/circuit.py` / `sebring.json`. Wikipedia also writes "Ullman", SEB-KD and motorsport.com write "Ulmann" (founder Alec Ulmann). [?]
- Concrete is inferred from photo brightness; check it falls at T1, T17 and the old runway parts, about 1.1 km in all.

---
## VIRginia International Raceway (Full Course)

| Item | Fact | Source |
|---|---|---|
| Length / turns | 3.27 mi (5.263 km); 17 (W-VIR) vs 18 (SCCA) [?] | W-VIR, https://scca.com/articles/2014899-vir-an-american-classic |
| Height | about 130 ft (40 m) | W-VIR |
| Straights | front about 3,000 ft, back about 4,000 ft | W-VIR |
| Surface | full repave and widening (about 6 ft in places), 2013-14 | VIR-PAVE, https://www.roadracingworld.com/news/vir-planning-to-pave-north-paddock-repave-and-widen-sections-of-327-mile-course/ |
| Kerbs | **green and yellow** painted kerbs, plus some plain concrete kerbs; green-painted paved runoff outside the T3 kerb | VIR-PCA |

### Corner notes (all VIR-PCA unless noted)
| Turns | Name | Detail |
|---|---|---|
| 1 | Horse Shoe | end of front straight; braking zone downhill, slippery; flat corner, little camber; rises at the "2" brake marker then falls after apex; arrow sign at turn-in |
| 3 | NASCAR Bend | tech barn appears from behind trees on the left on approach; paved (green) runoff outside |
| 4a-6b | (4-6, "Snake" at 5b-6b) | heavily crowned road from 4a; 4b exit downhill; rough kerbs at 5b; moving tree shadows change grip |
| 7-9 | Climbing Esses | 7 left uphill, 8a over a crest, uphill compression |
| 10 | South Bend | fastest corner; off camber at exit; huge grass field outside; tyre wall |
| 11-12 | Oak Tree | 11 uphill, on camber; 12 slow, off camber, exit downhill; "black sealer" patch at T12 turn-in |
| 13-15 | Roller Coaster | 13 over a steep hill that brakes the car; compression in 15 |
| 16-17 | Hog Pen | 16b "falls off the edge of the world" into a compression; pit entry right at 17 exit |

| Landmark | Fact | Source |
|---|---|---|
| Oak Tree | original fell July 2013. Replacement "Son of Oak Tree" planned just outside the track near the spot; actual planting date not confirmed | https://racer.com/2013/08/23/vir-bids-goodbye-to-the-oak-tree/, https://racer.com/2014/08/23/virginia-international-raceway-to-replant-relative-of-the-iconic-oak-tree/ |
| Flag stand, flag stations | exist at start and T4/T12 area | VIR-PCA |
| Weather | only a late-August snapshot: about 28-30 °C high [1][S] | https://raceweather.net/?p=19635 |
| Laps | GT3 manual 2:44.1 on the **4.1 mi Grand Course**, not Full [S]. Carrera GTS 2:45.8 same course | https://www.aol.com/articles/porsche-911-gt3-makes-worthwhile-140000431.html (page 404 on fetch), https://www.aol.com/articles/lightning-lap-2026-hottest-cars-140000339.html |

Game vs real:
- Kerbs are white and **blue** (`js/looks.js`); real are green/yellow and plain concrete.
- No crown at 4a-5a or off-camber exits (game banking follows curvature only).
- Names "Snake", "Spiral", "Fish Hook" etc. exist (W-VIR); "Left Hook" placement not checked.

---
## Road America

| Item | Fact | Source |
|---|---|---|
| Length / turns | 4.048 mi, 14 | RA-TN |
| Width | **30 ft (9.1 m)** | RA-FS [1] |
| Height | 160 ft (49 m) down from start/finish to the straight between T11 and T12; fact sheet also says "over 50 feet" [?] | RA-TN, RA-FS |
| Profile | up 14 to 1; down 1-3 and into 5; up 5-6; down 6-7-8; flat to down through Carousel and Kink; flat to 12; up 12-13; flat to 14 | RA-TN |
| Elevations (ft) | T1 1050, T3 1010, T5 965, T6 1005, T7 1000, T8 950, T9 940, Kink and T12 900, T13 935, T14 950 | RA-VT (its T2 and T4 figures are typos) |
| Radii (ft) | T1 348, T3 235, T5 100, T6 112, T7 325, T8 125, T9-10 525, Kink 725, T12 170, T13 550, T14 200 | RA-VT, RA-TN |
| Names | Moraine Sweep (3-5), Hurry Downs (7-8), Carousel (9-10), Kink (11), Bend (chicane-like alternative to Kink), Kettle Bottoms (11-12), Canada Corner (12), Thunder Valley (12-13), Bill Mitchell Bend (13) | RA-TN, RA-VT |
| Surface | complete repave, November 2022; layout, camber, kerb positions unchanged; small dip remains before T6 | https://racer.com/2022/11/09/road-america-surface-refresh-more-than-just-a-pretty-face/, RA-TN |
| Kettle Bottoms | narrow, concrete walls or Armco both sides, little runoff; water runs across it in rain; unpainted concrete rumble strip about half way | RA-TN |
| Kink | no real runoff | RA-TN |
| Carousel | plenty of pea gravel runoff; a black asphalt patch at exit used as a marker | RA-TN |
| Other | T3: ditch behind exit rumble strips; T5 exit: tyre barriers and the cut-through; T12: braking zone bumpy, narrows, apex and exit banked and uphill; T13: wall close at exit, little dip near apex | RA-VT, RA-TN |
| Safety light boards | before 1 (left), 5 (right), 6 (right), 9, 11, 12, 14 (left); number board near T14 | RA-TN |
| Braking markers | numbered markers exist (e.g. "1" marker at T1 and Kink) | RA-TN |

| Landmark | Where | Source |
|---|---|---|
| Sargento bridge (advertising; "People" slogan used as aim point) | T4, Moraine Sweep | RA-TN, RA-VT |
| AChappa white sign | distant aim point before T5 | RA-TN [1] |
| Corvette bridge, flag post "six flags" | between T5 and T6, over the crest | RA-TN, RA-VT |
| Speedville bridge | after T8 / T9 | RA-TN, RA-VT |
| Continental Tire bridge | between Carousel and Kink | RA-TN [1] |
| Bridge at crest near T14-15 | | https://en.wikipedia.org/wiki/Road_America |
| Tree tunnel on approach to 12 (hillside trees partly removed 2022-23) | | RA-VT, https://imsa.com/news/2023/august/04/road-america-enhancements-go-far-beyond-track-repaving |
| Permanent video screens | T1, T3, T12, between 7 and 8 | same IMSA page [S] |
| Karting track inside the Carousel | | https://en.wikipedia.org/wiki/Road_America |

| Weather / laps | Fact | Source |
|---|---|---|
| Season | best mid-May to September; June usually wettest; fall colours | https://elkhartlake.com/?p=14281 [S], RA-TN |
| Laps | no 992.2 lap of these cars found; GT3 RS 2:13.8 already in `js/evidence.js` | |

Game vs real:
- Width 12.2 m vs published 9.1 m [1 source; check against the aerial photo].
- Length 1.2% short (known).
- Bridges are plain concrete decks with no sponsor faces.
- Height matches (53 m vs about 49 m).

---
## Highway 1, Big Sur (our segment: Garrapata to Point Sur)

| Item | Fact | Source |
|---|---|---|
| Speed limit | **45 mph** since April 2026 on 5.1 mi from south of Coast Road to north of Garrapata Creek Bridge (was 55) | CA-45 |
| Lanes | 10-12 ft, down to 9 ft on the steepest stretches; lane = yellow centre line to white fog line | CA-CHMP |
| Shoulders | 0-8 ft, variable | CA-CHMP |
| Recent widening | Hurricane Point to Rocky Creek: 12 ft lanes, 4 ft shoulders, metal beam guard rail | https://dot.ca.gov/-/media/dot-media/district-5/documents/hurricane-point-a11y.pdf [S] |
| Barriers | metal beam on wood or metal posts; **rock masonry parapet walls** on stone retaining walls (outboard side, often gaps bridged by metal beam); concrete open balustrade on historic bridges | CA-CHMP |
| Masonry | over 300 rock features along the historic district: parapets, culvert headwalls, 4 drinking fountains | CA-CHMP |
| Fences | ranch fencing especially at El Sur Ranch and parts of the Bixby and Garrapata coast | CA-CHMP |
| Pull-outs | informal paved or dirt pull-outs; signed slow-vehicle turnouts about 1 per mile; vista points | CA-CHMP |
| Bixby Creek Bridge | 1932; open-spandrel concrete arch; about 714 ft (218 m) long; height 260 vs 280 ft [?]; main span 320 ft vs 360 ft (109.7 m) [?]; width 24 ft [1, weak] | https://en.wikipedia.org/wiki/Bixby_Bridge, https://structurae.net/structures/bixby-creek-bridge |
| Status 2026 | through route reopened 14 January 2026 (Regent's Slide, far south of segment) | https://dot.ca.gov/caltrans-near-me/district-5/d5-news/d5-news-1-14-26 |
| Weather | marine layer; morning fog (regional) | search summary [S] |

Game vs real: no stone parapets (guard rail only where the drop exceeds 2.6 m), no 45 mph signs, no ranch fences or pull-outs seen in the code. Width 7.0 m (two 11.5 ft lanes) is within range. Game bridge span for Bixby: half-length 48.8 m (97.6 m span) matches 320 ft.

---
## US 129, Tail of the Dragon

| Item | Fact | Source |
|---|---|---|
| Length / curves | 11 mi, 318 curves; NC state line at Deals Gap (1,988 ft) to Tabcat Creek Bridge, Tennessee | W-DG, RT |
| Speed limit | 30 mph since 2005 | W-DG |
| Lines | double yellow centre | RT |
| Lane width | not found | |
| Surface | partial resurfacing May to mid-summer 2024; work zone near miles 7-7.5 | https://www.wbir.com/article/traffic/resurfacing-project-on-the-dragon-us-129-may-2024/51-79953a7d-af8b-406a-8379-36f0c64550dd [S] |
| Named curves | Copperhead Corner, Hog Pen Bend, Wheelie Hell, Shade Tree Corner, Mud Corner, Sunset Corner, Gravity Cavity, Beginner's End, Brake or Bust Bend (order and mileposts not found) | W-DG |
| Start | Deals Gap Motorcycle Resort with the Tree of Shame (tree hung with crash parts); store with metal dragon sculpture across the road | RT |
| Along the road | Calderwood Overlook (about mile 9 per one source [?]); Parsons Branch Road junction; Bas Shaw's grave (mile 6.5 [1]); paved photographer pull-offs; gravel pull-offs; small roadside waterfall; earth berms; Cheoah Dam about 2 mi south of Deals Gap (off segment) | RT, https://www.webbikeworld.com/best-motorcycle-roads/tail-of-the-dragon/ [S] |
| Setting | no development along the 11 miles | W-DG |
| Trucks | over 30 ft banned (signs) [S] | https://tailofthedragon.com/?p=127 |
| Guard rails | little reliable information found | |

Game vs real: `drag.json` has no names at all, so no named corners or signs for them; no Deals Gap buildings/tree/dragon, overlook, pull-offs, photographers or mile markers; only one "US 129 / 318 curves" sign. Game length is 10.0 km; `tools/assets/roads/build.py` crops metres 3000-13000 of the merged US 129 ways and clamps grades to -11.5/+16.5%. **Inferred, not verified:** the road's high point in `drag.json` (596 m at s about 1.47 km) matches Deals Gap (606 m), and the run heads north, so the game has about 1.5 km south of the gap and about 8.5 km (5.3 mi) of the 11 mi Dragon.
