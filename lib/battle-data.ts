import { promises as fs } from "node:fs"
import path from "node:path"

import { list, put } from "@vercel/blob"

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
const BLOB_PATHNAME = "rp_battle_data.json"

export const skillCollections = ["techniques", "combat_stances"] as const

export type SkillCollection = (typeof skillCollections)[number]

export function isSkillCollection(value: string): value is SkillCollection {
  return skillCollections.includes(value as SkillCollection)
}

function blobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN
}

function isVercelRuntime() {
  return Boolean(process.env.VERCEL)
}

function shouldUseBlob() {
  return Boolean(blobToken())
}

function normalize(
  data: Partial<BattleData> & Record<string, unknown>
): BattleData {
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

async function readFromFile(): Promise<BattleData> {
  const file = await fs.readFile(battleDataPath, "utf8")
  const data = JSON.parse(file) as Partial<BattleData> & Record<string, unknown>

  return normalize(data)
}

async function findBlobUrl() {
  const result = await list({ prefix: BLOB_PATHNAME, token: blobToken() })
  const match = result.blobs.find((blob) => blob.pathname === BLOB_PATHNAME)

  return match?.downloadUrl ?? match?.url ?? null
}

async function readFromBlob(): Promise<BattleData> {
  const url = await findBlobUrl()

  if (!url) {
    const seeded = await readFromFile()

    await writeToBlob(seeded)

    return seeded
  }

  const response = await fetch(url, { cache: "no-store" })

  if (!response.ok) {
    throw new Error(`Failed to fetch blob (${response.status}).`)
  }

  const data = (await response.json()) as Partial<BattleData> &
    Record<string, unknown>

  return normalize(data)
}

async function writeToBlob(data: BattleData) {
  await put(BLOB_PATHNAME, `${JSON.stringify(data, null, 2)}\n`, {
    access: "public",
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
    token: blobToken(),
  })
}

async function writeToFile(data: BattleData) {
  await fs.writeFile(
    battleDataPath,
    `${JSON.stringify(data, null, 2)}\n`,
    "utf8"
  )
}

export async function readBattleData(): Promise<BattleData> {
  if (shouldUseBlob()) {
    return readFromBlob()
  }

  return readFromFile()
}

export async function writeBattleData(data: BattleData) {
  if (shouldUseBlob()) {
    await writeToBlob(data)
    return
  }

  if (isVercelRuntime()) {
    throw new Error(
      "BLOB_READ_WRITE_TOKEN is not set. Connect a Vercel Blob store to this project and redeploy."
    )
  }

  await writeToFile(data)
}
