import { Plus } from "lucide-react"
import Link from "next/link"

import { BattleCardList } from "@/components/battle-card-list"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"
import { buildCards } from "@/lib/battle-cards"

export const dynamic = "force-dynamic"

export default async function SkillsPage() {
  const battleData = await readBattleData()
  const cards = [
    ...buildCards("techniques", battleData.techniques).map((card, index) => ({
      ...card,
      editHref: `/skills/techniques/${index}/edit`,
      deleteEndpoint: `/api/skills/techniques/${index}`,
      deleteLabel: card.name,
    })),
    ...buildCards("combat_stances", battleData.combat_stances).map(
      (card, index) => ({
        ...card,
        editHref: `/skills/combat_stances/${index}/edit`,
        deleteEndpoint: `/api/skills/combat_stances/${index}`,
        deleteLabel: card.name,
      })
    ),
  ]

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
            <h1 className="text-2xl font-semibold">Skills Description</h1>
            <p className="text-sm text-muted-foreground">
              Select one or more skill cards.
            </p>
          </div>
        </div>

        <Button asChild>
          <Link href="/skills/new">
            <Plus />
            New skill
          </Link>
        </Button>

        <BattleCardList cards={cards} />
      </div>
    </main>
  )
}
