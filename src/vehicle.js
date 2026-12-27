'use strict'
// Box body, cab and chassis share the same physical origin at the cab face.
// The doors sit inside the corner extrusions and carry separate lock gear.
function loadBody(b,brakes){
  const box=b.box.bind(b)
  const trim=0xb5b9bb,seal=0x28292a,alloy=0x979ca0,bright=0xdfded8
  b.use('paint').loft([[2.47,1.226,1.26,4.013,.056],[2.55,1.27,1.25,4.028,.042],
                      [9.176,1.27,1.25,4.028,.042]],0xe2e1d9)
  b.decal([-1.235,4.031,2.53],[-1.235,4.031,9.18],[1.235,4.031,9.18],[1.235,4.031,2.53],
          [1026,899,1460,2044])
  b.use('metal')
  for(const z of [2.56,9.177]){
    box(0,4.037,z,2.52,.061,.104,trim)
    box(0,4.064,z,2.47,.012,.069,bright)
  }
  for(const k of [-1,1]){
    const x=k*1.274,l=k<0?9.15:2.56,r=k<0?2.56:9.15
    // Viewed from -X the camera right points +Z, from +X it points -Z.
    b.decal([x,3.973,r],[x,1.321,r],[x,1.321,l],[x,3.973,l],[7,6,2040,861])
    box(k*1.259,4.009,5.856,.085,.116,6.76,trim)
    box(k*1.256,4.074,5.856,.054,.014,6.77,bright)
    box(k*1.286,3.95,5.856,.03,.019,6.62,seal)
    box(k*1.278,1.291,5.856,.065,.106,6.71,alloy)
    box(k*1.25,1.221,5.856,.095,.026,6.7,seal)
    for(const z of [2.52,9.18]){
      box(k*1.264,2.648,z,.079,2.796,.113,trim)
      box(k*1.303,2.636,z,.014,2.728,.025,alloy)
    }
    for(let j=0;j<11;j++){
      const z=2.71+j*.632
      box(k*1.309,1.286,z,.012,.029,.029,seal)
    }
    for(const z of [2.69,4.94,6.46,8.94]){
      b.use('plastic').box(k*1.318,1.242,z,.033,.082,.203,seal)
      b.box(k*1.335,1.242,z,.021,.048,.158,0xe5810a)
    }
    b.use('metal')
  }
  b.use('plastic')
  box(0,2.66,9.19,2.492,2.72,.042,seal)
  b.use('metal')
  box(0,3.995,9.211,2.574,.123,.098,trim)
  box(0,1.29,9.219,2.588,.152,.117,alloy)
  box(0,1.355,9.263,2.504,.034,.061,seal)
  box(0,1.248,9.273,2.46,.026,.019,bright)
  box(0,2.66,9.218,.031,2.604,.017,0x5a5c5b)
  for(const k of [-1,1]){
    const a=k<0?3:516,d=k<0?507:1021
    b.plaque(k*.606,2.654,9.221,1.171,2.544,[a,902,d,2040])
    box(k*1.239,2.64,9.227,.089,2.667,.092,trim)
    box(k*1.262,2.64,9.278,.026,2.615,.014,bright)
    box(k*1.198,2.657,9.251,.014,2.545,.021,seal)
    box(k*.021,2.651,9.235,.011,2.563,.019,bright)
    // Swaged strap hinges with knuckle barrels and coach bolts.
    for(const y of [1.539,2.27,3.07,3.774]){
      box(k*1.151,y,9.255,.227,.089,.047,alloy)
      box(k*1.113,y,9.284,.155,.052,.017,trim)
      b.disc(k*1.218,y,9.301,.034,.155,trim,1,8)
      box(k*1.218,y,9.302,.074,.016,.072,seal)
      for(const x of [1.063,1.139])b.disc(k*x,y,9.302,.014,.013,seal,2,6)
    }
    const pole=.914*k
    b.disc(pole,2.661,9.278,.0235,2.572,bright,1,10)
    for(const y of [1.336,1.534,2.301,3.105,3.774,3.949]){
      box(pole,y,9.257,.094,.071,.065,alloy)
      b.disc(pole,y,9.282,.032,.06,trim,1,8)
    }
    box(pole,1.842,9.282,.098,.131,.079,alloy)
    box(k*.731,1.868,9.265,.156,.163,.05,seal)
    box(k*.731,1.872,9.293,.124,.135,.018,trim)
    b.bar([pole,1.842,9.329],[k*.792,1.895,9.341],.023,bright)
    box(k*.674,1.895,9.342,.258,.043,.036,bright)
    box(k*.733,1.89,9.362,.045,.128,.038,alloy)
    box(k*.729,1.928,9.376,.026,.021,.022,seal)
    b.use('plastic')
    box(k*1.12,3.995,9.263,.208,.079,.03,seal)
    box(k*1.12,3.996,9.281,.173,.052,.014,0xc82815)
    box(k*1.083,1.127,9.158,.35,.208,.201,0x282725)
    box(k*.731,.788,9.09,.076,.766,.12,seal)
    box(k*.914,.853,9.183,.669,.275,.216,0x1e2125)
    b.use('metal')
    const lens=(offset,n,w)=>{
      const s=1482+n*188
      b.plaque(k*offset,.865,9.297,w,.166,[s,1828,s+175,2017])
    }
    lens(.741,2,.16);lens(.935,0,.222);lens(1.137,1,.156)
    brakes.box(k*.935,.874,9.309,.186,.128,.018,0xff3820)
    brakes.box(k*1.12,3.994,9.292,.14,.042,.015,0xef180b)
    box(k*.893,.463,9.237,.553,.06,.036,0x25292a)
    box(k*.893,.47,9.262,.44,.04,.03,0xdd2619)
  }
  b.use('plastic').box(0,1.02,9.156,1.24,.326,.126,seal)
  box(0,.918,9.24,.721,.182,.064,0x111517)
  b.plaque(0,.923,9.276,.651,.147,[1486,930,2035,1048])
  b.use('metal').bevel(0,.459,9.168,2.501,.169,.146,.027,alloy)
  box(0,1.205,9.251,2.27,.027,.17,trim)
  for(let j=-8;j<=8;j++)box(j*.13,1.22,9.292,.072,.009,.042,seal)
  b.use('plastic').bevel(0,3.932,9.295,.18,.108,.139,.038,0x252625)
  b.disc(0,3.92,9.361,.024,.018,0x0f1315,2)
}

