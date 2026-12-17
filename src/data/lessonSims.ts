import type { SimSceneSpec } from '../components/art/LabSimScene';

// The simulation of each of the 17 practical lessons. A student first does the experiment here step by step,
// then does the same steps for real in the lab, and then compares the two results.
//
// Every step has one button to press. Pressing it changes the picture and says what happened. When the step
// gives a reading, the display shows it and the student copies it into the box; when it gives an observation,
// the student chooses what they see. The numbers of each run are drawn at random once and kept.

export type Bi = { en: string; mn: string };
export type Values = Record<string, number>;

export interface SimReading {
  kind: 'reading';
  id: string;
  label: Bi;
  unit: Bi;
  /** Decimal places the reading is recorded to. */
  dp: number;
}

export interface SimChoice {
  kind: 'choice';
  id: string;
  label: Bi;
  options: Bi[];
  answer: (v: Values) => number;
}

export type SimRecord = SimReading | SimChoice;

/** A scene with the display's label still in both languages. */
export type SimScene = Omit<SimSceneSpec, 'meter'> & { meter?: { label: Bi; text: string } };

export interface SimStep {
  action: Bi;
  see: (v: Values) => Bi;
  scene: (v: Values) => SimScene;
  record?: SimRecord;
}

export interface LessonSim {
  make: (rand: () => number) => Values;
  start: (v: Values) => SimScene;
  steps: SimStep[];
  /** The quantity the experiment finds, worked out from the recorded readings. */
  result?: { label: Bi; unit: Bi; dp: number; calc: (r: Record<string, number>) => number; aim?: Bi };
  /** The conclusions chosen at the end. */
  conclude?: SimChoice[];
  /** The sample is drawn at random, so the real one may differ. Says which answer the observations point to. */
  unknown?: (answers: Record<string, number>) => number | null;
}

const bi = (en: string, mn: string): Bi => ({ en, mn });
const between = (rand: () => number, low: number, high: number) => low + (high - low) * rand();
const round = (x: number, dp: number) => Math.round(x * 10 ** dp) / 10 ** dp;
const toHalf = (x: number) => Math.round(x * 2) / 2;
const toDrop = (x: number) => Math.round(x * 20) / 20;
const pick = (rand: () => number, count: number) => Math.min(count - 1, Math.floor(rand() * count));

const units = {
  g: bi('g', 'г'),
  C: bi('°C', '°C'),
  cm3: bi('cm³', 'см³'),
  s: bi('s', 'с'),
  V: bi('V', 'V'),
  none: bi('', ''),
  conc: bi('mol/dm³', 'моль/дм³'),
  kJ: bi('kJ/mol', 'кЖ/моль'),
  percent: bi('%', '%'),
};

const meters = {
  balance: bi('BALANCE', 'ЖИНЛҮҮР'),
  thermometer: bi('THERMOMETER', 'ТЕРМОМЕТР'),
  burette: bi('BURETTE', 'БЮРЕТК'),
  stopwatch: bi('STOPWATCH', 'СЕКУНДОМЕР'),
  voltmeter: bi('VOLTMETER', 'ВОЛЬТМЕТР'),
  ph: bi('pH METER', 'pH МЕТР'),
  syringe: bi('GAS SYRINGE', 'ХИЙН ШПРИЦ'),
  led: bi('LED LAMP', 'LED ЧИЙДЭН'),
};

const reading = (id: string, en: string, mn: string, unit: Bi, dp: number): SimReading => ({ kind: 'reading', id, label: bi(en, mn), unit, dp });
const choice = (id: string, label: Bi, options: Bi[], answer: (v: Values) => number): SimChoice => ({ kind: 'choice', id, label, options, answer });

const col = {
  water: 'rgba(125, 211, 252, 0.28)',
  clear: 'rgba(186, 230, 253, 0.16)',
  blueCrystal: '#2563eb',
  whitePowder: '#e2e8f0',
  purple: 'rgba(126, 34, 206, 0.85)',
  paleGreen: 'rgba(190, 242, 100, 0.35)',
  palePink: 'rgba(244, 114, 182, 0.5)',
  red: 'rgba(185, 28, 28, 0.6)',
  deepRed: 'rgba(127, 29, 29, 0.92)',
  paleRed: 'rgba(248, 113, 113, 0.28)',
  paleBlueSolution: 'rgba(96, 165, 250, 0.45)',
  deepBlue: 'rgba(29, 78, 216, 0.85)',
  yellowGreen: 'rgba(163, 230, 53, 0.6)',
  orange: 'rgba(234, 88, 12, 0.7)',
  green: 'rgba(22, 163, 74, 0.6)',
  silver: '#cbd5e1',
  brickRed: '#b91c1c',
  bromine: 'rgba(194, 65, 12, 0.65)',
  violet: 'rgba(109, 40, 217, 0.75)',
  ferricYellow: 'rgba(250, 204, 21, 0.4)',
  ester: 'rgba(254, 249, 195, 0.35)',
};

const ppt = {
  paleBlue: '#93c5fd',
  dirtyGreen: '#3f6212',
  redBrown: '#9a3412',
  white: '#f8fafc',
  cream: '#fef3c7',
  yellow: '#facc15',
  orange: '#f97316',
};

const dissolves = [bi('It dissolves', 'Уусна'), bi('It does not dissolve', 'Уусахгүй хэвээр')];

// ---------- 1.1 Water of crystallisation ----------
const p1: LessonSim = {
  make: (rand) => {
    const m1 = round(between(rand, 14.5, 19.5), 2);
    const sample = round(between(rand, 2.5, 3.0), 2);
    const anhydrous = (sample * 159.61) / 249.69;
    return {
      m1,
      m2: round(m1 + sample, 2),
      m3: round(m1 + anhydrous + between(rand, 0.008, 0.02), 2),
      m4: round(m1 + anhydrous + between(rand, 0, 0.005), 2),
    };
  },
  start: () => ({ setup: 'balance', item: 'none', meter: { label: meters.balance, text: '0.00 g' } }),
  steps: [
    {
      action: bi('Weigh the empty crucible with its lid', 'Хоосон тигелийг тагтай нь жинлэх'),
      see: () => bi('The balance shows the mass of the empty crucible and lid.', 'Жинлүүр хоосон тигель, тагийн массыг заав.'),
      scene: (v) => ({ setup: 'balance', item: 'crucible', meter: { label: meters.balance, text: `${v.m1.toFixed(2)} g` } }),
      record: reading('m1', 'Empty crucible + lid, m1', 'Хоосон тигель + таг, m1', units.g, 2),
    },
    {
      action: bi('Add 2.50–3.00 g of blue crystals and weigh again', '2.50–3.00 г цэнхэр талст хийж дахин жинлэх'),
      see: () => bi('Blue crystals are now in the crucible.', 'Тигельд цэнхэр талст орлоо.'),
      scene: (v) => ({ setup: 'balance', item: 'crucible', solid: col.blueCrystal, meter: { label: meters.balance, text: `${v.m2.toFixed(2)} g` } }),
      record: reading('m2', 'Crucible + lid + crystals, m2', 'Тигель + таг + талст, m2', units.g, 2),
    },
    {
      action: bi('Heat gently for 4 min, then strongly for 6 min, lid slightly open', 'Тагийг бага зэрэг нээж, сул дөлөөр 4 мин, дараа нь хүчтэй дөлөөр 6 мин халаах'),
      see: () => bi('Steam leaves the crucible and the blue colour fades.', 'Тигелээс уур гарч, цэнхэр өнгө арилав.'),
      scene: () => ({ setup: 'heat', heat: true, steam: true, solid: col.whitePowder }),
      record: choice('colour', bi('What does the solid look like after heating?', 'Халаасны дараа хатуу бодис ямар харагдаж байна?'), [
        bi('Still blue crystals', 'Цэнхэр талст хэвээр'),
        bi('A white to grey powder', 'Цагаан саарал нунтаг'),
        bi('A black powder', 'Хар нунтаг'),
      ], () => 1),
    },
    {
      action: bi('Cool it in a desiccator for 5 min and weigh', 'Эксикаторт 5 мин хөргөөд жинлэх'),
      see: () => bi('The crucible is cool and back on the balance.', 'Тигель хөргөөд дахин жинлүүр дээр боллоо.'),
      scene: (v) => ({ setup: 'balance', item: 'crucible', solid: col.whitePowder, meter: { label: meters.balance, text: `${v.m3.toFixed(2)} g` } }),
      record: reading('m3', 'After first heating, m3', '1-р халаалтын дараа, m3', units.g, 2),
    },
    {
      action: bi('Heat strongly for 3 min more, cool and weigh again', 'Дахин 3 мин хүчтэй халааж, хөргөөд жинлэх'),
      see: (v) => {
        const d = Math.abs(v.m3 - v.m4).toFixed(2);
        return bi(`The two weighings differ by ${d} g, within 0.02 g: the mass is constant.`, `Хоёр жинлэлтийн зөрүү ${d} г, 0.02 г-аас бага тул масс тогтмол боллоо.`);
      },
      scene: (v) => ({ setup: 'balance', item: 'crucible', solid: col.whitePowder, meter: { label: meters.balance, text: `${v.m4.toFixed(2)} g` } }),
      record: reading('m4', 'After second heating, m4', '2-р халаалтын дараа, m4', units.g, 2),
    },
  ],
  result: {
    label: bi('x in CuSO4·xH2O', 'CuSO4·xH2O дахь x'),
    unit: units.none,
    dp: 2,
    calc: (r) => ((r.m2 - r.m4) / 18.02) / ((r.m4 - r.m1) / 159.61),
    aim: bi('Expected: about 5', 'Хүлээгдэх утга: ойролцоогоор 5'),
  },
};

