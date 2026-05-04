import type { Character } from "@/lib/battle-data"

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : ""
}

function asOptionalString(value: unknown) {
  const text = asString(value)
  return text.length > 0 ? text : undefined
}

function asNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function asStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.map(asString).filter((item) => item.length > 0)
    : []
}

function asTitleBonuses(value: unknown) {
  if (!isRecord(value)) {
    return {}
  }

  return Object.fromEntries(
    Object.entries(value)
      .map(([key, nestedValue]) => [key, asNumber(nestedValue)] as const)
      .filter(([, nestedValue]) => Number.isFinite(nestedValue))
  )
}

function asTitles(value: unknown): Character["titles"] {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .filter(isRecord)
    .map((title) => ({
      name: asString(title.name),
      bonuses: asTitleBonuses(title.bonuses),
    }))
    .filter((title) => title.name.length > 0)
}

export function characterFromPayload(payload: unknown): Character | null {
  if (!isRecord(payload)) {
    return null
  }

  const name = asString(payload.name)

  if (!name) {
    return null
  }

  const hp = isRecord(payload.hp) ? payload.hp : {}
  const energy = isRecord(payload.energy) ? payload.energy : {}
  const damage = isRecord(payload.damage) ? payload.damage : {}
  const body = isRecord(payload.body) ? payload.body : null
  const weaponDamage = asNumber(damage.weapon)
  const titleBonus = asNumber(damage.title_bonus)
  const bodyType = body ? asString(body.type) : ""
  const bodyValue = body ? asNumber(body.value) : 0

  const character: Character = {
    name,
    hp: {
      current: asNumber(hp.current),
      max: asNumber(hp.max),
    },
    energy: {
      type: asString(energy.type) || "none",
      current: asNumber(energy.current),
      max: asNumber(energy.max),
    },
    damage: {
      base: asNumber(damage.base),
      total: asNumber(damage.total),
    },
    titles: asTitles(payload.titles),
    path: asOptionalString(payload.path) ?? null,
    achievements: asStringArray(payload.achievements),
    techniques: asStringArray(payload.techniques),
    skills: asStringArray(payload.skills),
    active_effects: asStringArray(payload.active_effects),
    equipment: asStringArray(payload.equipment),
  }

  const energyNote = asOptionalString(energy.note)

  if (energyNote) {
    character.energy.note = energyNote
  }

  if (weaponDamage !== 0) {
    character.damage.weapon = weaponDamage
  }

  if (titleBonus !== 0) {
    character.damage.title_bonus = titleBonus
  }

  if (bodyType || bodyValue !== 0) {
    character.body = {
      type: bodyType || "None",
      value: bodyValue,
    }
  }

  return character
}
