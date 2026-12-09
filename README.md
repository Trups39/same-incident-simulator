# Same incident?

A replay simulator for one question in emergency dispatch:

> **When is a possible connection between reports from non-emergency calls, 911 calls, radio and CAD reliable enough, and important enough, to interrupt a dispatcher?**

**Live demo:** https://trups39.github.io/same-incident-simulator/

**3-minute technical walkthrough:** https://youtu.be/1bkAc_TiO-M

**Code:** https://github.com/Trups39/same-incident-simulator

Built by Trupti as an unofficial concept. Every scenario is synthetic and every rule is my own. This is not any company's system, data or roadmap.

## The problem

Reports about one incident arrive on different lines, at different times, to different people. The call-taker hears one, the radio dispatcher hears another, and CAD logs them separately unless someone connects them. Every design has to choose between three failure modes:

- **Missed link:** the officer never hears the detail that matters (the blue door).
- **Wrong link:** two unrelated reports are merged, and help goes to the wrong place.
- **Too many alerts:** the one alert that matters is buried among repeats.

## Scenarios

| Scenario | What it tests |
|---|---|
| **Black van, blue door** | A moving getaway car described differently by three callers, plus an earlier non-emergency report. Fixed-radius rules miss it. |
| **The decoy** | Two black sedans, 60 m apart: one fleeing a robbery, one parked with a driver who needs an ambulance. Proximity rules merge them. |
| **East or West** | The caller says East Main; the CAD record says West Main. |
| **Second look** | A sighting is linked and alerted, then a unit clears that car. The link must be withdrawn and a correction sent. |
| **Storm surge** | 25 reports in four minutes, mostly repeats, with two critical details hidden inside. |

## Results (this simulation, all five scenarios)

Four approaches:

| | Report pairs linked correctly | Wrong links | Interruptions | Critical details within 1 min | Slowest critical detail |
|---|---|---|---|---|---|
| Place + time | 51% (62 of 121) | 2 | 16 (11 buried) | 1 of 14 | never surfaced |
| Address match | 60% (73 of 121) | 0 | 0 | 4 of 14 | never surfaced |
| Wording only | 81% (98 of 121) | 4 | 27 (16 buried) | 3 of 14 | never surfaced |
| My design | 91% (110 of 121) | 0 | 12 | 13 of 14 | 3 min |

The same evidence scoring under three strategies:

| | Report pairs linked correctly | Wrong links | Interruptions | Critical details within 1 min | Slowest critical detail |
|---|---|---|---|---|---|
| Person confirms all | 91% (110 of 121) | 0 | 1 | 9 of 14 | never surfaced |
| By confidence (my design) | 91% (110 of 121) | 0 | 12 | 13 of 14 | 3 min |
| Fully automatic | 91% (110 of 121) | 4 | 34 (18 buried) | 11 of 14 | 3 min |

All figures come from this simulation's scenarios and stated assumptions, not real incidents. "Buried" means the 4th or later alert inside two minutes, modelled as noticed 90 s late.

## Design decisions and trade-offs

1. **Three outcomes, not two.** A score of 4.0 or more links automatically (provisional and reversible); 2.0 to 4.0 asks a person; below 2.0 keeps reports separate. This is the classic Fellegi–Sunter record-linkage rule, with a "possible link" band for clerical review.
2. **Two separate dials: confidence and importance.** Certain but routine joins quietly. Uncertain but high-stakes goes to a person first. Only strong and time-sensitive interrupts, and then as a request to verify, with the evidence shown, never as an instruction to responders.
3. **Same incident is not the same vehicle.** The two are judged separately, the way NENA's EIDO standard keeps incidents and entities apart. A van and a sedan can belong to one incident.
4. **Contradictions count against a link.** A parked car at the scene against a car that fled from it is −2; a medical call against a robbery is −2.5.
5. **Colour outweighs vehicle type,** because witnesses get car models wrong far more often than colours.
6. **Reachable distance, not a fixed radius.** 150 m, or for a moving vehicle 150 m plus 15 m/s since its last sighting along its reported direction, up to 1.5 km.
7. **Trust what callers said over the CAD record,** and flag disagreements instead of overwriting either.
8. **Links stay provisional.** New evidence can confirm or withdraw a link; original reports are never overwritten; a rejected link is not suggested again without new evidence; a withdrawn link that reached the field triggers a correction.

## Where LLMs fit

| Stage | Who does it | In this simulator |
|---|---|---|
| Transcribe | Speech model | Written text |
| Extract details with uncertainty | LLM | Hand-written fields |
| Find candidates | Rules + semantic search | Rules built; semantic search not yet |
| Score evidence | Evidence-weighted heuristic rules | Built, with hand-set weights; calibration needs labelled incidents |
| Decide: link, ask, separate | Policy | Built |
| Explain the decision | LLM | Listed reasons |
| Verify | People | Modelled reviewer |

LLMs are good at extraction, matching differently worded descriptions and explaining decisions. They should not make the final call: their answers can vary between runs, they are hard to audit after an incident, and their stated confidence is not calibrated. An LLM's judgement can be one input to the score, with a weight measured on real data.

## Limitations

- Five hand-written scenarios demonstrate failure modes; they are not an evaluation.
- Weights and thresholds are hand-set. In production they would be learned and calibrated on labelled incidents.
- Reviewers are modelled as always right, with fixed delays. Manual relays are assumed to take 3 minutes (5 for a wrong address).
- Baseline approaches are simplified readings of public descriptions; the wording-only approach is a word-overlap stand-in, not a language model.
- My design misses one storm caller 225 m away with no moving vehicle. Semantic search as an extra candidate source would catch it.

## Next steps

- Replay labelled historical incidents in shadow mode; measure link precision and recall, false alerts per dispatcher-hour, and time to each critical detail.
- Add semantic retrieval as a candidate source, never as the decision.
- Calibrate thresholds per agency against the error rates it will accept.

## Run it

Open `index.html` in a browser; no build step. To run the checks:

```
npm test
```

`sim.js` holds the scenarios, the four approaches, the three strategies and the scoring. `index.html` is the interface. `test/sim.test.js` checks the behaviours the demo relies on.
