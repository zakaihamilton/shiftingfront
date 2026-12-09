import { affectedByPacingCandidate, type PacingCandidate } from "../lib/sim/balance/tuning";
import { createCampaign } from "../lib/gen/campaign";
import { ADVANCED_STRATEGIES } from "../lib/sim/commander/advanced";
import { advancedDominance } from "../lib/sim/balance/evaluation/advanced";
import { completionTiming } from "../lib/sim/balance/evaluation/aggregation";
import { performance } from "node:perf_hooks";
import { MAX_OPERATION_TICKS } from "../lib/gen/pacing";
import {
  ARCHETYPE_STRATEGIES,
  balanceScenarios,
  defaultBalanceJobs,
  isArchetypeStrategy,
  runBalanceScenarios,
  runBalanceSweepScenarios,
  stratifiedBalanceScenarios,
  stableBalanceRecords,
  BalanceTimeBudgetExceeded,
  type BalanceRunOptions,
} from "../lib/sim/balance";
import {
  archetypeFailureRecords,
  balanceFailureReason,
  checkArchetypeBalance,
  checkBalance,
  DEFAULT_BALANCE_THRESHOLDS,
  summarizeBalance,
  type BalanceRecord,
  type BalanceThresholds,
} from "../lib/sim/balance";
import type { BalanceStrategy } from "../lib/types";

function arg(name: string, fallback: string): string {
  const prefix = `--${name}=`;
  for (let i = 0; i < process.argv.length; i++) {
    const item = process.argv[i];
    if (item === `--${name}`) {
      return process.argv[i + 1] ?? fallback;
    }
    if (item?.startsWith(prefix)) {
      return item.slice(prefix.length);
    }
  }
  return fallback;
}

function optionalNumberArg(name: string): number | undefined {
  const value = arg(name, "");
  if (!value) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`Invalid --${name} value`);
  return parsed;
}

function parseShard(value: string): { index: number; total: number } {
  const match = /^(\d+)\/(\d+)$/.exec(value);
  if (!match) throw new Error(`Invalid --shard format "${value}"; use <index>/<total>, e.g. 1/2`);
  const index = Number(match[1]);
  const total = Number(match[2]);
  if (index < 1 || index > total)
    throw new Error(`Shard index ${index} out of bounds (1..${total})`);
  return { index, total };
}

const from = Number(arg("from", "0"));
const to = Number(arg("to", "99"));
const missionArg = arg("mission", "all");
const maxTicks = Number(arg("ticks", String(MAX_OPERATION_TICKS)));
const strategyArg = arg("strategy", "competent");
const rulesArg = Number(arg("rules", "2"));
if (rulesArg !== 1 && rulesArg !== 2) throw new Error("--rules must be 1 or 2");
const pacingGroup = arg("pacing-group", "");
const pacingMultiplier = Number(arg("pacing-multiplier", "1"));
if (
  pacingGroup &&
  (!["routes", "quotas"].includes(pacingGroup) ||
    ![0.75, 1, 1.25, 1.5].includes(pacingMultiplier) ||
    rulesArg !== 2)
)
  throw new Error(
    "Pacing candidates require --rules 2, routes/quotas, and a multiplier of 0.75, 1, 1.25, or 1.5",
  );
const pacingCandidate = pacingGroup
  ? ({ group: pacingGroup, multiplier: pacingMultiplier } as PacingCandidate)
  : undefined;
const untimedHorizonTicks = optionalNumberArg("untimed-horizon-ticks");
const minCompletionWindowRate = optionalNumberArg("min-completion-window-rate");
if (
  minCompletionWindowRate !== undefined &&
  (minCompletionWindowRate < 0 || minCompletionWindowRate > 1)
)
  throw new Error("--min-completion-window-rate must be between 0 and 1");
const details = arg("details", "false") === "true";
const profile = arg("profile", "false") === "true";
const profileCount = Math.max(1, Math.floor(Number(arg("profile-count", "20")) || 20));
const shouldCheck = arg("check", "false") === "true";
const stratified = arg("stratified", "false") === "true";
const shardArg = arg("shard", "");
const shard = shardArg ? parseShard(shardArg) : undefined;
const progressEnabled = arg("progress", "true") !== "false";
const progressEvery = Math.max(1, Number(arg("progress-every", "1")) || 1);
const requestedJobs = Math.max(0, Number(arg("jobs", "0")) || 0);
const maxElapsedMs = Math.max(0, Number(arg("max-elapsed-ms", "0")) || 0);
const maxWinRate = optionalNumberArg("max-win-rate");
const missions = missionArg === "all" ? [...Array(6).keys()] : [Number(missionArg)];

