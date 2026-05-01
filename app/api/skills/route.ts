import { NextResponse } from "next/server"

import {
  isSkillCollection,
  readBattleData,
  writeBattleData,
} from "@/lib/battle-data"

export const runtime = "nodejs"

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function hasName(
  value: Record<string, unknown>
): value is Record<string, unknown> & { name: string } {
  return typeof value.name === "string" && value.name.trim().length > 0
}

export async function POST(request: Request) {
  let payload: unknown

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 })
  }

  if (!isRecord(payload) || typeof payload.collection !== "string") {
    return NextResponse.json(
      { error: "A skill collection is required." },
      { status: 400 }
    )
  }

  if (!isSkillCollection(payload.collection)) {
    return NextResponse.json(
      { error: "Skill section not found." },
      { status: 404 }
    )
  }

  const skill = payload.skill

  if (!isRecord(skill) || !hasName(skill)) {
    return NextResponse.json(
      { error: "A skill JSON object with a name is required." },
      { status: 400 }
    )
  }

  const data = await readBattleData()
  const records = data[payload.collection]
  const nameExists = records.some(
    (record) =>
      typeof record.name === "string" &&
      record.name.toLocaleLowerCase() === skill.name.toLocaleLowerCase()
  )

  if (nameExists) {
    return NextResponse.json(
      { error: "A skill with this name already exists." },
      { status: 409 }
    )
  }

  records.push(skill)
  await writeBattleData(data)

  return NextResponse.json(
    { collection: payload.collection, skill },
    { status: 201 }
  )
}
