import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { CharacterForm } from "@/components/character-form"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"

export const dynamic = "force-dynamic"

export default async function NewCharacterPage() {
  const battleData = await readBattleData()
  const techniqueOptions = Array.from(
    new Set(
      [...battleData.techniques, ...battleData.combat_stances]
        .map((item) => item.name)
        .filter((name): name is string => typeof name === "string")
    )
  )
  const equipmentOptions = battleData.equipment
    .map((item) => ({
      name: typeof item.name === "string" ? item.name : "",
      category: typeof item.category === "string" ? item.category : "equipment",
      description:
        typeof item.type === "string"
          ? item.type
          : typeof item.description === "string"
            ? item.description
            : "",
    }))
    .filter((item) => item.name.length > 0)

  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/characters">
              <ArrowLeft />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Create Character</h1>
            <p className="text-sm text-muted-foreground">
              Add a new character to the battle data file.
            </p>
          </div>
        </div>

        <CharacterForm
          techniqueOptions={techniqueOptions}
          equipmentOptions={equipmentOptions}
        />
      </div>
    </main>
  )
}
