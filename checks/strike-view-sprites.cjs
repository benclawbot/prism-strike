// Original vector aircraft masters; renders transparent combat atlas sprites.
// Usage: node checks/strike-view-sprites.cjs
const sharp=require('sharp'),path=require('path');
const defs=`<defs>
<linearGradient id="metal" x1="0" y1=".08" x2="1" y2=".95" gradientUnits="objectBoundingBox"><stop stop-color="#fff9de"/><stop offset=".23" stop-color="#e3e7dc"/><stop offset=".46" stop-color="#94a8b0"/><stop offset=".63" stop-color="#c5d2cd"/><stop offset="1" stop-color="#51647d"/></linearGradient>
<linearGradient id="dark" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#83939e"/><stop offset=".3" stop-color="#42566c"/><stop offset="1" stop-color="#142235"/></linearGradient>
<linearGradient id="wine" x2=".9" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f4a381"/><stop offset=".27" stop-color="#aa4e5a"/><stop offset=".65" stop-color="#6b3c53"/><stop offset="1" stop-color="#262c40"/></linearGradient>
<linearGradient id="amber" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#ffe697"/><stop offset=".34" stop-color="#ffc16e"/><stop offset=".65" stop-color="#da7845"/><stop offset="1" stop-color="#8d493e"/></linearGradient>
<linearGradient id="canopy" x1="0" x2="1" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#f9fff1"/><stop offset=".18" stop-color="#8de2de"/><stop offset=".48" stop-color="#30819d"/><stop offset=".73" stop-color="#1b3b5b"/><stop offset="1" stop-color="#18324b"/></linearGradient>
<linearGradient id="core" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fffad7"/><stop offset=".28" stop-color="#c2fdff"/><stop offset=".62" stop-color="#64e5f9"/><stop offset="1" stop-color="#0f8ec0" stop-opacity="0"/></linearGradient>
<pattern id="inset" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="8" height="8" fill="#233447"/><path d="M0 0v8" stroke="#a2adb1" stroke-width="2"/></pattern></defs>`;
const P=(d,fill,stroke='#28364b',sw=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
const L=(d,s,w)=>P(d,"none",s,w);
const R=(x,y,w,h,fill,stroke='none',sw=1,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const C=(x,y,r,fill,stroke='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const G=(sx,body)=>`<g transform="scale(${sx} 1)">${body}</g>`;
const mirrored=body=>G(1,body)+G(-1,body);
const set=(w,h,svg,orientation=0)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="-256 -256 512 512">${defs}<g transform="rotate(${orientation})">${svg}</g></svg>`;
const fuselage=(mat='url(#metal)',glass='url(#canopy)')=>
P('M0 -206 Q8 -198 19 -143 L29 -58 21 46 32 107 19 139 -19 139 -32 107 -21 46 -29 -58 -19 -143 Q-8 -198 0 -206Z',mat,'#1d2c42',3)+
P('M0 -197 L8 -157 10 -100 0 -104Z','#fff2d7aa','none')+
P('M0 -129 Q19 -111 20 -64 L10 -31 0 -24 -10 -31 -20 -64 Q-19 -111 0 -129Z','#202f47','#d1d6c9',3)+
P('M0 -119 Q16 -100 14 -68 L8 -48 0 -40 -9 -48 -14 -68 Q-14 -101 0 -119Z',glass,'#304960',1)+
L('M-11 -87 Q-7 -111 0 -117 M-10 -57 L-3 -48','#d1fff5',2)+L('M-14 -67 Q0 -79 14 -67','#354b65',2)+
P('M-13 -16 L0 -24 13 -16 11 58 0 79 -11 58Z',mat,'#48556d',2)+
P('M0 -17 L5 -10 2 53 0 62Z','#e9e7d8','none')+
P('M-15 79L0 66 15 79 11 121 -11 121Z','#39495e','#c2c4bc',2)+
L('M-8 86h16m-15 6h14m-13 6h12m-11 6h10m-9 6h8','#9aabb3',2);
let wing=P('M18 -105 L53 -60 76 -34 198 55 209 76 201 92 136 76 108 72 83 100 53 109 20 91Z','url(#metal)','#263449',3)+
P('M31 -75L62 -39 184 58 132 44 82 27Z','#e2e6d9','#8695a3',1.3)+
P('M61 -35L91 -7 149 37 118 31Z','#e59c64','none')+
P('M52 -19L86 7 175 68 135 56 80 29Z','#60869a','none')+
P('M83 40L134 62 196 78 198 86 137 72 98 62Z','#536478','#a5b3b4',1)+
P('M40 26L62 39 76 70 60 89 37 74Z','url(#dark)','#263549',2)+
P('M77 69L117 56 128 62 91 89 65 103Z','url(#metal)','#4b6475',2)+
L('M49 -36L66 14 107 37 M118 46L147 59 168 61 M163 50L165 64','#637b89',1.2)+
L('M133 62l7 9m4-7 7 9m4-7 7 9','#ecb061',2.3)+
P('M84 -8L128 25 136 34 95 9Z','#54d1d8','none')+
P('M39 36L50 42 66 113 61 141 43 139 36 119Z','url(#dark)','#27394c',3)+
P('M44 62L51 63 59 116 50 107Z','#afc0bd','#25374b',1)+
R(42,126,22,15,'url(#inset)','#243d54',2,3)+R(44,140,18,4,'#b6ffed','none',0,1)+
P('M57 72L84 96 122 138 121 146 73 129 55 120Z','url(#metal)','#37495d',2)+
P('M64 90L90 111 111 134 96 127Z','#739eac','none')+
C(121,47,5,'#d3dcce','#485d71',1)+L('M119 47l2-2 2 2-2 2z','#e4a563',1.1);
const player=set(440,440,mirrored(wing)+fuselage()+mirrored(L('M25 -84l2 48','#e8a15a',2)));
const scoutWing=P('M14 -88 L49 -47 121 -82 151 -82 117 -23 106 8 147 47 159 87 121 74 63 35 34 80 9 70Z','url(#wine)','#20283d',4)+
P('M33 -49L119 -73 86 -38 52 -16Z','url(#metal)','#4c4756',2)+P('M118 -72l18 -5 -19 30 -16 9Z','#f48660','none')+
P('M51 -10L78 -23 66 10 115 56 71 38 40 13Z','#d4b4a6','#554456',2)+P('M115 50L134 68 131 57 124 48Z','#ffd198','none')+
L('M77 -47l17-6m-22 13 16-6','#d98d77',2)+R(31,57,15,17,'url(#inset)','#293348',2,2);
const scout=set(320,320,mirrored(scoutWing)+P('M0 -109L25 -79 35 -18 23 62 0 91 -23 62 -35 -18 -25 -79Z','url(#dark)','#222d40',4)+P('M0 -98 L13 -71 10 -31 0 -15 -11 -32 -13 -71Z','url(#amber)','#402f3e',3)+P('M0 0L16 9 10 59 0 74 -10 59 -16 9Z','url(#wine)','#333346',2)+C(0,22,6,'#ffce8f','#61363c',2),180);
const interceptorWing=P('M11 -104L41 -71 64 -40 166 -56 187 -38 126 8 90 36 131 101 111 105 57 71 21 114 5 91Z','url(#dark)','#18283c',4)+
P('M44 -53L67 -25 151 -43 93 -3 59 4Z','url(#amber)','#594d51',2)+
P('M64 -13L105 -23 79 1 59 10Z','#f3cb9e','none')+
P('M69 14L110 0 82 30 65 50 46 57Z','url(#wine)','#353044',2)+
P('M45 59L98 90 107 98 64 83 43 75Z','#baafb0','#4a4054',2)+
P('M32 -7L44 -18 54 51 46 99 30 112 27 50Z','url(#metal)','#405563',2)+
R(30,99,18,9,'url(#inset)','#364457',2)+L('M97 -13l8-6m-3 9 8-6','#f3b98c',2);
const interceptor=set(350,350,mirrored(interceptorWing)+fuselage('url(#wine)','url(#amber)'),180);
const heavyWing=P('M17 -118L86 -97 143 -84 173 -49 178 66 153 115 97 132 65 103 20 96Z','url(#dark)','#192a3b',5)+
P('M27 -77L87 -87 149 -58 156 -27 81 -43 43 -27Z','url(#metal)','#29384c',2)+
P('M47 -17L80 -36 144 -18 141 55 94 87 50 59Z','url(#wine)','#263146',3)+
P('M85 -22L126 -11 132 26 89 12Z','#aa7d79','#4a4354',2)+
P('M144 -32L160 -14 156 70 130 96 117 89 138 51Z','url(#amber)','#484252',3)+
C(89,31,22,'#27364a','#b1a49e',4)+C(89,31,15,'#824e52','#242f40',3)+R(83,-14,12,47,'url(#dark)','#2d384a',2,3)+R(85,-22,8,14,'#ffd295','#563845',2)+
R(38,76,30,34,'url(#inset)','#273344',3,4)+R(40,110,26,6,'#f1a070','none')+
L('M107 66l16-7m-17 13 16-7m-18 13 15-7','#d5aa90',2);
const heavy=set(400,400,mirrored(heavyWing)+fuselage('url(#metal)','url(#amber)'),180);
let carrierSide=P('M3 -115L38 -140 61 -111 91 -93 139 -103 168 -92 197 -45 222 -28 233 74 223 104 175 121 142 108 103 132 67 118 43 147 18 119 1 123Z','url(#dark)','#1c2335',3)+
P('M28 -98L48 -117 61 -88 105 -68 159 -75 175 -50 129 -24 55 -38Z','url(#metal)','#2d384a',2)+
P('M46 -85L61 -85 110 -57 153 -64 157 -54 113 -46 67 -64Z','url(#amber)','#5a4750',1)+
P('M51 -21L102 -7 151 -29 158 -4 139 31 89 46 53 26Z','url(#wine)','#242e41',2)+
P('M58 -10L94 0 130 -14 128 1 91 15 60 7Z','#c29b8d','#534651',1.5)+
P('M74 47L126 32 136 41 127 82 100 118 76 109 60 75Z','url(#metal)','#2b3749',3)+
P('M80 56L119 44 121 56 115 71 83 80Z','url(#inset)','#334457',2)+
P('M166 -86L183 -63 207 65 201 97 167 114 145 92 148 40Z','url(#metal)','#253748',3)+
P('M161 -29L176 -40 193 50 182 72 160 74 152 58Z','url(#wine)','#29384a',2)+
P('M173 -21L183 29 178 44 170 46 166 8Z','url(#amber)','#4e424b',2)+
P('M192 -17L209 -17 223 57 214 89 204 92 207 54Z','#667586','#344352',2)+
R(145,84,42,20,'url(#inset)','#314050',3,4)+R(149,103,34,5,'#e77851','none')+
C(79,-40,22,'#263546','#7b7e83',4)+C(79,-40,15,'#344458','#b2a195',2)+R(73,-94,13,56,'url(#dark)','#233043',2,3)+R(75,-102,9,12,'#ea9761','#573e44',1.4)+
C(119,17,13,'#2b364a','#ab9a86',2)+R(116,-16,7,37,'url(#dark)','#263348',1,2)+
P('M48 79L63 94 52 124 44 132 34 117Z','url(#amber)','#3a3946',2)+
L('M170 59l13-4m-15 9 14-4m-16 9 13-4','#f2d8ad',2)+
L('M94 -80l8 3m-2-4 8 3m-2-4 8 3','#e5ab74',2);
const carrier=set(680,680,mirrored(carrierSide)+
P('M0 -165L21 -143 37 -105 47 -71 38 -23 44 38 31 90 0 134 -31 90 -44 38 -38 -23 -47 -71 -37 -105 -21 -143Z','url(#dark)','#253145',3)+
P('M0 -153L15 -132 22 -96 0 -79 -22 -96 -15 -132Z','url(#metal)','#536173',2)+
P('M0 -130L10 -112 0 -100 -10 -112Z','#fbbb77','#4c505b',2)+
P('M0 -80L29 -63 31 3 0 24 -31 3 -29 -63Z','url(#wine)','#28364b',3)+
C(0,-30,26,'#253347','#b6a990',3)+C(0,-30,17,'url(#amber)','#6c4b4f',4)+C(0,-30,6,'#fff2af')+
P('M0 16L28 35 16 84 0 108 -16 84 -28 35Z','url(#metal)','#334052',3)+
P('M0 27L13 39 9 65 0 78 -9 65 -13 39Z','url(#canopy)','#354656',2),180);
(async()=>{const out=path.resolve(__dirname,'../dist');for(const [k,v] of Object.entries({player,scout,wing:interceptor,heavy,boss:carrier}))await sharp(Buffer.from(v)).trim({background:'#00000000',threshold:1}).png().toFile(path.join(out,'strike-'+k+'.png'));})().catch(e=>{console.error(e);process.exitCode=1});
