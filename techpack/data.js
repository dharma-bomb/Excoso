/* Tech Pack Studio — product catalog, defaults and flat sketches */
const SZ = ['XS','S','M','L','XL','2XL','3XL'];
const ONE = ['Spec'];
const F = (k, l, v = '', o = []) => ({ k, l, v, o });
const P = (n, m, g = 0, t = 1) => ({ n, m, g, t }); // point of measure, base value, grade, tolerance
const B = (item, desc, qty = '1', unit = 'pc') => ({ item, desc, qty, unit });

const KNIT = ['100% Cotton combed','100% Cotton bio-washed','100% Supima cotton','Organic cotton (GOTS)','Cotton/Poly 60/40','Cotton/Poly 65/35','Polyester dri-fit','Polyester micro-mesh','Cotton Lycra 95/5','Bamboo cotton 70/30','Tri-blend','Recycled polyester (rPET)'];
const WOVEN = ['Polyester taffeta','Nylon taslan','Softshell (bonded fleece)','Polar fleece','Microfibre peach','Denim','Cotton twill'];
const BAGMAT = ['600D polyester','900D polyester','1680D ballistic nylon','Nylon','RPET (recycled)','PU leather','Cotton canvas'];
const HW = ['Gunmetal','Black','Silver','Gold','Antique brass'];
const GSM = ['140','150','160','180','200','220','240','260','280','300','320','350','400'];

const appF = (fab, gsm, knit, extra) => [
  F('fabric','Fabric', fab, KNIT), F('gsm','Fabric GSM', gsm, GSM),
  F('knit','Knit / weave', knit, ['Single jersey','Pique','Honeycomb pique','Interlock','Rib','Waffle','Fleece (3-thread)','French terry (loopknit)','Woven poplin','Oxford','Twill']),
  F('fit','Fit','Regular fit',['Regular fit','Slim fit','Oversized','Relaxed','Boxy','Unisex','Women\'s fit']),
  ...extra,
  F('wash','Wash / finish','Bio-wash, pre-shrunk',['Bio-wash, pre-shrunk','Enzyme wash','Silicon softener','Garment wash','Stone wash','Anti-pilling','Moisture wicking','Anti-microbial','None']),
  F('dye','Dyeing','Reactive dyed',['Reactive dyed','Pigment dyed','Yarn dyed','Melange','Space dyed','Sublimation','Tie-dye'])
];
const appBom = (fab, kg, rib) => [
  B('Main fabric', fab, kg, 'kg'),
  ...(rib ? [B('Rib', rib, '0.03', 'kg')] : []),
  B('Sewing thread','Poly-poly 40/2, colour matched','1','cone/40'),
  B('Main label','Woven label, centre back neck'), B('Size label','Printed satin label'),
  B('Care label','Printed satin, left side seam'), B('Hang tag','Brand hang tag with string loop'),
  B('Polybag','Self-seal polybag with suffocation warning')
];
const bagBom = (mat, extra) => [
  B('Outer fabric', mat + ', PU coated', '0.6', 'm'), B('Lining','210D polyester', '0.6', 'm'),
  ...extra,
  B('Webbing','Polypropylene 38 mm', '1.5', 'm'), B('Thread','Bonded nylon 40s','1','cone/30'),
  B('Brand label','Woven / rubber patch label'), B('Polybag','Individual polybag')
];
const PACK_APP = { main:'Woven main label at centre back neck', size:'Size label under main label', care:'Care label on left side seam, 8 cm from hem', tag:'Hang tag on left sleeve / main label', poly:'Folded, individual polybag', carton:'5-ply export carton', per:'50 pcs per carton (assorted sizes)', note:'Fold size 25 x 30 cm. Size sticker on polybag.' };
const PACK_ACC = { main:'Brand label as per artwork', size:'—', care:'Care / origin label', tag:'Hang tag with product info', poly:'Individual polybag', carton:'5-ply export carton', per:'25 pcs per carton', note:'Stuff with paper to keep shape where needed.' };

