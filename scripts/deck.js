import {readFileSync,writeFileSync} from 'node:fs'
const template = name => readFileSync(new URL(name+'.svg',import.meta.url),'utf8')
const frame=template('frame'), court=template('court'), cap=template('cap'), scene=template('court-art')
const fill=(source,data)=>source.replace(/{{(\w+)}}/g,(_,k)=>data[k]??'')
const gold='url(#gold)', ruby='url(#red)', black='#201c20'
const path=(d,color=gold,stroke='none',w=2)=>`<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${w}"/>`
const use=(id,x,y,s=1,a=0,color=gold)=>`<use xlink:href="#${id}" transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="${color}" stroke="none"/>`
const ring=(r,w=2,c=gold,f='none')=>`<circle r="${r}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
const radial=(n,art)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n})">${art}</g>`).join('')
const label=(rank,ink)=>`<text x="40" y="106" text-anchor="middle" font-family="Georgia,serif" font-size="${rank==='10'?61:88}" font-weight="bold" fill="${ink}">${rank}</text>`
const suits={
 S:['スペード',black,'M0-30C-6-18-27-10-27 4A14 14 0 0 0-2 13Q-3 24-12 29H12Q3 24 2 13A14 14 0 0 0 27 4C27-10 6-18 0-30Z','#bc2330','#1c1e28'],
 H:['ハート','#b31732','M0 29C-5 18-29 4-29-12C-29-31-8-32 0-17C8-32 29-31 29-12C29 4 5 18 0 29Z','#cf2546','#76203a'],
 D:['ダイヤ','#bf3022','M0-32L24 0 0 32-24 0Z','#e14927','#832318'],
 C:['クラブ','#191716','M-3 11C-19 30-42-3-14-9L-9-8A15 15 0 1 1 9-8L14-9C42-3 19 30 3 11Q3 22 13 29H-13Q-3 22-3 11Z','#41342c','#191512']
}
function pips(n){
 const rows=n<6?[180,720]:n<9?[180,450,720]:[171,357,543,729]
 const center={3:[450],5:[450],7:[315],8:[315,585],9:[450],10:[264,636]}
 const marks=rows.flatMap(y=>(n<4?[300]:[186,414]).map(x=>[x,y]))
 for(const y of center[n]||[])marks.push([300,y])
 if(marks.length!==n)throw Error(n)
 return marks.map(([x,y])=>use('ornament',x,y,2.03,y>450?180:0)).join('\n')
}
const crown=king=>path(king?'M208 145L176 58 235 91 245 58 288 85 333 58 338 86 392 57 354 118Z':'M217 144Q176 130 193 82Q228 118 244 67L282 97 312 62Q341 97 374 70L353 116Z',gold,black,3)+
 path('M213 131Q271 96 358 98L352 122Q277 119 224 156Z',ruby,black,3)+
 [235,263,292,321,346].map((x,i)=>path(`M${x} ${[137,125,117,111,110][i]}l5 -8 6 6-5 8Z`)).join('')+
 path('M267 96L281 68 302 88 288 113Z',ruby,black)
