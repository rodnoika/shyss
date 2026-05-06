import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { EquipmentForm } from "@/components/equipment-form"
import { Button } from "@/components/ui/button"
import { readBattleData } from "@/lib/battle-data"

export const dynamic = "force-dynamic"

type EditEquipmentPageProps = {
  params: Promise<{
    index: string
  }>
}

export default async function EditEquipmentPage({
  params,
}: EditEquipmentPageProps) {
  const { index: indexValue } = await params
  const index = Number(indexValue)
  const battleData = await readBattleData()
  const record =
    Number.isInteger(index) && index >= 0
      ? battleData.equipment[index]
      : null

  if (!record) {
    notFound()
  }

  const name = typeof record.name === "string" ? record.name : "Equipment"

  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/equipment">
              <ArrowLeft />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Edit Equipment</h1>
            <p className="text-sm text-muted-foreground">{name}</p>
          </div>
        </div>

        <EquipmentForm
          initialRecord={record}
          endpoint={`/api/equipment/${index}`}
        />
      </div>
    </main>
  )
}