/* —— sketch helpers (viewBox 300 x 320) —— */
const K = '#1d1d1f';
const S = `stroke="${K}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const D = `stroke="${K}" stroke-width="0.9" stroke-dasharray="3 2.5" fill="none"`;
const SH = '#000" fill-opacity=".13';
const svg = s => `<svg viewBox="0 0 300 320" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
const mir = d => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${+(300 - x).toFixed(1)},${y}`);

function shortSleeve(c, a, back, polo) {
  const nk = back ? 'Q150,40 180,30' : 'Q150,52 180,30';
  let s = back ? '' : `<path d="M120,30 Q150,40 180,30 Q150,52 120,30Z" fill="${c}" ${S}/><path d="M120,30 Q150,40 180,30 Q150,52 120,30Z" fill="${SH}"/>`;
  s += `<path d="M120,30 ${nk} L205,40 L265,75 L245,125 L215,110 L215,295 L85,295 L85,110 L55,125 L35,75 L95,40 Z" fill="${c}" ${S}/>`;
  const cuff = `M265,75 L245,125 L239,121.5 L259,71.5 Z`;
  if (polo) {
    s += `<path d="${cuff}" fill="${a}" ${S}/><path d="${mir(cuff)}" fill="${a}" ${S}/>`;
    if (back) s += `<path d="M118,30 Q150,42 182,30 L183,22 Q150,33 117,22 Z" fill="${c}" ${S}/><path d="M118,30 Q150,42 182,30" stroke="${a}" stroke-width="2.4" fill="none"/>`;
    else s += `<rect x="143" y="48" width="14" height="60" fill="${c}" ${S}/>` +
      [64, 82, 100].map(y => `<circle cx="150" cy="${y}" r="2.6" fill="#fff" ${S}/>`).join('') +
      `<path d="M120,30 L149,60 L137,74 L113,41 Z" fill="${c}" ${S}/><path d="M180,30 L151,60 L163,74 L187,41 Z" fill="${c}" ${S}/>` +
      `<path d="M137,74 L113,41" stroke="${a}" stroke-width="2.4"/><path d="M163,74 L187,41" stroke="${a}" stroke-width="2.4"/>`;
  } else {
    s += back ? `<path d="M120,30 Q150,40 180,30 L183,33 Q150,46 117,33 Z" fill="${a}" ${S}/>` : `<path d="M120,30 Q150,52 180,30 L185,33 Q150,63 115,33 Z" fill="${a}" ${S}/>`;
    s += `<path d="M259,71.5 L239,121.5" ${D}/><path d="${mir('M259,71.5 L239,121.5')}" ${D}/>`;
  }
  s += `<path d="M85,286 L215,286" ${D}/>`;
  return svg(s);
}
const LS_BODY = nk => `M120,35 ${nk} L205,45 L248,72 L282,252 L254,260 L215,140 L215,292 L85,292 L85,140 L46,260 L18,252 L52,72 L95,45 Z`;
const CUFF = 'M282,252 L254,260 L250.7,242.3 L278.7,234.3 Z';
function longSleeve(c, a, back, kind) {
  const nk = back ? 'Q150,45 180,35' : 'Q150,57 180,35';
  let s = back ? '' : `<path d="M120,35 Q150,45 180,35 Q150,57 120,35Z" fill="${c}" ${S}/><path d="M120,35 Q150,45 180,35 Q150,57 120,35Z" fill="${SH}"/>`;
  s += `<path d="${LS_BODY(nk)}" fill="${c}" ${S}/>`;
  const rib = kind === 'shirt' ? c : a;
  s += `<path d="${CUFF}" fill="${rib}" ${S}/><path d="${mir(CUFF)}" fill="${rib}" ${S}/>`;
  if (kind === 'shirt') s += `<path d="M85,283 L215,283" ${D}/>`;
  else s += `<rect x="85" y="272" width="130" height="20" fill="${a}" ${S}/>`;
  if (kind === 'sweat') {
    s += back ? `<path d="M120,35 Q150,45 180,35 L183,38 Q150,51 117,38 Z" fill="${a}" ${S}/>` : `<path d="M120,35 Q150,57 180,35 L186,38 Q150,70 114,38 Z" fill="${a}" ${S}/>`;
  }
  if (kind === 'hoodie') {
    if (back) s += `<path d="M108,52 Q100,2 150,2 Q200,2 192,52 Q150,64 108,52 Z" fill="${c}" ${S}/><path d="M150,4 L150,58" ${D}/>`;
    else s += `<path d="M112,48 Q104,4 150,4 Q196,4 188,48 Q150,78 112,48 Z" fill="${c}" ${S}/><path d="M126,46 Q126,18 150,18 Q174,18 174,46 Q150,66 126,46 Z" fill="${c}" ${S}/><path d="M126,46 Q126,18 150,18 Q174,18 174,46 Q150,66 126,46 Z" fill="#000" fill-opacity=".28"/>` +
      `<path d="M141,64 L138,120 M159,64 L162,120" stroke="${a}" stroke-width="2.6"/><rect x="135.5" y="118" width="5" height="9" fill="${K}"/><rect x="159.5" y="118" width="5" height="9" fill="${K}"/>` +
      `<path d="M100,200 L200,200 L214,266 L86,266 Z" fill="${c}" ${S}/><path d="M104,206 L196,206 L208,261 L92,261 Z" ${D}/>`;
  }
  if (kind === 'jacket') {
    s += back ? `<path d="M118,35 L120,22 Q150,30 180,22 L182,35 Q150,46 118,35 Z" fill="${c}" ${S}/><path d="M85,92 Q150,104 215,92" ${D}/>` :
      `<path d="M118,35 L124,18 Q150,27 176,18 L182,35 Q150,50 118,35 Z" fill="${c}" ${S}/><path d="M150,46 L150,272" stroke="#8a8a8a" stroke-width="5" stroke-dasharray="1.4 1.4"/><path d="M150,46 L150,272" stroke="${K}" stroke-width="1"/><rect x="146" y="50" width="8" height="15" rx="2" fill="#555"/>` +
      `<path d="M98,190 L107,187 L122,238 L113,241 Z" fill="${SH}" ${S}/><path d="${mir('M98,190 L107,187 L122,238 L113,241 Z')}" fill="${SH}" ${S}/>`;
  }
  if (kind === 'shirt') {
    s += back ? `<path d="M117,35 L118,24 Q150,33 182,24 L183,35 Q150,46 117,35 Z" fill="${c}" ${S}/><path d="M85,88 Q150,98 215,88" ${D}/><path d="M142,92 L142,140 M158,92 L158,140" ${D}/>` :
      `<rect x="144" y="54" width="12" height="238" fill="${c}" ${S}/>` + [70, 100, 130, 160, 190, 220, 250, 278].map(y => `<circle cx="150" cy="${y}" r="2.4" fill="#fff" ${S}/>`).join('') +
      `<path d="M120,35 L150,62 L134,74 L112,44 Z" fill="${c}" ${S}/><path d="M180,35 L150,62 L166,74 L188,44 Z" fill="${c}" ${S}/><rect x="168" y="104" width="28" height="33" fill="${c}" ${S}/><path d="M171,109 L193,109" ${D}/>` +
      `<path d="M279.5,239 L251.5,247" ${D}/><path d="${mir('M279.5,239 L251.5,247')}" ${D}/>`;
  }
  return svg(s);
}
function pants(c, a, back) {
  let s = `<path d="M88,40 L212,40 L224,292 L162,296 L150,112 L138,296 L76,292 Z" fill="${c}" ${S}/>`;
  s += `<rect x="88" y="18" width="124" height="22" fill="${a}" ${S}/>`;
  s += `<path d="M76,292 L138,296 L139,278 L78,274 Z" fill="${a}" ${S}/><path d="${mir('M76,292 L138,296 L139,278 L78,274 Z')}" fill="${a}" ${S}/>`;
  s += back ? `<path d="M150,40 L150,112" ${S} fill="none"/><rect x="168" y="62" width="34" height="38" fill="none" ${S}/><path d="M171,67 L199,67" ${D}/>` :
    `<path d="M146,30 L143,70 M154,30 L157,70" stroke="${K}" stroke-width="2"/><path d="M94,40 Q99,70 108,90" fill="none" ${S}/><path d="M206,40 Q201,70 192,90" fill="none" ${S}/><path d="M150,40 L150,100" ${D}/>`;
  return svg(s);
}
function apron(c, a, back) {
  let s = `<path d="M110,40 Q150,-10 190,40" stroke="${a}" stroke-width="6" fill="none"/>`;
  s += `<path d="M110,40 L190,40 L190,110 Q198,122 230,126 L230,300 L70,300 L70,126 Q102,122 110,110 Z" fill="${c}" ${S}/>`;
  s += `<path d="M70,130 L22,170 M230,130 L278,170" stroke="${a}" stroke-width="6"/><path d="M74,292 L226,292" ${D}/>`;
  if (!back) s += `<rect x="92" y="200" width="116" height="62" fill="${c}" ${S}/><path d="M150,200 L150,262" ${S}/><path d="M96,206 L204,206" ${D}/>`;
  return svg(s);
}
function cap(c, a, back) {
  let s = `<path d="M60,205 Q58,72 150,66 Q242,72 240,205 Z" fill="${c}" ${S}/>`;
  if (back) {
    s += `<path d="M112,205 Q150,160 188,205 Z" fill="#fff" ${S}/><rect x="108" y="190" width="84" height="14" rx="3" fill="${a}" ${S}/><rect x="168" y="188" width="14" height="18" rx="2" fill="#777"/>` +
      `<path d="M150,66 L150,160" ${S}/><path d="M150,66 Q98,110 92,205 M150,66 Q202,110 208,205" fill="none" ${S}/>`;
  } else {
    s += `<path d="M150,66 Q105,110 98,205 M150,66 Q195,110 202,205" fill="none" ${S}/><path d="M150,70 L150,205" ${D}/>` +
      `<circle cx="104" cy="120" r="2.4" fill="#fff" ${S}/><circle cx="196" cy="120" r="2.4" fill="#fff" ${S}/>` +
      `<path d="M48,203 Q150,178 252,203 Q264,242 150,256 Q36,242 48,203 Z" fill="${a}" ${S}/><path d="M60,212 Q150,192 240,212" ${D}/><path d="M58,222 Q150,204 242,222" ${D}/>`;
  }
  s += `<circle cx="150" cy="67" r="6" fill="${a}" ${S}/>`;
  return svg(s);
}
function umbrella(c, a, back, alt) {
  if (back) {
    return svg(`<path d="M150,18 L168,62 L161,238 L139,238 L132,62 Z" fill="${c}" ${S}/><path d="M150,26 L150,236" ${D}/><rect x="138" y="150" width="24" height="16" fill="${a}" ${S}/><rect x="147" y="6" width="6" height="14" fill="#888" ${S}/>` +
      `<path d="M150,238 L150,272" stroke="${K}" stroke-width="3"/><path d="M150,270 Q150,300 128,300 Q112,300 112,284" stroke="${K}" stroke-width="9" fill="none" stroke-linecap="round"/>`);
  }
  const xs = [25, 75, 125, 175, 225, 275], cx = x => 150 + (x - 150) * 0.9;
  let s = '';
  for (let i = 0; i < 5; i++) {
    const x1 = xs[i], x2 = xs[i + 1];
    s += `<path d="M150,42 Q${cx(x1)},60 ${x1},170 Q${(x1 + x2) / 2},152 ${x2},170 Q${cx(x2)},60 150,42 Z" fill="${alt && i % 2 ? a : c}" ${S}/>`;
  }
  s += `<rect x="147" y="28" width="6" height="15" fill="#888" ${S}/>` + xs.map(x => `<circle cx="${x}" cy="170" r="2.5" fill="#555"/>`).join('');
  s += `<path d="M150,160 L150,292" stroke="${K}" stroke-width="3"/><path d="M150,290 Q150,316 130,316 Q116,316 116,302" stroke="${K}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  return svg(s);
}
function paperBag(c, a, back) {
  if (back) return svg(`<path d="M120,80 L180,80 L180,300 L120,300 Z" fill="${c}" ${S}/><path d="M120,100 L180,100" ${S}/><path d="M150,100 L150,250 L120,300 M150,250 L180,300" ${D}/><path d="M120,80 L180,80 L180,100 L120,100Z" fill="${SH}"/>`);
  return svg(`<path d="M110,82 Q108,22 150,22 Q192,22 190,82" stroke="${a}" stroke-width="5" fill="none"/><rect x="70" y="80" width="160" height="220" fill="${c}" ${S}/><rect x="70" y="80" width="160" height="22" fill="${SH}"/><path d="M70,102 L230,102" ${S}/><circle cx="110" cy="92" r="3" fill="#fff" ${S}/><circle cx="190" cy="92" r="3" fill="#fff" ${S}/>`);
}
function tote(c, a, back) {
  let s = `<path d="M104,112 Q104,20 150,20 Q196,20 196,112" stroke="${a}" stroke-width="10" fill="none"/>`;
  s += `<rect x="75" y="108" width="150" height="192" fill="${c}" ${S}/><path d="M75,118 L225,118" ${D}/><path d="M80,294 L220,294" ${D}/>`;
  s += [104, 196].map(x => `<rect x="${x - 7}" y="108" width="14" height="22" fill="${a}" ${S}/><path d="M${x - 5},112 L${x + 5},126 M${x + 5},112 L${x - 5},126" stroke="${K}" stroke-width=".8"/>`).join('');
  if (!back) s += `<rect x="95" y="130" width="60" height="55" ${D}/>`;
  return svg(s);
}
function backpack(c, a, back) {
  let s = `<path d="M138,40 Q138,18 150,18 Q162,18 162,40" stroke="${a}" stroke-width="6" fill="none"/>`;
  s += `<path d="M80,72 Q80,38 150,38 Q220,38 220,72 L225,288 Q225,305 208,305 L92,305 Q75,305 75,288 Z" fill="${c}" ${S}/>`;
  if (back) {
    s += `<rect x="92" y="70" width="116" height="200" rx="16" fill="${SH}" ${S}/><path d="M118,58 Q92,170 104,292" stroke="${a}" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${mir('M118,58 Q92,170 104,292')}" stroke="${a}" stroke-width="20" fill="none" stroke-linecap="round"/><rect x="98" y="230" width="104" height="22" fill="${a}" opacity=".6" ${S}/>`;
  } else {
    s += `<path d="M90,82 Q150,56 210,82" ${D}/><path d="M90,90 Q150,64 210,90" fill="none" ${S}/><rect x="100" y="186" width="100" height="98" rx="14" fill="${a}" ${S}/><path d="M104,198 Q150,188 196,198" fill="none" ${S}/>` +
      `<rect x="62" y="200" width="16" height="72" rx="5" fill="${SH}" ${S}/><rect x="222" y="200" width="16" height="72" rx="5" fill="${SH}" ${S}/><rect x="186" y="80" width="6" height="14" rx="2" fill="#555"/><rect x="184" y="196" width="6" height="14" rx="2" fill="#555"/>`;
  }
  return svg(s);
}
function laptopBag(c, a, back) {
  let s = `<path d="M120,112 Q120,80 150,80 Q180,80 180,112" stroke="${a}" stroke-width="8" fill="none"/>`;
  s += `<rect x="40" y="108" width="220" height="184" rx="12" fill="${c}" ${S}/><path d="M50,122 L250,122" ${D}/>`;
  s += `<circle cx="40" cy="126" r="6" fill="none" stroke="#666" stroke-width="2.5"/><circle cx="260" cy="126" r="6" fill="none" stroke="#666" stroke-width="2.5"/>`;
  s += back ? `<rect x="40" y="170" width="220" height="44" fill="${a}" ${S}/><path d="M40,176 L260,176 M40,208 L260,208" ${D}/>` :
    `<rect x="60" y="170" width="180" height="108" rx="8" fill="${SH}" ${S}/><path d="M66,180 L234,180" ${D}/><rect x="208" y="112" width="6" height="14" rx="2" fill="#555"/>`;
  return svg(s);
}
function duffel(c, a, back) {
  if (back) return svg(`<ellipse cx="150" cy="190" rx="72" ry="86" fill="${c}" ${S}/><ellipse cx="150" cy="190" rx="64" ry="78" ${D}/><path d="M150,104 Q150,70 170,60" stroke="${a}" stroke-width="9" fill="none"/>`);
  return svg(`<path d="M110,104 Q110,52 150,52 Q190,52 190,104" stroke="${a}" stroke-width="9" fill="none"/><path d="M40,142 Q40,100 82,100 L218,100 Q260,100 260,142 L260,250 Q260,276 234,276 L66,276 Q40,276 40,250 Z" fill="${c}" ${S}/>` +
    `<path d="M58,108 L242,108" ${D}/><rect x="40" y="254" width="220" height="22" fill="${a}" opacity=".85" ${S}/><path d="M110,100 L110,276 M190,100 L190,276" stroke="${a}" stroke-width="9"/><circle cx="40" cy="150" r="6" fill="none" stroke="#666" stroke-width="2.5"/><circle cx="260" cy="150" r="6" fill="none" stroke="#666" stroke-width="2.5"/>`);
}
function pouch(c, a, back) {
  let s = `<rect x="60" y="120" width="180" height="140" rx="18" fill="${c}" ${S}/>`;
  if (!back) s += `<path d="M76,136 L224,136" stroke="#8a8a8a" stroke-width="4" stroke-dasharray="1.4 1.4"/><rect x="200" y="131" width="16" height="10" rx="2" fill="#555"/><path d="M216,136 Q262,140 254,190" stroke="${a}" stroke-width="5" fill="none"/>`;
  else s += `<path d="M70,130 L230,130" ${D}/>`;
  return svg(s);
}
function lanyard(c, a, back) {
  return svg(`<path d="M88,24 Q150,-6 212,24" stroke="${c}" stroke-width="18" fill="none"/><path d="M88,24 L142,218 M212,24 L158,218" stroke="${c}" stroke-width="18"/><path d="M88,24 L142,218 M212,24 L158,218" stroke="${K}" stroke-width=".8" stroke-dasharray="3 2.5"/>` +
    `<rect x="136" y="212" width="28" height="14" rx="3" fill="${a}" ${S}/><path d="M150,226 L150,242 Q160,244 158,254 Q150,262 142,254" stroke="#777" stroke-width="3.5" fill="none"/>` +
    `<rect x="108" y="256" width="84" height="58" rx="6" fill="${back ? '#f1f1f1' : '#fff'}" ${S}/><rect x="116" y="266" width="24" height="28" rx="2" fill="${SH}"/>`);
}
function diary(c, a, back) {
  return svg(`<rect x="80" y="36" width="150" height="256" rx="6" fill="${c}" ${S}/><rect x="80" y="36" width="20" height="256" fill="${SH}"/><path d="M100,36 L100,292" ${S}/>` +
    `<path d="M212,36 L212,292" stroke="${a}" stroke-width="5"/><path d="M150,292 L150,312 L156,306 L162,312 L162,292" fill="${a}" ${S}/>` + (back ? `<rect x="120" y="210" width="70" height="40" ${D}/>` : ''));
}
function mug(c, a, back) {
  const h = 'M200,120 Q252,120 252,175 Q252,230 200,230';
  return svg(`<path d="${back ? mir(h) : h}" stroke="${c}" stroke-width="18" fill="none"/><path d="${back ? mir(h) : h}" stroke="${K}" stroke-width="1.2" fill="none" opacity=".35"/>` +
    `<path d="M90,80 L210,80 L210,272 Q210,288 194,288 L106,288 Q90,288 90,272 Z" fill="${c}" ${S}/><ellipse cx="150" cy="80" rx="60" ry="10" fill="${a}" ${S}/>`);
}
function bottle(c, a) {
  return svg(`<path d="M124,40 L176,40 L176,64 Q206,82 206,112 L206,296 Q206,312 190,312 L110,312 Q94,312 94,296 L94,112 Q94,82 124,64 Z" fill="${c}" ${S}/><rect x="118" y="8" width="64" height="38" rx="6" fill="${a}" ${S}/><path d="M122,20 L178,20" ${D}/><path d="M100,292 L200,292" ${D}/>`);
}

