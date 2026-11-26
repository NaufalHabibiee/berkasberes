// Requirement lists kept in the database override the sample lists in
// services.ts. A row that does not have the expected shape is ignored, so a
// typo in the database can never leave a resident with an empty checklist.
import { DOC_TYPE_LABEL, getService, type Requirement, type Service, type Text } from "./services";

export type RequirementLists = Record<string, Requirement[]>; // key: service id

const isText = (v: unknown): v is Text => {
  const t = v as Partial<Text> | null;
  return typeof t?.en === "string" && typeof t?.id === "string";
};

function isRequirement(v: unknown): v is Requirement {
  const r = v as Partial<Requirement> | null;
  return (
    !!r &&
    typeof r.id === "string" &&
    typeof r.type === "string" &&
    Object.hasOwn(DOC_TYPE_LABEL, r.type) &&
    isText(r.name) &&
    isText(r.hint) &&
    typeof r.needsStamp === "boolean" &&
    typeof r.hasExpiry === "boolean" &&
    (r.maxAgeDays === undefined || typeof r.maxAgeDays === "number")
  );
}

export function parseRequirements(v: unknown): Requirement[] | null {
  if (!Array.isArray(v) || v.length === 0 || !v.every(isRequirement)) return null;
  return new Set(v.map((r) => r.id)).size === v.length ? v : null;
}

export function withLists(id: string, lists: RequirementLists): Service | undefined {
  const service = getService(id);
  const requirements = lists[id];
  return service && requirements ? { ...service, requirements } : service;
}
