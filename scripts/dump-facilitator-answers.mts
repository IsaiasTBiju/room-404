/**
 * Builds FACILITATOR_ANSWERS.md for fixed puzzle seeds.
 * Run: npx vite-node scripts/dump-facilitator-answers.mts
 *
 * Facilitator-only — not imported by the app, not part of the production bundle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ALL_CHALLENGES, WORKSHOP_STANDARD } from '../src/challenges/index';
import { fixedChallengeSeed } from '../src/stores/progress';
import {
  generateAccept,
  generateAutomataBuild,
  generateExplore,
  generateRepair,
  generateTrace,
} from '../src/generators/automata';
import { describeLanguage } from '../src/engines/automata/language';
import { accepts, run, stringsUpTo } from '../src/engines/automata/simulate';
import {
  generateBuild,
  generateDebug,
  generateIdentify,
  generateMissingRounds,
  satisfyingAssignments,
} from '../src/generators/circuits';
import {
  generateAdd,
  generateAscii,
  generateConvert,
  generateDecode,
  generatePaint,
  generateRgbMix,
  generateSearch,
  generateSetValue,
} from '../src/generators/simple';
import { generateGraph } from '../src/generators/graph';
import { bestRoute } from '../src/engines/graphs/graph';

const workshop = new Set(WORKSHOP_STANDARD);
const lines: string[] = [];
const out = (s = '') => lines.push(s);

out('# Facilitator challenge answers');
out('');
out('For teachers / facilitators only. Every solo and practice puzzle uses a **fixed seed**');
out('(`fixed|<challengeId>|0`), so these answers match what students see.');
out('');
out('> Do not project or hand this file out during a live session. The deployed site does not');
out('> ship this document in the app bundle.');
out('');
out('Challenges on the standard workshop route are marked **✓ workshop**.');
out('');
out('---');
out('');

function firstAccepting(machine: Parameters<typeof accepts>[0]): string {
  for (const w of stringsUpTo(6)) {
    if (w.length > 0 && accepts(machine, w)) return w;
  }
  return '(none found ≤6 symbols)';
}

for (const c of ALL_CHALLENGES) {
  const seed = fixedChallengeSeed(c.id);
  const spec = c.spec;
  const tag = workshop.has(c.id) ? ' · **✓ workshop**' : '';
  out(`## ${String(c.number).padStart(2, '0')}. ${c.title} (\`${c.id}\`)${tag}`);
  out('');
  out(`- **Topic:** ${c.topic}`);
  out(
    `- **Engine:** ${spec.engine}${'kind' in spec && spec.kind ? ` / ${spec.kind}` : ''}`,
  );
  out(`- **Question:** ${c.objective}`);
  if (c.narrative) out(`- **Story beat:** ${c.narrative}`);

  try {
    switch (spec.engine) {
      case 'circuit': {
        if (spec.kind === 'explore') {
          const tip: Record<string, string> = {
            AND: 'Turn **both** switches ON (1), then Done.',
            OR: 'Turn **at least one** switch ON, then Done.',
            NOT: 'Flip the single input until the light is ON, then Done.',
            XOR: 'Turn **exactly one** switch ON (not both), then Done.',
            NAND: 'Goal is often OFF: turn **both** ON so the light goes OFF, then Done.',
            NOR: 'Turn **both** switches OFF so the light is ON, then Done.',
            XNOR: 'Make both switches the **same** (both 0 or both 1) so the light is ON, then Done.',
          };
          out(`- **Gate:** ${spec.gate} · **Goal light:** ${spec.goal}`);
          out(`- **Answer:** ${tip[spec.gate] ?? 'Match the goal light, then Done.'}`);
        } else if (spec.kind === 'missing') {
          const rounds = generateMissingRounds(seed, spec.family, spec.rounds);
          for (const [i, r] of rounds.entries()) {
            const sols = satisfyingAssignments(r.template, r.requirement.fn);
            out(`- **Round ${i + 1} — ${r.title}:** ${r.text}`);
            out(`- **Answer (valid socket fill):** \`${JSON.stringify(sols[0])}\``);
            if (sols.length > 1) out(`- _(${sols.length} equivalent solutions accepted)_`);
          }
        } else if (spec.kind === 'identify') {
          const rounds = generateIdentify(seed, spec.rounds, spec.pool);
          for (const [i, r] of rounds.entries()) {
            out(`- **Round ${i + 1} answer:** **${r.gate}**`);
          }
        } else if (spec.kind === 'debug') {
          const d = generateDebug(seed);
          out(`- **Puzzle:** ${d.title} — ${d.text}`);
          out('- **Answer:** Repair the circuit (gates/wires) until every truth-table row matches the rule.');
        } else if (spec.kind === 'build') {
          const b = generateBuild(seed, spec.requirement);
          out(`- **Build:** ${b.description.join(' ')}`);
          out(`- **Answer:** Any circuit on inputs ${b.requirement.inputs.join(', ')} matching that behaviour passes.`);
        }
        break;
      }
      case 'automata': {
        if (spec.kind === 'explore') {
          const e = generateExplore(seed);
          out(`- **Language:** accepts strings that ${describeLanguage(e.language)}`);
          for (const [i, p] of e.predictions.entries()) {
            const after = run(e.machine, p.prefix + p.symbol);
            const id = [...after.active[after.active.length - 1]!][0]!;
            const name = e.machine.states.find((s) => s.id === id)?.name ?? id;
            out(
              `- **Prediction ${i + 1}:** after \`${p.prefix || '(empty)'}\`, press \`${p.symbol}\` → **${name}**`,
            );
          }
        } else if (spec.kind === 'accept') {
          const a = generateAccept(seed);
          out(`- **One accepting password:** \`${firstAccepting(a.machine)}\``);
        } else if (spec.kind === 'repair') {
          const r = generateRepair(seed);
          out(`- **Must accept strings that:** ${describeLanguage(r.language)}`);
          out(
            `- **Check examples:** ${r.examples.map((e) => `\`${e.input}\` ${e.accept ? 'accept' : 'reject'}`).join('; ')}`,
          );
        } else if (spec.kind === 'nfaTrace') {
          const t = generateTrace(seed);
          out(`- **Trace these inputs in order:** ${t.strings.map((s) => `\`${s}\``).join(', ')}`);
          out('- **Answer:** For each string, select the final active state set, then accept/reject correctly.');
        } else if (spec.kind === 'build') {
          const b = generateAutomataBuild(seed, spec);
          out(`- **Build a ${spec.mode} that:** ${b.languageText}`);
          out(`- **Hint size:** about ${b.minimal} states for a minimal DFA of this language.`);
        }
        break;
      }
      case 'search': {
        const s = generateSearch(seed, spec.n);
        out(`- **Target record number:** **${s.target}** (search 1…${spec.n.toLocaleString('en-GB')})`);
        out('- **Strategy:** always guess the midpoint of the remaining range (binary search).');
        break;
      }
      case 'binary': {
        if (spec.kind === 'setValue') {
          const target = generateSetValue(seed, spec.min, spec.max);
          out(`- **Target decimal:** **${target}** (set the ${spec.width} switches using weights)`);
        } else if (spec.kind === 'convert') {
          const rounds = generateConvert(seed, spec.rounds);
          for (const [i, r] of rounds.entries()) {
            out(
              `- **Round ${i + 1}:** ${r.direction === 'toBinary' ? `decimal **${r.value}** → binary` : `binary → decimal **${r.value}**`}`,
            );
          }
        } else if (spec.kind === 'add') {
          const a = generateAdd(seed);
          const sum = a.a + a.b;
          out(`- **Add:** ${a.a} + ${a.b} = **${sum}** (enter 4-bit sum and carries)`);
        } else if (spec.kind === 'ascii') {
          const a = generateAscii(seed, spec.words);
          const word = String.fromCharCode(
            ...a.bytes.map((bits) => bits.reduce((n, b, i) => n + (b << (7 - i)), 0)),
          );
          out(`- **Decoded word:** **${word}**`);
        } else {
          out(`- **Answer:** Complete the ${spec.kind} rounds for seed \`${seed}\`.`);
        }
        break;
      }
      case 'pixels': {
        if (spec.kind === 'paint') {
          const p = generatePaint(seed, spec.size, spec.icons);
          out(`- **Icon to paint:** **${p.iconKey}** (${spec.size}×${spec.size} grid)`);
        } else if (spec.kind === 'decode') {
          const d = generateDecode(seed);
          out(`- **Hidden digit:** **${d.digit}**`);
        } else if (spec.kind === 'rgbMix') {
          const rounds = generateRgbMix(seed);
          for (const [i, r] of rounds.entries()) {
            if (r.type === 'named') out(`- **Round ${i + 1}:** make colour **${r.name}**`);
            else if (r.type === 'numbers')
              out(`- **Round ${i + 1} target RGB:** (${r.target.r}, ${r.target.g}, ${r.target.b})`);
            else out(`- **Round ${i + 1}:** match the swatch (tolerance ${r.tolerance})`);
          }
        } else {
          out('- **Answer:** Match the on-screen colour / bitmap target.');
        }
        break;
      }
      case 'graph': {
        if (spec.kind === 'route' || spec.kind === 'costQuiz') {
          const g = generateGraph(seed, spec.gen);
          const mode = spec.kind === 'route' && spec.goal === 'cheapest' ? 'cheapest' : 'fewest';
          const route = bestRoute(g.graph, g.start, g.end, mode);
          const labels = (ids: string[]) =>
            ids
              .map((id) => g.graph.nodes.find((n) => n.id === id)?.label ?? id)
              .join(' → ');
          out(`- **Goal:** ${spec.kind === 'costQuiz' ? 'cost quiz' : spec.goal}`);
          if (route) out(`- **One optimal route:** ${labels(route)}`);
          else out('- **Answer:** Connect START to DESTINATION following the on-screen rules.');
        } else {
          out('- **Answer:** Compare routes before/after the failed cable as shown on screen.');
        }
        break;
      }
      default:
        out(`- **Answer:** Follow the on-screen checks for \`${spec.engine}/${spec.kind}\`.`);
    }
  } catch (err) {
    out(`- **Answer:** _(could not derive: ${(err as Error).message})_`);
  }
  out('');
  out('---');
  out('');
}

const dest = path.resolve('FACILITATOR_ANSWERS.md');
fs.writeFileSync(dest, lines.join('\n'));
console.log(`Wrote ${dest} (${lines.length} lines)`);