// Dished rear rims leave room for a second tyre. Clone the two hub
// geometries on the other side so the six wheels can steer independently.
function lorryWheel(front){
  const b=new Batch('tyre')
  const rubber=0x272727,aluminium=0xbfc0bc
  const tyre=[[-.186,.323],[-.198,.369],[-.21,.457],[-.194,.508],[-.162,.544],
    [-.133,.554],[.133,.554],[.162,.544],[.194,.508],[.21,.457],[.211,.401],[.186,.33]]
  b.turning(tyre,rubber)
  b.turning([[.206,.465],[.211,.47],[.204,.475]],0x363631)
  b.turning([[.207,.38],[.211,.388],[.211,.392]],0x353534)
  if(!front)b.turning([[-.568,.319],[-.591,.502],[-.539,.551],[-.303,.551],[-.247,.504],[-.231,.31]],0x1e2020,24)
  b.use('metal')
  b.turning([[-.177,.28],[-.183,.337],[.181,.341],[.205,.348],[.209,.335],
    [.201,.322],[.171,.314],[.15,.301]],aluminium)
  b.turning([[.15,.302],[front?.188:.083,.242],[front?.213:.084,.219],[front?.217:.081,.076]],front?0x999c98:0x727672)
  const face=front?.219:.091
  b.turning([[face,.103],[face+.024,.119],[face+.09,.104],[face+.094,.091]],0x848889,24)
  b.disc(face+.091,0,0,.09,.018,front?aluminium:0x4a5052,0,20)
  b.disc(face+.102,0,0,.053,.009,0x494c4e,0,12)
  for(let i=0;i<10;i++){
    const a=Math.PI*i/5,y=Math.cos(a)*.164,z=Math.sin(a)*.164
    b.disc(face,y,z,.033,.013,0x32373b,0,8)
    b.disc(face+.018,y,z,.023,.038,0xc8c6b9,0,6)
    const t=a+Math.PI/10
    // Punched openings in the wheel dish.
    const at=r=>[front?.183:.118,Math.cos(t)*r,Math.sin(t)*r]
    b.disc(...at(.267),.041,.009,0x171c1f,0,10)
    if(!front)b.disc(face+.108,y*.49,z*.49,.009,.022,0xa2a09c,0,6)
  }
  return b.build()
}

