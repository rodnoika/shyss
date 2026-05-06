"use client"

import { NotebookPen } from "lucide-react"
import { useEffect, useState } from "react"

const STORAGE_KEY = "battle-notes"

export function BattleNotes() {
  const [notes, setNotes] = useState("")
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)

      if (stored !== null) {
        setNotes(stored)
      }
    } catch {
      /* ignore storage errors */
    }

    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) {
      return
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, notes)
    } catch {
      /* ignore storage errors */
    }
  }, [hydrated, notes])

  return (
    <section className="space-y-2 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <NotebookPen className="size-4" />
          <h2 className="font-medium">Заметки</h2>
        </div>
        {notes.length > 0 ? (
          <button
            type="button"
            onClick={() => setNotes("")}
            className="text-xs text-muted-foreground transition hover:text-foreground"
          >
            Очистить
          </button>
        ) : null}
      </div>
      <textarea
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Записи о бое: инициатива, кулдауны, эффекты, договоренности..."
        className="min-h-[120px] w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20"
        spellCheck={false}
      />
    </section>
  )
}