const supportedStrategies: readonly string[] = [
  "behemoths",
  "aircraft",
  "support",
  "competent",
  "baseline",
  ...ARCHETYPE_STRATEGIES,
];
if (
  strategyArg !== "archetypes" &&
  strategyArg !== "advanced" &&
  !supportedStrategies.includes(strategyArg)
) {
  throw new Error(
    `Unknown strategy ${strategyArg}; use competent, baseline, ${ARCHETYPE_STRATEGIES.join(", ")}, or archetypes`,
  );
}

async function main() {
  const advancedSweep = strategyArg === "advanced";
  const archetypeSweep = strategyArg === "archetypes";
  const multiStrategySweep = archetypeSweep || advancedSweep;
  const strategies: BalanceStrategy[] = archetypeSweep
    ? [...ARCHETYPE_STRATEGIES]
    : advancedSweep
      ? ["competent", ...ADVANCED_STRATEGIES]
      : [strategyArg as BalanceStrategy];
  const baseOptions: Omit<BalanceRunOptions, "strategy"> = {
    from,
    to,
    missions,
    maxTicks,
    gameplayRulesVersion: rulesArg as 1 | 2,
    untimedHorizonTicks,
    pacingCandidate,
  };
  const generatedScenarios =
    archetypeSweep || stratified
      ? stratifiedBalanceScenarios(from, to, 8)
      : balanceScenarios({ ...baseOptions, strategy: strategies[0] });
  const allScenarios = pacingCandidate
    ? generatedScenarios.filter((s) =>
        affectedByPacingCandidate(
          createCampaign(s.seed, 2).missions[s.mission]!.win.kind,
          pacingCandidate.group,
        ),
      )
    : generatedScenarios;
  const scenarioList = shard
    ? allScenarios.filter((_, i) => i % shard.total === shard.index - 1)
    : archetypeSweep || stratified || pacingCandidate
      ? allScenarios
      : undefined;
  const scenarioCount = scenarioList?.length ?? allScenarios.length;
  const jobs = requestedJobs > 0 ? requestedJobs : defaultBalanceJobs(scenarioCount);
  const startedAt = performance.now();
  const deadlineAt = maxElapsedMs > 0 ? startedAt + maxElapsedMs : undefined;
  const records = [] as Awaited<ReturnType<typeof runBalanceScenarios>>;
  if (multiStrategySweep) {
    const sweepRecords = await runBalanceSweepScenarios({
      ...baseOptions,
      strategies,
      jobs,
      scenarioList,
      deadlineAt,
      onProgress: progressEnabled
        ? ({ completed, total, record }) => {
            if (completed % progressEvery !== 0 && completed !== total) return;
            console.error(
              `[balance:${record.strategy}] ${completed}/${total} ${record.seed} mission ${record.mission} → ${record.result}`,
            );
          }
        : undefined,
    });
    records.push(...sweepRecords);
  } else {
    const strategy = strategies[0]!;
    const strategyRecords = await runBalanceScenarios({
      ...baseOptions,
      strategy,
      jobs,
      scenarioList,
      deadlineAt,
      onProgress: progressEnabled
        ? ({ completed, total, record }) => {
            if (completed % progressEvery !== 0 && completed !== total) return;
            console.error(
              `[balance:${strategy}] ${completed}/${total} ${record.seed} mission ${record.mission} → ${record.result}`,
            );
          }
        : undefined,
    });
    records.push(...strategyRecords);
  }
  const elapsedMs = performance.now() - startedAt;
  const elapsedBudgetExceeded = maxElapsedMs > 0 && elapsedMs >= maxElapsedMs;
  const summary = summarizeBalance(records);
  const thresholds: BalanceThresholds = {
    ...DEFAULT_BALANCE_THRESHOLDS,
    ...(minCompletionWindowRate === undefined ? {} : { minCompletionWindowRate }),
    minWinRate: Number(arg("min-win-rate", String(DEFAULT_BALANCE_THRESHOLDS.minWinRate))),
    ...(maxWinRate === undefined ? {} : { maxWinRate }),
    maxTimeoutRate: Number(
      arg("max-timeout-rate", String(DEFAULT_BALANCE_THRESHOLDS.maxTimeoutRate)),
    ),
    minKindSamples: Number(
      arg(
        "min-kind-samples",
        String(
          shard
            ? Math.max(1, Math.floor(DEFAULT_BALANCE_THRESHOLDS.minKindSamples / shard.total))
            : DEFAULT_BALANCE_THRESHOLDS.minKindSamples,
        ),
      ),
    ),
    minKindWinRate: Number(
      arg("min-kind-win-rate", String(DEFAULT_BALANCE_THRESHOLDS.minKindWinRate)),
    ),
    maxKindTimeoutRate: Number(
      arg("max-kind-timeout-rate", String(DEFAULT_BALANCE_THRESHOLDS.maxKindTimeoutRate)),
    ),
    maxTruncatedRate: Number(
      arg("max-truncated-rate", String(DEFAULT_BALANCE_THRESHOLDS.maxTruncatedRate)),
    ),
    maxMapFailureRate: Number(
      arg("max-map-failure-rate", String(DEFAULT_BALANCE_THRESHOLDS.maxMapFailureRate)),
    ),
    maxPowerDeficitRate: Number(
      arg("max-power-deficit-rate", String(DEFAULT_BALANCE_THRESHOLDS.maxPowerDeficitRate)),
    ),
    maxCommandRejectionRate: Number(
      arg("max-command-rejection-rate", String(DEFAULT_BALANCE_THRESHOLDS.maxCommandRejectionRate)),
    ),
    maxAverageCasualties: Number(
      arg("max-average-casualties", String(DEFAULT_BALANCE_THRESHOLDS.maxAverageCasualties)),
    ),
  };
  const minArchetypeKindSamples = shard ? Math.max(1, Math.floor(8 / shard.total)) : 8;
  const acceptance = shouldCheck
    ? archetypeSweep
      ? checkArchetypeBalance(summary, records, undefined, minArchetypeKindSamples)
      : isArchetypeStrategy(strategyArg as BalanceStrategy)
        ? checkArchetypeBalance(
            summary,
            records,
            [strategyArg as BalanceStrategy],
            minArchetypeKindSamples,
          )
        : checkBalance(summary, thresholds)
    : undefined;
  const failureSet = new Set<BalanceRecord>(
    records.filter(
      (record) =>
        record.result !== "won" ||
        record.truncated ||
        !record.mapValid ||
        record.commandRejections > 0 ||
        record.powerDeficit ||
        record.nonFiniteState === true,
    ),
  );
  if (archetypeSweep || isArchetypeStrategy(strategyArg as BalanceStrategy)) {
    const strategiesToReport = archetypeSweep ? undefined : [strategyArg as BalanceStrategy];
    for (const record of archetypeFailureRecords(
      summary,
      records,
      strategiesToReport,
      minArchetypeKindSamples,
    ))
      failureSet.add(record);
  }
  const failedScenarios = records
    .filter((record) => failureSet.has(record))
    .map((record) => ({
      seed: record.seed,
      mission: record.mission,
      kind: record.kind,
      strategy: record.strategy,
      result: record.result,
      lossReason: record.lossReason ?? null,
      failureReason: record.failureReason ?? balanceFailureReason(record) ?? null,
      timing: {
        ticks: record.duration,
        scenarioMs: Number(record.scenarioMs.toFixed(2)),
      },
      diagnostics: {
        firstCombatTick: record.firstCombatTick ?? null,
        firstPressureTick: record.firstPressureTick ?? null,
        firstHqThreatTick: record.firstHqThreatTick ?? null,
        hqHealthAtPressure: record.hqHealthAtPressure ?? null,
        firstFinaleTick: record.firstFinaleTick ?? null,
        hqHealthAtFinale: record.hqHealthAtFinale ?? null,
        hqHealthAtEnd: record.hqHealthAtEnd ?? null,
        assaultTransitions: record.assaultTransitions ?? 0,
        primaryCompletedTick: record.primaryCompletedTick ?? null,
        completionPhase: record.completionPhase ?? null,
        durationByPhase: record.durationByPhase ?? null,
        repairCommands: record.repairCommands ?? 0,
        openingCredits: record.openingCredits ?? null,
        baselineRouteLength: record.baselineRouteLength ?? null,
        alternateRouteLength: record.alternateRouteLength ?? null,
        reachableResourceValue: record.reachableResourceValue ?? null,
        nearestResourceDistance: record.nearestResourceDistance ?? null,
        laneCount: record.laneCount ?? null,
        targetDepth: record.targetDepth ?? null,
        targetRouteLength: record.targetRouteLength ?? null,
        targetReachable: record.targetReachable ?? null,
        targetDepths: record.targetDepths ?? null,
        targetRouteLengths: record.targetRouteLengths ?? null,
        maxTargetDepth: record.maxTargetDepth ?? null,
        allTargetsReachable: record.allTargetsReachable ?? null,
        materiallyFair: record.materiallyFair ?? null,
        effectiveRouteLengths: record.effectiveRouteLengths ?? null,
        effectiveRouteLength: record.effectiveRouteLength ?? null,
        rescueReturnRouteLength: record.rescueReturnRouteLength ?? null,
      },
    }));

  const scenarioTimes = records.map((record) => record.scenarioMs);
  const slowestIndex = scenarioTimes.reduce(
    (best, value, index) => (value > (scenarioTimes[best] ?? -1) ? index : best),
    0,
  );
  const slowest = records[slowestIndex];
  const slowestScenarios = profile
    ? [...records]
        .sort((a, b) => b.scenarioMs - a.scenarioMs)
        .slice(0, profileCount)
        .map((record) => ({
          seed: record.seed,
          mission: record.mission,
          strategy: record.strategy,
          kind: record.kind,
          ticks: record.duration,
          result: record.result,
          scenarioMs: Number(record.scenarioMs.toFixed(2)),
        }))
    : undefined;
  console.log(
    JSON.stringify(
      {
        pacingCandidate: pacingCandidate ?? null,
        gameplayRulesVersion: rulesArg,
        strategy: strategyArg,
        strategies,
        jobs,
        ...(shard ? { shard } : {}),
        range: { from, to },
        missions: [...new Set(missions)]
          .filter((mission) => Number.isInteger(mission) && mission >= 0 && mission < 6)
          .sort((a, b) => a - b),
        ticks: maxTicks,
        samples: records.length,
        timing: {
          elapsedMs: Number(elapsedMs.toFixed(2)),
          maxElapsedMs: maxElapsedMs || null,
          elapsedBudgetExceeded,
          averageScenarioMs: records.length
            ? Number((scenarioTimes.reduce((sum, ms) => sum + ms, 0) / records.length).toFixed(2))
            : 0,
          slowestScenarioMs: slowest ? Number(slowest.scenarioMs.toFixed(2)) : 0,
          slowestScenario: slowest
            ? { seed: slowest.seed, mission: slowest.mission, kind: slowest.kind }
            : null,
        },
        completionTiming: completionTiming(records),
        ...(advancedSweep ? { dominance: advancedDominance(records) } : {}),
        winRate: summary.winRate,
        wins: summary.wins,
        losses: summary.losses,
        timeouts: summary.timeouts,
        truncatedRate: summary.truncatedRate,
        mapFailures: Math.round(summary.mapFailureRate * summary.samples),
        commandRejectionRate: summary.commandRejectionRate,
        powerDeficitRate: summary.powerDeficitRate,
        nonFiniteStateRate: summary.nonFiniteStateRate,
        averages: {
          duration: summary.averageDuration,
          credits: summary.averageCredits,
          casualties: summary.averageCasualties,
          unitsProduced: summary.averageUnitsProduced,
          commands: summary.averageCommands,
          commandRejections: summary.averageCommandRejections,
        },
        byMissionKind: summary.byMissionKind,
        byMission: summary.byMission,
        byStrategy: summary.byStrategy,
        failures: failedScenarios,
        ...(slowestScenarios ? { slowestScenarios } : {}),
        ...(acceptance ? { acceptance: { ...acceptance, thresholds } } : {}),
        ...(details ? { records: stableBalanceRecords(records) } : {}),
      },
      null,
      2,
    ),
  );

  if ((acceptance && !acceptance.passed) || elapsedBudgetExceeded) process.exitCode = 1;
}

void main().catch((error: unknown) => {
  if (error instanceof BalanceTimeBudgetExceeded) {
    console.error(`Balance sweep exceeded --max-elapsed-ms ${maxElapsedMs}`);
  } else {
    console.error(error instanceof Error ? error.message : error);
  }
  process.exitCode = 1;
});