function chassis(b){
  const box=b.box.bind(b)
  const charcoal=0x24292d,black=0x15191b,alloy=0xabaead
  b.root.userData.hubs=[]
  b.use('metal')
  for(const z of [1.39,6.87,8.19]){
    b.disc(0,.55,z,.121,2.11,charcoal,0)
    b.disc(0,.55,z,.263,.47,0x292c2d,0)
  }
  box(0,1.183,5.782,2.469,.127,6.59,0x41464a)
  for(let i=0;i<13;i++)box(0,1.085,2.7+i*.516,2.276,.077,.052,0x464c50)
  const wheels=[lorryWheel(true),lorryWheel(false)]
  for(const k of [-1,1]){
    b.use('metal')
    box(k*.461,.837,4.687,.142,.348,8.819,charcoal)
    box(k*.444,1.031,4.72,.191,.061,8.63,0x373b3e)
    box(k*.726,.803,1.404,.226,.417,1.966,black)
    for(const z of [1.39,6.87,8.19]){
      const front=z<2
      const hub=wheels[+!front].clone()
      hub.scale.x=k
      hub.position.set(k*1.043,.55,z)
      b.root.userData.hubs.push(hub)
      b.root.add(hub)
      b.use('plastic')
      const centre=k*(front?1.046:.897)
      const span=front?.492:.783
      const pos=(x,r,t)=>[x,.55+r*Math.cos(t),z+r*Math.sin(t)]
      for(let j=-11;j<11;j++){
        const lo=j*Math.PI/22,hi=(j+1)*Math.PI/22
        const inner=centre-k*span/2,outer=centre+k*span/2
        const panel=(a,c,r,t,ink)=>b.quad(pos(a,r,lo),pos(c,t,lo),pos(c,t,hi),pos(a,r,hi),ink)
        panel(inner,outer,.622,.622,charcoal)
        panel(outer,outer,.622,.573,black)
        panel(outer,outer+k*.013,.621,.612,0x454b50)
        if(front){
          b.use('paint')
          panel(outer-.023*k,outer-.023*k,.648,.617,cabRed)
          b.use('plastic')
        }
      }
      if(front||z>8){
        box(centre,.345,z+.618,span-.012,.469,.033,0x1d2023)
        box(centre,.344,z+.638,span-.015,.04,.022,0x373b3e)
        for(let i=-2;i<=2;i++)box(centre+i*span*.185,.229,z+.638,.011,.211,.014,0x343637)
      }
    }
    // Tank with radiused ends, steel retaining straps and filler cap.
    b.use('metal')
    const cx=k*.843
    b.rings(cx,.721,3.421,[[-.914,0],[-.913,.282],[-.863,.343],[-.833,.356],
      [.833,.356],[.863,.343],[.913,.282],[.914,0]],0x9da09e,24,2)
    for(const z of [2.736,4.108]){
      b.rings(cx,.721,z,[[-.067,.353],[-.06,.373],[.06,.373],[.067,.353]],charcoal,24,2)
      b.rings(cx,.721,z,[[-.039,.374],[.039,.374]],0xa2a29b,24,2)
      box(k*.729,.431,z,.432,.069,.105,charcoal)
    }
    b.disc(cx+k*.179,1.026,3.82,.078,.084,black)
    b.disc(cx+k*.179,1.071,3.82,.071,.02,alloy)
    b.use('plastic').bevel(k*.889,.719,5.209,.625,.663,1.453,.091,charcoal)
    for(const z of [4.854,5.511]){
      box(k*1.204,.712,z,.022,.602,.618,0x323538)
      box(k*1.221,.866,z,.019,.098,.191,black)
      box(k*1.233,.879,z,.018,.037,.133,alloy)
    }
    for(const z of [2.792,4.314,5.812])box(k*1.231,.768,z,.05,.723,.065,charcoal)
    b.use('metal')
    for(const y of [.454,.738]){
      box(k*1.271,y,4.302,.061,.103,3.514,alloy)
      box(k*1.302,y+.037,4.302,.009,.012,3.493,0xe2e1dc)
      for(const z of [2.792,4.314,5.812])b.disc(k*1.303,y,z,.016,.015,charcoal,0,6)
    }
    for(const z of [2.54,6.064])box(k*1.272,.594,z,.064,.391,.063,0x3c4041)
  }
}

