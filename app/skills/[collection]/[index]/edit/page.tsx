import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { TechniqueForm } from "@/components/technique-form"
import { Button } from "@/components/ui/button"
import { isSkillCollection, readBattleData } from "@/lib/battle-data"
import { label } from "@/lib/battle-cards"

export const dynamic = "force-dynamic"

type EditSkillPageProps = {
  params: Promise<{
    collection: string
    index: string
  }>
}

export default async function EditSkillPage({ params }: EditSkillPageProps) {
  const { collection, index: indexValue } = await params

  if (!isSkillCollection(collection)) {
    notFound()
  }

  const index = Number(indexValue)
  const battleData = await readBattleData()
  const record =
    Number.isInteger(index) && index >= 0 ? battleData[collection][index] : null

  if (!record) {
    notFound()
  }

  const name = typeof record.name === "string" ? record.name : "Skill"

  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/skills">
              <ArrowLeft />
              Back
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">Edit {label(collection)}</h1>
            <p className="text-sm text-muted-foreground">{name}</p>
          </div>
        </div>

        <TechniqueForm
          initialRecord={record}
          endpoint={`/api/skills/${collection}/${index}`}
        />
      </div>
    </main>
  )
}
