import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { EquipmentForm } from "@/components/equipment-form"
import { Button } from "@/components/ui/button"

const TEMPLATE: Record<string, unknown> = {
  name: "",
  category: "weapon",
  type: "",
  enchantments: [],
  skills: [],
  status: "owned",
}

export default function NewEquipmentPage() {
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
            <h1 className="text-2xl font-semibold">Create Equipment</h1>
            <p className="text-sm text-muted-foreground">
              Add a weapon, armor, or artifact to the battle data file.
            </p>
          </div>
        </div>

        <EquipmentForm
          initialRecord={TEMPLATE}
          endpoint="/api/equipment"
          method="POST"
          submitLabel="Create equipment"
          busyLabel="Creating"
        />
      </div>
    </main>
  )
}