const cabRed=0xe84721

function cabPressings(b){
  const box=b.box.bind(b),ink=0x191d1f,light=0xa8aaab,trim=0x282d30
  // A separate sleeper fairing, visor, front cowl and bumper, joined along
  // their return folds. Leave the window band open between roof and scuttle.
  b.use('paint')
  b.pressing([[1.047,1.207,.031,2.316,.22],[1.077,1.232,-.002,2.349,.207],
    [1.131,1.247,-.019,2.365,.215],[1.823,1.242,-.032,2.36,.195],
    [1.923,1.23,-.036,2.352,.176],[1.944,1.207,-.012,2.338,.157]],cabRed)
  b.pressing([[3.04,1.176,.193,2.295,.147],[3.087,1.197,.183,2.338,.211],
    [3.268,1.198,.244,2.345,.238],[3.31,1.177,.286,2.341,.232]],cabRed)
  b.pressing([[3.314,1.152,.295,2.301,.246],[3.415,1.149,.385,2.322,.267],
    [3.594,1.154,.62,2.337,.274],[3.772,1.16,.971,2.339,.28],
    [3.917,1.171,1.443,2.34,.295],[3.963,1.152,1.827,2.319,.206],
    [3.97,1.12,1.987,2.284,.125]],cabRed)
  b.pressing([[1.723,1.228,1.744,2.356,.111],[2.417,1.219,1.794,2.348,.117],
    [3.119,1.193,1.811,2.344,.122]],cabRed)
  b.use('plastic')
  b.pressing([[3.013,1.151,.042,.377,.123],[3.07,1.216,-.044,.414,.102],
    [3.227,1.206,.011,.439,.14],[3.251,1.176,.042,.447,.161]],trim)
  b.pressing([[1.931,1.197,-.023,.308,.148],[1.977,1.189,-.038,.322,.167],
    [2.015,1.172,-.016,.314,.171]],ink)
  b.decal([.468,3.215,-.005],[.468,3.08,-.052],[-.468,3.08,-.052],[-.468,3.215,-.005],[1486,1233,2035,1340])
  // Working dash silhouette seen through the exterior glass.
  box(0,1.94,.384,2.278,.106,.672,trim)
  box(.581,2.022,.33,.727,.136,.26,ink)
  box(0,3.053,1.295,2.264,.121,1.817,0x585a56)
  box(0,2.51,1.764,2.278,1.148,.071,0x3e4245)
  for(const k of [-1,1]){
    box(k*.574,2.955,.409,1.06,.173,.067,0x272929,0,-.32)
    b.use('fabric').bevel(k*.59,2.138,1.573,.513,.842,.163,.109,0x3f4649)
    b.bevel(k*.59,2.586,1.606,.346,.24,.168,.064,0x343737)
    b.use('plastic')
    box(k*1.141,2.526,1.851,.098,1.102,.149,ink)
    box(k*1.193,2.491,1.752,.062,1.091,.109,ink,0,.036)
    b.bar([k*1.108,1.971,.049],[k*1.075,3.118,.332],.089,ink,9,.091)
    b.bar([k*1.182,1.95,.166],[k*1.153,3.155,.452],.066,ink,8,.057)
    b.use('paint')
    b.bar([k*1.178,1.929,.102],[k*1.145,3.156,.402],.069,cabRed,9,.064)
    b.use('plastic')
    box(k*1.205,1.967,.978,.049,.062,1.576,ink)
    box(k*1.198,3.013,1.061,.051,.075,1.436,ink)
    box(k*1.198,2.51,.797,.039,1.054,.039,trim,0,.057)
    b.use('windscreen')
    b.quad([k*1.197,1.964,.143],[k*1.192,3.038,.411],
      [k*1.183,3.038,1.819],[k*1.197,1.964,1.813],0x162626)
    // Door reveals and the latch sit proud of the stamped side panel.
    b.use('plastic')
    box(k*1.245,1.548,.244,.014,.794,.012,0x672719)
    box(k*1.239,2.103,1.869,.022,1.956,.014,0x6c2111)
    box(k*1.248,1.151,1.051,.011,.015,1.626,0x702410)
    box(k*1.227,2.49,1.874,.015,1.077,.014,0x49211c)
    box(k*1.233,2.431,2.142,.019,1.068,.099,ink)
    for(let j=0;j<4;j++)box(k*1.245,2.728-j*.093,2.148,.014,.027,.12,trim,0,.24)
    b.bar([k*1.252,1.801,1.445],[k*1.252,1.801,1.76],.051,ink,8)
    box(k*1.289,1.816,1.607,.053,.038,.274,trim)
    b.use('metal').disc(k*1.319,1.807,1.72,.014,.006,light,0,8)
    box(k*1.24,1.912,1.014,.027,.019,1.564,light)
    b.use('plastic')
    b.bar([k*1.138,2.827,.379],[k*1.542,2.897,.214],.036,trim)
    b.bar([k*1.542,2.897,.214],[k*1.544,1.993,.212],.028,trim)
    b.bar([k*1.544,1.993,.212],[k*1.211,1.916,.271],.026,trim)
    for(const [y,h] of [[2.562,.577],[2.137,.233]]){
      b.bevel(k*1.521,y,.16,.249,h,.174,.078,ink)
      b.bevel(k*1.521,y,.203,.264,h-.021,.135,.062,trim)
      b.use('glass').bevel(k*1.521,y,.273,.217,h-.065,.029,.043,0x343e44)
      b.use('plastic')
    }
    b.bevel(k*1.017,3.152,-.006,.189,.069,.054,.023,ink)
    b.use('lamp').bevel(k*1.017,3.153,-.042,.122,.032,.03,.013,0xffdb98)
    b.use('plastic')
    // Moulded treads in a recessed well ahead of the front mudguard.
    box(k*.919,.743,.42,.258,.629,.755,ink)
    box(k*1.092,.703,.733,.266,.716,.039,trim)
    for(let j=0;j<3;j++){
      const y=.353+j*.238
      box(k*1.106,y,.457,.331,.088,.482,trim)
      b.use('metal')
      box(k*1.129,y+.035,.456,.299,.041,.47,light)
      for(let i=0;i<8;i++)box(k*1.154,y+.058,.266+i*.054,.217,.013,.017,0x545356)
      b.use('plastic')
    }
  }
  const screen=(x,y)=>[x,y,-.032+.25*(y-2)+.076*x*x]
  const normal=x=>new T.Vector3(.152*x,.25,-1).normalize().toArray()
  b.use('windscreen')
  for(let i=-12;i<12;i++){
    const a=i*.092,c=(i+1)*.092
    b.patch(screen(a,1.984),screen(a,3.133),screen(c,3.133),screen(c,1.984),
      0x162524,normal(a),normal(a),normal(c),normal(c))
  }
  b.use('plastic')
  for(const x of [-.733,-.021,.691]){
    const at=(dx,dy,dz)=>{const p=screen(x+dx,2+dy);p[2]-=dz;return p}
    b.bar(at(-.177,-.04,.052),at(.09,.137,.042),.014,trim)
    b.bar(at(.09,.137,.042),at(.133,.131,.025),.018,ink)
    b.bar(at(-.275,.104,.011),at(.087,.132,.015),.013,ink)
    b.bar(at(.087,.132,.015),at(.354,.149,.013),.011,ink)
    b.disc(...at(-.177,-.028,.046),.032,.031,trim,2,10)
  }
  const rim=new T.Mesh(new T.TorusBufferGeometry(.223,.018,6,24),finish('leather',ink))
  rim.position.set(.58,1.89,.788);rim.rotation.x=-.82;b.root.add(rim)
}

