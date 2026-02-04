import { addDays } from "date-fns";

export interface DenialMapping {
  kind: string;
  reason: string;
  dueDate: Date;
  requiredDocs: string[];
}

export function mapDenial(carcCodes: string[], defaultDays = 60): DenialMapping {
  const code = carcCodes[0] ?? "UNKNOWN";

  switch (code) {
    case "CO-50":
      return {
        kind: "appeal_1",
        reason: "Medical necessity appeal",
        dueDate: addDays(new Date(), defaultDays),
        requiredDocs: ["LMN", "progress_notes", "guidelines"]
      };
    case "CO-16":
      return {
        kind: "reconsideration",
        reason: "Submit missing info / corrected claim",
        dueDate: addDays(new Date(), 30),
        requiredDocs: ["referral", "progress_notes", "auth"]
      };
    case "CO-18":
      return {
        kind: "correction",
        reason: "Void duplicate and resubmit corrected claim",
        dueDate: addDays(new Date(), 14),
        requiredDocs: ["original_claim"]
      };
    case "CO-11":
      return {
        kind: "appeal_1",
        reason: "Diagnosis not covered",
        dueDate: addDays(new Date(), defaultDays),
        requiredDocs: ["diagnosis_code_clarification", "progress_notes"]
      };
    case "CO-29":
      return {
        kind: "reconsideration",
        reason: "Time limit for filing has expired",
        dueDate: addDays(new Date(), 30),
        requiredDocs: ["timely_filing_appeal", "proof_of_delay"]
      };
    default:
      return {
        kind: "reconsideration",
        reason: "General reconsideration",
        dueDate: addDays(new Date(), defaultDays),
        requiredDocs: ["progress_notes"]
      };
  }
}

export function getTasksForDenial(mapping: DenialMapping): Array<{
  kind: string;
  dueDate: Date;
}> {
  const baseTasks = [
    { kind: "review_denial", dueDate: addDays(new Date(), 1) },
    { kind: "collect_docs", dueDate: addDays(new Date(), 7) },
    { kind: "draft_letter", dueDate: addDays(new Date(), 14) },
    { kind: "submit_appeal", dueDate: mapping.dueDate },
    { kind: "follow_up", dueDate: addDays(mapping.dueDate, 30) }
  ];

  // Customize tasks based on denial type
  if (mapping.kind === "correction") {
    return [
      { kind: "void_original", dueDate: addDays(new Date(), 1) },
      { kind: "correct_claim", dueDate: addDays(new Date(), 7) },
      { kind: "resubmit", dueDate: addDays(new Date(), 14) }
    ];
  }

  return baseTasks;
}