const group=(transform,art)=>`<g transform="${transform}">${art}</g>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const jewel=(x,y,r)=>group(`translate(${x} ${y})`,ring(r,2,'#73411d',gold)+ring(r*.81,1,'#fff3ac','#fff3d0')+use('pip',0,0,r/42))
const flourish=group('translate(300 450)',radial(2,use('sprig',-2,-354,'.28 .84',-84)+use('sprig',2,-354,'-.28 .84',84)+path('M0-378L10-361 0-353-10-361Z',ruby,gold)))
function ornament(s,rank){
 const large=rank==='A'
 const filigree={S:'M0 17Q-4 0-20 7Q-17 15-11 10M0 6Q-12-4-10-10',C:'M0 16Q0 4-17 1Q-24 12-15 11M0 3Q-12-10-5-21',H:'M0 18Q-3-12-18-9Q-26-23-12-21Q-3-18 0-4',D:'M0 20Q-3 0-15 0Q-3 0 0-20'}[s]
 const vine=path(filigree,'none',gold,large?.63:1.2)+use('sprig',0,4,'.18 .23',s==='H'?-40:-18)
 return '<g id="ornament"><use xlink:href="#pip" stroke="url(#gold)" stroke-width=".8"/>'+vine+group('scale(-1 1)',vine)+use('lily',0,9,.31)+(large?use('leaf',0,12,'.31 .32',26)+use('leaf',0,12,'-.31 .32',-26):'')+'</g>'
}
function ace(s){
 const bough=use('sprig',-190,85,'.74 1.56',-4)+use('sprig',-160,-192,'1.12 1.68',33)
 return group('translate(300 450)',radial(2,bough+group('scale(-1 1)',bough)+use('lily',0,-233,2.5))+
 use('ornament',0,0,s==='D'?6.4:5.52))
}
const diagonal=(rank,s)=>s==='S'||rank+s==='QH'
const waist=use('half',0,0)+use('half',600,900,1,180)+
 path('M99 450Q98 420 116 407Q162 455 224 439L241 462Q142 473 115 490Q100 478 99 450Z',ruby,gold,4)+
 path('M501 450Q502 480 484 493Q438 445 376 461L359 438Q458 427 485 410Q500 422 501 450Z',ruby,gold,4)+
 jewel(131,450,18)+jewel(469,450,18)+
 path('M155 450L210 423Q300 436 390 423L445 450 390 477Q300 464 210 477Z',ruby,gold,6)+
 repeat(7,i=>jewel(192+i*36,450,i===3?34:13))
const ruff=repeat(15,i=>group(`translate(${211+i*12} ${254+23*Math.sin(i*Math.PI/14)}) rotate(${(i-7)*5})`,path('M-9-12Q0-20 9-12L5 19Q0 27-6 19Z','#fff0cc','#a56932')+path('M0-10V16','none','#d4ae75')))
const plume=path('M255 112C171 1 83 107 118 220Q127 181 151 165L140 165Q177 156 188 122L172 128Q206 99 255 112Z','#fff6d9','#ab682c')+path('M239 104Q149 62 119 201M135 152L159 135M143 137L138 118M165 113L161 96M180 103L204 104','none','#bf8e4c')
const fur=path('M267 276Q170 289 105 397Q160 386 286 312L369 280 378 246Q307 282 267 276Z','#fff1d1',gold,5)+repeat(10,i=>path(`M${139+24*i} ${369-14*i+0.34*i*i}l-6 8 9-3Z`,black))
function robe(rank,s){
 const king=rank==='K',lady=rank==='Q'
 const sleeve=king?'M100 450Q88 297 246 258L301 308 224 450Z':lady?'M105 450Q81 309 217 260L252 298Q213 351 258 450Z':'M110 450Q53 372 165 297L231 267Q284 377 210 450Z'
 const front=path('M158 450Q145 298 243 264L339 256Q459 280 490 450Z',ruby,black,4)+
 repeat(5,i=>path(`M${241+i*28} 294L${254+i*24} 442`,'none',gold,6))+
 repeat(3,i=>jewel(303,321+42*i,17))+
 path(sleeve,s==='C'?'#211b19':ruby,gold,6)+
 use('sprig',154,433,king?'.78 .97':'1.05 1.36',king?9:19)+
 path('M360 449Q372 379 413 312L468 316Q518 417 463 450Z',ruby,gold,5)+
 use('sprig',420,440,'.78 1.02',9)
 const sash=path('M164 300Q240 306 365 438L403 429Q264 277 202 278Z','#fff0ce',gold,5)+repeat(5,i=>use('pip',211+i*36,298+17*i+3*i*i,.43,-40))
 return front+(king?fur:ruff)+(lady?repeat(9,i=>group(`translate(${244+14*i} ${289+21*Math.sin(i*Math.PI/8)})`,ring(6,1,'#a06629','#fffaec'))):king?jewel(284,306,31):sash)
}
function flower(rose){
 const petal=rose?'M0 12Q-57-33-20-47Q23-58 20-18Z':'M0 9Q-24-23 0-57Q25-32 0 9Z'
 return path('M449 325Q458 236 459 165M456 243Q416 232 409 197Q447 202 456 243M457 216Q484 175 505 187Q497 220 457 216','#46522b','#4a4423',5)+group('translate(459 156)',radial(rose?5:6,path(petal,rose?ruby:'#fffce5',rose?'#640e12':'#b06b23',2)+path('M0 0Q-11-16 0-38','none',gold))+
 (rose?group('rotate(33) scale(.57)',radial(5,path(petal,ruby,'#761115'))):'')+ring(9,2,'#b96920',gold))
}
function courtDefs(rank,s,i){
 const king=rank==='K', lady=rank==='Q',classic=diagonal(rank,s)
 const tint=['#f2c86a','#c67c36','#ad5528','#965024'][i]
 const hair=`<linearGradient id="hair"><stop stop-color="#61301b"/><stop offset=".36" stop-color="${tint}"/><stop offset=".5" stop-color="#ffe2a1"/><stop offset=".8" stop-color="${tint}"/><stop offset="1" stop-color="#673517"/></linearGradient>`
 const braid=repeat(9,j=>group(`translate(${215+j*9} ${193-5*j-j*j*.46}) rotate(38)`,'<ellipse rx="11" ry="19" fill="url(#hair)" stroke="#754223" stroke-width="2"/>'+ring(4,1,'#ac772f','#fff9ef')))
 const portrait=king?template('king'):lady?fill(template('queen'),{braid:classic?'':braid}):
  fill(template('jack'),{nose:[382,375,386,379][i]+' 186',brow:'319 154Q339 '+[135,141,129,133][i]})
 const neck=path(king?'M220 177L201 288H365L338 196Z':lady?'M262 170Q280 255 239 272L345 282Q305 249 314 196Z':'M256 194L240 290H343L326 201Z','url(#skin)',black,3)
 const hand=path({
  J:'M397 323Q411 304 414 274Q419 243 436 241L468 243Q484 244 478 260Q491 264 483 277Q492 284 482 294Q487 307 471 309L453 310 437 344Z',
  Q:'M398 321Q420 303 420 277L431 239Q436 226 444 232L477 245Q482 254 472 256L452 251 477 263Q483 271 471 274Q483 286 469 290Q472 303 450 305L431 339Z',
  K:'M385 317L404 281 411 245 435 230 476 236Q493 240 486 255Q502 264 491 277Q500 290 488 298Q489 318 456 318L438 346Z'
 }[rank],'url(#skin)',black,3.5)+path({
  J:'M478 260Q468 256 450 258M483 277Q470 272 451 274M482 294Q467 289 451 291',
  Q:'M450 251L438 262M471 274L446 266M469 290L446 282M432 245L437 269',
  K:'M486 255L447 252M491 277L449 273M488 298L448 293M418 249L435 262 429 280'
 }[rank],'none',black,lady?2:3)+(king?jewel(466,284,12):'')
 const hat=king||lady?group('translate(290 120) scale('+[1,.94,1.08,.9][i]+' 1) translate(-290 -120)',crown(king))+repeat(3,j=>jewel(234+49*j,105-11*j,11)):classic?cap:cap+group(`rotate(${[0,0,-9,8][i]} 249 112)`,plume)+jewel(241,121,23)
 const staff=lady&&!classic?flower(s==='D'):path('M451 177H467V359H451Z',gold,black)+
 (rank+s==='JS'?path('M459 78Q451 125 422 160Q448 158 453 195H465Q471 160 496 160Q468 123 459 78Z',gold,black)+path('M459 110L440 151Q454 154 459 170Z',black):
 use('lily',459,127,1.43)+jewel(459,151,king?50:43)+path('M438 192H480L470 211H448Z',gold,black))
 const cuff=path('M400 297Q417 324 456 331L435 368 380 346Z',ruby,gold,6)+use('lily',418,349,.83,27)
 const trim=use('lily',257,373,.57,-16)+use('lily',262,414,.58)+use('lily',361,347,.55,26)
 const mantle=king&&!classic?group('translate(186 361) rotate(22)',use('lily',0,38,1.04)+use('lily',-37,53,.74)+use('lily',33,44,.77)):''
 const shoulders=king?path('M96 402Q104 271 248 249L307 306Q172 304 96 402Z','#261e22',gold,5)+fur:''
 const body=classic?fill(template('doublet'),{trim})+shoulders:robe(rank,s)+mantle
 const pearls=lady?repeat(11,j=>group(`translate(${260+7*j} ${274+13*Math.sin(j*Math.PI/10)})`,ring(5,1,'#af792a','#fffcef'))):''
 return hair+fill(court,{portrait,neck,hand,hat,staff,cuff,
  background:classic?use('pip',141,169,1.42):use('sprig',113,315,'.59 1.25',10),
  body:group(`translate(300 450) scale(1 ${lady?.88:king?1.06:1}) translate(-300 -450)`,body)+pearls,
  pose:`rotate(${(lady?-3:king?2:0)+[0,2,-1,1][i]} 295 209)`,
  arm:classic?'translate(0 0)':`rotate(${[0,5,-6,-2][i]} 435 301)`})
}
const files=[]
function save(name,svg){
 writeFileSync('public/cards/'+name+'.svg',svg)
 files.push(name)
}
for(const [i,[s,[suit,ink,shape,accent,cloth]]] of Object.entries(suits).entries()){
 for(const rank of ['A','2','3','4','5','6','7','8','9','10','J','Q','K']){
  const royal='JQK'.includes(rank)
  save(rank+s,fill(frame,{title:suit+'の'+rank,shape,ink,index:label(rank,ink)+use('pip',40,151,.91),
   defs:royal?courtDefs(rank,s,i):ornament(s,rank),art:royal?(diagonal(rank,s)?scene:waist):flourish+(rank==='A'?ace(s):pips(Number(rank)))})
   .replaceAll('#bc2330',accent).replaceAll('#1c1e28',cloth)
   .replaceAll('#510f20',s==='C'?'#100e0e':'#510f20').replaceAll('#690e20',s==='C'?'#181314':'#690e20'))
 }
}

for(const color of ['red','black']){
 const ink=color==='red'?'#ad1534':black
 const index=[...'JOKER'].map((ch,i)=>`<text x="40" y="${60+34*i}" text-anchor="middle" font-family="Georgia,serif" font-size="37" font-weight="bold" fill="${ink}">${ch}</text>`).join('')
 save('joker-'+color,fill(frame,{title:'ジョーカー '+color,index,ink,shape:'M0-31L7-9 30-9 11 5 19 28 0 14-19 28-11 5-30-9-7-9Z',art:template('jester')}).replace('M40 189L46 201 40 213 34 201Z','').replaceAll('#bc2330',color==='red'?'#e82630':'#4d4657').replaceAll('#510f20',ink).replaceAll('#690e20',ink))
}
const border=(x,r,w)=>`<rect x="${x}" y="${x}" width="${600-2*x}" height="${900-2*x}" rx="${r}" stroke="url(#gold)" stroke-width="${w}" fill="none"/>`
const back=frame.split(' <g id="corner">')[0].replace('{{title}}','裏面').replace(/ <path id="pip".*\n/,'')+
 `<pattern id="tile" width="60" height="60" patternUnits="userSpaceOnUse">
 <path d="M30 0L60 30 30 60 0 30Z" stroke="#a38148" fill="none"/>
 <path d="M30 13L34 26 47 30 34 34 30 47 26 34 13 30 26 26Z" fill="#997440"/>
 </pattern></defs>
 <rect width="600" height="900" rx="39" fill="#fff0d5"/>
 <rect x="18" y="18" width="564" height="864" rx="27" fill="#131f35"/>
 <rect x="40" y="40" width="520" height="820" rx="12" fill="url(#tile)"/>`+
 border(19,26,4)+border(30,20,2)+border(40,12,5)+
 '<g transform="translate(300 450)">'+radial(2,
 path('M-210-330Q-55-279 0-391Q55-279 210-330Q63-258 0-136Q-63-258-210-330Z','#17243c',gold,4)+
 use('sprig',-10,-205,'1.25 1.85',-48)+use('sprig',10,-205,'-1.25 1.85',48)+use('lily',0,-248,2.5))+
 ring(211,7,gold,'#101c30')+ring(200)+radial(24,use('lily',0,-147,1.27))+
 ring(137,5)+ring(127)+radial(12,path('M0-119Q35-72 0-20Q-35-72 0-119Z','#822632',gold,3)+path('M0-105L7-70 0-40-7-70Z'))+
 ring(43,5,gold,'#17243c')+radial(4,path('M0-36L9 0H-9Z'))+ring(11,3,gold,'#932539')+'</g></svg>'
save('back',back)
writeFileSync('public/cards/index.html',`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>トランプ一覧</title>
<style>body{background:#102e29;color:#f7e3b8;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(42%,190px),1fr));gap:1.6vw}img{display:block;width:100%;filter:drop-shadow(0 5px 5px #0004)}h1{font:normal 24px Georgia,serif;letter-spacing:.15em}</style>
<h1>トランプ一覧</h1><main>${files.map(f=>`<a href="${f}.svg"><img alt="${f}" src="${f}.svg"></a>`).join('\n')}</main></html>`)
