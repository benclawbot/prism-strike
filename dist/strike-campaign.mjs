// Strike dossiers. Times are seconds from launch (not from the preceding encounter).
// Side is a lane offset for spears/anchors and an entry direction for other formations.
export const DIFFICULTIES=Object.freeze(Object.fromEntries([
 ['easy','Easy','Six hull plates, slower rounds and longer breaks between volleys.',6,.80,.78,.82,.75],
 ['normal','Normal','The original four-hull arcade tuning.',4,1,1,1,1],
 ['hard','Hard','Three hull plates; enemies fire faster and take more hits.',3,1.12,1.12,1.12,1.35],
 ['expert','Expert','Two hull plates and a faster firing line. Highest score multiplier.',2,1.20,1.23,1.23,1.75]
].map(([id,label,description,hull,enemyHp,shotSpeed,attackRate,scoreScale])=>[id,Object.freeze({id,label,description,hull,enemyHp,shotSpeed,attackRate,scoreScale})])));

const sectors=[
 // id, operation, briefing, terrain, sky/sea/accent/land, seed, contact, boss, style, armour.
 ['Breakwater','Break the coastal screen and intercept the Heliophage.','archipelago','aadbe7 24768b f9c875 617e52',0x51e9c,53.2,'Heliophage','standard',1],
 ['White Sound','Hold the open channel between two ice shelves. The first ambush comes from port.','arctic','bedeea 426e89 bcffff b8d4d5',0x1ce02,49,'Icebreaker','fan',.88],
 ['Saffron Narrows','Clear one bank at a time before the two convoys meet in the narrows.','desert','e9ba88 447779 ffd36d a47652',0xd0573,55,'Sandglass','sniper',.94],
 ['Midnight Exchange','Follow the signal through the city. Opposite rooftops trade fire in pairs.','night-city','363862 193856 ff80bf 464664',0xc174,52,'Switchboard','pincer',.95],
 ['Cinder Crown','Short, hot bursts guard the caldera; use the quiet after each burst to reposition.','volcanic','a47667 513f4c ff8d52 6d4b50',0xf1ae5,56,'Kilnheart','spiral',1],
 ['Rainwall','Read each break in the storm. The next squadron is already coming from the other side.','monsoon','708493 31525c a6f2ff 475c58',0x57046,56,'Storm Relay','storm',1.02],
 ['Glass Lagoon','A false opening splits the reef screen. Pick a flank instead of chasing every target.','atoll','9be6db 1b999e fff398 76ab76',0xa7017,54,'Lionfish','mines',1.04],
 ['The Blue Fault','Long sightlines favor the outposts. Cross the fault while their escorts are turning.','glacier','99b9e4 304f86 a5d8ff 7892b1',0xb1e08,59,'Serac','sniper',1.06],
 ['Drydock Nine','Dismantle the dock defenses in sequence before the yard boss launches.','shipyard','bca99c 3c585d ffa75c 696e69',0xd0c09,61,'Keelbreaker','fan',1.08],
 ['Polar Choir','Watch the paired entries: the second voice arrives half a phrase after the first.','aurora','498080 244755 9cffbf 586e77',0xa0a10,58,'Overtone','spiral',1.10],
 ['Totality','Three short engagements reprise the fleet’s tactics. Save a pulse for the last contact.','eclipse','524663 32324c ffaa7f 555368',0xec111,65,'Umbra Prime','storm',1.14]
];
// Compact notation: time / flight / lane. Every group below is deliberately sequenced,
// rather than sampling a pool. Larger rests are opportunities to collect dropped items.
const S='spear',H='hook',A='anchor',B='braid',G='siege',D='divepack',T='sightline',M='minefield',F='bastion',C='slidingGate',R='relayConvoy',J='switchback',V='carousel';
const beats=[
 [[0,S,0],[4.4,H,-1],[8.8,H,1],[13.1,A,-.34],[16.9,B,1],[21.4,S,.39],[25.2,G,1],[29.1,H,-1],[31.8,B,-1],[35.8,A,.47],[38.5,S,-.37],[41.7,G,-1],[45.7,B,1],[48.3,H,1]],
 [[0,D,-1],[5.6,S,.3],[9.8,C,1],[14,A,-.45],[18.4,H,1],[22.2,J,-1],[25.6,C,1],[31.4,G,-1],[36.3,S,-.35],[39.4,H,-1],[43,B,1]],
 [[0,S,-.44],[3.1,T,1],[8,A,-.48],[12.9,J,1],[16.3,S,.4],[19.8,T,-1],[24.1,A,.48],[27.5,C,-1],[32.6,G,1],[36.7,T,1],[41,B,-1],[45.4,R,-1],[48.1,D,1]],
 [[0,J,-1],[2.5,D,1],[7.4,H,1],[10.1,J,-1],[15.4,T,-1],[19,B,1],[23.1,T,1],[26.6,V,-1],[31.2,A,.35],[34.2,D,-1],[39.6,F,1],[44.5,R,-1],[46.3,S,.45]],
 [[0,C,1],[2.6,S,-.39],[7.3,M,-1],[13.5,D,-1],[16.3,J,1],[20.4,M,1],[26.8,G,1],[30,V,1],[33.3,C,-1],[39.2,F,-1],[43.8,B,1],[49,M,-1]],
 [[0,S,0],[5,T,-1],[8.6,J,1],[13,V,1],[16.1,S,-.4],[20.8,T,1],[24.2,R,-1],[28.6,J,-1],[32,F,1],[37.3,B,-1],[40.4,T,-1],[45.1,G,-1],[49.3,D,1]],
 [[0,M,1],[6,C,-1],[9.4,A,.49],[14.2,B,-1],[18.3,M,-1],[23.5,R,1],[26.1,V,-1],[31.8,T,1],[35.4,M,1],[40.5,F,-1],[45,B,1],[48.1,C,1]],
 [[0,T,1],[5,A,-.52],[9.1,T,-1],[13.7,V,1],[18.4,F,1],[23.5,R,-.4],[27.4,T,1],[30.8,C,-1],[35.4,G,-1],[40.6,T,-1],[44.1,J,1],[47.2,B,-1],[52.2,F,-1]],
 [[0,F,-1],[5.2,R,1],[9,G,1],[14.5,C,-1],[17,F,1],[22.2,T,-1],[26.2,M,1],[31.5,R,.34],[34.6,G,-1],[39.2,J,1],[42.5,A,-.54],[47.2,F,-1],[51.3,B,1],[55.1,T,1]],
 [[0,J,-1],[1.8,V,1],[7.1,T,-1],[9.3,D,1],[15,B,1],[18,A,-.38],[23,J,-1],[25.3,T,1],[31,F,1],[33.9,V,-1],[39,M,-1],[42.3,R,1],[47.9,G,1],[51.2,S,-.43]],
 [[0,S,0],[3,C,-1],[6.2,J,1],[10,T,-1],[15.8,M,1],[20.7,R,-.39],[23.6,B,1],[27.7,F,-1],[33.3,V,1],[36,T,1],[40.2,J,-1],[43.4,G,1],[48.4,M,-1],[53.6,B,-1],[56.9,F,1],[60,C,-1]]
];
export const MISSIONS=Object.freeze(sectors.map(([title,description,themeId,palette,seed,bossTime,bossTitle,bossStyle,bossHpScale],i)=>{
 const [sky,sea,accent,land]=palette.split(' ').map(x=>'#'+x);
 return Object.freeze({id:i+1,title,description,themeId,theme:Object.freeze({id:themeId,sky,sea,accent,land}),seed,bossTime,bossTitle,bossStyle,bossHpScale,formations:Object.freeze(beats[i].map(x=>Object.freeze(x)))});
}));
