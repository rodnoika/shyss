import { Plus } from "lucide-react"
import Link from "next/link"

import { BattleCardList } from "@/components/battle-card-list"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"
import { buildCards } from "@/lib/battle-cards"

export const dynamic = "force-dynamic"

export default async function EquipmentPage() {
  const battleData = await readBattleData()
  const cards = buildCards("equipment", battleData.equipment).map(
    (card, index) => ({
      ...card,
      editHref: `/equipment/${index}/edit`,
      deleteEndpoint: `/api/equipment/${index}`,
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
            <h1 className="text-2xl font-semibold">Equipment</h1>
            <p className="text-sm text-muted-foreground">
              Weapons, armor, and artifacts with their bonuses, enchantments,
              and skills.
            </p>
          </div>
        </div>

        <Button asChild>
          <Link href="/equipment/new">
            <Plus />
            New equipment
          </Link>
        </Button>

        {cards.length > 0 ? (
          <BattleCardList cards={cards} />
        ) : (
          <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
            Нет данных о снаряжении.
          </div>
        )}
      </div>
    </main>
  )
}