// ---------- 2.1 Bonding from properties ----------
const solids = [bi('NaCl', 'NaCl'), bi('Stearic acid', 'Стеарины хүчил'), bi('SiO2', 'SiO2')];
const structures = [bi('Giant ionic', 'Аварга ионы'), bi('Simple molecular', 'Энгийн молекулын'), bi('Giant covalent', 'Аварга ковалент')];
const p2: LessonSim = {
  make: () => ({}),
  start: () => ({ setup: 'tubes', tubes: [{ precipitate: ppt.white, label: 'NaCl' }, { precipitate: ppt.white, label: 'C17H35COOH' }, { precipitate: ppt.white, label: 'SiO2' }] }),
  steps: [
    {
      action: bi('Warm each solid gently over a Bunsen flame', 'Хатуу бодис бүрийг Бунзены дөлөөр зөөлөн халаах'),
      see: () => bi('One of the solids melts quickly into a clear liquid.', 'Нэг бодис хурдан хайлж тунгалаг шингэн болов.'),
      scene: () => ({ setup: 'tubes', heat: true, tubes: [{ precipitate: ppt.white, label: 'NaCl' }, { fill: 'rgba(254,249,195,0.5)', label: 'C17H35COOH' }, { precipitate: ppt.white, label: 'SiO2' }] }),
      record: choice('melts', bi('Which solid melts easily?', 'Аль бодис амархан хайлав?'), solids, () => 1),
    },
    {
      action: bi('Flames out: shake a crystal of each with water, and with hexane', 'Галыг унтрааж, бодис бүрийг ус ба гексантай сэгсрэх'),
      see: () => bi('In water one solid dissolves; in hexane a different one dissolves; one dissolves in neither.', 'Усанд нэг бодис уусав; гександ өөр нэг нь уусав; нэг нь аль алинд нь уусахгүй.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.water, label: 'NaCl + H2O' }, { fill: col.water, precipitate: ppt.white, label: 'C17… + H2O' }, { fill: col.water, precipitate: ppt.white, label: 'SiO2 + H2O' }] }),
      record: choice('water', bi('Which solid dissolves in water?', 'Аль бодис усанд уусав?'), solids, () => 0),
    },
    {
      action: bi('Dip the electrodes into each water mixture and watch the LED', 'Усан холимог бүрт электрод дүрж, LED асах эсэхийг ажиглах'),
      see: () => bi('The LED lights brightly in only one of the mixtures.', 'LED зөвхөн нэг холимогт тод асав.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.water, label: 'NaCl ●' }, { fill: col.water, precipitate: ppt.white, label: 'C17… ○' }, { fill: col.water, precipitate: ppt.white, label: 'SiO2 ○' }], meter: { label: meters.led, text: 'NaCl ●' } }),
      record: choice('led', bi('In which mixture does the LED light?', 'LED аль холимогт асав?'), [...solids, bi('None of them', 'Аль нь ч биш')], () => 0),
    },
  ],
  conclude: [
    choice('naclType', bi('Structure of NaCl', 'NaCl-ийн бүтэц'), structures, () => 0),
    choice('stearicType', bi('Structure of stearic acid', 'Стеарины хүчлийн бүтэц'), structures, () => 1),
    choice('sio2Type', bi('Structure of SiO2', 'SiO2-ийн бүтэц'), structures, () => 2),
  ],
};

// ---------- 3.1 Enthalpy of neutralisation ----------
const p3: LessonSim = {
  make: (rand) => {
    const t0 = toHalf(between(rand, 19.5, 23));
    return { t0, t1: toHalf(t0 + between(rand, 6.3, 7.3)) };
  },
  start: () => ({ setup: 'cup', level: 0 }),
  steps: [
    {
      action: bi('Stand the polystyrene cup in a 250 cm³ beaker', 'Полистирол аягыг 250 см³ стакан дотор тавих'),
      see: () => bi('The cup stands firmly and cannot tip over.', 'Аяга тогтвортой зогсож, хөмрөхгүй боллоо.'),
      scene: () => ({ setup: 'cup', level: 0 }),
    },
    {
      action: bi('Pour 25.0 cm³ of 1.00 mol/dm³ HCl into the cup', 'Цилиндрээр 25.0 см³ 1.00 моль/дм³ HCl аяганд хийх'),
      see: () => bi('The acid is in the cup.', 'Хүчил аяганд орлоо.'),
      scene: () => ({ setup: 'cup', level: 0.45 }),
    },
    {
      action: bi('Stir with the thermometer and read the steady acid temperature', 'Термометрээр хутгаж, хүчлийн тогтвортой температурыг унших'),
      see: () => bi('The reading stays the same for 2.5 minutes.', '2.5 минутын турш заалт өөрчлөгдсөнгүй.'),
      scene: (v) => ({ setup: 'cup', level: 0.45, meter: { label: meters.thermometer, text: `${v.t0.toFixed(1)} °C` } }),
      record: reading('t0', 'Starting temperature', 'Эхний температур', units.C, 1),
    },
    {
      action: bi('Add 25.0 cm³ of 1.00 mol/dm³ NaOH, fit the lid and stir', '25.0 см³ 1.00 моль/дм³ NaOH нэмж, таглаад хутгах'),
      see: () => bi('The temperature rises quickly.', 'Температур хурдан өсөв.'),
      scene: (v) => ({ setup: 'cup', level: 0.85, meter: { label: meters.thermometer, text: `${(v.t0 + (v.t1 - v.t0) * 0.6).toFixed(1)} °C` } }),
    },
    {
      action: bi('Keep stirring and read the highest temperature', 'Хутгасаар, хамгийн их температурыг унших'),
      see: () => bi('The temperature reaches a peak, then starts to fall slowly.', 'Температур дээд цэгтээ хүрээд аажмаар буурч эхлэв.'),
      scene: (v) => ({ setup: 'cup', level: 0.85, meter: { label: meters.thermometer, text: `${v.t1.toFixed(1)} °C` } }),
      record: reading('t1', 'Highest temperature', 'Хамгийн их температур', units.C, 1),
    },
  ],
  result: {
    label: bi('ΔH of neutralisation', 'Саармагжилтын ΔH'),
    unit: units.kJ,
    dp: 1,
    calc: (r) => -((50.0 * 4.18 * (r.t1 - r.t0)) / 1000) / 0.025,
    aim: bi('Data book value: about −57 kJ/mol', 'Лавлах утга: ойролцоогоор −57 кЖ/моль'),
  },
};

// ---------- 4.1 Iron(II) with manganate(VII) ----------
const p4: LessonSim = {
  make: (rand) => {
    const v1 = toDrop(between(rand, 0, 1.5));
    const conc = between(rand, 0.09, 0.105);
    return { v1, v2: toDrop(v1 + conc * 250) };
  },
  start: () => ({ setup: 'titration', level: 0 }),
  steps: [
    {
      action: bi('Fill the burette with 0.0200 mol/dm³ KMnO4, remove the funnel and read it', 'Бюреткийг 0.0200 моль/дм³ KMnO4-оор дүүргэж, юүлүүрийг аваад унших'),
      see: () => bi('The burette is full of purple solution. Read the top of the meniscus, as KMnO4 is too dark to see the bottom.', 'Бюретк нил ягаан уусмалаар дүүрлээ. KMnO4 бараан тул менискийн дээд хэсгээр уншина.'),
      scene: (v) => ({ setup: 'titration', level: 1 - v.v1 / 50, fill2: col.purple, meter: { label: meters.burette, text: `${v.v1.toFixed(2)} cm³` } }),
      record: reading('v1', 'Initial burette reading', 'Бюреткийн эхний заалт', units.cm3, 2),
    },
    {
      action: bi('Pipette 25.0 cm³ of the iron(II) solution into the flask', '25.0 см³ төмөр(II)-ийн уусмалыг колбонд пипеткээр хийх'),
      see: () => bi('The solution in the flask is pale green.', 'Колбон дахь уусмал цайвар ногоон байна.'),
      scene: (v) => ({ setup: 'titration', level: 1 - v.v1 / 50, fill2: col.purple, fill: col.paleGreen }),
    },
    {
      action: bi('Add 20 cm³ of 1.0 mol/dm³ H2SO4', '20 см³ 1.0 моль/дм³ H2SO4 нэмэх'),
      see: () => bi('The acid is in excess, so the manganate(VII) is reduced to Mn²⁺.', 'Хүчил илүүдэл тул манганат(VII) Mn²⁺ болж ангижирна.'),
      scene: (v) => ({ setup: 'titration', level: 1 - v.v1 / 50, fill2: col.purple, fill: col.paleGreen }),
    },
    {
      action: bi('Run in KMnO4 while swirling, then add it drop by drop', 'KMnO4-ийг колбыг эргүүлж байгаад нэмж, төгсгөлд нь дусал дуслаар нэмэх'),
      see: () => bi('At first each drop loses its colour. Then one drop leaves a colour that does not fade.', 'Эхэндээ дусал бүрийн өнгө алга болж байв. Дараа нь нэг дусал арилахгүй өнгө үлдээв.'),
      scene: (v) => ({ setup: 'titration', level: 1 - v.v2 / 50, fill2: col.purple, fill: col.palePink }),
      record: choice('endColour', bi('What colour shows the end-point?', 'Төгсгөлийн цэгийг ямар өнгө заав?'), [
        bi('Dark green', 'Бараан ногоон'),
        bi('Pale pink that does not fade', 'Арилахгүй цайвар ягаан'),
        bi('Brown', 'Хүрэн'),
      ], () => 1),
    },
    {
      action: bi('Read the burette at the end-point', 'Төгсгөлийн цэг дээр бюреткийг унших'),
      see: () => bi('This is the final burette reading.', 'Энэ бол бюреткийн эцсийн заалт.'),
      scene: (v) => ({ setup: 'titration', level: 1 - v.v2 / 50, fill2: col.purple, fill: col.palePink, meter: { label: meters.burette, text: `${v.v2.toFixed(2)} cm³` } }),
      record: reading('v2', 'Final burette reading', 'Бюреткийн эцсийн заалт', units.cm3, 2),
    },
  ],
  result: {
    label: bi('Concentration of Fe²⁺', 'Fe²⁺-ийн концентраци'),
    unit: units.conc,
    dp: 4,
    calc: (r) => (5 * 0.02 * (r.v2 - r.v1)) / 25.0,
    aim: bi('Titre = final − initial; n(Fe²⁺) = 5 × n(MnO4⁻)', 'Титр = эцсийн − эхний; n(Fe²⁺) = 5 × n(MnO4⁻)'),
  },
};

// ---------- 5.1 Iron(III) thiocyanate equilibrium ----------
const compare = [bi('Deeper red', 'Илүү гүн улаан'), bi('No change', 'Өөрчлөлтгүй'), bi('Paler or colourless', 'Цайвар эсвэл өнгөгүй')];
const eqTubes = (t2: string, t3: string, t4: string) => [
  { fill: col.red, label: '1' },
  { fill: t2, label: '2' },
  { fill: t3, label: '3' },
  { fill: t4, label: '4' },
];
const p5: LessonSim = {
  make: () => ({}),
  start: () => ({ setup: 'tubes', tubes: [{ fill: col.water, label: 'H2O' }] }),
  steps: [
    {
      action: bi('Mix 5 cm³ FeCl3 and 5 cm³ KSCN into 100 cm³ water, share between 4 tubes', '100 см³ усанд 5 см³ FeCl3 ба 5 см³ KSCN хольж, 4 хоолойд хуваах'),
      see: () => bi('All four tubes are the same orange-red. Tube 1 is the reference.', 'Дөрвөн хоолой ижил улбар улаан. 1-р хоолой бол харьцуулах загвар.'),
      scene: () => ({ setup: 'tubes', tubes: eqTubes(col.red, col.red, col.red) }),
    },
    {
      action: bi('Tube 2: add 1 cm³ of FeCl3', '2-р хоолой: 1 см³ FeCl3 нэмэх'),
      see: () => bi('Compare tube 2 with tube 1.', '2-р хоолойг 1-р хоолойтой харьцуул.'),
      scene: () => ({ setup: 'tubes', tubes: eqTubes(col.deepRed, col.red, col.red) }),
      record: choice('t2', bi('Tube 2 compared with tube 1', '2-р хоолой 1-р хоолойтой харьцуулахад'), compare, () => 0),
    },
    {
      action: bi('Tube 3: add a small spatula measure of NaF', '3-р хоолой: бага зэрэг NaF нэмэх'),
      see: () => bi('Compare tube 3 with tube 1.', '3-р хоолойг 1-р хоолойтой харьцуул.'),
      scene: () => ({ setup: 'tubes', tubes: eqTubes(col.deepRed, col.clear, col.red) }),
      record: choice('t3', bi('Tube 3 compared with tube 1', '3-р хоолой 1-р хоолойтой харьцуулахад'), compare, () => 2),
    },
    {
      action: bi('Tube 4: stand it in a 60 °C water bath', '4-р хоолой: 60 °C-ийн усан халаагуурт тавих'),
      see: () => bi('Compare tube 4 with tube 1.', '4-р хоолойг 1-р хоолойтой харьцуул.'),
      scene: () => ({ setup: 'tubes', bath: '60 °C', tubes: eqTubes(col.deepRed, col.clear, col.paleRed) }),
      record: choice('t4', bi('Tube 4 compared with tube 1', '4-р хоолой 1-р хоолойтой харьцуулахад'), compare, () => 2),
    },
  ],
  conclude: [
    choice('dh', bi('The forward reaction is…', 'Шууд урвал нь…'), [bi('Endothermic (ΔH > 0)', 'Эндотерм (ΔH > 0)'), bi('Exothermic (ΔH < 0)', 'Экзотерм (ΔH < 0)')], () => 1),
  ],
};

// ---------- 6.1 Thiosulfate and acid ----------
const p6: LessonSim = {
  make: (rand) => {
    const t50 = round(between(rand, 22.5, 25.5), 1);
    return { t50, t30: round((t50 * 50) / 30 * between(rand, 0.97, 1.03), 1), t10: round(t50 * 5 * between(rand, 0.97, 1.05), 1) };
  },
  start: () => ({ setup: 'cross' }),
  steps: [
    {
      action: bi('Draw a bold cross on white card and stand the flask on it', 'Цагаан карт дээр бүдүүн X зурж, колбыг дээр нь тавих'),
      see: () => bi('You can see the cross clearly through the flask.', 'Колбоор X тод харагдаж байна.'),
      scene: () => ({ setup: 'cross' }),
    },
    {
      action: bi('Run 1: 50 cm³ Na2S2O3, add 5.0 cm³ HCl and start the stopwatch together', '1-р туршилт: 50 см³ Na2S2O3-д 5.0 см³ HCl нэмж, секундомерыг зэрэг асаах'),
      see: () => bi('The solution slowly turns cloudy pale yellow (sulfur forms).', 'Уусмал аажмаар цайвар шар булингартай болов (хүхэр үүсэв).'),
      scene: () => ({ setup: 'cross', cloud: 0.45, meter: { label: meters.stopwatch, text: '…' } }),
    },
    {
      action: bi('Look down through the flask; stop the watch when the cross disappears', 'Колбоор дээрээс харж, X алга болмогц секундомерыг зогсоох'),
      see: () => bi('The cross can no longer be seen.', 'X харагдахаа больсон.'),
      scene: (v) => ({ setup: 'cross', cloud: 1, meter: { label: meters.stopwatch, text: `${v.t50.toFixed(1)} s` } }),
      record: reading('t50', 'Time with 50 cm³ thiosulfate', '50 см³ тиосульфаттай хугацаа', units.s, 1),
    },
    {
      action: bi('Run 2: 30 cm³ Na2S2O3 + 20 cm³ water, repeat', '2-р туршилт: 30 см³ Na2S2O3 + 20 см³ ус-аар давтах'),
      see: () => bi('With less thiosulfate the cross takes longer to disappear.', 'Тиосульфат бага үед X удаан алга болов.'),
      scene: (v) => ({ setup: 'cross', cloud: 1, meter: { label: meters.stopwatch, text: `${v.t30.toFixed(1)} s` } }),
      record: reading('t30', 'Time with 30 cm³ thiosulfate', '30 см³ тиосульфаттай хугацаа', units.s, 1),
    },
    {
      action: bi('Run 3: 10 cm³ Na2S2O3 + 40 cm³ water, repeat', '3-р туршилт: 10 см³ Na2S2O3 + 40 см³ ус-аар давтах'),
      see: () => bi('This is the slowest run.', 'Энэ бол хамгийн удаан туршилт.'),
      scene: (v) => ({ setup: 'cross', cloud: 1, meter: { label: meters.stopwatch, text: `${v.t10.toFixed(1)} s` } }),
      record: reading('t10', 'Time with 10 cm³ thiosulfate', '10 см³ тиосульфаттай хугацаа', units.s, 1),
    },
  ],
  result: {
    label: bi('Time ratio t(10 cm³) ÷ t(50 cm³)', 'Хугацааны харьцаа t(10 см³) ÷ t(50 см³)'),
    unit: units.none,
    dp: 2,
    calc: (r) => r.t10 / r.t50,
    aim: bi('About 5 means rate ∝ [S2O3²⁻]: first order', 'Ойролцоогоор 5 бол хурд ∝ [S2O3²⁻]: нэгдүгээр эрэмбэ'),
  },
};

// ---------- 7.1 Metal ions with NaOH and NH3 ----------
const ionNames = [bi('Cu²⁺', 'Cu²⁺'), bi('Fe²⁺', 'Fe²⁺'), bi('Fe³⁺', 'Fe³⁺'), bi('Al³⁺', 'Al³⁺'), bi('Zn²⁺', 'Zn²⁺')];
const pptColours = [bi('Pale blue', 'Цайвар цэнхэр'), bi('Dirty green', 'Бохир ногоон'), bi('Red-brown', 'Улаан хүрэн'), bi('White', 'Цагаан'), bi('No precipitate', 'Тунадас үүсээгүй')];
const ammoniaExcess = [bi('It dissolves to a colourless solution', 'Уусаж өнгөгүй уусмал болно'), bi('It dissolves to a deep blue solution', 'Уусаж гүн цэнхэр уусмал болно'), bi('It does not dissolve', 'Уусахгүй хэвээр')];
// For each ion: precipitate colour with NaOH, dissolves in excess NaOH (0) or not (1), colour with NH3, result in excess NH3.
const ionTests = [
  [0, 1, 0, 1],
  [1, 1, 1, 2],
  [2, 1, 2, 2],
  [3, 0, 3, 2],
  [3, 0, 3, 0],
];
const ionPpt = [ppt.paleBlue, ppt.dirtyGreen, ppt.redBrown, ppt.white, ppt.white];
const p7: LessonSim = {
  make: (rand) => ({ ion: pick(rand, ionTests.length) }),
  start: () => ({ setup: 'tubes', tubes: [{ fill: col.clear, label: 'NaOH' }, { fill: col.clear, label: 'NH3' }] }),
  steps: [
    {
      action: bi('Add NaOH(aq) drop by drop to 1 cm³ of the unknown', '1 см³ үл мэдэгдэх уусмалд NaOH(aq)-ийг дусал дуслаар нэмэх'),
      see: () => bi('Look at the bottom of the first tube.', '1-р хоолойн ёроолыг хар.'),
      scene: (v) => ({ setup: 'tubes', tubes: [{ fill: col.clear, precipitate: ionPpt[v.ion], label: 'NaOH' }, { fill: col.clear, label: 'NH3' }] }),
      record: choice('naoh', bi('Colour of the precipitate with NaOH', 'NaOH-тай үүссэн тунадасны өнгө'), pptColours, (v) => ionTests[v.ion][0]),
    },
    {
      action: bi('Keep adding NaOH(aq) until it is in excess', 'NaOH(aq)-ийг илүүдэл болтол нэмэх'),
      see: () => bi('Look again at the first tube.', '1-р хоолойг дахин хар.'),
      scene: (v) => ({
        setup: 'tubes',
        tubes: [{ fill: col.clear, precipitate: ionTests[v.ion][1] === 0 ? undefined : ionPpt[v.ion], label: 'NaOH' }, { fill: col.clear, label: 'NH3' }],
      }),
      record: choice('naohExcess', bi('In excess NaOH the precipitate…', 'Илүүдэл NaOH-д тунадас…'), dissolves, (v) => ionTests[v.ion][1]),
    },
    {
      action: bi('Fresh 1 cm³ of the unknown: add NH3(aq) drop by drop', 'Шинэ 1 см³ үл мэдэгдэх уусмалд NH3(aq)-ыг дусал дуслаар нэмэх'),
      see: () => bi('Look at the bottom of the second tube.', '2-р хоолойн ёроолыг хар.'),
      scene: (v) => ({
        setup: 'tubes',
        tubes: [{ fill: col.clear, precipitate: ionTests[v.ion][1] === 0 ? undefined : ionPpt[v.ion], label: 'NaOH' }, { fill: col.clear, precipitate: ionPpt[v.ion], label: 'NH3' }],
      }),
      record: choice('nh3', bi('Colour of the precipitate with NH3', 'NH3-тай үүссэн тунадасны өнгө'), pptColours, (v) => ionTests[v.ion][2]),
    },
    {
      action: bi('Keep adding NH3(aq) until it is in excess', 'NH3(aq)-ыг илүүдэл болтол нэмэх'),
      see: () => bi('Look again at the second tube.', '2-р хоолойг дахин хар.'),
      scene: (v) => {
        const end = ionTests[v.ion][3];
        return {
          setup: 'tubes',
          tubes: [
            { fill: col.clear, precipitate: ionTests[v.ion][1] === 0 ? undefined : ionPpt[v.ion], label: 'NaOH' },
            { fill: end === 1 ? col.deepBlue : col.clear, precipitate: end === 2 ? ionPpt[v.ion] : undefined, label: 'NH3' },
          ],
        };
      },
      record: choice('nh3Excess', bi('In excess NH3 the precipitate…', 'Илүүдэл NH3-д тунадас…'), ammoniaExcess, (v) => ionTests[v.ion][3]),
    },
  ],
  conclude: [choice('ion', bi('Which ion is in the unknown?', 'Үл мэдэгдэх уусмалд аль ион байна?'), ionNames, (v) => v.ion)],
  unknown: (a) => {
    const found = ionTests.findIndex((t) => t[0] === a.naoh && t[1] === a.naohExcess && t[2] === a.nh3 && t[3] === a.nh3Excess);
    return found < 0 ? null : found;
  },
};

// ---------- 8.1 Halide ions ----------
const halides = [bi('Cl⁻', 'Cl⁻'), bi('Br⁻', 'Br⁻'), bi('I⁻', 'I⁻')];
const silverPpt = [ppt.white, ppt.cream, ppt.yellow];
const halideTests = [
  [0, 0, 0],
  [1, 1, 0],
  [2, 1, 1],
];
const p8: LessonSim = {
  make: (rand) => ({ x: pick(rand, 3) }),
  start: () => ({ setup: 'tubes', tubes: [{ fill: col.clear, label: '?' }] }),
  steps: [
    {
      action: bi('Add 5 drops of dilute HNO3, then 5 drops of AgNO3(aq)', '5 дусал шингэрүүлсэн HNO3, дараа нь 5 дусал AgNO3(aq) нэмэх'),
      see: () => bi('A precipitate forms. Look at its colour.', 'Тунадас үүсэв. Өнгийг нь хар.'),
      scene: (v) => ({ setup: 'tubes', tubes: [{ fill: col.clear, precipitate: silverPpt[v.x], label: '?' }] }),
      record: choice('colour', bi('Colour of the precipitate', 'Тунадасны өнгө'), [bi('White', 'Цагаан'), bi('Cream', 'Цөцгий өнгөтэй'), bi('Yellow', 'Шар'), bi('No precipitate', 'Тунадас үүсээгүй')], (v) => halideTests[v.x][0]),
    },
    {
      action: bi('Split it in two. Add dilute NH3(aq) to the first part', 'Хоёр хувааж, эхний хэсэгт шингэрүүлсэн NH3(aq) нэмэх'),
      see: () => bi('Look at the first tube.', '1-р хоолойг хар.'),
      scene: (v) => ({
        setup: 'tubes',
        tubes: [{ fill: col.clear, precipitate: halideTests[v.x][1] === 0 ? undefined : silverPpt[v.x], label: 'NH3 (dil.)' }, { fill: col.clear, precipitate: silverPpt[v.x], label: '' }],
      }),
      record: choice('dilute', bi('In dilute NH3 the precipitate…', 'Шингэрүүлсэн NH3-д тунадас…'), dissolves, (v) => halideTests[v.x][1]),
    },
    {
      action: bi('In the fume cupboard, add concentrated NH3(aq) to the second part', 'Хийн шүүгээнд хоёр дахь хэсэгт өтгөн NH3(aq) нэмэх'),
      see: () => bi('Look at the second tube.', '2-р хоолойг хар.'),
      scene: (v) => ({
        setup: 'tubes',
        tubes: [
          { fill: col.clear, precipitate: halideTests[v.x][1] === 0 ? undefined : silverPpt[v.x], label: 'NH3 (dil.)' },
          { fill: col.clear, precipitate: halideTests[v.x][2] === 0 ? undefined : silverPpt[v.x], label: 'NH3 (conc.)' },
        ],
      }),
      record: choice('conc', bi('In concentrated NH3 the precipitate…', 'Өтгөн NH3-д тунадас…'), dissolves, (v) => halideTests[v.x][2]),
    },
  ],
  conclude: [choice('halide', bi('Which halide ion is present?', 'Аль галогенид ион байна?'), halides, (v) => v.x)],
  unknown: (a) => {
    const found = halideTests.findIndex((t) => t[0] === a.colour && t[1] === a.dilute && t[2] === a.conc);
    return found < 0 ? null : found;
  },
};

// ---------- 9.1 Halogenoalkanes ----------
const haloTubes = (iodo?: string, bromo?: string, chloro?: string) => [
  { fill: col.clear, precipitate: chloro, label: 'C4H9Cl' },
  { fill: col.clear, precipitate: bromo, label: 'C4H9Br' },
  { fill: col.clear, precipitate: iodo, label: 'C4H9I' },
];
const p9: LessonSim = {
  make: (rand) => ({ tI: Math.round(between(rand, 18, 30)), tBr: Math.round(between(rand, 130, 175)) }),
  start: () => ({ setup: 'tubes', tubes: haloTubes() }),
  steps: [
    {
      action: bi('Put 2 cm³ ethanol + 1 cm³ AgNO3 in 3 tubes and warm them at 50 °C for 3 min', '3 хоолойд 2 см³ этанол + 1 см³ AgNO3 хийж, 50 °C-т 3 мин халаах'),
      see: () => bi('All three tubes are at the same temperature.', 'Гурван хоолой ижил температуртай боллоо.'),
      scene: () => ({ setup: 'tubes', bath: '50 °C', tubes: haloTubes() }),
    },
    {
      action: bi('Add 3 drops of each halogenoalkane at the same moment and start the stopwatch', 'Галогеналкан бүрээс 3 дусал зэрэг нэмж, секундомер асаах'),
      see: () => bi('Watch the tubes for the first cloudiness.', 'Аль хоолой эхэлж булингартахыг ажигла.'),
      scene: () => ({ setup: 'tubes', bath: '50 °C', tubes: haloTubes(), meter: { label: meters.stopwatch, text: '0 s' } }),
    },
    {
      action: bi('Stop the clock at the first precipitate', 'Эхний тунадас гармагц хугацааг тэмдэглэх'),
      see: () => bi('A yellow precipitate appears in the 1-iodobutane tube.', '1-иодбутантай хоолойд шар тунадас гарав.'),
      scene: (v) => ({ setup: 'tubes', bath: '50 °C', tubes: haloTubes(ppt.yellow), meter: { label: meters.stopwatch, text: `${v.tI} s` } }),
      record: reading('tI', 'Time for 1-iodobutane', '1-иодбутаны хугацаа', units.s, 0),
    },
    {
      action: bi('Keep watching and record the next precipitate', 'Үргэлжлүүлэн ажиглаж, дараагийн тунадасны хугацааг тэмдэглэх'),
      see: () => bi('A cream precipitate appears in the 1-bromobutane tube.', '1-бромбутантай хоолойд цөцгий өнгийн тунадас гарав.'),
      scene: (v) => ({ setup: 'tubes', bath: '50 °C', tubes: haloTubes(ppt.yellow, ppt.cream), meter: { label: meters.stopwatch, text: `${v.tBr} s` } }),
      record: reading('tBr', 'Time for 1-bromobutane', '1-бромбутаны хугацаа', units.s, 0),
    },
    {
      action: bi('Watch the last tube for 15 minutes', 'Сүүлийн хоолойг 15 минут ажиглах'),
      see: () => bi('After 15 minutes the 1-chlorobutane tube has hardly changed.', '15 минутын дараа ч 1-хлорбутантай хоолой бараг өөрчлөгдсөнгүй.'),
      scene: () => ({ setup: 'tubes', bath: '50 °C', tubes: haloTubes(ppt.yellow, ppt.cream, 'rgba(248,250,252,0.35)'), meter: { label: meters.stopwatch, text: '900 s' } }),
      record: choice('chloro', bi('What happens with 1-chlorobutane?', '1-хлорбутанд юу болов?'), [bi('A yellow precipitate forms fast', 'Шар тунадас хурдан үүсэв'), bi('Little or no white precipitate', 'Цагаан тунадас маш бага эсвэл үүсээгүй')], () => 1),
    },
  ],
  result: {
    label: bi('How many times faster: t(Br) ÷ t(I)', 'Хэд дахин хурдан: t(Br) ÷ t(I)'),
    unit: units.none,
    dp: 1,
    calc: (r) => r.tBr / r.tI,
    aim: bi('C–I is the weakest bond, so 1-iodobutane is fastest', 'C–I холбоо хамгийн сул тул 1-иодбутан хамгийн хурдан'),
  },
};

// ---------- 10.1 Alcohols, aldehydes and ketones ----------
const p10: LessonSim = {
  make: () => ({}),
  start: () => ({ setup: 'tubes', tubes: [{ fill: col.orange, label: '1°' }, { fill: col.orange, label: '2°' }, { fill: col.orange, label: '3°' }] }),
  steps: [
    {
      action: bi('Add a 1°, 2° and 3° alcohol to acidified K2Cr2O7 and warm for 3 min', 'Хүчиллэг K2Cr2O7-д 1°, 2°, 3° спирт нэмж, 3 мин халаах'),
      see: () => bi('Two tubes change colour; one does not.', 'Хоёр хоолой өнгөө өөрчилж, нэг нь өөрчлөгдсөнгүй.'),
      scene: () => ({ setup: 'tubes', bath: '60 °C', tubes: [{ fill: col.green, label: '1°' }, { fill: col.green, label: '2°' }, { fill: col.orange, label: '3°' }] }),
      record: choice('tertiary', bi('Which tube stays orange?', 'Аль хоолой улбар шар хэвээр үлдэв?'), [bi('Primary', 'Анхдагч (1°)'), bi('Secondary', 'Хоёрдогч (2°)'), bi('Tertiary', 'Гуравдагч (3°)')], () => 2),
    },
    {
      action: bi('Make Tollens’ reagent: AgNO3, 1 drop NaOH, then NH3 until the precipitate just dissolves', 'Толленсийн урвалж бэлтгэх: AgNO3, 1 дусал NaOH, дараа нь тунадас уустал NH3'),
      see: () => bi('The brown precipitate dissolves and the solution is clear.', 'Хүрэн тунадас уусаж, уусмал тунгалаг боллоо.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.clear, label: 'Tollens' }] }),
    },
    {
      action: bi('Add 5 drops of ethanal and stand it in hot water without shaking', '5 дусал этаналь нэмж, сэгсрэлгүй халуун усанд тавих'),
      see: () => bi('Look at the inside wall of the tube.', 'Хоолойн дотор ханыг хар.'),
      scene: () => ({ setup: 'tubes', bath: '60 °C', tubes: [{ fill: col.clear, coating: col.silver, label: 'Tollens' }] }),
      record: choice('tollens', bi('What forms with Tollens’ reagent?', 'Толленсийн урвалжтай юу үүсэв?'), [bi('No change', 'Өөрчлөлтгүй'), bi('A silver mirror', 'Мөнгөн толь')], () => 1),
    },
    {
      action: bi('Mix Fehling’s A and B, add 5 drops of ethanal and heat in boiling water', 'Фелингийн A ба B-г хольж, 5 дусал этаналь нэмээд буцалж буй усанд халаах'),
      see: () => bi('Look at the colour and the bottom of the tube.', 'Өнгө болон хоолойн ёроолыг хар.'),
      scene: () => ({ setup: 'tubes', bath: '100 °C', tubes: [{ fill: col.clear, coating: col.silver, label: 'Tollens' }, { fill: col.paleBlueSolution, precipitate: col.brickRed, label: 'Fehling' }] }),
      record: choice('fehling', bi('What happens with Fehling’s solution?', 'Фелингийн уусмалтай юу болов?'), [bi('A brick-red precipitate', 'Тоосгон улаан тунадас'), bi('It stays blue', 'Цэнхэр хэвээр')], () => 0),
    },
  ],
  conclude: [choice('carbonyl', bi('Ethanal is…', 'Этаналь бол…'), [bi('An aldehyde', 'Альдегид'), bi('A ketone', 'Кетон')], () => 0)],
};

// ---------- 11.1 Hess's law ----------
const p11: LessonSim = {
  make: (rand) => {
    const t1 = round(between(rand, 19.5, 22.5), 1);
    const t3 = round(between(rand, 19.5, 22.5), 1);
    return {
      t1,
      mA: round(between(rand, 2.95, 3.05), 2),
      t2: round(t1 - between(rand, 8.6, 9.6), 1),
      t3,
      mB: round(between(rand, 2.45, 2.55), 2),
      t4: round(t3 + between(rand, 4.9, 5.6), 1),
    };
  },
  start: () => ({ setup: 'cup', level: 0 }),
  steps: [
    {
      action: bi('Pour 30.0 cm³ of 2.0 mol/dm³ HCl into the cup and read the temperature', '30.0 см³ 2.0 моль/дм³ HCl аяганд хийж, температурыг унших'),
      see: () => bi('This is the starting temperature T1.', 'Энэ бол эхний температур T1.'),
      scene: (v) => ({ setup: 'cup', level: 0.5, meter: { label: meters.thermometer, text: `${v.t1.toFixed(1)} °C` } }),
      record: reading('t1', 'T1, before NaHCO3', 'T1, NaHCO3-ээс өмнө', units.C, 1),
    },
    {
      action: bi('Weigh about 3.00 g of NaHCO3', 'Ойролцоогоор 3.00 г NaHCO3 жинлэх'),
      see: () => bi('Record the exact mass.', 'Яг массыг нь тэмдэглэ.'),
      scene: (v) => ({ setup: 'balance', item: 'vial', fill: ppt.white, meter: { label: meters.balance, text: `${v.mA.toFixed(2)} g` } }),
      record: reading('mA', 'Mass of NaHCO3', 'NaHCO3-ийн масс', units.g, 2),
    },
    {
      action: bi('Add the NaHCO3 to the acid, stir and read the lowest temperature', 'NaHCO3-ийг хүчилд хийж хутгаад, хамгийн бага температурыг унших'),
      see: () => bi('Strong fizzing, and the temperature falls: this reaction takes in heat.', 'Хүчтэй хөөсөрч, температур буурав: энэ урвал дулаан шингээнэ.'),
      scene: (v) => ({ setup: 'cup', level: 0.55, bubbles: true, meter: { label: meters.thermometer, text: `${v.t2.toFixed(1)} °C` } }),
      record: reading('t2', 'T2, lowest temperature', 'T2, хамгийн бага температур', units.C, 1),
    },
    {
      action: bi('Use a new cup with 30.0 cm³ of the acid and read the temperature', 'Шинэ аяганд 30.0 см³ хүчил хийж, температурыг унших'),
      see: () => bi('This is the starting temperature T3.', 'Энэ бол эхний температур T3.'),
      scene: (v) => ({ setup: 'cup', level: 0.5, meter: { label: meters.thermometer, text: `${v.t3.toFixed(1)} °C` } }),
      record: reading('t3', 'T3, before Na2CO3', 'T3, Na2CO3-ээс өмнө', units.C, 1),
    },
    {
      action: bi('Weigh about 2.50 g of anhydrous Na2CO3', 'Ойролцоогоор 2.50 г усгүй Na2CO3 жинлэх'),
      see: () => bi('Record the exact mass.', 'Яг массыг нь тэмдэглэ.'),
      scene: (v) => ({ setup: 'balance', item: 'vial', fill: ppt.white, meter: { label: meters.balance, text: `${v.mB.toFixed(2)} g` } }),
      record: reading('mB', 'Mass of Na2CO3', 'Na2CO3-ийн масс', units.g, 2),
    },
    {
      action: bi('Add the Na2CO3 to the acid, stir and read the highest temperature', 'Na2CO3-ийг хүчилд хийж хутгаад, хамгийн их температурыг унших'),
      see: () => bi('Steady fizzing, and the temperature rises: this reaction gives out heat.', 'Жигд хөөсөрч, температур өсөв: энэ урвал дулаан ялгаруулна.'),
      scene: (v) => ({ setup: 'cup', level: 0.55, bubbles: true, meter: { label: meters.thermometer, text: `${v.t4.toFixed(1)} °C` } }),
      record: reading('t4', 'T4, highest temperature', 'T4, хамгийн их температур', units.C, 1),
    },
  ],
  result: {
    label: bi('ΔH = 2ΔH1 − ΔH2', 'ΔH = 2ΔH1 − ΔH2'),
    unit: units.kJ,
    dp: 1,
    calc: (r) => {
      const dh1 = (30 * 4.18 * (r.t1 - r.t2)) / 1000 / (r.mA / 84.01);
      const dh2 = -((30 * 4.18 * (r.t4 - r.t3)) / 1000) / (r.mB / 105.99);
      return 2 * dh1 - dh2;
    },
    aim: bi('Data book value: about +91 kJ/mol', 'Лавлах утга: ойролцоогоор +91 кЖ/моль'),
  },
};

// ---------- 12.1 Zinc–copper cell ----------
const p12: LessonSim = {
  make: (rand) => {
    const e1 = round(between(rand, 1.07, 1.1), 2);
    return { e1, e2: round(e1 - between(rand, 0.025, 0.035), 2) };
  },
  start: () => ({ setup: 'cell', fill: col.clear, fill2: col.paleBlueSolution }),
  steps: [
    {
      action: bi('Rub the zinc and copper strips with emery paper', 'Цайр, зэсийн хавтгайг зүлгүүрээр үрэх'),
      see: () => bi('Both strips show bright, clean metal.', 'Хоёр хавтгай гялалзсан цэвэр металл боллоо.'),
      scene: () => ({ setup: 'cell', fill: col.clear, fill2: col.paleBlueSolution }),
    },
    {
      action: bi('Stand Zn in 1.00 mol/dm³ ZnSO4 and Cu in 1.00 mol/dm³ CuSO4', 'Zn-ийг 1.00 моль/дм³ ZnSO4-д, Cu-г 1.00 моль/дм³ CuSO4-д дүрэх'),
      see: () => bi('Each metal stands in a solution of its own ions.', 'Металл бүр өөрийн ионы уусмалд байна.'),
      scene: () => ({ setup: 'cell', fill: col.clear, fill2: col.paleBlueSolution }),
    },
    {
      action: bi('Join the beakers with filter paper soaked in KNO3 (salt bridge)', 'KNO3-д норгосон шүүлтүүр цаасаар стакануудыг холбох (давсны гүүр)'),
      see: () => bi('The salt bridge completes the circuit between the solutions.', 'Давсны гүүр уусмалуудын хоорондох хэлхээг битүүрүүлэв.'),
      scene: () => ({ setup: 'cell', bridge: true, fill: col.clear, fill2: col.paleBlueSolution }),
    },
    {
      action: bi('Connect the voltmeter (red on Cu, black on Zn) and read the EMF', 'Вольтметрийн улааныг Cu, харыг Zn-д холбож EMF унших'),
      see: () => bi('The voltmeter shows the cell EMF.', 'Вольтметр элементийн EMF-ийг заав.'),
      scene: (v) => ({ setup: 'cell', bridge: true, fill: col.clear, fill2: col.paleBlueSolution, meter: { label: meters.voltmeter, text: `${v.e1.toFixed(2)} V` } }),
      record: reading('e1', 'EMF with 1.00 mol/dm³ CuSO4', '1.00 моль/дм³ CuSO4-тэй EMF', units.V, 2),
    },
    {
      action: bi('Replace the CuSO4 with a 10 times more dilute solution and read again', 'CuSO4-ийг 10 дахин шингэн уусмалаар сольж дахин унших'),
      see: () => bi('The paler copper solution gives a slightly smaller EMF.', 'Цайвар зэсийн уусмалтай үед EMF бага зэрэг буурав.'),
      scene: (v) => ({ setup: 'cell', bridge: true, fill: col.clear, fill2: 'rgba(96,165,250,0.2)', meter: { label: meters.voltmeter, text: `${v.e2.toFixed(2)} V` } }),
      record: reading('e2', 'EMF with 0.100 mol/dm³ CuSO4', '0.100 моль/дм³ CuSO4-тэй EMF', units.V, 2),
    },
  ],
  result: {
    label: bi('Fall in EMF on diluting CuSO4', 'CuSO4 шингэлэхэд EMF-ийн бууралт'),
    unit: units.V,
    dp: 2,
    calc: (r) => r.e1 - r.e2,
    aim: bi('The Nernst equation predicts 0.03 V', 'Нернстийн тэгшитгэлээр 0.03 V'),
  },
};

// ---------- 13.1 pH curve and Ka ----------
const p13: LessonSim = {
  make: (rand) => {
    const conc = between(rand, 0.095, 0.105);
    const pKa = between(rand, 4.72, 4.8);
    return { veq: toDrop(conc * 250), pHhalf: round(pKa, 2), ph0: round(0.5 * (pKa - Math.log10(conc)), 2) };
  },
  start: () => ({ setup: 'ph', level: 1 }),
  steps: [
    {
      action: bi('Calibrate the pH meter with the pH 4.00 and pH 7.00 buffers', 'pH метрийг pH 4.00 ба pH 7.00 буферээр тохируулах'),
      see: () => bi('The meter now reads the buffers correctly.', 'Метр буферүүдийг зөв заадаг боллоо.'),
      scene: () => ({ setup: 'ph', level: 1, meter: { label: meters.ph, text: '7.00' } }),
    },
    {
      action: bi('Pipette 25.0 cm³ of ethanoic acid into the beaker and read the pH', '25.0 см³ этаны хүчлийг стаканд пипеткээр хийж, pH унших'),
      see: () => bi('This is the pH before any alkali is added.', 'Энэ бол шүлт нэмэхээс өмнөх pH.'),
      scene: (v) => ({ setup: 'ph', level: 1, fill: col.water, meter: { label: meters.ph, text: v.ph0.toFixed(2) } }),
      record: reading('ph0', 'pH of the acid', 'Хүчлийн pH', units.none, 2),
    },
    {
      action: bi('Add 0.100 mol/dm³ NaOH 1.0 cm³ at a time, then 0.1 cm³ near the jump', '0.100 моль/дм³ NaOH-ийг 1.0 см³-ээр, огцом үсрэлтийн орчим 0.1 см³-ээр нэмэх'),
      see: (v) => bi(`The pH rises slowly, then jumps sharply near ${v.veq.toFixed(2)} cm³.`, `pH аажим өсөж, ${v.veq.toFixed(2)} см³-ийн орчимд огцом үсрэв.`),
      scene: (v) => ({ setup: 'ph', level: 1 - v.veq / 50, fill: col.water, meter: { label: meters.burette, text: `${v.veq.toFixed(2)} cm³` } }),
      record: reading('veq', 'Equivalence volume V_eq', 'Эквивалент эзлэхүүн V_eq', units.cm3, 2),
    },
    {
      action: bi('Read the pH on your curve at half the equivalence volume', 'Муруйгаасаа эквивалент эзлэхүүний хагаст харгалзах pH-ийг унших'),
      see: (v) => bi(`At ${(v.veq / 2).toFixed(2)} cm³ half the acid is neutralised, so pH = pKa.`, `${(v.veq / 2).toFixed(2)} см³-т хүчлийн хагас нь саармагжсан тул pH = pKa.`),
      scene: (v) => ({ setup: 'ph', level: 1 - v.veq / 100, fill: col.water, meter: { label: meters.ph, text: v.pHhalf.toFixed(2) } }),
      record: reading('pHhalf', 'pH at ½V_eq', '½V_eq үеийн pH', units.none, 2),
    },
  ],
  result: {
    label: bi('Ka (× 10⁻⁵)', 'Ka (× 10⁻⁵)'),
    unit: units.conc,
    dp: 2,
    calc: (r) => 10 ** -r.pHhalf * 1e5,
    aim: bi('Data book value: 1.74 × 10⁻⁵ mol/dm³', 'Лавлах утга: 1.74 × 10⁻⁵ моль/дм³'),
  },
};

// ---------- 14.1 Hydrogen peroxide and a gas syringe ----------
const p14: LessonSim = {
  make: (rand) => {
    const vInf = Math.round(between(rand, 80, 90));
    const k = between(rand, 0.0155, 0.0175);
    return { vInf, v60: Math.round(vInf * (1 - Math.exp(-60 * k))), v120: Math.round(vInf * (1 - Math.exp(-120 * k))) };
  },
  start: () => ({ setup: 'syringe', level: 0 }),
  steps: [
    {
      action: bi('Clamp the gas syringe and join it to the flask with an airtight bung', 'Хийн шприцийг бэхэлж, колботой битүү бөглөөгөөр холбох'),
      see: () => bi('The apparatus is sealed: no gas can escape.', 'Төхөөрөмж битүү боллоо: хий алдагдахгүй.'),
      scene: () => ({ setup: 'syringe', level: 0, meter: { label: meters.syringe, text: '0 cm³' } }),
    },
    {
      action: bi('Put 8.0 cm³ of H2O2 and 17 cm³ of water in the flask', 'Колбонд 8.0 см³ H2O2 ба 17 см³ ус хийх'),
      see: () => bi('25 cm³ of dilute hydrogen peroxide is in the flask.', 'Колбонд 25 см³ шингэрүүлсэн устөрөгчийн хэт исэл байна.'),
      scene: () => ({ setup: 'syringe', level: 0, fill: col.water }),
    },
    {
      action: bi('Add 0.10 g of MnO2, push in the bung and start the stopwatch', '0.10 г MnO2 нэмж, бөглөөг хийгээд секундомер асаах'),
      see: () => bi('The black powder swirls and fine bubbles of oxygen form.', 'Хар нунтаг эргэлдэж, хүчилтөрөгчийн жижиг бөмбөлөг үүсэв.'),
      scene: () => ({ setup: 'syringe', level: 0.05, fill: col.water, solid: '#111827', bubbles: true }),
    },
    {
      action: bi('Read the gas volume at 60 s', '60 с-ийн үеийн хийн эзлэхүүнийг унших'),
      see: () => bi('The plunger has moved out.', 'Поршень гадагш хөдөлсөн.'),
      scene: (v) => ({ setup: 'syringe', level: v.v60 / 100, fill: col.water, solid: '#111827', bubbles: true, meter: { label: meters.syringe, text: `${v.v60} cm³` } }),
      record: reading('v60', 'Volume at 60 s', '60 с-ийн эзлэхүүн', units.cm3, 0),
    },
    {
      action: bi('Read the gas volume at 120 s', '120 с-ийн үеийн хийн эзлэхүүнийг унших'),
      see: () => bi('The plunger moves more slowly now.', 'Поршень одоо удаан хөдөлж байна.'),
      scene: (v) => ({ setup: 'syringe', level: v.v120 / 100, fill: col.water, solid: '#111827', bubbles: true, meter: { label: meters.syringe, text: `${v.v120} cm³` } }),
      record: reading('v120', 'Volume at 120 s', '120 с-ийн эзлэхүүн', units.cm3, 0),
    },
    {
      action: bi('Wait until the plunger stops and read the final volume V∞', 'Поршень зогстол хүлээж, эцсийн эзлэхүүн V∞-ийг унших'),
      see: () => bi('No more gas is given off.', 'Хий цаашид ялгарахаа больсон.'),
      scene: (v) => ({ setup: 'syringe', level: v.vInf / 100, fill: col.water, solid: '#111827', meter: { label: meters.syringe, text: `${v.vInf} cm³` } }),
      record: reading('vInf', 'Final volume V∞', 'Эцсийн эзлэхүүн V∞', units.cm3, 0),
    },
  ],
  result: {
    label: bi('Half-life t½ from the 60 s reading', '60 с-ийн заалтаас олсон хагас задралын хугацаа t½'),
    unit: units.s,
    dp: 0,
    calc: (r) => (Math.LN2 * 60) / Math.log(r.vInf / (r.vInf - r.v60)),
    aim: bi('About 42 s; the same half-life all the way means first order', 'Ойролцоогоор 42 с; хагас задралын хугацаа тогтмол бол нэгдүгээр эрэмбэ'),
  },
};

// ---------- 15.1 Ligand exchange on copper(II) ----------
const p15: LessonSim = {
  make: () => ({}),
  start: () => ({ setup: 'tubes', tubes: [{ fill: col.clear, label: 'NH3' }, { fill: col.clear, label: 'HCl' }] }),
  steps: [
    {
      action: bi('Put 2 cm³ of 0.1 mol/dm³ CuSO4 in each of two tubes', 'Хоёр хоолойд 2 см³ 0.1 моль/дм³ CuSO4 хийх'),
      see: () => bi('Look at the colour of the solution.', 'Уусмалын өнгийг хар.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.paleBlueSolution, label: 'NH3' }, { fill: col.paleBlueSolution, label: 'HCl' }] }),
      record: choice('start', bi('Colour of [Cu(H2O)6]²⁺', '[Cu(H2O)6]²⁺-ийн өнгө'), [bi('Yellow-green', 'Шар ногоон'), bi('Pale blue', 'Цайвар цэнхэр'), bi('Deep blue', 'Гүн цэнхэр')], () => 1),
    },
    {
      action: bi('Tube 1: add concentrated NH3 one drop at a time', '1-р хоолой: өтгөн NH3-ыг дусал дуслаар нэмэх'),
      see: () => bi('Look at the bottom of tube 1.', '1-р хоолойн ёроолыг хар.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.paleBlueSolution, precipitate: ppt.paleBlue, label: 'NH3' }, { fill: col.paleBlueSolution, label: 'HCl' }] }),
      record: choice('drops', bi('What forms first?', 'Эхлээд юу үүсэв?'), [bi('A pale blue precipitate', 'Цайвар цэнхэр тунадас'), bi('A white precipitate', 'Цагаан тунадас'), bi('No change', 'Өөрчлөлтгүй')], () => 0),
    },
    {
      action: bi('Keep adding NH3 until it is in excess', 'NH3-ыг илүүдэл болтол нэмэх'),
      see: () => bi('Look at tube 1 again.', '1-р хоолойг дахин хар.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.deepBlue, label: 'NH3' }, { fill: col.paleBlueSolution, label: 'HCl' }] }),
      record: choice('excess', bi('In excess NH3…', 'Илүүдэл NH3-д…'), [bi('The precipitate stays', 'Тунадас хэвээр'), bi('It dissolves to a deep blue solution', 'Уусаж гүн цэнхэр уусмал болно')], () => 1),
    },
    {
      action: bi('Tube 2: add concentrated HCl drop by drop', '2-р хоолой: өтгөн HCl-ийг дусал дуслаар нэмэх'),
      see: () => bi('Look at the colour of tube 2.', '2-р хоолойн өнгийг хар.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.deepBlue, label: 'NH3' }, { fill: col.yellowGreen, label: 'HCl' }] }),
      record: choice('chloride', bi('Colour with concentrated HCl', 'Өтгөн HCl-тэй өнгө'), [bi('Deep blue', 'Гүн цэнхэр'), bi('Colourless', 'Өнгөгүй'), bi('Yellow-green', 'Шар ногоон')], () => 2),
    },
    {
      action: bi('Add water to tube 2', '2-р хоолойд ус нэмэх'),
      see: () => bi('Look at tube 2 again.', '2-р хоолойг дахин хар.'),
      scene: () => ({ setup: 'tubes', tubes: [{ fill: col.deepBlue, label: 'NH3' }, { fill: col.paleBlueSolution, label: 'HCl + H2O' }] }),
      record: choice('water', bi('After adding water…', 'Ус нэмсний дараа…'), [bi('The blue colour comes back', 'Цэнхэр өнгө эргэж ирэв'), bi('It stays yellow-green', 'Шар ногоон хэвээр')], () => 0),
    },
  ],
  conclude: [
    choice('why', bi('Why does water bring the blue back?', 'Яагаад ус нэмэхэд цэнхэр болов?'), [
      bi('Copper hydroxide precipitates', 'Зэсийн гидроксид тунадасжина'),
      bi('The equilibrium moves left and [Cu(H2O)6]²⁺ forms again', 'Тэнцвэр зүүн тийш шилжиж [Cu(H2O)6]²⁺ дахин үүснэ'),
    ], () => 1),
  ],
};

// ---------- 16.1 Ethyl ethanoate ----------
const p16: LessonSim = {
  make: (rand) => ({ bp: Math.round(between(rand, 76.6, 77.4)), mass: round(between(rand, 16.5, 20), 1) }),
  start: () => ({ setup: 'reflux' }),
  steps: [
    {
      action: bi('Put 25 cm³ ethanol and 20 cm³ glacial ethanoic acid in a pear-shaped flask', 'Лийр хэлбэрийн колбонд 25 см³ этанол ба 20 см³ мөсөн этаны хүчил хийх'),
      see: () => bi('There is a sharp smell of vinegar.', 'Цууны хурц үнэр гарч байна.'),
      scene: () => ({ setup: 'reflux', fill: col.clear }),
    },
    {
      action: bi('Cool and swirl while adding 5 cm³ of concentrated H2SO4 slowly; add anti-bumping granules', 'Хөргөж эргүүлэн байж 5 см³ өтгөн H2SO4 аажмаар нэмэх; буцалгах чулуу хийх'),
      see: () => bi('The acid catalyst is mixed in safely.', 'Хүчил катализаторыг аюулгүй хольсон.'),
      scene: () => ({ setup: 'reflux', fill: col.clear }),
    },
    {
      action: bi('Fit a reflux condenser and boil gently for 25 min', 'Буцаах хөргөгч угсарч, 25 мин зөөлөн буцалгах'),
      see: () => bi('The mixture boils, and the vapour condenses and runs back into the flask.', 'Холимог буцалж, уур хөргөгчид өтгөрөөд колбо руу буцаж урсав.'),
      scene: () => ({ setup: 'reflux', fill: col.ester, bubbles: true }),
      record: choice('smell', bi('How has the smell changed?', 'Үнэр хэрхэн өөрчлөгдөв?'), [bi('Still sharp vinegar', 'Цууны хурц үнэр хэвээр'), bi('Sweet and fruity, like pear drops', 'Чихэрлэг жимсний үнэр')], () => 1),
    },
    {
      action: bi('Change to distillation and collect the liquid boiling at 74–79 °C', 'Нэрэх угсралт болгож, 74–79 °C-т буцлах шингэнийг цуглуулах'),
      see: () => bi('The thermometer stays steady while the ester distils over.', 'Эфир нэрэгдэх үед термометр тогтвортой байв.'),
      scene: (v) => ({ setup: 'distil', fill: col.ester, fill2: col.ester, bubbles: true, meter: { label: meters.thermometer, text: `${v.bp} °C` } }),
      record: reading('bp', 'Boiling temperature of the distillate', 'Нэрмэлийн буцлах температур', units.C, 0),
    },
    {
      action: bi('Shake with Na2CO3(aq) in a separating funnel, releasing the pressure often', 'Хуваах юүлүүрт Na2CO3(aq)-тай сэгсэрч, даралтыг байнга гаргах'),
      see: () => bi('Two layers form. Run off the aqueous layer and dry the ester.', 'Хоёр давхарга үүсэв. Усан давхаргыг асгаж, эфирийг хатаана.'),
      scene: () => ({ setup: 'funnel', layers: [col.ester, col.water] }),
      record: choice('layer', bi('Which layer is the ester?', 'Эфир аль давхаргад байна?'), [bi('The bottom layer', 'Доод давхарга'), bi('The top layer', 'Дээд давхарга')], () => 1),
    },
    {
      action: bi('Weigh the pure, dry ester', 'Цэвэр, хуурай эфирийг жинлэх'),
      see: () => bi('Record the mass of ester you made.', 'Гарган авсан эфирийн массыг тэмдэглэ.'),
      scene: (v) => ({ setup: 'balance', item: 'vial', fill: col.ester, meter: { label: meters.balance, text: `${v.mass.toFixed(1)} g` } }),
      record: reading('mass', 'Mass of pure ester', 'Цэвэр эфирийн масс', units.g, 1),
    },
  ],
  result: {
    label: bi('Percentage yield (theoretical 30.8 g)', 'Гарцын хувь (онолын 30.8 г)'),
    unit: units.percent,
    dp: 1,
    calc: (r) => (r.mass / 30.8) * 100,
    aim: bi('Ethanoic acid is the limiting reagent', 'Этаны хүчил хязгаарлагч урвалж'),
  },
};

// ---------- 17.1 Unknown functional group ----------
const groups = [bi('C=C (alkene)', 'C=C (алкен)'), bi('–COOH (carboxylic acid)', '–COOH (карбоксилын хүчил)'), bi('C=O (aldehyde or ketone)', 'C=O (альдегид эсвэл кетон)'), bi('Phenol', 'Фенол')];
// For each group: bromine water, NaHCO3, 2,4-DNPH, FeCl3.
const groupTests = [
  [0, 1, 1, 1],
  [2, 0, 1, 1],
  [2, 1, 0, 1],
  [1, 1, 1, 0],
];
const groupTubes = (v: Values, done: number) => {
  const t = groupTests[v.g];
  const tubes = [
    { fill: col.bromine, label: 'Br₂' },
    { fill: col.clear, label: 'NaHCO₃' },
    { fill: 'rgba(251,146,60,0.25)', label: 'DNPH' },
    { fill: col.ferricYellow, label: 'FeCl₃' },
  ] as { fill: string; label: string; precipitate?: string; bubbles?: boolean }[];
  if (done >= 1 && t[0] !== 2) tubes[0] = { fill: col.clear, label: 'Br₂', precipitate: t[0] === 1 ? ppt.white : undefined };
  if (done >= 2 && t[1] === 0) tubes[1] = { fill: col.clear, label: 'NaHCO₃', bubbles: true };
  if (done >= 3 && t[2] === 0) tubes[2] = { fill: 'rgba(251,146,60,0.25)', label: 'DNPH', precipitate: ppt.orange };
  if (done >= 4 && t[3] === 0) tubes[3] = { fill: col.violet, label: 'FeCl₃' };
  return tubes;
};
const p17: LessonSim = {
  make: (rand) => ({ g: pick(rand, groups.length) }),
  start: (v) => ({ setup: 'tubes', tubes: groupTubes(v, 0) }),
  steps: [
    {
      action: bi('Add 5 drops of bromine water to the sample and shake', 'Сорьцонд 5 дусал бромын ус нэмж сэгсрэх'),
      see: () => bi('Look at the first tube.', '1-р хоолойг хар.'),
      scene: (v) => ({ setup: 'tubes', tubes: groupTubes(v, 1) }),
      record: choice('bromine', bi('Bromine water…', 'Бромын ус…'), [bi('Turns colourless', 'Өнгөгүй болно'), bi('Turns colourless with a white precipitate', 'Өнгөгүй болж цагаан тунадас үүснэ'), bi('Stays orange-brown', 'Улбар хүрэн хэвээр')], (v) => groupTests[v.g][0]),
    },
    {
      action: bi('Fresh sample: add 1 cm³ of saturated NaHCO3', 'Шинэ сорьцонд 1 см³ ханасан NaHCO3 нэмэх'),
      see: () => bi('Look at the second tube.', '2-р хоолойг хар.'),
      scene: (v) => ({ setup: 'tubes', tubes: groupTubes(v, 2) }),
      record: choice('bicarbonate', bi('With NaHCO3…', 'NaHCO3-тай…'), [bi('It fizzes (CO2)', 'Хөөсөрч хий ялгарна (CO2)'), bi('No change', 'Өөрчлөлтгүй')], (v) => groupTests[v.g][1]),
    },
    {
      action: bi('Fresh sample: add 1 cm³ of 2,4-DNPH and shake', 'Шинэ сорьцонд 1 см³ 2,4-DNPH нэмж сэгсрэх'),
      see: () => bi('Look at the third tube.', '3-р хоолойг хар.'),
      scene: (v) => ({ setup: 'tubes', tubes: groupTubes(v, 3) }),
      record: choice('dnph', bi('With 2,4-DNPH…', '2,4-DNPH-тай…'), [bi('An orange precipitate', 'Улбар шар тунадас'), bi('No change', 'Өөрчлөлтгүй')], (v) => groupTests[v.g][2]),
    },
    {
      action: bi('Fresh sample: add 3 drops of neutral FeCl3', 'Шинэ сорьцонд 3 дусал саармаг FeCl3 нэмэх'),
      see: () => bi('Look at the fourth tube.', '4-р хоолойг хар.'),
      scene: (v) => ({ setup: 'tubes', tubes: groupTubes(v, 4) }),
      record: choice('ferric', bi('With FeCl3…', 'FeCl3-тай…'), [bi('A violet colour', 'Нил ягаан өнгө'), bi('No change (stays yellow)', 'Өөрчлөлтгүй (шар хэвээр)')], (v) => groupTests[v.g][3]),
    },
  ],
  conclude: [choice('group', bi('Which functional group is present?', 'Аль функциональ бүлэг байна?'), groups, (v) => v.g)],
  unknown: (a) => {
    const found = groupTests.findIndex((t) => t[0] === a.bromine && t[1] === a.bicarbonate && t[2] === a.dnph && t[3] === a.ferric);
    return found < 0 ? null : found;
  },
};

export const lessonSims: Record<string, LessonSim> = {
  p1_1: p1,
  p2_1: p2,
  p3_1: p3,
  p4_1: p4,
  p5_1: p5,
  p6_1: p6,
  p7_1: p7,
  p8_1: p8,
  p9_1: p9,
  p10_1: p10,
  p11_1: p11,
  p12_1: p12,
  p13_1: p13,
  p14_1: p14,
  p15_1: p15,
  p16_1: p16,
  p17_1: p17,
};

/** Every reading and choice of a simulation, in order: those of the steps, then the conclusions. */
export const simRecords = (sim: LessonSim): SimRecord[] => [
  ...sim.steps.flatMap((step) => (step.record ? [step.record] : [])),
  ...(sim.conclude ?? []),
];