/* —— placements: name: [view f|b, centre x, centre y, width] in sketch units —— */
const TOPS = { 'Left chest': ['f', 184, 100, 34], 'Right chest': ['f', 116, 100, 34], 'Centre front': ['f', 150, 155, 82], 'Full front': ['f', 150, 175, 110], 'Back centre': ['b', 150, 140, 92], 'Full back': ['b', 150, 170, 110], 'Back neck': ['b', 150, 62, 30], 'Back yoke': ['b', 150, 82, 60], 'Left hem': ['f', 192, 262, 24], 'Right hem': ['f', 108, 262, 24] };
const LSL = { 'Right sleeve': ['f', 58, 150, 20], 'Left sleeve': ['f', 242, 150, 20] };
const SSL = { 'Right sleeve': ['f', 52, 98, 20], 'Left sleeve': ['f', 248, 98, 20] };

const METH_APP = ['Screen print','Embroidery','DTF print','Puff print','High-density print','Heat transfer','Sublimation','Woven patch','Rubber / PVC patch','Chenille patch'];
const METH_BAG = ['Screen print','Embroidery','Rubber / PVC patch','Metal badge','Debossing','Embossing','Heat transfer','Woven label','Leather patch','Digital print'];
const METH_PRINT = ['Offset print (CMYK)','Pantone offset','Screen print','Foil stamping','Spot UV','Embossing','Debossing','Digital print'];
const METH_HARD = ['Laser engraving','UV print','Screen print','Pad print','Sublimation','Decal'];

