import { NextResponse } from "next/server"

import { readBattleData, writeBattleData } from "@/lib/battle-data"
import { characterFromPayload } from "@/lib/character-payload"

export const runtime = "nodejs"

export async function POST(request: Request) {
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

  const data = await readBattleData()
  const nameExists = data.characters.some(
    (existingCharacter) =>
      existingCharacter.name.toLocaleLowerCase() ===
      character.name.toLocaleLowerCase()
  )

  if (nameExists) {
    return NextResponse.json(
      { error: "A character with this name already exists." },
      { status: 409 }
    )
  }

  data.characters.push(character)
  await writeBattleData(data)

  return NextResponse.json({ character }, { status: 201 })
}
