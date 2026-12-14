import type { ExperimentRunStatusResponse } from "./experiments-api.service";
import type { ExperimentRunSummary } from "./platformTypes";

/**
 * Failed and crashed evaluations summed from the per-evaluator tallies. A crashed
 * evaluator checked nothing, so it counts against the opt-in gate. The server leaves
 * `totalFailed` unset so released clients keep their cell-based exit gate.
 */
export function evaluatorFailuresOf(summary: ExperimentRunSummary | undefined): {
  failed: number;
  errored: number;
} {
  return (summary?.evaluators ?? []).reduce(
    (sum, evaluator) => ({
      failed: sum.failed + evaluator.failed,
      errored: sum.errored + (evaluator.errored ?? 0),
    }),
    { failed: 0, errored: 0 },
  );
}

/** Why the opt-in gate failed when the server sent no evaluator results. */
export const MISSING_TALLIES_MESSAGE =
  "No evaluator results in the run summary, so evaluator failures cannot be checked. " +
  "Update the LangWatch server, or drop the evaluator failure gate.";

/** A partial tally cannot establish that a stopped run passed. */
export function evaluatorGateProblem(
  status: ExperimentRunStatusResponse["status"],
  summary: ExperimentRunSummary | undefined,
): string | undefined {
  if (status === "stopped") {
    return "Experiment stopped before completion, so evaluator failures cannot be checked.";
  }
  return summary?.evaluators === undefined ? MISSING_TALLIES_MESSAGE : undefined;
}

/** Failed plus errored evaluations: what the opt-in gate fails the job on. */
export function failedEvaluationsOf(summary: ExperimentRunSummary | undefined): number {
  const { failed, errored } = evaluatorFailuresOf(summary);
  return failed + errored;
}
