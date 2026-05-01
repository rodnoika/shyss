import { Plus } from "lucide-react"
import Link from "next/link"

import { BattleCardList } from "@/components/battle-card-list"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"
import { buildCards } from "@/lib/battle-cards"

export const dynamic = "force-dynamic"

export default async function CharactersPage() {
  const battleData = await readBattleData()
  const cards = buildCards("characters", battleData.characters).map(
    (card, index) => ({
      ...card,
      editHref: `/characters/${index}/edit`,
      deleteEndpoint: `/api/characters/${index}`,
      deleteLabel: card.name,
    })
  )

  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-3">
          <Link
            href="/"
            className="text-sm text-muted-foreground transition hover:text-foreground"
          >
            Back
          </Link>
          <div>
            <h1 className="text-2xl font-semibold">Characters</h1>
            <p className="text-sm text-muted-foreground">
              Select one or more character cards.
            </p>
          </div>
        </div>

        <Button asChild>
          <Link href="/characters/new">
            <Plus />
            New character
          </Link>
        </Button>

        <BattleCardList cards={cards} />
      </div>
    </main>
  )
}
