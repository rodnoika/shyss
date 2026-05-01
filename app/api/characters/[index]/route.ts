import { NextResponse } from "next/server"

import { readBattleData, writeBattleData } from "@/lib/battle-data"
import { characterFromPayload } from "@/lib/character-payload"

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{
    index: string
  }>
}

function parseIndex(value: string, length: number) {
  const index = Number(value)

  return Number.isInteger(index) && index >= 0 && index < length ? index : null
}

export async function PUT(request: Request, context: RouteContext) {
  const { index: indexValue } = await context.params
  const data = await readBattleData()
  const index = parseIndex(indexValue, data.characters.length)

  if (index === null) {
    return NextResponse.json({ error: "Character not found." }, { status: 404 })
  }

  let payload: unknown

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 })
  }

  const character = characterFromPayload(payload)

  if (!character) {
    return NextResponse.json(
      { error: "Character name is required." },
      { status: 400 }
    )
  }

  const nameExists = data.characters.some(
    (existingCharacter, existingIndex) =>
      existingIndex !== index &&
      existingCharacter.name.toLocaleLowerCase() ===
        character.name.toLocaleLowerCase()
  )

  if (nameExists) {
    return NextResponse.json(
      { error: "A character with this name already exists." },
      { status: 409 }
    )
  }

  data.characters[index] = character
  await writeBattleData(data)

  return NextResponse.json({ character })
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { index: indexValue } = await context.params
  const data = await readBattleData()
  const index = parseIndex(indexValue, data.characters.length)

  if (index === null) {
    return NextResponse.json({ error: "Character not found." }, { status: 404 })
  }

  const [character] = data.characters.splice(index, 1)
  await writeBattleData(data)

  return NextResponse.json({ character })
}
