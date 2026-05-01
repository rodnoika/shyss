"use client"

import { Save } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/ui/button"
import type { SkillCollection } from "@/lib/battle-data"

const templates: Record<SkillCollection, Record<string, unknown>> = {
  techniques: {
    name: "",
    type: "",
    effects: {},
    mechanics: {},
  },
  combat_stances: {
    name: "",
    description: "",
    bonuses: {},
  },
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function templateJson(collection: SkillCollection) {
  return JSON.stringify(templates[collection], null, 2)
}

export function SkillCreateForm() {
  const router = useRouter()
  const [collection, setCollection] = useState<SkillCollection>("techniques")
  const [json, setJson] = useState(() => templateJson("techniques"))
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateCollection(value: SkillCollection) {
    setCollection(value)
    setJson(templateJson(value))
    setError("")
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)

    let skill: unknown

    try {
      skill = JSON.parse(json)
    } catch {
      setError("Invalid JSON.")
      setIsSubmitting(false)
      return
    }

    if (
      !isRecord(skill) ||
      typeof skill.name !== "string" ||
      skill.name.trim().length === 0
    ) {
      setError("A name field is required.")
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch("/api/skills", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          collection,
          skill,
        }),
      })
      const result = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(result.error ?? "Could not create skill.")
        return
      }

      router.push("/skills")
      router.refresh()
    } catch {
      setError("Could not create skill.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <label className="block text-sm font-medium">
        Section
        <select
          value={collection}
          onChange={(event) =>
            updateCollection(event.target.value as SkillCollection)
          }
          className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
        >
          <option value="techniques">Technique</option>
          <option value="combat_stances">Combat stance</option>
        </select>
      </label>

      <label className="block text-sm font-medium">
        Data
        <textarea
          value={json}
          onChange={(event) => setJson(event.target.value)}
          className="mt-1 min-h-[28rem] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
          spellCheck={false}
        />
      </label>

      <Button type="submit" disabled={isSubmitting}>
        <Save />
        {isSubmitting ? "Creating" : "Create skill"}
      </Button>
    </form>
  )
}
