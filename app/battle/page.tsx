import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { BattleNotes } from "@/components/battle-notes"
import { BattleSimulator } from "@/components/battle-simulator"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"

export const dynamic = "force-dynamic"

export default async function BattlePage() {
  const battleData = await readBattleData()

  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Battle Simulator</h1>
          </div>
        </div>

        <BattleNotes />

        <BattleSimulator
          characters={battleData.characters}
          skills={[...battleData.techniques, ...battleData.combat_stances]}
        />
      </div>
    </main>
  )
}