const PRODUCTS = [
  { id:'tee', name:'Round neck T-shirt', cat:'Apparel', sizes:SZ, sk:(c,a,b)=>shortSleeve(c,a,b,false),
    fields: appF('100% Cotton bio-washed','180','Single jersey',[F('neck','Neckline','Round neck, 1x1 rib 2 cm',['Round neck, 1x1 rib 2 cm','Round neck, 2x2 rib','Crew neck, self-fabric binding','V-neck, 1x1 rib','Henley, 3-button placket','Mock neck','Boat neck','Scoop neck']),F('sleeve','Sleeve','Half sleeve, single-needle hem',['Half sleeve, single-needle hem','Half sleeve, double-needle hem','Full sleeve, rib cuff','Raglan half sleeve','Raglan full sleeve','Drop shoulder half sleeve','Sleeveless','Cap sleeve']),F('shoulder','Shoulder','Set-in sleeve, shoulder taped',['Set-in sleeve, shoulder taped','Drop shoulder','Raglan']),F('body','Body','Side seamed',['Side seamed','Tubular (no side seams)']),F('nlabel','Neck label','Woven label',['Woven label','Printed tagless label','Heat transfer label','Satin label']),F('shrink','Shrinkage','Within 3%',['Within 3%','Within 5%','Pre-shrunk (compacted)'])]),
    poms:[P('Body length (from HPS)',70,2),P('Chest width (2.5 cm below armhole)',52,2.5),P('Bottom width',52,2.5),P('Shoulder width',45,1.5,0.5),P('Sleeve length',21,1,0.5),P('Sleeve opening',18,0.75,0.5),P('Armhole (straight)',23,1,0.5),P('Neck width',18,0.5,0.5),P('Front neck drop',9,0.3,0.3),P('Back neck drop',2,0,0.3),P('Neck rib height',2,0,0.2),P('Bottom hem height',2,0,0.2)],
    place:{...TOPS,...SSL}, methods:METH_APP, bom:appBom('Single jersey, 180 GSM','0.22','1x1 rib, colour matched'), pack:PACK_APP,
    cons:'Shoulder seams taped with twill tape\nNeck rib attached with 4-thread overlock, coverstitch on seam\nSleeves and bottom hem: 2-needle coverstitch, 2 cm\nSide seams: 4-thread overlock\nSPI 12–14, thread colour matched to body\nNo loose threads, stains or shading between panels' },
  { id:'polo', name:'Polo T-shirt', cat:'Apparel', sizes:SZ, sk:(c,a,b)=>shortSleeve(c,a,b,true),
    fields: appF('100% Cotton combed','220','Pique',[F('collar','Collar','Flat knit collar with tipping',['Flat knit collar with tipping','Flat knit collar, plain','Tipped collar & cuffs (2 stripes)','Self-fabric collar','Mandarin / band collar']),F('placket','Placket','2-button placket, 14 cm',['2-button placket, 14 cm','3-button placket, 16 cm','Concealed placket','Zip placket','Contrast inner placket']),F('button','Buttons','4-hole 16L, colour matched',['4-hole 16L, colour matched','4-hole 18L, colour matched','Engraved logo buttons','Snap buttons']),F('sleeve','Sleeve','Half sleeve with rib cuff',['Half sleeve with rib cuff','Half sleeve, hemmed','Full sleeve, rib cuff']),F('hem','Hem','Side slits 4 cm, tennis tail',['Side slits 4 cm, tennis tail','Side slits, even hem','Straight hem'])]),
    poms:[P('Body length (from HPS)',71,2),P('Chest width (2.5 cm below armhole)',53,2.5),P('Bottom width',53,2.5),P('Shoulder width',46,1.5,0.5),P('Sleeve length',22,1,0.5),P('Sleeve opening (rib)',17,0.75,0.5),P('Armhole (straight)',24,1,0.5),P('Collar length',42,1,0.5),P('Collar height (centre back)',7,0,0.3),P('Placket length',14,0,0.3),P('Placket width',3,0,0.2),P('Side slit',4,0,0.3)],
    place:{...TOPS,...SSL}, methods:METH_APP, bom:[...appBom('Pique, 220 GSM','0.28',''),B('Collar','Flat knit collar with tipping'),B('Cuffs','Flat knit cuffs','2','pc'),B('Buttons','4-hole 16L, colour matched','3','pc')], pack:PACK_APP,
    cons:'Collar attached with neck tape on inside\nPlacket: 2 buttons + 1 spare, buttonholes 16L\nShoulder seams taped\nCuffs attached with 4-thread overlock\nSide slits bartacked at top\nSPI 12–14, thread colour matched' },
  { id:'sweat', name:'Sweatshirt', cat:'Apparel', sizes:SZ, sk:(c,a,b)=>longSleeve(c,a,b,'sweat'),
    fields: appF('Cotton/Poly 60/40','300','Fleece (3-thread)',[F('neck','Neckline','Crew neck, 2x2 rib',['Crew neck, 2x2 rib','V-insert crew neck','Half-zip, stand collar','Mock neck']),F('cuff','Cuffs & waistband','2x2 rib, 7 cm',['2x2 rib, 7 cm','1x1 rib, 6 cm','Self-fabric hem','Elastic cuff']),F('inner','Inside','Brushed fleece',['Brushed fleece','Unbrushed loopknit (French terry)','Sherpa lined']),F('sleeve','Sleeve','Set-in sleeve',['Set-in sleeve','Raglan sleeve','Drop shoulder'])]),
    poms:[P('Body length (from HPS)',68,2),P('Chest width (2.5 cm below armhole)',56,2.5),P('Bottom width (relaxed)',48,2.5),P('Shoulder width',47,1.5,0.5),P('Sleeve length',62,1),P('Cuff width (relaxed)',10,0.5,0.3),P('Cuff height',7,0,0.3),P('Waistband height',7,0,0.3),P('Neck width',19,0.5,0.5),P('Front neck drop',9,0.3,0.3)],
    place:{...TOPS,...LSL}, methods:METH_APP, bom:appBom('3-thread fleece, 300 GSM','0.42','2x2 rib, colour matched'), pack:PACK_APP,
    cons:'All main seams 4-thread overlock with flatlock topstitch\nNeck rib, cuffs and waistband attached with overlock\nShoulder seams taped\nSPI 10–12\nPre-shrunk fabric, shrinkage within 5%' },
  { id:'hoodie', name:'Hoodie', cat:'Apparel', sizes:SZ, sk:(c,a,b)=>longSleeve(c,a,b,'hoodie'),
    fields: appF('Cotton/Poly 60/40','320','Fleece (3-thread)',[F('front','Front','Pullover',['Pullover','Full zip (YKK #5)','Quarter zip']),F('hood','Hood','Double-layer hood with drawcord',['Double-layer hood with drawcord','Single-layer hood','Jersey-lined hood','Hood without drawcord']),F('pocket','Pocket','Kangaroo pocket',['Kangaroo pocket','Side seam pockets','Zip side pockets','No pocket']),F('cuff','Cuffs & waistband','2x2 rib, 7 cm',['2x2 rib, 7 cm','1x1 rib, 6 cm','Thumb-hole cuffs']),F('cord','Drawcord','Flat cotton cord with metal tips',['Flat cotton cord with metal tips','Round cord with plastic tips','Flat cord with silicone tips','No drawcord']),F('inner','Inside','Brushed fleece',['Brushed fleece','Unbrushed loopknit (French terry)','Sherpa lined'])]),
    poms:[P('Body length (from HPS)',70,2),P('Chest width (2.5 cm below armhole)',57,2.5),P('Bottom width (relaxed)',49,2.5),P('Shoulder width',48,1.5,0.5),P('Sleeve length',63,1),P('Cuff width (relaxed)',10,0.5,0.3),P('Waistband height',7,0,0.3),P('Hood height',35,0.5,0.5),P('Hood width',25,0.5,0.5),P('Pocket width (top)',30,1,0.5),P('Pocket height',20,0.5,0.5)],
    place:{...TOPS,'Centre front':['f',150,150,78],'Hood (back)':['b',150,28,30],...LSL}, methods:METH_APP,
    bom:[...appBom('3-thread fleece, 320 GSM','0.55','2x2 rib, colour matched'),B('Drawcord','Flat cotton cord 1.2 cm, 140 cm'),B('Eyelets','Metal eyelets, nickel-free','2','pc'),B('Cord tips','Metal aglets','2','pc')], pack:PACK_APP,
    cons:'Hood double layer, centre seam flatlocked\nEyelets with fusing patch behind\nKangaroo pocket edges bound and bartacked\nShoulder seams taped\nCuffs and waistband overlocked\nSPI 10–12' },
  { id:'jacket', name:'Jacket', cat:'Apparel', sizes:SZ, sk:(c,a,b)=>longSleeve(c,a,b,'jacket'),
    fields:[F('type','Jacket type','Windcheater',['Windcheater','Bomber','Softshell','Fleece jacket','Puffer','Rain jacket','Varsity']),F('fabric','Shell fabric','Polyester taffeta',WOVEN),F('gsm','Fabric weight','120 GSM'),F('lining','Lining','Polyester mesh lining'),F('fill','Padding / fill','None',['None','Light padding 80 GSM','Polyfill 120 GSM','Fleece bonded']),F('fit','Fit','Regular fit',['Regular fit','Slim fit','Relaxed']),F('closure','Closure','Full-length front zip (YKK #5)',['Full-length front zip (YKK #5)','Two-way zip','Zip with storm flap','Snap buttons']),F('collar','Collar','Stand collar',['Stand collar','Hooded','Detachable hood','Shirt collar','Bomber rib collar']),F('pocket','Pockets','2 zip side pockets',['2 zip side pockets','2 welt pockets','Chest zip pocket + 2 side pockets','Inner media pocket']),F('cuff','Cuffs & hem','Elastic cuffs, rib hem',['Elastic cuffs, rib hem','Rib cuffs and waistband','Velcro adjustable cuffs','Drawcord hem']),F('water','Water resistance','Water-repellent (DWR)',['Water-repellent (DWR)','Waterproof, taped seams','None'])],
    poms:[P('Body length (from HPS)',70,2),P('Chest width (2.5 cm below armhole)',58,2.5),P('Bottom width',56,2.5),P('Shoulder width',47,1.5,0.5),P('Sleeve length',64,1),P('Cuff width',12,0.5,0.3),P('Collar height',6,0,0.3),P('Front zip length',62,2,0.5),P('Pocket opening',15,0,0.5)],
    place:{...TOPS,'Left chest':['f',186,110,30],'Right chest':['f',114,110,30],'Centre front':['f',186,150,40],...LSL}, methods:METH_APP,
    bom:[B('Shell fabric','Polyester taffeta, DWR','1.6','m'),B('Lining','Polyester mesh','1.4','m'),B('Front zip','YKK #5 vislon, open end'),B('Pocket zips','YKK #3 coil','2','pc'),B('Elastic','25 mm, cuffs','0.5','m'),B('Thread','Poly-poly 40/2','1','cone/20'),B('Main label','Woven, inside back neck'),B('Care label','Printed satin'),B('Hang tag','Brand hang tag'),B('Polybag','Individual polybag')], pack:{...PACK_APP,per:'25 pcs per carton'},
    cons:'Shell and lining bagged out\nZip topstitched 0.6 cm\nPocket bags in lining fabric, zip ends bartacked\nCollar interlined with soft fusing\nSPI 10–12, all seams clean finished' },
  { id:'shirt', name:'Formal shirt', cat:'Apparel', sizes:['38','39','40','42','44','46'], base:'40', sk:(c,a,b)=>longSleeve(c,a,b,'shirt'),
    fields:[F('fabric','Fabric','100% Cotton poplin',['100% Cotton poplin','Cotton/Poly oxford','Linen blend','Polyester-cotton 65/35','Denim chambray']),F('count','Yarn count','40s x 40s'),F('fit','Fit','Regular fit',['Regular fit','Slim fit','Tailored']),F('collar','Collar','Classic cutaway collar',['Classic cutaway collar','Button-down collar','Spread collar','Mandarin collar','Wing collar']),F('cuff','Cuffs','Single button cuff',['Single button cuff','Two-button cuff','French cuff','Half sleeve, hemmed']),F('placket','Placket','Front placket, 8 buttons',['Front placket, 8 buttons','French front (no placket)','Concealed placket']),F('pocket','Pocket','Left chest pocket',['Left chest pocket','No pocket','Two flap pockets']),F('button','Buttons','4-hole 18L, colour matched',['4-hole 18L, colour matched','4-hole 16L, white','Mother-of-pearl','Engraved logo buttons']),F('finish','Finish','Easy-care, non-iron')],
    poms:[P('Collar size (neck)',40,1,0.5),P('Body length (centre back)',76,1),P('Chest width',55,2,0.5),P('Bottom width',53,2,0.5),P('Shoulder width',46,1,0.5),P('Sleeve length',64,0.5,0.5),P('Cuff length',24,0.5,0.3),P('Cuff height',6,0,0.2),P('Collar point',7,0,0.2)],
    place:{'Left chest':['f',182,92,26],'Pocket':['f',182,120,22],'Back yoke':['b',150,70,50],...LSL}, methods:['Embroidery','Screen print','Woven label','Heat transfer'],
    bom:[B('Main fabric','Cotton poplin 40s','1.7','m'),B('Interlining','Fusible, collar & cuffs','0.3','m'),B('Buttons','4-hole 18L','12','pc'),B('Collar stays','Plastic','2','pc'),B('Thread','Poly-poly 60s','1','cone/30'),B('Main label','Woven, inside collar'),B('Care label','Printed satin'),B('Packing kit','Collar butterfly, clips, board'),B('Polybag','Shirt polybag')], pack:{...PACK_APP,poly:'Folded on board with collar butterfly, polybag',per:'40 pcs per carton'},
    cons:'Single-needle construction, SPI 14–16\nCollar and cuffs fused, top-stitched 0.6 cm\nFlat-felled side seams\nButtonholes keyhole on cuffs, straight on placket\nCurved hem, 0.6 cm baby hem' },
  { id:'pants', name:'Sweatpants / Joggers', cat:'Apparel', sizes:SZ, sk:pants,
    fields: appF('Cotton/Poly 60/40','300','Fleece (3-thread)',[F('type','Style','Joggers',['Joggers','Straight track pants','Shorts']),F('waist','Waistband','Elastic waistband with drawcord',['Elastic waistband with drawcord','Elastic only','Ribbed waistband','Flat waistband with belt loops']),F('pocket','Pockets','2 side pockets + 1 back patch pocket',['2 side pockets + 1 back patch pocket','2 side zip pockets','Cargo pockets','No pockets']),F('cuff','Leg bottom','Rib cuffed bottoms',['Rib cuffed bottoms','Open hem','Elastic hem','Zip at hem'])]),
    poms:[P('Waist (relaxed)',36,2.5),P('Waist (extended)',50,2.5),P('Hip',52,2.5),P('Thigh',32,1.2,0.5),P('Knee',22,0.6,0.5),P('Leg opening',12,0.5,0.3),P('Inseam',76,1),P('Outseam',102,1),P('Front rise',30,0.6,0.5),P('Back rise',38,0.8,0.5),P('Waistband height',4,0,0.2),P('Cuff height',7,0,0.3)],
    place:{'Left thigh':['f',188,92,30],'Right thigh':['f',112,92,30],'Waistband':['f',150,29,40],'Back pocket':['b',185,80,24]}, methods:METH_APP,
    bom:[...appBom('3-thread fleece, 300 GSM','0.48','1x1 rib, colour matched'),B('Elastic','35 mm knitted elastic','0.8','m'),B('Drawcord','Flat cotton cord, 120 cm')], pack:PACK_APP,
    cons:'Waistband elastic enclosed, 4 rows stitch\nPocket openings bartacked\nCrotch seam double stitched\nCuffs overlocked\nSPI 10–12' },
  { id:'apron', name:'Apron', cat:'Apparel', sizes:ONE, sk:apron,
    fields:[F('fabric','Fabric','Cotton canvas',['Cotton canvas','Poly-cotton twill','Denim','Waterproof PU coated']),F('gsm','Fabric GSM','220',GSM),F('neck','Neck strap','Adjustable neck strap with buckle'),F('ties','Waist ties','Self-fabric ties, 80 cm each'),F('pocket','Pockets','Double front patch pocket')],
    poms:[P('Total length',85,0,1),P('Bib width (top)',28,0,0.5),P('Body width',70,0,1),P('Neck strap length',60,0,1),P('Waist tie length',80,0,1),P('Pocket size',24,0,0.5)],
    place:{'Bib centre':['f',150,80,48],'Pocket':['f',150,232,60]}, methods:METH_APP,
    bom:[B('Main fabric','Cotton canvas 220 GSM','0.9','m'),B('Webbing / ties','Self fabric','2','pc'),B('Buckle','Metal slider'),B('Thread','Poly-poly 40/2','1','cone/40'),B('Label','Woven brand label'),B('Polybag','Individual polybag')], pack:PACK_ACC,
    cons:'Edges double turned and topstitched\nPocket corners bartacked\nTies attached with box-X stitch\nSPI 10–12' },
  { id:'cap', name:'Cap', cat:'Headwear', sizes:ONE, sk:cap,
    fields:[F('style','Style','6-panel baseball',['6-panel baseball','5-panel','Trucker (mesh back)','Snapback','Dad cap (unstructured)']),F('fabric','Fabric','Brushed cotton twill',['Brushed cotton twill','Cotton twill','Polyester','Poly mesh','Corduroy','Denim']),F('structure','Structure','Structured with buckram',['Structured with buckram','Unstructured']),F('visor','Visor','Pre-curved',['Pre-curved','Flat']),F('closure','Back closure','Metal buckle',['Velcro strap','Metal buckle','Plastic snap','Elastic fitted']),F('size','Size','Adjustable (54–60 cm)',['Adjustable (54–60 cm)','S/M','L/XL','Kids (50–54 cm)']),F('eyelet','Eyelets','Embroidered eyelets, 6',['Embroidered eyelets, 6','Metal eyelets','None']),F('sweat','Sweatband','Cotton sweatband'),F('tape','Inner seam tape','Printed seam tape')],
    poms:[P('Head circumference',58,0,0.5),P('Crown height',11,0,0.3),P('Visor length',7,0,0.3),P('Visor width',18,0,0.3),P('Sweatband width',3,0,0.2),P('Strap length',14,0,0.3)],
    place:{'Front centre':['f',150,138,70],'Visor':['f',150,224,40],'Left side':['f',94,160,26],'Back':['b',150,140,40],'Back strap':['b',150,196,30]}, methods:['Embroidery','3D puff embroidery','Screen print','Woven patch','Rubber / PVC patch','Leather patch','Heat transfer','Sublimation'],
    bom:[B('Main fabric','Brushed cotton twill','0.25','m'),B('Buckram','Front panel stiffener'),B('Visor board','PE board'),B('Sweatband','Cotton, 3 cm'),B('Seam tape','Printed tape','1','m'),B('Buckle','Metal slider with strap'),B('Top button','Self-covered'),B('Label','Inside woven label'),B('Polybag','Individual polybag')], pack:{...PACK_ACC,poly:'Nested 10 per stack, polybag',per:'100 pcs per carton'},
    cons:'Six panels joined, seams taped inside\nVisor with 8 rows of stitching\nEyelets embroidered, matched colour\nSweatband attached with single needle\nShape retained with paper stuffing' },
  { id:'umbrella', name:'Umbrella', cat:'Accessories', sizes:ONE, sk:(c,a,b,t)=>umbrella(c,a,b,t.col&&t.col.alt),
    fields:[F('type','Type','Golf 30 inch, auto-open',['Golf 30 inch, auto-open','Straight 27 inch','2-fold','3-fold manual','3-fold auto open/close','Reverse (inverted)']),F('canopy','Canopy fabric','Pongee 190T',['Pongee 190T','Polyester 190T','Nylon','RPET','UV-coated pongee']),F('panels','Panels','8'),F('ribs','Ribs','Windproof fiberglass',['Fiberglass','Metal','Windproof fiberglass']),F('shaft','Shaft','Metal (black)',['Metal (black)','Fiberglass','Wooden','Aluminium']),F('handle','Handle','EVA straight',['EVA straight','Rubberised','Wooden J-handle','Plastic J-handle']),F('open','Opening','Auto open',['Auto open','Manual open']),F('sleeve','Sleeve / cover','Matching sleeve with strap')],
    poms:[P('Open diameter (arc)',130,0,2),P('Rib length',76,0,1),P('Closed length',95,0,1),P('Shaft diameter (mm)',14,0,0.5),P('Handle length',14,0,0.5),P('Number of panels',8,0,0)],
    place:{'Panel – front centre':['f',150,122,40],'Panel – left':['f',96,128,32],'Panel – right':['f',204,128,32],'Sleeve':['b',150,110,18]}, methods:['Screen print','Heat transfer','Digital print','Sublimation','Woven label on strap'],
    bom:[B('Canopy fabric','Pongee 190T','1.6','m'),B('Ribs','Fiberglass frame set','1','set'),B('Shaft','Metal, black'),B('Handle','EVA'),B('Top tip','Metal ferrule'),B('Tips','Plastic rib tips','8','pc'),B('Sleeve','Matching fabric sleeve'),B('Polybag','Individual polybag')], pack:{...PACK_ACC,poly:'Individual polybag with sleeve',per:'24 pcs per carton'},
    cons:'Panels sewn and fixed to each rib tip\nPrint aligned across panel seams\nOpening mechanism tested 20 times per sample\nRust-proof frame parts\nCanopy tension even on all panels' },
  { id:'paperbag', name:'Paper bag', cat:'Packaging', sizes:ONE, sk:paperBag,
    fields:[F('paper','Paper','Kraft brown',['Kraft brown','Kraft white','Art card','Duplex board','Textured paper']),F('gsm','Paper GSM','170',['120','150','170','210','250','300']),F('lam','Lamination','None',['None','Matt lamination','Gloss lamination','Velvet lamination']),F('handle','Handle','Twisted paper',['Twisted paper','Flat paper','Cotton rope','Satin ribbon','PP rope','Die-cut']),F('print','Printing','2 Pantone',['CMYK offset','1 Pantone','2 Pantone','Screen print','Digital']),F('finish','Special finish','None',['None','Foil stamping','Spot UV','Embossing','Debossing']),F('bottom','Bottom','Bottom card reinforcement')],
    poms:[P('Width',30,0,0.3),P('Gusset',12,0,0.3),P('Height',40,0,0.3),P('Top fold',4,0,0.2),P('Handle length',40,0,1),P('Handle hole gap',10,0,0.3)],
    place:{'Front centre':['f',150,190,90],'Top fold':['f',150,91,60],'Side gusset':['b',150,180,40]}, methods:METH_PRINT,
    bom:[B('Paper','Kraft 170 GSM','1','sheet'),B('Handles','Twisted paper handle','2','pc'),B('Top fold card','Reinforcement card'),B('Bottom card','Grey board'),B('Adhesive','Hot-melt / cold glue')], pack:{...PACK_ACC,poly:'Flat packed, 25 per bundle',per:'250 pcs per carton'},
    cons:'Print registration within 0.5 mm\nHandles glued with patch inside top fold\nGusset folds crisp and centred\nGlue lines clean, no visible spill\nLoad test: carries 5 kg' },
  { id:'tote', name:'Tote bag', cat:'Bags', sizes:ONE, sk:tote,
    fields:[F('material','Material','Cotton canvas 12 oz',['Cotton canvas 10 oz','Cotton canvas 12 oz','Natural cotton 140 GSM','Jute','Juco (jute-cotton)','Non-woven 80 GSM','RPET']),F('lining','Lining','Unlined',['Unlined','Cotton lining','Laminated inside']),F('closure','Closure','Open top',['Open top','Snap button','Zip closure','Magnetic']),F('handle','Handles','Self-fabric handles',['Self-fabric handles','Cotton webbing','Leatherette']),F('gusset','Gusset','Bottom gusset 10 cm'),F('pocket','Pocket','Inner patch pocket')],
    poms:[P('Width',38,0,0.5),P('Height',42,0,0.5),P('Gusset',10,0,0.3),P('Handle length',60,0,1),P('Handle width',2.5,0,0.2),P('Inner pocket',15,0,0.3)],
    place:{'Front centre':['f',150,210,92],'Back centre':['b',150,210,92]}, methods:METH_BAG,
    bom:[B('Main fabric','Cotton canvas 12 oz','0.6','m'),B('Handles','Self fabric','2','pc'),B('Thread','Poly-poly 20s','1','cone/60'),B('Label','Woven brand label'),B('Polybag','Individual polybag')], pack:{...PACK_ACC,poly:'Folded flat, polybag',per:'100 pcs per carton'},
    cons:'Seams overlocked inside\nHandles box-X stitched\nTop hem 3 cm double turned\nPrint wash-fast, no cracking\nLoad test: carries 10 kg' },
  { id:'backpack', name:'Backpack', cat:'Bags', sizes:ONE, sk:backpack,
    fields:[F('material','Outer material','600D polyester',BAGMAT),F('lining','Lining','210D polyester'),F('laptop','Laptop compartment','Padded, fits 15.6 inch',['Padded, fits 14 inch','Padded, fits 15.6 inch','Padded, fits 17 inch','No laptop sleeve']),F('comp','Compartments','2 main + front organiser'),F('zip','Zippers','YKK #8 coil, matching pullers',['YKK #5 coil','YKK #8 coil, matching pullers','YKK #10 coil','Water-resistant zips','Metal zips']),F('back','Back panel','Padded airmesh',['Padded airmesh','Foam padded','Anti-theft hidden zip back']),F('straps','Shoulder straps','Padded, adjustable'),F('extra','Extras','USB port, trolley sleeve, bottle pocket',['USB port, trolley sleeve, bottle pocket','Anti-theft pocket','Rain cover','Key clip','RFID pocket','Reflective strip']),F('hw','Hardware','Gunmetal',HW),F('water','Water resistance','Water-resistant PU coating')],
    poms:[P('Height',45,0,0.5),P('Width',30,0,0.5),P('Depth',15,0,0.5),P('Capacity (L)',25,0,0),P('Laptop sleeve',38,0,0.5),P('Shoulder strap (max)',85,0,1),P('Strap width',7,0,0.3),P('Top handle',20,0,0.5)],
    place:{'Front pocket':['f',150,238,62],'Top front':['f',150,130,62],'Shoulder strap':['b',107,170,14]}, methods:METH_BAG,
    bom:bagBom('600D polyester',[B('Foam padding','10 mm EPE foam','0.4','m'),B('Airmesh','Back panel mesh','0.3','m'),B('Zippers','YKK #8 coil','3','pc'),B('Pullers','Metal pullers','6','pc'),B('Buckles','ITW / Duraflex 25 mm','2','pc')]), pack:PACK_ACC,
    cons:'Inside seams bound with binding tape\nStress points bartacked\nShoulder straps box-X stitched\nZip ends with leather stoppers\nLoad test: 15 kg for 30 min' },
  { id:'laptop', name:'Laptop bag', cat:'Bags', sizes:ONE, sk:laptopBag,
    fields:[F('style','Style','Briefcase',['Messenger','Briefcase','Sleeve','Convertible backpack']),F('material','Outer material','1680D ballistic nylon',BAGMAT),F('lining','Lining','210D polyester'),F('size','Laptop size','15.6 inch',['13 inch','14 inch','15.6 inch','17 inch']),F('padding','Padding','10 mm foam padding'),F('closure','Closure','Zip with lockable pullers',['Zip with lockable pullers','Flap with magnetic snap','Flap with buckle']),F('strap','Shoulder strap','Detachable padded strap'),F('hw','Hardware','Gunmetal',HW),F('extra','Extras','Trolley sleeve, pen holders')],
    poms:[P('Width',41,0,0.5),P('Height',30,0,0.5),P('Depth',8,0,0.3),P('Laptop sleeve',39,0,0.5),P('Handle drop',8,0,0.3),P('Shoulder strap (max)',140,0,2),P('Strap width',4,0,0.2)],
    place:{'Front pocket':['f',150,224,80],'Front top':['f',150,145,60],'Back':['b',150,250,70]}, methods:METH_BAG,
    bom:bagBom('1680D ballistic nylon',[B('Foam padding','10 mm EPE foam','0.4','m'),B('Zippers','YKK #8 coil','2','pc'),B('D-rings','Metal, gunmetal','2','pc'),B('Snap hooks','Metal, gunmetal','2','pc')]), pack:PACK_ACC,
    cons:'Laptop compartment fully padded\nHandles reinforced with base board\nPiping on all edges\nStress points bartacked\nLoad test: 8 kg' },
  { id:'duffel', name:'Duffel bag', cat:'Bags', sizes:ONE, sk:duffel,
    fields:[F('material','Outer material','600D polyester',BAGMAT),F('cap','Capacity','45 L'),F('comp','Compartments','Main + shoe compartment + wet pocket',['Main + shoe compartment + wet pocket','Main + 2 end pockets','Single main compartment']),F('base','Base','Water-proof PVC base'),F('straps','Straps','Detachable shoulder strap + grab handles'),F('zip','Main zip','YKK #10'),F('hw','Hardware','Gunmetal',HW)],
    poms:[P('Length',55,0,0.5),P('Height',30,0,0.5),P('Depth',28,0,0.5),P('Capacity (L)',45,0,0),P('Handle drop',15,0,0.5),P('Shoulder strap (max)',130,0,2),P('Shoe compartment',30,0,0.5)],
    place:{'Front centre':['f',150,190,60],'End panel':['b',150,190,56]}, methods:METH_BAG,
    bom:bagBom('600D polyester',[B('Base','PVC coated base','0.3','m'),B('Zippers','YKK #10 coil','2','pc'),B('D-rings','Metal','2','pc'),B('Snap hooks','Metal','2','pc'),B('Base board','PE board')]), pack:PACK_ACC,
    cons:'Handles run under the base for strength\nAll seams bound inside\nStress points bartacked\nShoe compartment with ventilation eyelets\nLoad test: 20 kg' },
  { id:'pouch', name:'Pouch / Kit', cat:'Bags', sizes:ONE, sk:pouch,
    fields:[F('use','Use','Travel / toiletry kit',['Travel / toiletry kit','Tech organiser','Pen pouch','Cosmetic pouch']),F('material','Material','600D polyester',BAGMAT),F('lining','Lining','Water-resistant PEVA'),F('closure','Closure','Zip, YKK #5'),F('loop','Loop','Wrist loop')],
    poms:[P('Width',22,0,0.3),P('Height',14,0,0.3),P('Depth',5,0,0.3),P('Zip length',20,0,0.3)],
    place:{'Front centre':['f',150,196,72],'Back':['b',150,190,72]}, methods:METH_BAG,
    bom:[B('Outer fabric','600D polyester','0.2','m'),B('Lining','PEVA','0.2','m'),B('Zipper','YKK #5 coil'),B('Puller','Metal'),B('Label','Woven label'),B('Polybag','Individual polybag')], pack:{...PACK_ACC,per:'100 pcs per carton'},
    cons:'Seams bound inside\nZip ends finished with tabs\nCorners boxed for shape\nSPI 8–10' },
  { id:'lanyard', name:'Lanyard', cat:'Accessories', sizes:ONE, sk:lanyard,
    fields:[F('material','Material','Polyester',['Polyester','Nylon','Satin','Woven','Tubular','RPET']),F('width','Width','20 mm',['10 mm','12 mm','15 mm','20 mm','25 mm']),F('print','Print','Sublimation',['Sublimation','Screen print','Woven-in','Heat transfer']),F('hook','Hook','Lobster hook',['Lobster hook','J-hook','Bulldog clip','Swivel hook']),F('safety','Safety','Safety breakaway'),F('holder','Card holder','PVC card holder',['None','PVC card holder','Hard plastic holder','Retractable reel'])],
    poms:[P('Length (loop)',90,0,1),P('Width (mm)',20,0,1),P('Card holder',10,0,0.2),P('Print repeat',8,0,0.5)],
    place:{'Strap (repeat)':['f',112,110,16],'Card':['f',160,285,40]}, methods:['Sublimation','Screen print','Woven-in','Heat transfer','Card print'],
    bom:[B('Strap','Polyester 20 mm','0.9','m'),B('Hook','Lobster hook'),B('Safety buckle','Plastic breakaway'),B('Crimp','Metal crimp'),B('Card holder','PVC'),B('Polybag','Individual polybag')], pack:{...PACK_ACC,per:'500 pcs per carton'},
    cons:'Print sharp on both sides, no bleed\nCrimp secure, pull test 5 kg\nBreakaway releases at the back of neck\nEdges heat cut, no fraying' },
  { id:'diary', name:'Diary / Notebook', cat:'Stationery', sizes:ONE, sk:diary,
    fields:[F('size','Size','A5',['A5','B5','A4','Pocket A6']),F('cover','Cover','PU leather',['PU leather','Hard bound printed','Fabric','Kraft','Cork']),F('binding','Binding','Sewn bound',['Sewn bound','Wire-o','Perfect bound']),F('paper','Inner paper','70 GSM maplitho'),F('pages','Pages','192'),F('ruling','Inside','Ruled',['Ruled','Dated 2027','Plain','Dotted']),F('extra','Extras','Elastic band, ribbon marker, pen loop')],
    poms:[P('Width',14.8,0,0.2),P('Height',21,0,0.2),P('Thickness',1.8,0,0.2),P('Pages',192,0,0),P('Logo area',8,0,0.2)],
    place:{'Front cover':['f',156,150,80],'Back cover':['b',156,230,50],'Spine':['f',90,160,12]}, methods:['Debossing','Foil stamping','UV print','Screen print','Laser engraving','Metal badge'],
    bom:[B('Cover','PU leather wrapped board'),B('Inner paper','70 GSM maplitho','96','sheets'),B('Elastic','Matching elastic band'),B('Ribbon','Satin ribbon marker'),B('Endpaper','Printed endpaper','2','pc'),B('Shrink wrap','Individual shrink wrap')], pack:{...PACK_ACC,poly:'Individual shrink wrap',per:'40 pcs per carton'},
    cons:'Book block sewn and glued\nCorners rounded 6 mm\nCover wrap tight, no bubbles\nDeboss depth even\nPages lie flat when open' },
  { id:'mug', name:'Coffee mug', cat:'Drinkware', sizes:ONE, sk:mug,
    fields:[F('material','Material','Ceramic',['Ceramic','Bone china','Stainless steel','Enamel','Glass']),F('cap','Capacity','330 ml'),F('finish','Finish','Glossy',['Glossy','Matt','Inner colour','Magic (heat change)']),F('print','Print','Sublimation',['Sublimation','Screen print','UV print','Decal']),F('safe','Use','Dishwasher and microwave safe'),F('box','Box','Individual gift box')],
    poms:[P('Capacity (ml)',330,0,10),P('Height',9.5,0,0.2),P('Diameter',8,0,0.2),P('Print area width',20,0,0.3),P('Print area height',8,0,0.3)],
    place:{'Front wrap':['f',142,184,80],'Back':['b',158,184,80]}, methods:['Sublimation','Screen print','UV print','Decal','Laser engraving'],
    bom:[B('Mug','Ceramic 330 ml'),B('Print','Sublimation transfer'),B('Gift box','Printed box'),B('Bubble wrap','Protective wrap')], pack:{...PACK_ACC,poly:'Bubble wrap + gift box',per:'36 pcs per carton'},
    cons:'Glaze even, no pin holes\nPrint wash-tested 50 cycles\nHandle firmly fused\nFood-grade, lead-free' },
  { id:'bottle', name:'Water bottle', cat:'Drinkware', sizes:ONE, sk:bottle,
    fields:[F('material','Material','Stainless steel 304 (double wall)',['Stainless steel 304 (double wall)','Aluminium','Tritan plastic','Glass','Copper']),F('cap','Capacity','750 ml'),F('insul','Insulation','Vacuum insulated: hot 12 h, cold 24 h'),F('lid','Lid','Screw cap',['Screw cap','Flip-top','Bamboo lid','Sports cap']),F('finish','Finish','Powder coat',['Powder coat','Glossy','Matt']),F('print','Branding','Laser engraving',['Laser engraving','UV print','Screen print','Wrap print']),F('box','Box','Individual gift box')],
    poms:[P('Capacity (ml)',750,0,10),P('Height',26,0,0.3),P('Diameter',7.3,0,0.2),P('Print area width',18,0,0.3),P('Print area height',10,0,0.3),P('Cap height',5,0,0.2)],
    place:{'Front':['f',150,200,70],'Back':['b',150,200,70]}, methods:METH_HARD,
    bom:[B('Bottle body','SS 304 double wall'),B('Lid','Screw cap with silicone seal'),B('Gift box','Printed box'),B('Polybag','Inner polybag')], pack:{...PACK_ACC,poly:'Polybag + gift box',per:'25 pcs per carton'},
    cons:'Leak test: inverted 24 h\nInsulation test as per spec\nPowder coat scratch-free\nFood-grade, BPA-free' }
];
const METHODS_ALL = [...new Set([...METH_APP, ...METH_BAG, ...METH_PRINT, ...METH_HARD])];
const STATUS = ['Draft','Sampling','Sample approved','In production','Completed'];

