export type Card = {
  id: string
  category: string
  name: string
  description: string
  details: InfoItem[]
  editHref?: string
  deleteEndpoint?: string
  deleteLabel?: string
}

export type InfoItem = {
  label: string
  value: string
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

export function label(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function formatValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.map(formatValue).join(", ") : "None"
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value)

    return entries.length > 0
      ? entries
          .map(
            ([key, nestedValue]) => `${label(key)}: ${formatValue(nestedValue)}`
          )
          .join("; ")
      : "None"
  }

  if (value === undefined || value === null || value === "") {
    return "None"
  }

  return String(value)
}

function buildDetails(record: object): InfoItem[] {
  return Object.entries(record)
    .filter(([key]) => key !== "name")
    .map(([key, value]) => ({
      label: label(key),
      value: formatValue(value),
    }))
    .filter((detail) => detail.value.length > 0)
}

function describeRecord(record: Record<string, unknown>) {
  if (isString(record.type)) {
    return record.type
  }

  if (isString(record.description)) {
    return record.description
  }

  if (record.hp && typeof record.hp === "object") {
    const hp = record.hp as Record<string, unknown>
    return `HP: ${formatValue(hp.current)} / ${formatValue(hp.max)}`
  }

  return "Battle data"
}

export function buildCards(
  category: string,
  records: Record<string, unknown>[]
): Card[] {
  return records.map((record, index) => ({
    id: `${category}-${index}`,
    category: label(category),
    name: isString(record.name)
      ? record.name
      : `${label(category)} ${index + 1}`,
    description: describeRecord(record),
    details: buildDetails(record),
  }))
}
