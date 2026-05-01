"use client"

import { RotateCcw, Swords } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import type { Character } from "@/lib/battle-data"
import { cn } from "@/lib/utils"

type Combatant = {
  id: string
  name: string
  hp: number
  maxHp: number
  baseDamage: number
  damage: number
  defense: number
  hit: number
  dodge: number
  enemyDodgeModifier: number
  energy: string
  skills: string[]
  activeEffects: string[]
  buffNotes: string[]
}

type BattleSimulatorProps = {
  characters: Character[]
  skills: Record<string, unknown>[]
}

type Buffs = {
  hp: number
  damage: number
  defense: number
  hit: number
  dodge: number
  enemyDodgeModifier: number
  activeEffects: string[]
  notes: string[]
}

type AttackResult = {
  nextHp: number
  messages: string[]
}

type Side = "left" | "right"

const emptyBuffs: Buffs = {
  hp: 0,
  damage: 0,
  defense: 0,
  hit: 0,
  dodge: 0,
  enemyDodgeModifier: 0,
  activeEffects: [],
  notes: [],
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : ""
}

function stringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : []
}

function recordValue(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function namedSkillMap(skills: Record<string, unknown>[]) {
  return new Map(
    skills
      .map((skill) => [stringValue(skill.name), skill] as const)
      .filter(([name]) => name.length > 0)
  )
}

function applyNumericBuff(
  buffs: Buffs,
  skillName: string,
  key: string,
  value: unknown
) {
  const amount = numberValue(value)

  if (amount === 0) {
    return
  }

  const note = `${skillName}: ${key.replace(/_/g, " ")} ${amount > 0 ? "+" : ""}${amount}`

  switch (key) {
    case "hp":
    case "health":
      buffs.hp += amount
      buffs.notes.push(note)
      break
    case "damage":
    case "damage_bonus":
      buffs.damage += amount
      buffs.notes.push(note)
      break
    case "defense":
    case "defense_per_ally":
      buffs.defense += amount
      buffs.notes.push(note)
      break
    case "hit":
    case "hit_per_ally":
    case "counter_hit_bonus":
      buffs.hit += amount
      buffs.notes.push(note)
      break
    case "dodge":
    case "dodge_percent":
      buffs.dodge += amount
      buffs.notes.push(note)
      break
    case "enemy_dodge":
      buffs.enemyDodgeModifier += amount
      buffs.notes.push(note)
      break
    default:
      buffs.notes.push(note)
  }
}

function applyEffectRecord(
  buffs: Buffs,
  skillName: string,
  record: Record<string, unknown> | null
) {
  if (!record) {
    return
  }

  for (const [key, value] of Object.entries(record)) {
    applyNumericBuff(buffs, skillName, key, value)
  }
}

function buffsForCharacter(
  character: Character,
  skillsByName: Map<string, Record<string, unknown>>
) {
  const buffs: Buffs = {
    ...emptyBuffs,
    activeEffects: [],
    notes: [],
  }
  const assignedSkills = [...character.techniques, ...character.skills]

  for (const skillName of assignedSkills) {
    const skill = skillsByName.get(skillName)

    if (!skill) {
      continue
    }

    applyEffectRecord(buffs, skillName, recordValue(skill.bonuses))
    applyEffectRecord(buffs, skillName, recordValue(skill.effects))

    const passives = Array.isArray(skill.passives) ? skill.passives : []

    for (const passive of passives) {
      const passiveRecord = recordValue(passive)
      const passiveName = stringValue(passiveRecord?.name) || skillName

      applyEffectRecord(buffs, passiveName, recordValue(passiveRecord?.effects))
    }

    buffs.activeEffects.push(...stringArray(skill.active_effects))
  }

  return buffs
}

function toCombatant(
  character: Character,
  index: number,
  skillsByName: Map<string, Record<string, unknown>>
): Combatant {
  const buffs = buffsForCharacter(character, skillsByName)
  const maxHp = Math.max(1, character.hp.max + buffs.hp)
  const baseDamage = Math.max(
    0,
    character.damage.total ?? character.damage.base ?? 0
  )
  const damage = Math.max(0, baseDamage + buffs.damage)

  return {
    id: String(index),
    name: character.name,
    hp: Math.min(Math.max(0, character.hp.current + buffs.hp), maxHp),
    maxHp,
    baseDamage,
    damage,
    defense: Math.max(0, buffs.defense),
    hit: buffs.hit,
    dodge: Math.max(0, buffs.dodge),
    enemyDodgeModifier: buffs.enemyDodgeModifier,
    energy: `${character.energy.current} / ${character.energy.max}`,
    skills: Array.from(new Set([...character.techniques, ...character.skills])),
    activeEffects: Array.from(
      new Set([...character.active_effects, ...buffs.activeEffects])
    ),
    buffNotes: buffs.notes,
  }
}

function healthPercent(combatant: Combatant) {
  return Math.round((combatant.hp / combatant.maxHp) * 100)
}

function alive(combatant: Combatant) {
  return combatant.hp > 0
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function attackResult(attacker: Combatant, target: Combatant): AttackResult {
  const effectiveDodge = Math.max(0, target.dodge + attacker.enemyDodgeModifier)
  const hitChance = clamp(75 + attacker.hit - effectiveDodge, 5, 95)
  const roll = Math.ceil(Math.random() * 100)

  if (roll > hitChance) {
    return {
      nextHp: target.hp,
      messages: [
        `${attacker.name} misses ${target.name}. Roll ${roll}, needed ${hitChance}.`,
      ],
    }
  }

  const damage =
    attacker.damage > 0 ? Math.max(1, attacker.damage - target.defense) : 0
  const nextHp = Math.max(0, target.hp - damage)
  const messages = [
    `${attacker.name} hits ${target.name} for ${damage}. ${target.name}: ${nextHp} / ${target.maxHp} HP.`,
  ]

  if (target.defense > 0) {
    messages.push(
      `${target.name}'s defense reduced damage by ${target.defense}.`
    )
  }

  if (nextHp === 0) {
    messages.push(`${target.name} is defeated.`)
  }

  return {
    nextHp,
    messages,
  }
}

export function BattleSimulator({ characters, skills }: BattleSimulatorProps) {
  const skillsByName = useMemo(() => namedSkillMap(skills), [skills])
  const initialCombatants = useMemo(
    () =>
      characters.map((character, index) =>
        toCombatant(character, index, skillsByName)
      ),
    [characters, skillsByName]
  )
  const [combatants, setCombatants] = useState(initialCombatants)
  const [leftId, setLeftId] = useState(initialCombatants[0]?.id ?? "")
  const [rightId, setRightId] = useState(initialCombatants[1]?.id ?? "")
  const [moveCount, setMoveCount] = useState("5")
  const [nextMover, setNextMover] = useState<Side>("left")
  const [log, setLog] = useState<string[]>([])

  const leftCombatant = combatants.find((combatant) => combatant.id === leftId)
  const rightCombatant = combatants.find(
    (combatant) => combatant.id === rightId
  )
  const selectedCombatants = [leftCombatant, rightCombatant].filter(
    (combatant): combatant is Combatant => Boolean(combatant)
  )
  const selectedSideCombatants = [
    { side: "Side A", combatant: leftCombatant },
    { side: "Side B", combatant: rightCombatant },
  ].filter((item): item is { side: string; combatant: Combatant } =>
    Boolean(item.combatant)
  )
  const battleFinished =
    selectedCombatants.length === 2 &&
    (!alive(selectedCombatants[0]) || !alive(selectedCombatants[1]))
  const winner = battleFinished
    ? selectedCombatants.find((combatant) => alive(combatant))
    : null

  function alternativeId(excludedId: string) {
    return (
      combatants.find((combatant) => combatant.id !== excludedId)?.id ??
      excludedId
    )
  }

  function selectLeft(id: string) {
    setLeftId(id)

    if (id === rightId) {
      setRightId(alternativeId(id))
    }
  }

  function selectRight(id: string) {
    setRightId(id)

    if (id === leftId) {
      setLeftId(alternativeId(id))
    }
  }

  function sideIds(side: Side) {
    return side === "left"
      ? { attackerId: leftId, targetId: rightId }
      : { attackerId: rightId, targetId: leftId }
  }

  function otherSide(side: Side): Side {
    return side === "left" ? "right" : "left"
  }

  function applyAttack(side: Side) {
    const { attackerId, targetId } = sideIds(side)
    const attacker = combatants.find((combatant) => combatant.id === attackerId)
    const target = combatants.find((combatant) => combatant.id === targetId)

    if (!attacker || !target || !alive(attacker) || !alive(target)) {
      return
    }

    const result = attackResult(attacker, target)

    setCombatants((currentCombatants) =>
      currentCombatants.map((combatant) =>
        combatant.id === target.id
          ? { ...combatant, hp: result.nextHp }
          : combatant
      )
    )
    setNextMover(otherSide(side))
    setLog((currentLog) => [...result.messages, ...currentLog].slice(0, 30))
  }

  function simulateMoves() {
    const moves = clamp(Math.floor(Number(moveCount)), 1, 100)
    let mover = nextMover
    let nextCombatants = combatants.map((combatant) => ({ ...combatant }))
    const messages: string[] = []

    for (let move = 1; move <= moves; move += 1) {
      const { attackerId, targetId } = sideIds(mover)
      const attacker = nextCombatants.find(
        (combatant) => combatant.id === attackerId
      )
      const target = nextCombatants.find(
        (combatant) => combatant.id === targetId
      )

      if (!attacker || !target || !alive(attacker) || !alive(target)) {
        break
      }

      const result = attackResult(attacker, target)

      nextCombatants = nextCombatants.map((combatant) =>
        combatant.id === target.id
          ? { ...combatant, hp: result.nextHp }
          : combatant
      )
      messages.push(
        ...result.messages.map((message) => `Move ${move}: ${message}`)
      )
      mover = otherSide(mover)
    }

    if (messages.length === 0) {
      return
    }

    setCombatants(nextCombatants)
    setNextMover(mover)
    setLog((currentLog) => [...messages, ...currentLog].slice(0, 30))
  }

  function resetBattle() {
    setCombatants(initialCombatants)
    setLeftId(initialCombatants[0]?.id ?? "")
    setRightId(initialCombatants[1]?.id ?? "")
    setNextMover("left")
    setLog([])
  }

  if (combatants.length < 2) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        Create at least two characters to simulate a battle.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Side A
            <select
              value={leftId}
              onChange={(event) => selectLeft(event.target.value)}
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            >
              {combatants.map((combatant) => (
                <option
                  key={combatant.id}
                  value={combatant.id}
                  disabled={combatant.id === rightId}
                >
                  {combatant.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium">
            Side B
            <select
              value={rightId}
              onChange={(event) => selectRight(event.target.value)}
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            >
              {combatants.map((combatant) => (
                <option
                  key={combatant.id}
                  value={combatant.id}
                  disabled={combatant.id === leftId}
                >
                  {combatant.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 lg:grid-cols-[1fr_1fr_auto_auto] lg:items-end">
          <Button
            type="button"
            onClick={() => applyAttack("left")}
            disabled={battleFinished || !leftCombatant || !rightCombatant}
          >
            <Swords />
            {leftCombatant?.name ?? "Side A"} attacks
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => applyAttack("right")}
            disabled={battleFinished || !leftCombatant || !rightCombatant}
          >
            <Swords />
            {rightCombatant?.name ?? "Side B"} attacks
          </Button>
          <label className="text-sm font-medium">
            Moves
            <input
              type="number"
              min={1}
              max={100}
              value={moveCount}
              onChange={(event) => setMoveCount(event.target.value)}
              className="mt-1 h-8 w-full rounded-md border border-input bg-background px-3 text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20 lg:w-24"
            />
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={simulateMoves}
            disabled={battleFinished || !leftCombatant || !rightCombatant}
          >
            Simulate
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
            Next move: {nextMover === "left" ? "Side A" : "Side B"}
          </div>
          <Button type="button" variant="ghost" onClick={resetBattle}>
            <RotateCcw />
            Reset
          </Button>
        </div>

        {winner ? (
          <div className="rounded-md bg-muted p-3 text-sm font-medium">
            Winner: {winner.name}
          </div>
        ) : null}
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        {selectedSideCombatants.map(({ side, combatant }) => {
          const percent = healthPercent(combatant)

          return (
            <div
              key={combatant.id}
              className={cn(
                "rounded-lg border border-border bg-card p-4",
                !alive(combatant) && "opacity-60"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-muted-foreground">{side}</div>
                  <h2 className="font-medium">{combatant.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    Damage {combatant.damage} · Energy {combatant.energy}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Defense {combatant.defense} - Hit {combatant.hit} - Dodge{" "}
                    {combatant.dodge}
                  </p>
                </div>
                <div className="text-sm font-medium">
                  {combatant.hp} / {combatant.maxHp}
                </div>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-4 grid gap-2 text-sm">
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Skills
                  </div>
                  <div className="mt-1">
                    {combatant.skills.length > 0
                      ? combatant.skills.join(", ")
                      : "None"}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Active effects
                  </div>
                  <div className="mt-1">
                    {combatant.activeEffects.length > 0
                      ? combatant.activeEffects.join(", ")
                      : "None"}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground">
                    Applied buffs
                  </div>
                  <div className="mt-1">
                    {combatant.buffNotes.length > 0
                      ? combatant.buffNotes.join(", ")
                      : "None"}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <section className="rounded-lg border border-border bg-card p-4">
        <h2 className="font-medium">Battle Log</h2>
        <div className="mt-3 space-y-2">
          {log.length > 0 ? (
            log.map((entry, index) => (
              <div
                key={`${entry}-${index}`}
                className="rounded-md bg-muted px-3 py-2 text-sm"
              >
                {entry}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No actions have been simulated yet.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