function grille(b){
  const box=b.box.bind(b),satin=0x32383a,ink=0x14181a,chrome=0xd2d3cd
  const lamps=new Batch('lamp')
  b.use('paint').pressing([[.366,1.161,-.094,.296,.169],[.403,1.207,-.126,.31,.189],
    [.524,1.241,-.133,.324,.198],[.901,1.248,-.139,.319,.186],
    [.981,1.233,-.127,.296,.18],[1.022,1.187,-.095,.267,.148]],cabRed)
  b.use('plastic')
  b.pressing([[.278,1.161,-.093,.253,.135],[.307,1.209,-.152,.288,.174],
    [.392,1.228,-.147,.306,.17],[.41,1.207,-.113,.283,.17]],ink)
  box(0,1.035,.084,2.302,.106,.294,ink)
  b.bevel(0,.68,-.121,1.434,.528,.149,.11,satin)
  b.bevel(0,.691,-.182,1.318,.44,.076,.081,ink)
  for(const y of [.538,.606,.773,.844])box(0,y,-.225,1.24,.022,.033,satin)
  b.bevel(0,.69,-.24,.682,.178,.044,.023,ink)
  b.plaque(0,.696,-.269,.636,.143,[1486,1079,2035,1197],-1)
  b.bevel(0,1.453,-.034,1.804,.853,.091,.136,satin)
  b.bevel(0,1.433,-.07,1.704,.785,.089,.113,ink)
  b.plaque(0,1.45,-.117,1.568,.663,[1486,1395,2035,1645],-1)
  for(let j=-12;j<=12;j++)box(j*.062,1.458,-.122,.01,.671,.023,0x111416)
  for(let i=0;i<5;i++){
    const y=1.748-i*.143,w=1.608-i*.023
    b.use('plastic').bevel(0,y,-.136,w,.077,.06,.031,0x303539)
    b.use('metal')
    box(0,y+.021,-.167,w-.055,.017,.013,i===0?chrome:0x737979)
  }
  b.use('metal')
  box(0,1.514,-.183,.268,.268,.061,chrome,Math.PI/4)
  b.use('plastic').box(0,1.514,-.209,.207,.207,.041,ink,Math.PI/4)
  b.use('paint').box(0,1.514,-.233,.142,.142,.021,cabRed,Math.PI/4)
  for(const k of [-1,1]){
    b.use('plastic')
    b.bevel(k*.956,.736,-.126,.48,.354,.12,.07,ink)
    b.bevel(k*.956,.732,-.168,.445,.302,.07,.049,satin)
    b.plaque(k*.935,.734,-.208,.354,.182,[1859,1828,2033,2017],-1)
    b.plaque(k*1.134,.831,-.208,.098,.097,[1670,1828,1845,2017],-1)
    for(const [x,y,r] of [[.857,.742,.089],[1.033,.73,.068]]){
      b.use('metal').rings(k*x,y,-.223,[[-.03,r*.55],[-.028,r],[-.017,r],[.018,r*.78]],chrome,18,2)
      b.use('glass').disc(k*x,y,-.245,r*.62,.018,0x8d9a9e,2,16)
      lamps.disc(k*x,y,-.26,.63*r,.016,cream,2,14)
    }
    b.use('lamp')
    box(k*.954,.608,-.217,.374,.015,.018,0xffeecc)
    b.use('plastic').bevel(k*.942,.48,-.139,.325,.105,.073,.031,ink)
    b.plaque(k*.944,.481,-.178,.254,.063,[1859,1831,2033,2014],-1)
    b.use('paint').bevel(k*1.023,1.469,-.029,.18,.713,.082,.056,cabRed)
    b.use('plastic')
    for(let j=0;j<3;j++)box(k*1.052,1.212+j*.079,-.073,.112,.026,.037,satin,k*.193)
    box(k*1.249,1.316,.379,.023,.076,.194,ink)
    box(k*1.265,1.318,.379,.018,.047,.153,0xf78f08)
  }
  b.root.userData.lamps=lamps.build()
  b.root.add(b.root.userData.lamps)
}

function vehicle(){
  const b=new Batch('paint'),brakes=new Batch('red')
  loadBody(b,brakes)
  b.root.userData.brakes=brakes.build()
  b.root.add(b.root.userData.brakes)
  cabPressings(b)
  grille(b)
  chassis(b)
  signals(b,1.136,.86,-.234,9.312)
  return [b.build()]
}
function signals(b,x,y,front,back){
  b.root.userData.signals=[-1,1].map(side=>{
    const s=new Batch('amber')
    for(const z of [front,back])s.box(x*side,y,z,.142,.097,.031,0xff7608)
    const lamp=s.build()
    b.root.add(lamp)
    return lamp
  })
}
