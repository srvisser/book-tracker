import json,re
B='';L={}
def add(l,t,rows):
    for r in rows.strip().split('\n'):
        p=[x.strip() for x in r.split('|')]+['']*4
        k=re.sub(r'[^a-z0-9]+','-',(p[0]+' '+p[1].split()[-1]).lower()).strip('-')[:90]
        b=L.setdefault(k,dict(title=p[0],author=p[1],series=p[2],num=p[3],status='idea',lists=[]))
        if p[4]=='?': b['unsure']=True
        b['lists'].append({'list':l,'tier':t[0],'score':t[1]})
SC='r/scifi'; MK='mike'; LF='Leaf'; TB='Top Bins'
RR='Red Rising Saga'; BR='Pierce Brown'
add(SC,('S+',5),'Hyperion|Dan Simmons|Hyperion Cantos|1')
add(SC,('S',4.85),'''The Sparrow|Mary Doria Russell|The Sparrow|1
Contact|Carl Sagan
The Library at Mount Char|Scott Hawkins
The City & the City|China Miéville
Embassytown|China Miéville
Eon|Greg Bear|The Way|1''')
add(SC,('Almost S',4.8),f'''We Are Legion (We Are Bob)|Dennis E. Taylor|Bobiverse|1
The Three-Body Problem|Liu Cixin|Remembrance of Earth's Past|1
Leviathan Wakes|James S. A. Corey|The Expanse|1
Children of Time|Adrian Tchaikovsky|Children of Time|1
Piranesi|Susanna Clarke
Red Rising|{BR}|{RR}|1''')
add(SC,('S without sequels',4.8),'''Foundation|Isaac Asimov|Foundation|1
Dune|Frank Herbert|Dune|1''')
add(SC,('A+',4.7),'''Stranger in a Strange Land|Robert A. Heinlein
House of Suns|Alastair Reynolds
Sea of Rust|C. Robert Cargill|Sea of Rust|1
The Vanished Birds|Simon Jimenez
Darwin's Radio|Greg Bear|Darwin's Radio|1
Project Hail Mary|Andy Weir
Snow Crash|Neal Stephenson
All Systems Red|Martha Wells|The Murderbot Diaries|1
1984|George Orwell
Carrion Comfort|Dan Simmons''')
add(SC,('A',4.5),'''Childhood's End|Arthur C. Clarke
Revelation Space|Alastair Reynolds|Revelation Space|1
Rendezvous with Rama|Arthur C. Clarke|Rama|1
Red Mars|Kim Stanley Robinson|Mars Trilogy|1
Spin|Robert Charles Wilson|Spin|1
The Left Hand of Darkness|Ursula K. Le Guin|Hainish Cycle
A Fire Upon the Deep|Vernor Vinge|Zones of Thought|1
The Forge of God|Greg Bear|Forge of God|1
A Canticle for Leibowitz|Walter M. Miller Jr.
Consider Phlebas|Iain M. Banks|Culture|1
The Windup Girl|Paolo Bacigalupi''')
add(SC,('A-',4.25),'''The Forever War|Joe Haldeman|The Forever War|1
The Gone World|Tom Sweterlitsch
Sundiver|David Brin|Uplift Saga|1
The Lathe of Heaven|Ursula K. Le Guin
Station Eleven|Emily St. John Mandel
Seveneves|Neal Stephenson
Aurora|Kim Stanley Robinson
Pushing Ice|Alastair Reynolds
The Sirens of Titan|Kurt Vonnegut
A Memory Called Empire|Arkady Martine|Teixcalaan|1
Dawn|Octavia E. Butler|Xenogenesis|1
Animal Farm|George Orwell''')
add(SC,('B+',4.1),'''Ender's Game|Orson Scott Card|Ender's Saga|1
Not Alone|Craig A. Falconer|Not Alone|1
The Long Way to a Small, Angry Planet|Becky Chambers|Wayfarers|1
Wool|Hugh Howey|Silo|1
The 7½ Deaths of Evelyn Hardcastle|Stuart Turton
Ilium|Dan Simmons|Ilium|1
The Rise and Fall of D.O.D.O.|Neal Stephenson and Nicole Galland|D.O.D.O.|1
Klara and the Sun|Kazuo Ishiguro
The Martian|Andy Weir
The Shining Girls|Lauren Beukes
Dirk Gently's Holistic Detective Agency|Douglas Adams|Dirk Gently|1
Blindness|José Saramago''')
add(SC,('B',3.9),'''Dragon's Egg|Robert L. Forward|Cheela|1
Replay|Ken Grimwood
Firestarter|Stephen King
Ready Player One|Ernest Cline|Ready Player One|1
Recursion|Blake Crouch
Dark Matter|Blake Crouch
The Punch Escrow|Tal M. Klein
World Engines: Creator|Stephen Baxter|World Engines|2
Tau Zero|Poul Anderson
Infinite|Jeremy Robinson
The Hitchhiker's Guide to the Galaxy|Douglas Adams|The Hitchhiker's Guide to the Galaxy|1''')
add(SC,('B-',3.6),'''Brilliance|Marcus Sakey|Brilliance Saga|1
The Fold|Peter Clines|Threshold|2
Under the Dome|Stephen King
Armada|Ernest Cline''')
add(SC,('Not for them',0),'''Permutation City|Greg Egan
Neuromancer|William Gibson|Sprawl|1
Blindsight|Peter Watts|Firefall|1''')
D='Dungeon Crawler Carl'; M='Matt Dinniman'
add(LF,('S',5),f'''The Butcher's Masquerade|{M}|{D}|5
Light Bringer|{BR}|{RR}|6
Morning Star|{BR}|{RR}|3
Dark Matter|Blake Crouch
The Hobbit|J. R. R. Tolkien|Middle-earth
Columbus Day|Craig Alanson|Expeditionary Force|1
This Inevitable Ruin|{M}|{D}|7
Golden Son|{BR}|{RR}|2
Red Rising|{BR}|{RR}|1
Dark Age|{BR}|{RR}|5
Because I Killed Him|Edith Birde|The Nine Gentlemen
The Gate of the Feral Gods|{M}|{D}|4
The Dungeon Anarchist's Cookbook|{M}|{D}|3
The Eye of the Bedlam Bride|{M}|{D}|6
A Parade of Horribles|{M}|{D}|8
Carl's Doomsday Scenario|{M}|{D}|2
Dungeon Crawler Carl|{M}|{D}|1
The Sparrow|Mary Doria Russell|The Sparrow|1
Royal Assassin|Robin Hobb|Farseer Trilogy|2
Dune|Frank Herbert|Dune|1
The Infinite Extent|Dennis E. Taylor|Bobiverse|6
All These Worlds|Dennis E. Taylor|Bobiverse|3
For We Are Many|Dennis E. Taylor|Bobiverse|2''')
add(LF,('A',4),f'''Agnes Aubert's Mystical Cat Shelter|Heather Fawcett
Starter Villain|John Scalzi
Assassin's Apprentice|Robin Hobb|Farseer Trilogy|1
We'll Prescribe You a Cat|Syou Ishida|We'll Prescribe You a Cat|1
Not Till We Are Lost|Dennis E. Taylor|Bobiverse|5
Kings of the Wyld|Nicholas Eames|The Band|1
The Devils|Joe Abercrombie|The Devils|1
We Are Legion (We Are Bob)|Dennis E. Taylor|Bobiverse|1
The Sword of Kaigen|M. L. Wang
The Blacktongue Thief|Christopher Buehlman|Blacktongue|1
All Systems Red|Martha Wells|The Murderbot Diaries|1
Between Two Fires|Christopher Buehlman
Iron Gold|{BR}|{RR}|4
1984|George Orwell
Redshirts|John Scalzi
Heaven's River|Dennis E. Taylor|Bobiverse|4''')
add(LF,('B',3),'''Ender in Exile|Orson Scott Card|Ender's Saga
Dracula|Bram Stoker
Exhalation|Ted Chiang
If Cats Disappeared from the World|Genki Kawamura
Madhouse at the End of the Earth|Julian Sancton''')
add(LF,('C',2),'American Gods|Neil Gaiman')
add(LF,('D',1),'Exoplanet|Benjamin Percy')
add(MK,('S',5),f'''Project Hail Mary|Andy Weir
Dark Age|{BR}|{RR}|5
Dark Matter|Blake Crouch
Golden Son|{BR}|{RR}|2
A Knight of the Seven Kingdoms|George R. R. Martin|Tales of Dunk and Egg
The Martian|Andy Weir
Ready Player One|Ernest Cline|Ready Player One|1''')
add(MK,('A',4.4),f'''Light Bringer|{BR}|{RR}|6
Morning Star|{BR}|{RR}|3
Recursion|Blake Crouch
Iron Gold|{BR}|{RR}|4
Dune|Frank Herbert|Dune|1
Red Rising|{BR}|{RR}|1
Dune Messiah|Frank Herbert|Dune|2
Ready Player Two|Ernest Cline|Ready Player One|2
Shift|Hugh Howey|Silo|2
Children of Dune|Frank Herbert|Dune|3
Wool|Hugh Howey|Silo|1
Dust|Hugh Howey|Silo|3''')
add(MK,('B',3.6),f'''Dungeon Crawler Carl|{M}|{D}|1
Upgrade|Blake Crouch
The Iliad|Homer
God Emperor of Dune|Frank Herbert|Dune|4
The Odyssey|Homer
Extremely Loud and Incredibly Close|Jonathan Safran Foer
Player Piano|Kurt Vonnegut
The Road|Cormac McCarthy
Artemis|Andy Weir''')
add(MK,('C',2.7),'Memoirs and Misinformation|Jim Carrey and Dana Vachon')
MV='Richard Paul Evans|Michael Vey'; MW='Martha Wells|The Murderbot Diaries'; HG="Douglas Adams|The Hitchhiker's Guide to the Galaxy"
add(TB,('Top Bins',5),f'''Morning Star|{BR}|{RR}|3
Light Bringer|{BR}|{RR}|6
Recursion|Blake Crouch
The Return of the King|J. R. R. Tolkien|The Lord of the Rings|3''')
add(TB,('Outstanding',4.6),f'''Children of Dune|Frank Herbert|Dune|3
The Egg|Andy Weir
Shift|Hugh Howey|Silo|2
Fourth Wing|Rebecca Yarros|The Empyrean|1
The Hero of Ages|Brandon Sanderson|Mistborn|3
Red Rising|{BR}|{RR}|1
Stories of Your Life and Others|Ted Chiang
Mistborn: The Final Empire|Brandon Sanderson|Mistborn|1
The Alchemist|Paulo Coelho
The Lies of Locke Lamora|Scott Lynch|Gentleman Bastard|1''')
add(TB,('Great',4),f'''Golden Son|{BR}|{RR}|2
The Two Towers|J. R. R. Tolkien|The Lord of the Rings|2
Malice|John Gwynne|The Faithful and the Fallen|1
The Martian|Andy Weir
Dark Age|{BR}|{RR}|5
The Metamorphosis|Franz Kafka
Valor|John Gwynne|The Faithful and the Fallen|2
The Giver|Lois Lowry|The Giver Quartet|1
Foundation|Isaac Asimov|Foundation|1
The Fellowship of the Ring|J. R. R. Tolkien|The Lord of the Rings|1
Sunrise on the Reaping|Suzanne Collins|The Hunger Games
The Hitchhiker's Guide to the Galaxy|{HG}|1
Wool|Hugh Howey|Silo|1
Messenger|Lois Lowry|The Giver Quartet|3
The Prisoner of Cell 25|{MV}|1
The Final Spark|{MV}|7|?
Iron Flame|Rebecca Yarros|The Empyrean|2
Threshing Day|Rebecca Yarros|The Empyrean|3.5
Red City|Marie Lu
Network Effect|{MW}|5
Artificial Condition|{MW}|2
The Secret of Secrets|Dan Brown|Robert Langdon|6
A Psalm for the Wild-Built|Becky Chambers|Monk & Robot|1''')
add(TB,('Good',3.4),f'''The Road|Cormac McCarthy
Onyx Storm|Rebecca Yarros|The Empyrean|3
Gathering Blue|Lois Lowry|The Giver Quartet|2
Chain-Gang All-Stars|Nana Kwame Adjei-Brenyah
All Systems Red|{MW}|1
Machine Learning|Hugh Howey
Dark Matter|Blake Crouch
The Well of Ascension|Brandon Sanderson|Mistborn|2
A Short Stay in Hell|Steven L. Peck|||?
Royal Jelly|Roald Dahl
I Who Have Never Known Men|Jacqueline Harpman
Iron Gold|{BR}|{RR}|4
Platform Decay|{MW}|8
Son|Lois Lowry|The Giver Quartet|4
Circe|Madeline Miller
Rise of the Elgen|{MV}|2
Rogue Protocol|{MW}|3
The Restaurant at the End of the Universe|{HG}|2
Hunt for Jade Dragon|{MV}|4|?
A Prayer for the Crown-Shy|Becky Chambers|Monk & Robot|2
Elgen Guard General Handbook|{MV}
So Long, and Thanks for All the Fish|{HG}|4
Exit Strategy|{MW}|4
Fugitive Telemetry|{MW}|6
Compulsory|{MW}''')
add(TB,('Forgettable',2.6),f'''The Reluctant Assassin|Eoin Colfer|W.A.R.P.|1
The House in the Cerulean Sea|TJ Klune|Cerulean Chronicles|1
Verity Vox and the Curse of Foxfire|Don Martin
Storm of Lightning|{MV}|5
Life, the Universe and Everything|{HG}|3
Plugged|Eoin Colfer|Daniel McEvoy|1
Rapport|{MW}
And Another Thing...|Eoin Colfer|The Hitchhiker's Guide to the Galaxy|6''')
add(TB,('Meh',2),f'''The Last Question|Isaac Asimov
There Will Come Soft Rains|Ray Bradbury
System Collapse|{MW}|7
Mostly Harmless|{HG}|5
Dust|Hugh Howey|Silo|3''')
add(TB,('Not for them',1),f'''Home: Habitat, Range, Niche, Territory|{MW}
Piranesi|Susanna Clarke''')
add(TB,('Reread',0),'''Harry Potter and the Half-Blood Prince|J. K. Rowling|Harry Potter|6
Harry Potter and the Deathly Hallows|J. K. Rowling|Harry Potter|7
The Hobbit|J. R. R. Tolkien|Middle-earth
Harry Potter and the Order of the Phoenix|J. K. Rowling|Harry Potter|5''')
L['dungeon-crawler-carl-dinniman']['status']='reading'
# mike's list prints a score on each cover; a tier score of 0 means the tier says nothing about quality
MIKE={'Light Bringer':4.7,'Morning Star':4.7,'Recursion':4.6,'Iron Gold':4.6,'Dune':4.5,'Red Rising':4.5,'Dune Messiah':4.5,'Ready Player Two':4.4,'Shift':4.3,'Children of Dune':4.2,'Wool':4.2,'Dust':4.1,'Dungeon Crawler Carl':3.9,'Upgrade':3.8,'The Iliad':3.7,'God Emperor of Dune':3.5,'The Odyssey':3.5,'Extremely Loud and Incredibly Close':3.5,'Player Piano':3.5,'The Road':3.3,'Artemis':3.2}
for b in L.values():
    for l in b['lists']:
        if l['list']=='mike' and b['title'] in MIKE: l['score']=MIKE[b['title']]
covers=json.load(open('tools/covers.json'));works=json.load(open('tools/works.json'))
for k,b in L.items():
    if k in covers: b['cover']=covers[k]
    if k in works: b['ol']=works[k]
json.dump(L,open('docs/starter-books.json','w'),ensure_ascii=False,indent=1)
print(len(L),sum(len(b['lists']) for b in L.values()),[b['title'] for b in L.values() if b.get('unsure')], [k for k in L if not re.fullmatch('[a-z0-9-]+',k)])
from collections import Counter
print(Counter(x['list'] for b in L.values() for x in b['lists']))
print([t for t,c in Counter(b['title'] for b in L.values()).items() if c>1])
