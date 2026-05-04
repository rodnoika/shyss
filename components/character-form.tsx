"use client"

import { Save } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/ui/button"
import type { Character } from "@/lib/battle-data"

type EquipmentOption = {
  name: string
  category: string
  description: string
}

type CharacterFormProps = {
  techniqueOptions: string[]
  equipmentOptions?: EquipmentOption[]
  initialCharacter?: Character
  endpoint?: string
  method?: "POST" | "PUT"
  redirectTo?: string
  submitLabel?: string
  submittingLabel?: string
}

type FormState = {
  name: string
  hpCurrent: string
  hpMax: string
  energyType: string
  energyNote: string
  energyCurrent: string
  energyMax: string
  damageBase: string
  damageWeapon: string
  damageTitleBonus: string
  path: string
  titles: string
  achievements: string
  skills: string
  activeEffects: string
  equipment: string[]
  bodyType: string
  bodyValue: string
  techniques: string[]
}

const initialState: FormState = {
  name: "",
  hpCurrent: "30",
  hpMax: "30",
  energyType: "none",
  energyNote: "",
  energyCurrent: "0",
  energyMax: "0",
  damageBase: "0",
  damageWeapon: "0",
  damageTitleBonus: "0",
  path: "",
  titles: "",
  achievements: "",
  skills: "",
  activeEffects: "",
  equipment: [],
  bodyType: "",
  bodyValue: "0",
  techniques: [],
}

function textList(values: string[] | undefined) {
  return values?.join("\n") ?? ""
}

function titleList(values: Character["titles"] | undefined) {
  return values?.map((title) => title.name).join("\n") ?? ""
}

function characterToFormState(character?: Character): FormState {
  if (!character) {
    return initialState
  }

  return {
    name: character.name,
    hpCurrent: String(character.hp.current),
    hpMax: String(character.hp.max),
    energyType: character.energy.type,
    energyNote: character.energy.note ?? "",
    energyCurrent: String(character.energy.current),
    energyMax: String(character.energy.max),
    damageBase: String(character.damage.base),
    damageWeapon: String(character.damage.weapon ?? 0),
    damageTitleBonus: String(character.damage.title_bonus ?? 0),
    path: character.path ?? "",
    titles: titleList(character.titles),
    achievements: textList(character.achievements),
    skills: textList(character.skills),
    activeEffects: textList(character.active_effects),
    equipment: character.equipment ?? [],
    bodyType: character.body?.type ?? "",
    bodyValue: String(character.body?.value ?? 0),
    techniques: character.techniques,
  }
}

