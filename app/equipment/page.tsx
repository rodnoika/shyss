import Link from "next/link"

import { BattleCardList } from "@/components/battle-card-list"
import { readBattleData } from "@/lib/battle-data"
import { buildCards } from "@/lib/battle-cards"

export const dynamic = "force-dynamic"

export default async function EquipmentPage() {
  const battleData = await readBattleData()
  const cards = buildCards("equipment", battleData.equipment)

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
