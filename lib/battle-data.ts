import { promises as fs } from "node:fs"
import path from "node:path"

export type Character = {
  name: string
  hp: {
    current: number
    max: number
  }
  energy: {
    type: string
    note?: string
    current: number
    max: number
  }
  damage: {
    base: number
    weapon?: number
    title_bonus?: number
    total: number
  }
  titles: Array<{
    name: string
    bonuses: Record<string, number>
  }>
  path: string | null
  achievements: string[]
  techniques: string[]
  skills: string[]
  active_effects: string[]
  equipment?: string[]
  body?: {
    type: string
    value: number
  }
}

export type BattleData = {
  characters: Character[]
  techniques: Record<string, unknown>[]
  combat_stances: Record<string, unknown>[]
  equipment: Record<string, unknown>[]
  battle_log: Record<string, unknown>[]
} & Record<string, unknown>

const battleDataPath = path.join(process.cwd(), "public", "rp_battle_data.json")
export const skillCollections = ["techniques", "combat_stances"] as const

export type SkillCollection = (typeof skillCollections)[number]

export function isSkillCollection(value: string): value is SkillCollection {
  return skillCollections.includes(value as SkillCollection)
}

export async function readBattleData(): Promise<BattleData> {
  const file = await fs.readFile(battleDataPath, "utf8")
  const data = JSON.parse(file) as Partial<BattleData> & Record<string, unknown>

  return {
    ...data,
    characters: Array.isArray(data.characters) ? data.characters : [],
    techniques: Array.isArray(data.techniques) ? data.techniques : [],
    combat_stances: Array.isArray(data.combat_stances)
      ? data.combat_stances
      : [],
    equipment: Array.isArray(data.equipment) ? data.equipment : [],
    battle_log: Array.isArray(data.battle_log) ? data.battle_log : [],
  }
}

export async function writeBattleData(data: BattleData) {
  await fs.writeFile(
    battleDataPath,
    `${JSON.stringify(data, null, 2)}\n`,
    "utf8"
  )
}
