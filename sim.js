// ---- Same Incident? simulation core: scenarios, engines, scoring ----
const SIM = (() => {
  // seeded random
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // ---------- Scenarios ----------
  // loc in metres on a local grid (x east, y south). t in seconds from 14:00:00.
  const S = [];

  S.push({
    id: 'van', name: 'Black van, blue door',
    blurb: 'Three callers and one radio unit describe one getaway car differently. One clue came in 20 minutes earlier, on the non-emergency line.',
    streets: [
      { a: [-150, 0], b: [1150, 0], n: 'Main St' },
      { a: [-150, -300], b: [1150, -300], n: 'Oak Ave' },
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => ({ a: [i * 100, -360], b: [i * 100, 110], n: i === 4 ? '4th' : i === 6 ? '6th' : i === 9 ? '9th' : '' }))
    ],
    box: [-150, -370, 1150, 130],
    incidents: { I1: 'Pharmacy break-in, getaway car', I2: 'Parked SUV, unrelated' },
    reports: [
      { id: 'a0', t: 0, src: 'AVA', who: 'AVA · non-emergency', addr: 'Main St & 4th', loc: [445, 34], itype: 'suspicious',
        veh: { color: 'black', kind: 'sedan', marks: ['blue door'], state: 'moving' },
        text: 'A black sedan with a mismatched blue door keeps circling the block by the pharmacy. Looks like they are checking the parked cars.',
        sum: 'Black sedan, blue door, circling Main & 4th', truth: 'I1', veh_id: 'V1' },
      { id: 'a1', t: 1200, src: '911', who: 'Caller A', addr: 'Main St & 4th', loc: [400, 0], itype: 'burglary', cad: '#1140',
        veh: { color: 'black', kind: 'van', marks: [], state: 'fleeing', dir: [1, 0] },
        text: 'Someone just smashed the pharmacy window on Main and 4th and jumped into a black van. They went east on Main.',
        sum: 'Pharmacy break-in, black van fleeing east', truth: 'I1', veh_id: 'V1',
        facts: [{ id: 'f_ava', text: 'Earlier AVA report: a black sedan with a blue door was circling this block 20 min ago', manual: null }] },
      { id: 'a2', t: 1290, src: '911', who: 'Caller B', addr: 'Main St & 9th', loc: [900, 0], itype: 'flee',
        veh: { color: 'black', kind: 'sedan', marks: ['blue door'], state: 'fleeing', dir: [1, 0] },
        text: 'A black car, like a sedan, with a blue passenger door just ran the red light at Main and 9th going east really fast.',
        sum: 'Black sedan, blue door, ran light at Main & 9th eastbound', truth: 'I1', veh_id: 'V1',
        facts: [{ id: 'f_door', text: 'black sedan with a blue passenger door seen at Main & 9th, eastbound', manual: 180 }] },
      { id: 'a3', t: 1320, src: 'Radio', who: 'Unit 12', addr: 'Main St & 6th', loc: [600, 0], itype: 'patrol', ref: '#1140',
        veh: { color: 'black', kind: 'van', marks: [], state: 'searching' },
        text: 'Unit 12, on Main at 6th on the pharmacy call. Still looking for a black van, nothing yet.',
        sum: 'Unit 12 searching for a black van', truth: 'I1', veh_id: 'V1', searching: true,
        facts: [{ id: 'f_stale', text: 'Unit 12 is searching for a van. Latest evidence says sedan with a blue door', manual: null }] },
      { id: 'a4', t: 1350, src: '911', who: 'Caller C', addr: 'Oak Ave near 4th', loc: [450, -300], itype: 'suspicious',
        veh: { color: 'black', kind: 'suv', marks: [], state: 'parked' },
        text: 'There is a black SUV parked outside my house on Oak, it has been there all night and I do not know whose it is.',
        sum: 'Black SUV parked on Oak since last night', truth: 'I2', veh_id: 'V2' }
    ]
  });

  S.push({
    id: 'decoy', name: 'The decoy',
    blurb: 'Two black sedans, 60 metres and 2½ minutes apart. One is a getaway car. The other has a driver who needs an ambulance.',
    streets: [
      { a: [-100, 0], b: [800, 0], n: 'Elm St' },
      { a: [200, -260], b: [200, 220], n: '2nd St' },
      { a: [420, -260], b: [420, 220], n: '4th St' },
      { a: [640, -260], b: [640, 220], n: 'Park Ave' },
      { a: [-100, -220], b: [800, -220], n: '' }
    ],
    park: [660, -240, 140, 460],
    box: [-100, -270, 820, 240],
    incidents: { I1: 'Corner-store robbery', I2: 'Unresponsive driver, medical' },
    pauseAt: 'd1',
    reports: [
      { id: 'd0', t: 0, src: '911', who: 'Caller 1', addr: 'Elm St & 2nd', loc: [200, 0], itype: 'robbery', cad: '#2207',
        veh: { color: 'black', kind: 'sedan', marks: [], state: 'fleeing', dir: [1, 0] },
        text: 'The corner store at Elm and 2nd just got robbed. The guy took off in a black sedan toward the park.',
        sum: 'Robbery, black sedan fleeing toward the park', truth: 'I1' },
      { id: 'd1', t: 150, src: '911', who: 'Caller 2', addr: 'Elm St near 2nd', loc: [250, 30], itype: 'medical', cad: '#2208',
        veh: { color: 'black', kind: 'sedan', marks: [], state: 'parked' },
        text: 'There is a black sedan parked on Elm near 2nd and the man inside is not moving. I think he is having a medical emergency.',
        sum: 'Parked black sedan, driver not moving', truth: 'I2',
        facts: [{ id: 'f_med', text: 'Unresponsive driver in a parked car on Elm near 2nd: send EMS', manual: 180 }] },
      { id: 'd2', t: 200, src: '911', who: 'Caller 3', addr: 'Elm St & 4th', loc: [430, -8], itype: 'flee',
        veh: { color: 'black', kind: 'sedan', marks: ['no plates'], state: 'fleeing', dir: [1, 0] },
        text: 'A black sedan with no plates just flew past me on Elm at 4th, heading for the park.',
        sum: 'Black sedan, no plates, Elm & 4th toward the park', truth: 'I1',
        facts: [{ id: 'f_plates', text: 'getaway car may have no plates, still heading toward Park Ave', manual: 180 }] },
      { id: 'd3', t: 260, src: 'Radio', who: 'Unit 7', addr: 'Park Ave', loc: [640, 60], itype: 'patrol', ref: '#2207',
        veh: { color: 'black', kind: 'sedan', marks: ['no plates'], state: 'stopped' },
        text: 'Unit 7 on the robbery. I have a black sedan, no plates, stopped on Park Ave. Holding.',
        sum: 'Unit 7 stopped a black sedan with no plates', truth: 'I1' },
      { id: 'd4', t: 320, src: '911', who: 'Caller 4', addr: 'Elm St near 2nd', loc: [242, 24], itype: 'medical',
        veh: { color: 'black', kind: 'sedan', marks: [], state: 'parked' },
        text: 'I am with the man in the black car on Elm. He is breathing but he will not wake up.',
        sum: 'Driver breathing but will not wake up', truth: 'I2',
        facts: [{ id: 'f_breath', text: 'Patient breathing, unresponsive: update EMS', manual: 180 }] }
    ]
  });

  S.push({
    id: 'eastwest', name: 'East or West',
    blurb: 'The caller says East Main. The dispatch record says West Main. The fire engine follows the record.',
    streets: [
      { a: [-700, 0], b: [700, 0], n: 'Main St' },
      { a: [0, -220], b: [0, 220], n: 'Center St' },
      { a: [520, -220], b: [520, 220], n: 'Pine St' },
      { a: [-520, -220], b: [-520, 220], n: '3rd St' }
    ],
    box: [-700, -240, 700, 240],
    incidents: { I1: 'House fire, 412 East Main' },
    reports: [
      { id: 'e0', t: 0, src: '911', who: 'Caller 1', addr: '412 East Main', loc: [420, 0], itype: 'fire', cad: '#2261',
        text: 'Kitchen fire at 412 East Main! Smoke is coming out of the windows.',
        sum: 'Kitchen fire at 412 East Main', truth: 'I1' },
      { id: 'e1', t: 35, src: 'CAD', who: 'CAD #2261', addr: '412 W Main', loc: [-420, 0], itype: 'fire', cadOf: 'e0', ref: '#2261',
        text: 'Incident #2261 created: STRUCTURE FIRE, 412 W MAIN ST.',
        sum: 'CAD record: structure fire, 412 W Main', truth: 'I1',
        facts: [{ id: 'f_mismatch', text: 'Address mismatch: caller said 412 East Main, CAD shows 412 W Main', manual: 300 }] },
      { id: 'e2', t: 80, src: '911', who: 'Caller 2', addr: 'East Main near Pine', loc: [480, 12], itype: 'fire',
        text: 'Smoke is pouring out of a house on East Main near Pine, I can see flames.',
        sum: 'Smoke and flames, East Main near Pine', truth: 'I1',
        facts: [{ id: 'f_confirm', text: 'Second caller puts the fire on East Main near Pine', manual: 300 }] },
      { id: 'e3', t: 110, src: 'Radio', who: 'Engine 3', addr: 'to 412 W Main', loc: [-395, 45], itype: 'patrol', ref: '#2261', dest: true,
        text: 'Engine 3 responding to 412 West Main on #2261.',
        sum: 'Engine 3 heading to 412 West Main', truth: 'I1',
        facts: [{ id: 'f_wrongway', text: 'Engine 3 is heading to West Main; both callers are on East Main', manual: 300 }] }
    ]
  });

  S.push({
    id: 'second', name: 'Second look',
    blurb: 'A sighting looks like the getaway car and the dispatcher is told. Two minutes later a unit stops that car and clears it. What should happen to the link?',
    streets: [
      { a: [0, -820], b: [0, 130], n: 'Route 2' },
      { a: [-420, -300], b: [520, -300], n: 'Elm St' },
      { a: [-420, -600], b: [520, -600], n: '' },
      { a: [300, -820], b: [300, 130], n: '' }
    ],
    rects: [[-190, -40, 150, 80, 'Gas station']],
    box: [-430, -830, 540, 140],
    incidents: { I1: 'Gas-station robbery, white pickup', I2: 'Unrelated white pickup on Route 2' },
    reports: [
      { id: 'g0', t: 0, src: '911', who: 'Caller 1', addr: 'Gas station, Route 2', loc: [0, 0], itype: 'robbery', cad: '#4410',
        veh: { color: 'white', kind: 'pickup', marks: [], state: 'fleeing', dir: [0, -1] },
        text: 'The gas station on Route 2 just got robbed. He drove off north in a white pickup.',
        sum: 'Robbery, white pickup fleeing north', truth: 'I1' },
      { id: 'g1', t: 120, src: '911', who: 'Caller 2', addr: 'Route 2, north', loc: [-70, -610], itype: 'flee',
        veh: { color: 'white', kind: 'pickup', marks: [], state: 'fleeing', dir: [0, -1] },
        text: 'A white pickup just flew past me going north on Route 2, really fast.',
        sum: 'White pickup speeding north on Route 2', truth: 'I2',
        facts: [{ id: 'f_lead', text: 'Possible sighting: white pickup northbound on Route 2', lead: true }] },
      { id: 'g2', t: 240, src: 'Radio', who: 'Unit 5', addr: 'Route 2, north', loc: [90, -690], itype: 'patrol', ref: '#4410', clears: 'g1',
        veh: { color: 'white', kind: 'pickup', marks: [], state: 'stopped' },
        text: 'Unit 5 on #4410. Stopped the white pickup on Route 2. Driver is a landscaper coming from a job, no match. Releasing him.',
        sum: 'Unit 5 stopped the Route 2 pickup: not the suspect', truth: 'I1',
        facts: [{ id: 'f_clear', text: 'Route 2 pickup cleared: the suspect vehicle is still unaccounted for', manual: null, ifLinked: 'g1' }] },
      { id: 'g3', t: 320, src: '911', who: 'Caller 3', addr: 'Alley behind Elm St', loc: [170, -300], itype: 'suspicious',
        veh: { color: 'white', kind: 'pickup', marks: ['broken taillight'], state: 'parked' },
        text: 'There is a white pickup with a broken taillight parked in the alley behind Elm, and a guy inside is counting cash.',
        sum: 'White pickup in the alley behind Elm, man counting cash', truth: 'I1',
        facts: [{ id: 'f_alley', text: 'Possible suspect vehicle: white pickup in the alley behind Elm, man counting cash', manual: 180 }] }
    ]
  });

  // storm surge, generated
  seed = 11;
  const storm = [];
  const jit = (c, r) => [Math.round(c[0] + (rnd() - .5) * 2 * r), Math.round(c[1] + (rnd() - .5) * 2 * r)];
  const treeTxt = [
    'A big tree came down on the power lines at Cedar and 5th.',
    'Tree on the wires on Cedar Avenue, the lines are on the road.',
    'There is a tree blocking Cedar near 5th and wires are down.',
    'Power lines down on Cedar, a whole tree fell on them.',
    'Tree down across Cedar at 5th, wires everywhere.',
    'A tree fell on a man on Cedar at 5th. He is pinned under it and not moving.',
    'Cedar and 5th, tree on the lines, nobody should drive here.',
    'Calling about the tree down on Cedar with the wires.',
    'The downed wires on Cedar are sparking right by the school fence.',
    'Tree and power lines down at Cedar and 5th, it just happened.',
    'Big tree on Cedar took the lines down, is someone coming?'
  ];
  const tc = [500, -200];
  treeTxt.forEach((txt, i) => {
    const r = { id: 's_t' + i, t: 10 + i * 18, src: '911', who: 'Cedar caller ' + (i + 1), addr: 'Cedar Ave & 5th', loc: jit(tc, 45), itype: 'hazard', text: txt, truth: 'I1', sum: 'Tree on power lines, Cedar & 5th' };
    if (i === 0) r.cad = '#3301';
    if (i === 5) { r.sum = 'Man pinned under the tree, not moving'; r.facts = [{ id: 'f_trap', text: 'Person trapped under the tree at Cedar & 5th: rescue and EMS', manual: 180 }]; }
    if (i === 8) { r.loc = [565, -232]; r.sum = 'Wires sparking at the school fence'; r.facts = [{ id: 'f_spark', text: 'Live wires sparking at the school fence on Cedar', manual: 180 }]; }
    storm.push(r);
  });
  const crashTxt = [
    'A car just hit a pole on Route 9 at Hill Road.',
    'Car into a utility pole on Route 9, the driver is out walking around.',
    'Route 9 and Hill, a car wrapped around a pole.',
    'Accident on Route 9 by Hill Road, car hit the pole.',
    'There is a crash on Route 9 near Hill, pole is leaning.',
    'Car versus pole on Route 9, traffic is backing up.'
  ];
  const cc = [-500, 250];
  crashTxt.forEach((txt, i) => {
    const r = { id: 's_c' + i, t: 40 + i * 30, src: '911', who: 'Route 9 caller ' + (i + 1), addr: 'Route 9 & Hill Rd', loc: jit(cc, 35), itype: 'crash', text: txt, truth: 'I2', sum: 'Car into pole, Route 9 & Hill' };
    if (i === 0) r.cad = '#3302';
    storm.push(r);
  });
  storm.push({ id: 's_x', t: 172, src: '911', who: 'Caller on 5th St', addr: '5th St south of Cedar', loc: [505, 28], itype: 'hazard', text: 'The power lines from that tree on Cedar are hanging low over 5th Street now.', truth: 'I1', sum: 'Lines hanging low over 5th St', facts: [{ id: 'f_low', text: 'Lines hanging low over 5th St south of Cedar: close the road', manual: 180 }] });
  storm.push({ id: 's_m', t: 232, src: 'Radio', who: 'Medic 4', addr: 'Route 9 & Hill Rd', loc: [-490, 240], itype: 'patrol', ref: '#3302', text: 'Medic 4 on scene at Route 9, one patient walking, minor injuries.', sum: 'Medic 4 on scene, minor injuries', truth: 'I2' });
  const outLocs = [[-150, -380], [80, 420], [-760, -120], [900, 380], [-300, 60], [220, -470]];
  const outTxt = [
    'My power is out, when will it be back on?',
    'The power went out on my street, is there an estimate?',
    'Our lights are out, who do I call about the power?',
    'Power has been out for ten minutes, is the storm the reason?',
    'Is there an outage? My whole street is dark.',
    'No power at my house, just checking it is known.'
  ];
  outLocs.forEach((l, i) => storm.push({ id: 's_o' + i, t: 60 + i * 32, src: 'AVA', who: 'AVA · non-emergency', addr: 'Residential', loc: l, itype: 'outage', text: outTxt[i], truth: 'I3', sum: 'Power outage question' }));
  storm.sort((a, b) => a.t - b.t);
  S.push({
    id: 'storm', name: 'Storm surge',
    blurb: '25 reports in four minutes, mostly repeats. Two of them carry details that cannot wait.',
    streets: [
      { a: [-900, -200], b: [1000, -200], n: 'Cedar Ave' },
      { a: [500, -500], b: [500, 480], n: '5th St' },
      { a: [-900, 250], b: [1000, 250], n: 'Route 9' },
      { a: [-500, -500], b: [-500, 480], n: 'Hill Rd' },
      { a: [0, -500], b: [0, 480], n: '' }
    ],
    school: [535, -360, 150, 70],
    box: [-820, -480, 960, 470],
    incidents: { I1: 'Tree on power lines, Cedar & 5th', I2: 'Car into pole, Route 9', I3: 'Area power outage' },
    reports: storm
  });

  // ---------- helpers ----------
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const STOP = new Set('a an the and on of at in to is it i he she they there this that my our just with by for be been was are not me us from like going really what who do when will so out up all has have had near about some no can someone whole nobody should every'.split(' '));
  const toks = s => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w)));
  const jac = (A, B) => { let i = 0; A.forEach(w => B.has(w) && i++); return i / (A.size + B.size - i || 1); };
  const FAM = { burglary: 'crime', robbery: 'crime', flee: 'crime', suspicious: 'crime', patrol: 'any', medical: 'medical', fire: 'fire', hazard: 'hazard', crash: 'crash', outage: 'outage' };
  const fmt = t => { const s = 14 * 3600 + t; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };

  // ---------- engines ----------
  // Each engine: decide(r, ctx) -> {action:'auto'|'suggest'|'new'|'skip', target, score, reasons[], alerts:[{text,kind}]}
  // ctx: { reports (earlier), cluster(rid)->cid, clusters: Map cid -> [rids], byId }
  const ENG = {};

  ENG.prox = {
    name: 'Place + time', short: 'Same place, same time rule',
    note: 'Links a report to an incident within 10 minutes and 0.05 miles (about 80 m), then re-alerts the dispatcher on every linked report. This mirrors common duplicate-alert defaults. Radio is not one of its inputs.',
    decide(r, c) {
      if (r.src === 'Radio') return { action: 'skip', reasons: [{ k: 'Radio traffic is not one of this rule’s inputs', w: null }] };
      let best = null;
      for (const [cid, ids] of c.clusters) {
        const loc = c.clusterLoc(cid);
        const last = Math.max(...ids.map(i => c.byId[i].t));
        const d = D(r.loc, loc), dt = r.t - last;
        if (dt <= 600 && d <= 80 && (!best || d < best.d)) best = { cid, d, dt, target: ids[0] };
      }
      if (!best) {
        const near = [...c.clusters.keys()].map(cid => ({ cid, d: D(r.loc, c.clusterLoc(cid)), dt: r.t - Math.max(...c.clusters.get(cid).map(i => c.byId[i].t)) })).sort((a, b) => a.d - b.d)[0];
        return { action: 'new', reasons: near ? [{ k: `Nearest incident is ${Math.round(near.d)} m away and last updated ${Math.round(near.dt / 60)} min ago`, w: null }, { k: 'Rule needs ≤ 80 m and ≤ 10 min, so this starts a new incident', w: null }] : [{ k: 'No open incidents yet', w: null }] };
      }
      return { action: 'auto', target: best.target, cid: best.cid, reasons: [{ k: `${Math.round(best.d)} m from the incident’s recorded address`, w: null }, { k: `${Math.round(best.dt / 60 * 10) / 10} min since its last update`, w: null }, { k: 'Inside 80 m and 10 min: linked and re-alerted', w: null }], alerts: [{ kind: 'dup', text: `Duplicate on ${c.byId[best.target].addr}: ${r.sum}` }] };
    }
  };

  ENG.addr = {
    name: 'Address match', short: 'Address or phone within 500 ft',
    note: 'Shows earlier incidents with the same phone number or an address within about 500 ft (152 m), the way some call-handling tools surface related incidents. It suggests and never interrupts. Radio is not one of its inputs.',
    decide(r, c) {
      if (r.src === 'Radio') return { action: 'skip', reasons: [{ k: 'Radio traffic is not one of this rule’s inputs', w: null }] };
      let best = null;
      for (const [cid] of c.clusters) {
        const d = D(r.loc, c.clusterLoc(cid));
        if (d <= 152 && (!best || d < best.d)) best = { cid, d, target: c.clusters.get(cid)[0] };
      }
      if (!best) return { action: 'new', reasons: [{ k: 'No incident address within 152 m (500 ft)', w: null }] };
      return { action: 'suggest', target: best.target, cid: best.cid, reasons: [{ k: `Address ${Math.round(best.d)} m from an existing incident`, w: null }, { k: 'Shown in the related-incidents panel for a person to check', w: null }] };
    }
  };

  ENG.text = {
    name: 'Wording only', short: 'Description similarity, no time or place',
    note: 'Compares the words in each report with earlier reports and links when they overlap enough (word overlap of 0.18 or more, tuned so it catches most repeat calls), alerting on every link. It ignores time, distance and contradictions. This is a simple stand-in for judging reports on wording alone, not a real language model.',
    decide(r, c) {
      const A = toks(r.text);
      let best = null;
      for (const p of c.reports) {
        const s = jac(A, toks(p.text));
        if (!best || s > best.s) best = { s, p };
      }
      if (!best || best.s < 0.18) return { action: 'new', score: best ? best.s : 0, reasons: [{ k: best ? `Closest wording: “${best.p.who}” at ${best.s.toFixed(2)} overlap` : 'Nothing to compare yet', w: null }, { k: 'Below 0.18, so this starts a new incident', w: null }] };
      const shared = [...A].filter(w => toks(best.p.text).has(w)).slice(0, 6).join(', ');
      return { action: 'auto', target: best.p.id, cid: c.cluster(best.p.id), score: best.s, reasons: [{ k: `Word overlap ${best.s.toFixed(2)} with ${best.p.who}`, w: null }, { k: `Shared words: ${shared}`, w: null }], alerts: [{ kind: 'dup', text: `Linked to ${best.p.who}: ${r.sum}` }] };
    }
  };

  ENG.hybrid = {
    name: 'My design', short: 'Evidence-weighted, human-checked',
    note: 'Finds candidates by time and a reachable distance, scores the evidence with weights (including contradictions), then links, suggests for review, or holds. It interrupts only for new critical details, address mismatches or out-of-date descriptions.',
    decide(r, c) {
      // CAD records attach to their source and get checked against the caller's own words
      if (r.cadOf) {
        const src = c.byId[r.cadOf];
        const d = D(src.loc, r.loc);
        const al = d > 200 ? [{ kind: 'crit', text: `Verify address: the caller said “${src.addr}”, but CAD shows “${r.addr}” (${Math.round(d)} m apart)`, fact: 'f_mismatch', ev: [src.id, r.id] }] : [];
        return { action: 'auto', target: src.id, cid: c.cluster(src.id), score: 9, reasons: [{ k: 'CAD record created from this call', w: 4 }, { k: d > 200 ? `Caller’s location and the CAD address are ${Math.round(d)} m apart: flagged` : 'CAD address matches the caller', w: null }], alerts: al };
      }
      const cands = [];
      for (const [cid, ids] of c.clusters) {
        const obs = ids.map(i => c.byId[i]).filter(o => !o.cadOf && !o.dest);
        if (!obs.length) continue;
        const last = obs.reduce((a, b) => (b.t > a.t ? b : a));
        const dt = r.t - last.t;
        const pre = obs.some(o => o.itype === 'suspicious') || r.itype === 'suspicious';
        const win = pre ? 1800 : 900;
        const reasons = [];
        let sc = 0;
        const refHit = r.ref && ids.some(i => c.byId[i].cad === r.ref || c.byId[i].ref === r.ref);
        if (dt > win && !refHit) continue;
        if (refHit) { sc += 4; reasons.push({ k: `Radio names incident ${r.ref}`, w: 4 }); }
        // location against original evidence, not the CAD address
        const dmin = Math.min(...obs.map(o => D(r.loc, o.loc)));
        const mover = obs.filter(o => o.veh && (o.veh.state === 'fleeing' || o.veh.state === 'moving')).sort((a, b) => b.t - a.t)[0];
        const area = r.itype === 'outage' && obs.some(o => o.itype === 'outage');
        if (area) { sc += 2; reasons.push({ k: 'Both are area-wide outage reports', w: 2 }); }
        else if (dmin <= 150) { sc += 2; reasons.push({ k: `${Math.round(dmin)} m from a report in this incident`, w: 2 }); }
        else if (mover && !r.dest) {
          const reach = Math.min(1500, 150 + 15 * (r.t - mover.t));
          const dm = D(r.loc, mover.loc);
          if (dm > reach && !refHit) continue;
          const v = [r.loc[0] - mover.loc[0], r.loc[1] - mover.loc[1]];
          const dir = mover.veh.dir;
          const ok = dir && (v[0] * dir[0] + v[1] * dir[1]) > 0.6 * Math.hypot(...v);
          if (ok) { sc += 1.5; reasons.push({ k: `${Math.round(dm)} m along the vehicle’s reported direction, within reach in ${Math.round((r.t - mover.t) / 60 * 10) / 10} min`, w: 1.5 }); }
          else { sc += 0.3; reasons.push({ k: `${Math.round(dm)} m away, reachable but off the reported direction`, w: 0.3 }); }
        } else if (!refHit) continue;
        // time
        if (dt <= 300) { sc += 1; reasons.push({ k: `${Math.round(dt / 6) / 10} min after the last report`, w: 1 }); }
        else if (dt <= 900) { sc += 0.5; reasons.push({ k: `${Math.round(dt / 60)} min after the last report`, w: 0.5 }); }
        else reasons.push({ k: `${Math.round(dt / 60)} min earlier: background, not live`, w: 0 });
        // incident type
        const fr = FAM[r.itype], types = new Set(obs.map(o => o.itype));
        const fams = new Set(obs.map(o => FAM[o.itype]));
        if (types.has(r.itype) && r.itype !== 'patrol') { sc += 1; reasons.push({ k: `Same incident type (${r.itype})`, w: 1 }); }
        else if (fr === 'any' || fams.has(fr)) { sc += 0.5; reasons.push({ k: 'Compatible incident types', w: 0.5 }); }
        else if ((fr === 'medical' && fams.has('crime')) || (fr === 'crime' && fams.has('medical')) || fr === 'fire' || fams.has('fire')) { sc -= 2.5; reasons.push({ k: `Different kind of emergency (${r.itype} vs ${[...types].join('/')})`, w: -2.5 }); }
        else { sc -= 1; reasons.push({ k: 'Different incident types', w: -1 }); }
        // vehicle evidence
        if (r.veh) {
          const vs = obs.filter(o => o.veh);
          if (vs.length) {
            const colorOk = vs.some(o => o.veh.color === r.veh.color);
            sc += colorOk ? 1.5 : -1.5; reasons.push({ k: colorOk ? `Colour agrees (${r.veh.color})` : 'Colour disagrees', w: colorOk ? 1.5 : -1.5 });
            const kinds = [...new Set(vs.map(o => o.veh.kind))];
            const kindOk = kinds.includes(r.veh.kind);
            sc += kindOk ? 0.5 : -0.3; reasons.push({ k: kindOk ? `Vehicle type agrees (${r.veh.kind})` : `Type differs (${r.veh.kind} vs ${kinds.join('/')}); witnesses often get type wrong, so small penalty`, w: kindOk ? 0.5 : -0.3 });
            const mk = r.veh.marks.filter(m => vs.some(o => o.veh.marks.includes(m)));
            if (mk.length) { sc += 3; reasons.push({ k: `Distinctive detail matches (${mk.join(', ')})`, w: 3 }); }
            const flee = vs.filter(o => o.veh.state === 'fleeing').sort((a, b) => b.t - a.t)[0];
            if (r.veh.state === 'parked' && flee && r.t - flee.t < 600 && D(r.loc, flee.loc) <= 150) { sc -= 2; reasons.push({ k: 'Contradiction: this car is parked at the scene, while the incident’s car fled from it', w: -2 }); }
          }
        }
        cands.push({ cid, sc, reasons, target: refHit ? (ids.find(i => c.byId[i].cad === r.ref) || last.id) : last.id });
      }
      cands.sort((a, b) => b.sc - a.sc);
      const b = cands[0];
      const facts = r.facts || [];
      const vv = r.clears ? 'A different vehicle: this unit stopped it and cleared it' : b ? vehVerdict(r, c.clusters.get(b.cid).map(i => c.byId[i])) : null;
      if (!b || b.sc < 2) {
        return { action: 'new', score: b ? b.sc : 0, vehicle: vv, cand: b ? { target: b.target, cid: b.cid, sc: b.sc, reasons: b.reasons } : null, reasons: b ? [...b.reasons, { k: `Total ${b.sc.toFixed(1)}: below 2.0, so kept separate`, w: null }] : [{ k: 'No candidate passed the time and distance gate', w: null }] };
      }
      const auto = b.sc >= 4;
      const out = { action: auto ? 'auto' : 'suggest', vehicle: vv, target: b.target, cid: b.cid, score: b.sc, reasons: [...b.reasons, { k: auto ? `Total ${b.sc.toFixed(1)}: 4.0 or more, linked (provisional, reversible)` : `Total ${b.sc.toFixed(1)}: between 2.0 and 4.0, suggested for a person to confirm`, w: null }], alerts: [] };
      if (auto) {
        // stale description: unit searching for an older description
        if (r.searching && r.veh) {
          const obs = c.clusters.get(b.cid).map(i => c.byId[i]).filter(o => o.veh && o.veh.marks.length);
          if (obs.length && !obs.some(o => o.veh.kind === r.veh.kind)) out.alerts.push({ kind: 'crit', text: `Verify description: ${r.who} is searching for a ${r.veh.color} ${r.veh.kind}, but ${obs.map(o => o.who.split(' ·')[0]).join(' and ')} describe a ${obs[0].veh.color} ${obs[0].veh.kind} with a ${obs[0].veh.marks.join(', ')}. The vehicle is not confirmed.`, fact: 'f_stale', ev: obs.map(o => o.id).concat(r.id) });
        }
        if (r.dest) {
          const ev = c.clusters.get(b.cid).map(i => c.byId[i]).filter(o => !o.cadOf && !o.dest && o.src !== 'Radio');
          const far = ev.length && Math.min(...ev.map(o => D(o.loc, r.loc))) > 200;
          if (far) out.alerts.push({ kind: 'crit', text: `Verify destination: ${r.who} is heading to ${r.addr.replace('to ', '')}, but both callers are on East Main`, fact: 'f_wrongway', ev: ev.map(o => o.id).concat(r.id) });
        }
        if (r.clears && c.cluster(r.clears) === b.cid) {
          const x = c.byId[r.clears];
          out.retract = [r.clears];
          out.alerts.push({ kind: 'corr', text: `Correction: ${x.who}’s ${x.veh ? x.veh.color + ' ' + x.veh.kind : 'report'} was stopped and cleared. Its link to ${r.ref} is withdrawn and the original report is kept. Update any unit sent toward it.`, fact: 'f_clear', ev: [x.id, r.id] });
          out.reasons.push({ k: `${r.who} clears ${x.who}’s sighting: that link is withdrawn`, w: null });
        }
        facts.filter(f => !['f_stale', 'f_wrongway', 'f_clear'].includes(f.id)).forEach(f => out.alerts.push({ kind: 'crit', text: 'Verify: ' + f.text.charAt(0).toLowerCase() + f.text.slice(1), fact: f.id, ev: [r.id, b.target] }));
        if (!out.alerts.length) out.reasons.push({ k: 'No new critical detail: added to the incident quietly', w: null });
      }
      return out;
    }
  };

  function vehVerdict(r, members) {
    if (!r.veh) return null;
    const vs = members.filter(o => o.veh && o.id !== r.id && !o.searching);
    if (!vs.length) return null;
    const mk = vs.filter(o => r.veh.marks.some(m => o.veh.marks.includes(m)));
    const conflict = vs.filter(o => o.veh.color === r.veh.color && o.veh.kind !== r.veh.kind);
    if (r.searching) return `Unit is searching for a ${r.veh.kind}; reports in the incident disagree on the vehicle`;
    if (mk.length) return `Likely the same vehicle as ${mk.map(o => o.who.split(' ·')[0]).join(', ')} (${r.veh.marks.join(', ')})` + (conflict.length ? `; conflicts with ${conflict.map(o => o.who.split(' ·')[0]).join(', ')}’s “${conflict[0].veh.kind}”` : '');
    if (vs.some(o => o.veh.color !== r.veh.color)) return 'Probably a different vehicle (colour differs)';
    if (r.veh.state === 'parked' && vs.some(o => o.veh.state === 'fleeing' && D(o.loc, r.loc) <= 150)) return 'Probably a different vehicle: this one is parked at the scene, the other fled from it';
    if (conflict.length && conflict.length === vs.length) return `Unclear: colour matches, but ${r.veh.kind} vs ${conflict[0].veh.kind}. Could be one car or two`;
    return 'Possibly the same vehicle (colour and type match, nothing distinctive)';
  }

  const wrap = (mode) => (r, c) => {
    const d = ENG.hybrid.decide(r, c);
    if (r.cadOf) return d;
    const best = d.action === 'new' ? d.cand : { target: d.target, cid: d.cid, sc: d.score, reasons: d.reasons.filter(x => x.w != null) };
    if (!best || best.sc < 1) return d;
    const base = best.reasons.filter(x => x.w != null);
    if (mode === 'H') {
      return { ...d, action: 'suggest', target: best.target, cid: best.cid, score: best.sc, retract: d.retract,
        alerts: (d.alerts || []).filter(a => a.kind === 'corr' || a.fact === 'f_mismatch'),
        reasons: [...base, { k: `Total ${best.sc.toFixed(1)}: every possible link (1.0 or more) waits for a person`, w: null }] };
    }
    const alerts = (d.alerts || []).slice();
    if (d.action !== 'auto') (r.facts || []).filter(f => !f.lead || true).forEach(f => alerts.push({ kind: 'crit', text: 'Verify: ' + f.text.charAt(0).toLowerCase() + f.text.slice(1), fact: f.id, ev: [r.id, best.target] }));
    if (!alerts.length) alerts.push({ kind: 'dup', text: `Auto-linked to ${c.byId[best.target].who}: ${r.sum}` });
    return { ...d, action: 'auto', target: best.target, cid: best.cid, score: best.sc, alerts,
      reasons: [...base, { k: `Total ${best.sc.toFixed(1)}: 1.0 or more, linked automatically and alerted`, w: null }] };
  };
  ENG.hybridH = { name: 'Person confirms all', short: 'Same evidence, but every possible link waits for a person', note: 'Same scoring as my design, but every possible link (score 1.0 or more) waits in a review queue for a person. Safe from wrong merges, slow when calls pile up.', decide: wrap('H') };
  ENG.hybridA = { name: 'Fully automatic', short: 'Same evidence, links anything plausible and alerts', note: 'Same scoring as my design, but anything scoring 1.0 or more is linked automatically and alerted. Fast, but wrong links and alert floods get through.', decide: wrap('A') };

  // ---------- run an engine over a scenario ----------
  function run(sc, ek) {
    const eng = ENG[ek];
    const byId = Object.fromEntries(sc.reports.map(r => [r.id, r]));
    const clusters = new Map(); const of = {};
    let nextC = 1;
    const cadLoc = {};
    const clusterLoc = cid => cadLoc[cid] || byId[clusters.get(cid)[0]].loc;
    const join = (rid, cid) => { clusters.get(cid).push(rid); of[rid] = cid; };
    const fresh = rid => { const cid = 'c' + nextC++; clusters.set(cid, [rid]); of[rid] = cid; return cid; };
    const merge = (a, b) => { if (a === b) return; for (const id of clusters.get(b)) { clusters.get(a).push(id); of[id] = a; } if (cadLoc[b] && !cadLoc[a]) cadLoc[a] = cadLoc[b]; clusters.delete(b); };
    const pending = []; let queueFree = 0;
    const dec = {}; const interrupts = []; const reviews = [];
    const seen = []; const snaps = [];
    const truthOf = id => byId[id].truth;
    for (const r of sc.reports) {
      // apply finished reviews
      pending.sort((a, b) => a.done - b.done);
      while (pending.length && pending[0].done <= r.t) { const p = pending.shift(); if (p.ok) merge(of[p.target], of[p.rid]); }
      const ctx = { reports: seen.slice(), byId, clusters, cluster: id => of[id], clusterLoc };
      let d;
      if (r.cadOf && !ek.startsWith('hybrid')) {
        d = { action: 'auto', target: r.cadOf, cid: of[r.cadOf], reasons: [{ k: 'CAD record created from this call; the incident address now comes from CAD', w: null }] };
      } else d = eng.decide(r, ctx);
      d.t = r.t;
      if (d.action === 'auto') { join(r.id, of[d.target]); if (r.cadOf) cadLoc[of[d.target]] = r.loc; }
      else {
        fresh(r.id);
        if (d.action === 'suggest') {
          const start = Math.max(r.t + 25, queueFree); const done = start + 20; queueFree = done;
          const ok = truthOf(d.target) === r.truth;
          d.review = { done, ok }; pending.push({ rid: r.id, target: d.target, done, ok }); reviews.push({ t: done, rid: r.id, ok, target: d.target });
        }
      }
      (d.retract || []).forEach(x => {
        const cid = of[x], arr = clusters.get(cid); arr.splice(arr.indexOf(x), 1); if (!arr.length) clusters.delete(cid);
        fresh(x); dec[x].withdrawnAt = r.t; dec[x].withdrawnBy = r.id;
        pending.forEach(p => { if (p.rid === x || p.target === x) p.ok = false; });
      });
      // alerts and burying (4th+ interrupt inside 120 s is buried)
      (d.alerts || []).forEach(a => {
        const recent = interrupts.filter(i => r.t - i.t < 120 && i.t <= r.t).length;
        const ia = { t: r.t, rid: r.id, text: a.text, kind: a.kind, fact: a.fact, ev: a.ev, buried: recent >= 3 };
        interrupts.push(ia);
      });
      dec[r.id] = d;
      seen.push(r);
      snaps.push({ ...of });
    }
    pending.forEach(p => { if (p.ok) merge(of[p.target], of[p.rid]); });
    snaps.push({ ...of });
    // ---- scoring ----
    const ids = sc.reports.map(r => r.id);
    let tp = 0, fp = 0, fn = 0;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const same = truthOf(ids[i]) === truthOf(ids[j]), linked = of[ids[i]] === of[ids[j]];
      if (same && linked) tp++; else if (!same && linked) fp++; else if (same) fn++;
    }
    // facts
    const facts = [];
    const firstOfTruth = {};
    sc.reports.forEach(r => { if (!(r.truth in firstOfTruth)) firstOfTruth[r.truth] = r.id; });
    for (const r of sc.reports) for (const f of (r.facts || [])) {
      if (f.lead) continue;
      if (f.ifLinked) { const x = dec[f.ifLinked]; const wasLinked = x.action === 'auto' || (x.action === 'suggest' && x.review && x.review.ok); if (!wasLinked) { facts.push({ id: f.id, text: f.text, rid: r.id, t: r.t, at: r.t, delay: 0, how: 'not needed: the wrong link was never made' }); continue; } }
      const d = dec[r.id];
      const ia = interrupts.find(i => i.fact === f.id) || (!ek.startsWith('hybrid') && interrupts.find(i => i.rid === r.id));
      let at = null, how = '';
      const isFirst = firstOfTruth[r.truth] === r.id;
      const tgtOk = d.target && truthOf(d.target) === r.truth;
      const special = ['f_stale', 'f_wrongway', 'f_mismatch', 'f_clear'].includes(f.id);
      if (special) {
        if (ia && ek.startsWith('hybrid')) { at = r.t + (ia.buried ? 90 : 0); how = ia.buried ? 'alert, buried' : 'alert'; }
        else { at = f.manual == null ? null : r.t + f.manual; how = f.manual == null ? 'never surfaced' : 'found by hand'; }
      } else if (isFirst) {
        if (d.action === 'auto' && !tgtOk) { at = r.t + f.manual + 60; how = 'misrouted into another incident'; }
        else { at = r.t; how = 'new incident, normal call handling'; }
      } else if (d.action === 'auto' && tgtOk) {
        if (ia) { at = r.t + (ia.buried ? 90 : 0); how = ia.buried ? 'alert, buried' : 'alert'; }
        else { at = r.t + 45; how = 'linked quietly'; }
      } else if (d.action === 'suggest' && tgtOk) { at = d.review.done; how = 'suggestion confirmed'; }
      else if (d.action === 'auto' && !tgtOk) { at = f.manual == null ? null : r.t + f.manual + 60; how = 'misrouted into another incident'; }
      else { at = f.manual == null ? null : r.t + f.manual; how = f.manual == null ? 'never surfaced' : 'relayed by hand'; }
      facts.push({ id: f.id, text: f.text, rid: r.id, t: r.t, at, delay: at == null ? null : at - r.t, how });
    }
    const finalClusters = [...clusters.values()];
    return { dec, snaps, interrupts, reviews, tp, fp, fn, recall: tp + fn ? tp / (tp + fn) : 1, facts, finalClusters, wrongReviews: reviews.filter(x => !x.ok).length };
  }

  const RESULTS = {};
  for (const sc of S) { RESULTS[sc.id] = {}; for (const k of Object.keys(ENG)) RESULTS[sc.id][k] = run(sc, k); }
  return { S, ENG, RESULTS, fmt, D };
})();
if (typeof module !== 'undefined') module.exports = SIM;