function numberValue(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function lines(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

function fieldClassName() {
  return "mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20"
}

function labelClassName() {
  return "text-sm font-medium"
}

export function CharacterForm({
  techniqueOptions,
  equipmentOptions = [],
  initialCharacter,
  endpoint = "/api/characters",
  method = "POST",
  redirectTo = "/characters",
  submitLabel = "Create character",
  submittingLabel = "Creating",
}: CharacterFormProps) {
  const router = useRouter()
  const [form, setForm] = useState(() => characterToFormState(initialCharacter))
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const originalTitleBonuses = useMemo(
    () =>
      new Map(
        (initialCharacter?.titles ?? []).map((title) => [
          title.name,
          title.bonuses,
        ])
      ),
    [initialCharacter]
  )

  const totalDamage = useMemo(
    () =>
      numberValue(form.damageBase) +
      numberValue(form.damageWeapon) +
      numberValue(form.damageTitleBonus),
    [form.damageBase, form.damageTitleBonus, form.damageWeapon]
  )

  function updateField<Key extends keyof FormState>(
    key: Key,
    value: FormState[Key]
  ) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }))
  }

  function toggleTechnique(technique: string) {
    setForm((currentForm) => ({
      ...currentForm,
      techniques: currentForm.techniques.includes(technique)
        ? currentForm.techniques.filter((item) => item !== technique)
        : [...currentForm.techniques, technique],
    }))
  }

  function toggleEquipment(equipment: string) {
    setForm((currentForm) => ({
      ...currentForm,
      equipment: currentForm.equipment.includes(equipment)
        ? currentForm.equipment.filter((item) => item !== equipment)
        : [...currentForm.equipment, equipment],
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)

    const payload = {
      name: form.name,
      hp: {
        current: numberValue(form.hpCurrent),
        max: numberValue(form.hpMax),
      },
      energy: {
        type: form.energyType || "none",
        note: form.energyNote,
        current: numberValue(form.energyCurrent),
        max: numberValue(form.energyMax),
      },
      damage: {
        base: numberValue(form.damageBase),
        weapon: numberValue(form.damageWeapon),
        title_bonus: numberValue(form.damageTitleBonus),
        total: totalDamage,
      },
      titles: lines(form.titles).map((title) => ({
        name: title,
        bonuses: originalTitleBonuses.get(title) ?? {},
      })),
      path: form.path,
      achievements: lines(form.achievements),
      techniques: form.techniques,
      skills: lines(form.skills),
      active_effects: lines(form.activeEffects),
      equipment: form.equipment,
      body: {
        type: form.bodyType,
        value: numberValue(form.bodyValue),
      },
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
        setError(result.error ?? "Could not create character.")
        return
      }

      router.push(redirectTo)
      router.refresh()
    } catch {
      setError("Could not create character.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <h2 className="font-medium">Base</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClassName()}>
            Name
            <input
              required
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            Path
            <input
              value={form.path}
              onChange={(event) => updateField("path", event.target.value)}
              className={fieldClassName()}
              placeholder="Optional"
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <h2 className="font-medium">Stats</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelClassName()}>
            HP current
            <input
              type="number"
              value={form.hpCurrent}
              onChange={(event) => updateField("hpCurrent", event.target.value)}
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            HP max
            <input
              type="number"
              value={form.hpMax}
              onChange={(event) => updateField("hpMax", event.target.value)}
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            Energy current
            <input
              type="number"
              value={form.energyCurrent}
              onChange={(event) =>
                updateField("energyCurrent", event.target.value)
              }
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            Energy max
            <input
              type="number"
              value={form.energyMax}
              onChange={(event) => updateField("energyMax", event.target.value)}
              className={fieldClassName()}
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClassName()}>
            Energy type
            <input
              value={form.energyType}
              onChange={(event) =>
                updateField("energyType", event.target.value)
              }
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            Energy note
            <input
              value={form.energyNote}
              onChange={(event) =>
                updateField("energyNote", event.target.value)
              }
              className={fieldClassName()}
              placeholder="Optional"
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div>
          <h2 className="font-medium">Damage</h2>
          <p className="text-sm text-muted-foreground">Total: {totalDamage}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={labelClassName()}>
            Base
            <input
              type="number"
              value={form.damageBase}
              onChange={(event) =>
                updateField("damageBase", event.target.value)
              }
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            Weapon
            <input
              type="number"
              value={form.damageWeapon}
              onChange={(event) =>
                updateField("damageWeapon", event.target.value)
              }
              className={fieldClassName()}
            />
          </label>
          <label className={labelClassName()}>
            Title bonus
            <input
              type="number"
              value={form.damageTitleBonus}
              onChange={(event) =>
                updateField("damageTitleBonus", event.target.value)
              }
              className={fieldClassName()}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <h2 className="font-medium">Techniques</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {techniqueOptions.map((technique) => (
            <label
              key={technique}
              className="flex items-start gap-2 rounded-md border border-border p-3 text-sm"
            >
              <input
                type="checkbox"
                checked={form.techniques.includes(technique)}
                onChange={() => toggleTechnique(technique)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>{technique}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div>
          <h2 className="font-medium">Equipment</h2>
          <p className="text-sm text-muted-foreground">
            Select weapons, armor, artifacts, or other items assigned to this
            character.
          </p>
        </div>

        {equipmentOptions.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {equipmentOptions.map((equipment) => (
              <label
                key={equipment.name}
                className="flex items-start gap-2 rounded-md border border-border p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={form.equipment.includes(equipment.name)}
                  onChange={() => toggleEquipment(equipment.name)}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block font-medium">{equipment.name}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {equipment.category}
                    {equipment.description ? ` - ${equipment.description}` : ""}
                  </span>
                </span>
              </label>
            ))}
          </div>
        ) : (
          <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
            No equipment records found.
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <h2 className="font-medium">Lists</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClassName()}>
            Titles
            <textarea
              value={form.titles}
              onChange={(event) => updateField("titles", event.target.value)}
              className={fieldClassName()}
              rows={4}
            />
          </label>
          <label className={labelClassName()}>
            Achievements
            <textarea
              value={form.achievements}
              onChange={(event) =>
                updateField("achievements", event.target.value)
              }
              className={fieldClassName()}
              rows={4}
            />
          </label>
          <label className={labelClassName()}>
            Skills
            <textarea
              value={form.skills}
              onChange={(event) => updateField("skills", event.target.value)}
              className={fieldClassName()}
              rows={4}
            />
          </label>
          <label className={labelClassName()}>
            Active effects
            <textarea
              value={form.activeEffects}
              onChange={(event) =>
                updateField("activeEffects", event.target.value)
              }
              className={fieldClassName()}
              rows={4}
            />
          </label>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <h2 className="font-medium">Body</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClassName()}>
            Body type
            <input
              value={form.bodyType}
              onChange={(event) => updateField("bodyType", event.target.value)}
              className={fieldClassName()}
              placeholder="Optional"
            />
          </label>
          <label className={labelClassName()}>
            Body value
            <input
              type="number"
              value={form.bodyValue}
              onChange={(event) => updateField("bodyValue", event.target.value)}
              className={fieldClassName()}
            />
          </label>
        </div>
      </section>

      <Button type="submit" disabled={isSubmitting}>
        <Save />
        {isSubmitting ? submittingLabel : submitLabel}
      </Button>
    </form>
  )
}
