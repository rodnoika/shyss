"use client"

import { Pencil } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { DeleteResourceButton } from "@/components/delete-resource-button"
import { Button } from "@/components/ui/button"
import type { Card } from "@/lib/battle-cards"
import { cn } from "@/lib/utils"

type BattleCardListProps = {
  cards: Card[]
}

export function BattleCardList({ cards }: BattleCardListProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    cards[0] ? [cards[0].id] : []
  )

  function toggleCard(cardId: string) {
    setSelectedIds((currentIds) =>
      currentIds.includes(cardId)
        ? currentIds.filter((id) => id !== cardId)
        : [...currentIds, cardId]
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {cards.map((card) => {
        const isSelected = selectedIds.includes(card.id)
        const inputId = `select-${card.id}`

        return (
          <div
            key={card.id}
            className={cn(
              "rounded-lg border p-4 transition hover:bg-muted",
              isSelected ? "border-primary bg-muted" : "border-border bg-card"
            )}
          >
            <div className="flex items-start gap-3">
              <input
                id={inputId}
                type="checkbox"
                checked={isSelected}
                onChange={() => toggleCard(card.id)}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <label htmlFor={inputId} className="min-w-0 cursor-pointer">
                    <div className="text-xs text-muted-foreground">
                      {card.category}
                    </div>
                    <h2 className="mt-2 font-medium">{card.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {card.description}
                    </p>
                  </label>

                  {card.editHref || card.deleteEndpoint ? (
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {card.editHref ? (
                        <Button asChild variant="outline" size="sm">
                          <Link href={card.editHref}>
                            <Pencil />
                            Edit
                          </Link>
                        </Button>
                      ) : null}
                      {card.deleteEndpoint ? (
                        <DeleteResourceButton
                          endpoint={card.deleteEndpoint}
                          label={card.deleteLabel ?? card.name}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <dl className="mt-4 grid gap-2">
                  {card.details.map((detail) => (
                    <div
                      key={`${detail.label}-${detail.value}`}
                      className="rounded-md bg-background/60 p-3 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-3"
                    >
                      <dt className="text-xs font-medium text-muted-foreground">
                        {detail.label}
                      </dt>
                      <dd className="mt-1 text-sm break-words sm:mt-0">
                        {detail.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