/* —— measurement callouts: [pom index, view, x1,y1,x2,y2] and scale [pom index, sketch units] for true-size artwork —— */
const SSD = [[0,'f',182,30,182,295],[1,'f',85,118,215,118],[2,'f',85,306,215,306],[3,'b',95,47,205,47],[4,'f',210,32,270,67],[5,'f',272,79,252,129],[7,'b',120,22,180,22],[8,'f',150,30,150,52]];
const LSD = [[0,'f',182,35,182,292],[1,'f',85,150,215,150],[2,'f',85,302,215,302],[3,'b',95,52,205,52],[4,'f',257,66,291,246],[5,'f',287,259,259,267]];
const DIMS = {
  tee:{ s:[1,130], d:SSD }, polo:{ s:[1,130], d:[...SSD.slice(0,6),[9,'f',136,48,136,108]] },
  sweat:{ s:[1,130], d:LSD }, hoodie:{ s:[1,130], d:[...LSD,[7,'b',202,3,202,52],[9,'f',100,194,200,194]] },
  jacket:{ s:[1,130], d:[...LSD,[7,'f',162,46,162,272]] },
  shirt:{ s:[2,130], d:[[1,'b',182,35,182,292],[2,'f',85,150,215,150],[3,'f',85,302,215,302],[4,'b',95,52,205,52],[5,'f',257,66,291,246]] },
  pants:{ s:[2,122], d:[[0,'f',88,10,212,10],[2,'f',89,100,211,100],[3,'f',152,126,217,126],[5,'f',162,306,224,306],[6,'f',158,114,170,292],[7,'f',234,40,246,292],[8,'f',118,40,118,108]] },
  apron:{ s:[2,160], d:[[0,'f',248,40,248,300],[1,'f',110,28,190,28],[2,'f',70,312,230,312]] },
  cap:{ s:[3,204], d:[[1,'f',256,66,256,205],[3,'f',48,268,252,268]] },
  umbrella:{ s:[0,250], d:[[0,'f',25,188,275,188],[1,'f',160,34,284,162],[2,'b',192,6,192,300]] },
  paperbag:{ s:[0,160], d:[[0,'f',70,312,230,312],[2,'f',244,80,244,300],[1,'b',120,312,180,312],[3,'f',56,80,56,102]] },
  tote:{ s:[0,150], d:[[0,'f',75,312,225,312],[1,'f',242,108,242,300],[3,'f',150,24,150,104]] },
  backpack:{ s:[1,150], d:[[0,'f',246,38,246,305],[1,'f',75,318,225,318]] },
  laptop:{ s:[0,220], d:[[0,'f',40,306,260,306],[1,'f',276,108,276,292],[4,'f',150,82,150,106]] },
  duffel:{ s:[0,220], d:[[0,'f',40,292,260,292],[1,'f',276,100,276,276],[2,'b',78,292,222,292]] },
  pouch:{ s:[0,180], d:[[0,'f',60,276,240,276],[1,'f',256,120,256,260],[3,'f',76,110,224,110]] },
  lanyard:{ s:null, d:[[0,'f',238,10,238,218]] },
  diary:{ s:[0,150], d:[[0,'f',80,306,230,306],[1,'f',246,36,246,292]] },
  mug:{ s:[2,120], d:[[1,'f',72,80,72,288],[2,'f',90,304,210,304]] },
  bottle:{ s:[2,112], d:[[1,'f',228,8,228,312],[2,'f',94,322,206,322]] }
};
const NOCONV = /\((ml|L|mm)\)|Number|Pages/;

