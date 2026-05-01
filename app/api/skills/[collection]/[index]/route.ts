import { NextResponse } from "next/server"

import {
  isSkillCollection,
  readBattleData,
  writeBattleData,
} from "@/lib/battle-data"

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{
    collection: string
    index: string
  }>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function hasName(
  value: Record<string, unknown>
): value is Record<string, unknown> & { name: string } {
  return typeof value.name === "string" && value.name.trim().length > 0
}

function parseIndex(value: string, length: number) {
  const index = Number(value)

  return Number.isInteger(index) && index >= 0 && index < length ? index : null
}

export async function PUT(request: Request, context: RouteContext) {
  const { collection, index: indexValue } = await context.params

  if (!isSkillCollection(collection)) {
    return NextResponse.json(
      { error: "Skill section not found." },
      { status: 404 }
    )
  }

  const data = await readBattleData()
  const records = data[collection]
  const index = parseIndex(indexValue, records.length)

  if (index === null) {
    return NextResponse.json({ error: "Skill not found." }, { status: 404 })
  }

  let payload: unknown

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 })
  }

  if (!isRecord(payload) || !hasName(payload)) {
    return NextResponse.json(
      { error: "A skill JSON object with a name is required." },
      { status: 400 }
    )
  }

  const nameExists = records.some(
    (record, recordIndex) =>
      recordIndex !== index &&
      typeof record.name === "string" &&
      record.name.toLocaleLowerCase() === payload.name.toLocaleLowerCase()
  )

  if (nameExists) {
    return NextResponse.json(
      { error: "A skill with this name already exists." },
      { status: 409 }
    )
  }

  records[index] = payload
  await writeBattleData(data)

  return NextResponse.json({ skill: payload })
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { collection, index: indexValue } = await context.params

  if (!isSkillCollection(collection)) {
    return NextResponse.json(
      { error: "Skill section not found." },
      { status: 404 }
    )
  }

  const data = await readBattleData()
  const records = data[collection]
  const index = parseIndex(indexValue, records.length)

  if (index === null) {
    return NextResponse.json({ error: "Skill not found." }, { status: 404 })
  }

  const [skill] = records.splice(index, 1)
  await writeBattleData(data)

  return NextResponse.json({ skill })
}
