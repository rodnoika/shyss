import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { CharacterForm } from "@/components/character-form"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"

export const dynamic = "force-dynamic"

type EditCharacterPageProps = {
  params: Promise<{
    index: string
  }>
}

export default async function EditCharacterPage({
  params,
}: EditCharacterPageProps) {
  const { index: indexValue } = await params
  const index = Number(indexValue)
  const battleData = await readBattleData()
  const character =
    Number.isInteger(index) && index >= 0 ? battleData.characters[index] : null

  if (!character) {
    notFound()
  }

  const techniqueOptions = Array.from(
    new Set(
      [...battleData.techniques, ...battleData.combat_stances]
        .map((item) => item.name)
        .filter((name): name is string => typeof name === "string")
    )
  )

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
            <h1 className="text-2xl font-semibold">Edit Character</h1>
            <p className="text-sm text-muted-foreground">{character.name}</p>
          </div>
        </div>

        <CharacterForm
          techniqueOptions={techniqueOptions}
          initialCharacter={character}
          endpoint={`/api/characters/${index}`}
          method="PUT"
          submitLabel="Save character"
          submittingLabel="Saving"
        />
      </div>
    </main>
  )
}
