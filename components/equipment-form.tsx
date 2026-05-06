"use client"

import { Save } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/ui/button"

type EquipmentFormProps = {
  initialRecord: Record<string, unknown>
  endpoint: string
  method?: "POST" | "PUT"
  redirectTo?: string
  submitLabel?: string
  busyLabel?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

export function EquipmentForm({
  initialRecord,
  endpoint,
  method = "PUT",
  redirectTo = "/equipment",
  submitLabel = "Save equipment",
  busyLabel = "Saving",
}: EquipmentFormProps) {
  const router = useRouter()
  const [json, setJson] = useState(() => JSON.stringify(initialRecord, null, 2))
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)

    let payload: unknown

    try {
      payload = JSON.parse(json)
    } catch {
      setError("Invalid JSON.")
      setIsSubmitting(false)
      return
    }

    if (
      !isRecord(payload) ||
      typeof payload.name !== "string" ||
      payload.name.trim().length === 0
    ) {
      setError("A name field is required.")
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })
      const result = (await response.json()) as { error?: string }

      if (!response.ok) {
        setError(result.error ?? "Could not save equipment.")
        return
      }

      router.push(redirectTo)
      router.refresh()
    } catch {
      setError("Could not save equipment.")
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
        {isSubmitting ? busyLabel : submitLabel}
      </Button>
    </form>
  )
}
