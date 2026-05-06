import { NextResponse } from "next/server"

import { readBattleData, writeBattleData } from "@/lib/battle-data"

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

  if (!isRecord(payload) || !hasName(payload)) {
    return NextResponse.json(
      { error: "An equipment JSON object with a name is required." },
      { status: 400 }
    )
  }

  const data = await readBattleData()
  const records = data.equipment
  const nameExists = records.some(
    (record) =>
      typeof record.name === "string" &&
      record.name.toLocaleLowerCase() === payload.name.toLocaleLowerCase()
  )

  if (nameExists) {
    return NextResponse.json(
      { error: "Equipment with this name already exists." },
      { status: 409 }
    )
  }

  records.push(payload)
  await writeBattleData(data)

  return NextResponse.json({ equipment: payload }, { status: 201 })
}
