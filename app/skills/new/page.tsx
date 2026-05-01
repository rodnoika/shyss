import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { SkillCreateForm } from "@/components/skill-create-form"
import { Button } from "@/components/ui/button"

export default function NewSkillPage() {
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
            <h1 className="text-2xl font-semibold">Create Skill</h1>
            <p className="text-sm text-muted-foreground">
              Add a technique or combat stance to the battle data file.
            </p>
          </div>
        </div>

        <SkillCreateForm />
      </div>
    </main>
  )
}