/* —— design details: types, dropdown options, presets —— */
const DCAT = {
  'Fabric': [...KNIT, ...WOVEN, ...BAGMAT],
  'Texture / finish': ['Smooth jersey','Pique','Honeycomb pique','Waffle','Ribbed','Brushed (soft hand)','Peach finish','Melange','Slub','Heather','Matte','Glossy','Water-repellent coating'],
  'Neckline': ['Round neck, 1x1 rib 2 cm','Round neck, 2x2 rib','Crew neck, self-fabric binding','V-neck, 1x1 rib','Henley, 3-button placket','Mock neck'],
  'Collar design': ['Flat knit collar, plain','Flat knit collar with tipping','Self-fabric collar with stand','Mandarin / band collar','Button-down collar','Spread collar','Cutaway collar','Stand collar with zip'],
  'Tipping': ['Single tipping stripe on collar','Double tipping stripes on collar & cuffs','Contrast tipping on collar & cuffs','Jacquard tipping','Tipping on collar edge only'],
  'Placket': ['2-button placket, 14 cm','3-button placket, 16 cm','Concealed placket','Zip placket','Contrast inner placket tape','Box placket'],
  'Button': ['4-hole 16L, colour matched','4-hole 18L, colour matched','4-hole 18L, contrast','Shank button','Snap button','Engraved logo button','Mother-of-pearl','Wooden / coconut button'],
  'Stitch type': ['301 Lockstitch (single needle)','401 Chainstitch','504 3-thread overlock','514 4-thread overlock','406 Coverstitch (2-needle)','602 Coverstitch (top & bottom)','605 Flatlock','Double-needle topstitch 1/4"','Edge stitch 1/16"','Bartack','Box-X stitch'],
  'Seam finish': ['Overlocked','Bound seam','Flat-felled','French seam','Taped seam','Piped seam'],
  'Zipper': ['YKK #3 coil','YKK #5 coil','YKK #5 vislon, open end','YKK #8 coil','Metal zip, antique brass','Water-resistant zip','Invisible zip'],
  'Trims': ['Drawcord with metal aglets','Metal eyelets','Elastic 25 mm','Twill tape','Velcro','Buckle','D-ring','Piping','Rivets','Zip puller with logo','Reflective tape'],
  'Pocket': ['Kangaroo pocket','Patch pocket','Welt pocket','Zip pocket','Side seam pocket','Inner media pocket','Flap pocket'],
  'Cuff / hem': ['1x1 rib cuff','2x2 rib cuff','Double-needle hem 2 cm','Single-needle hem','Elastic cuff','Side slits with tennis tail','Drawcord hem'],
  'Main label': ['Woven damask label','Printed satin label','Heat transfer (tagless)','Leather / PU patch','Rubber patch','Woven loop label'],
  'Size label': ['Woven size label','Printed satin size label','Heat transfer size (tagless)','Size tab on side seam','Size printed with main label'],
  'Care label': ['Printed satin, side seam','Printed nylon tape','Heat transfer care label'],
  'Hang tag': ['Brand hang tag with string','Hang tag with safety pin','Kraft tag with jute string','Barcode / MRP sticker'],
  'Branding detail': ['Flat embroidery','3D puff embroidery','Applique','Screen print','DTF print','Puff print','Reflective print','Foil print','Debossing','Laser engraving'],
  'Packaging': ['Individual polybag','Gift box','Kraft box','Tissue wrap','Carton marking','Sticker on polybag'],
  'Other': []
};
const DLOC = ['Collar','Neck','Placket','Centre front','Left chest','Right chest','Left sleeve','Right sleeve','Sleeve cuffs','Collar & sleeve cuffs','Hem','Side seam','Inside back neck','Back yoke','Pocket','Front panel','Back panel','Handle','Strap','Zipper','Lining','Base','Whole product'];
const TOPSET = ['tee','polo','sweat','hoodie','jacket','shirt'];
const DSET = {
  tee: ['Fabric','Texture / finish','Neckline','Stitch type','Cuff / hem','Main label','Size label','Care label','Hang tag'],
  polo: ['Fabric','Texture / finish','Collar design','Tipping','Placket','Button','Stitch type','Main label','Size label','Hang tag'],
  sweat: ['Fabric','Texture / finish','Neckline','Cuff / hem','Stitch type','Main label','Size label','Hang tag'],
  hoodie: ['Fabric','Texture / finish','Trims','Pocket','Cuff / hem','Stitch type','Main label','Size label','Hang tag'],
  jacket: ['Fabric','Zipper','Pocket','Trims','Cuff / hem','Seam finish','Main label','Size label','Hang tag'],
  shirt: ['Fabric','Collar design','Button','Placket','Cuff / hem','Pocket','Stitch type','Main label','Size label'],
  pants: ['Fabric','Trims','Pocket','Cuff / hem','Stitch type','Main label','Size label'],
  _bag: ['Fabric','Texture / finish','Zipper','Trims','Seam finish','Main label','Packaging'],
  _other: ['Texture / finish','Branding detail','Main label','Packaging']
};
const DPRE = { // [spec source, default spec, location, pin for tops]
  'Fabric': [['spec.fabric','spec.material','spec.canopy','spec.paper','spec.cover'], '', 'Whole product', ['f',118,205]],
  'Texture / finish': [['spec.knit','spec.finish','spec.wash'], '', 'Whole product', ['f',182,205]],
  'Neckline': [['spec.neck'], '', 'Neck', ['f',150,47]],
  'Collar design': [['spec.collar'], '', 'Collar', ['f',168,46]],
  'Tipping': [[], 'Contrast tipping on collar & cuffs', 'Collar & sleeve cuffs', ['f',181,57]],
  'Placket': [['spec.placket'], '', 'Centre front', ['f',150,92]],
  'Button': [['spec.button'], '', 'Placket', ['f',150,66]],
  'Stitch type': [[], '406 Coverstitch (2-needle)', 'Hem & sleeve openings', ['f',100,286]],
  'Seam finish': [[], 'Bound seam', 'Inside seams', null],
  'Zipper': [['spec.zip','spec.closure'], '', 'Centre front', ['f',150,180]],
  'Trims': [['spec.cord','spec.hw'], '', '', null],
  'Pocket': [['spec.pocket'], '', 'Front', ['f',150,236]],
  'Cuff / hem': [['spec.cuff','spec.hem'], '', 'Sleeve cuffs & hem', ['f',150,286]],
  'Main label': [['pack.main'], '', 'Inside back neck', ['b',136,40]],
  'Size label': [['pack.size'], '', 'Inside back neck, under main label', ['b',164,40]],
  'Care label': [['pack.care'], '', 'Left side seam', ['f',212,240]],
  'Hang tag': [['pack.tag'], '', 'Main label / left sleeve', null],
  'Branding detail': [[], '', '', null],
  'Packaging': [['pack.poly'], '', '', null],
  'Other': [[], '', '', null]
};
