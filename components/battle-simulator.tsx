"use client"

import {
  Copy,
  HeartPulse,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Undo2,
  UserPlus,
} from "lucide-react"
import { useMemo, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import type { Character } from "@/lib/battle-data"
import { cn } from "@/lib/utils"

type Team = "A" | "B"

type Combatant = {
  id: string
  name: string
  team: Team
  hp: number
  maxHp: number
  armor: number
  maxArmor: number
  shield: number
  maxShield: number
  baseDamage: number
  damage: number
  hit: number
  dodge: number
  enemyDodgeModifier: number
  energy: string
  skills: string[]
  activeSkills: string[]
  activeEffects: string[]
  buffNotes: string[]
  manualEffects: string[]
  damageDealt: number
  damageTaken: number
  kills: number
}

type BattleSimulatorProps = {
  characters: Character[]
  skills: Record<string, unknown>[]
}

type Buffs = {
  hp: number
  armor: number
  shield: number
  damage: number
  hit: number
  dodge: number
  enemyDodgeModifier: number
  activeSkills: string[]
  activeEffects: string[]
  notes: string[]
}

type AttackModifiers = {
  damage: number
  hit: number
  enemyDodgeModifier: number
  notes: string[]
}

type AttackResult = {
  attacker: Combatant
  target: Combatant
  messages: string[]
  damageDealt: number
  killed: boolean
}

type StatKey = "hp" | "maxHp" | "damage" | "armor" | "shield" | "hit" | "dodge"

type Snapshot = {
  combatants: Combatant[]
  log: string[]
}

const emptyBuffs: Buffs = {
  hp: 0,
  armor: 0,
  shield: 0,
  damage: 0,
  hit: 0,
  dodge: 0,
  enemyDodgeModifier: 0,
  activeSkills: [],
  activeEffects: [],
  notes: [],
}

const emptyAttackModifiers: AttackModifiers = {
  damage: 0,
  hit: 0,
  enemyDodgeModifier: 0,
  notes: [],
}

const selectClassName =
  "mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
const inputClassName =
  "mt-1 h-8 w-full rounded-md border border-input bg-background px-2 text-sm transition outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"

const statOptions: Array<{ value: StatKey; label: string }> = [
  { value: "hp", label: "HP" },
  { value: "maxHp", label: "Макс. HP" },
  { value: "damage", label: "Атака" },
  { value: "armor", label: "Броня" },
  { value: "shield", label: "Щит" },
  { value: "hit", label: "Попадание" },
  { value: "dodge", label: "Уклонение" },
]

const teamLabel: Record<Team, string> = {
  A: "Команда A",
  B: "Команда B",
}

const teamAccent: Record<Team, string> = {
  A: "border-sky-500/60 bg-sky-500/5",
  B: "border-rose-500/60 bg-rose-500/5",
}

const teamBadge: Record<Team, string> = {
  A: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  B: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

function inputNumber(value: string) {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : 0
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

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter((value) => value.length > 0)))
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

  const readableKey = key.replace(/_/g, " ")
  const note = `${skillName}: ${readableKey} ${amount > 0 ? "+" : ""}${amount}`

  switch (key) {
    case "hp":
    case "health":
    case "max_hp":
      buffs.hp += amount
      buffs.notes.push(note)
      break
    case "armor":
    case "armour":
      buffs.armor += amount
      buffs.notes.push(note)
      break
    case "shield":
    case "shields":
      buffs.shield += amount
      buffs.notes.push(note)
      break
    case "attack":
    case "attack_bonus":
    case "damage":
    case "damage_bonus":
      buffs.damage += amount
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
    activeSkills: [],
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

    const activeEffects = stringArray(skill.active_effects)

    if (activeEffects.length > 0 || stringValue(skill.type).length > 0) {
      buffs.activeSkills.push(skillName)
    }

    buffs.activeEffects.push(...activeEffects)
  }

  return buffs
}

function toCombatant(
  character: Character,
  index: number,
  skillsByName: Map<string, Record<string, unknown>>,
  total: number
): Combatant {
  const buffs = buffsForCharacter(character, skillsByName)
  const maxHp = Math.max(1, character.hp.max + buffs.hp)
  const baseDamage = Math.max(
    0,
    character.damage.total ?? character.damage.base ?? 0
  )
  const armor = Math.max(0, buffs.armor)
  const shield = Math.max(0, buffs.shield)
  const team: Team = index < Math.ceil(total / 2) ? "A" : "B"

  return {
    id: String(index),
    name: character.name,
    team,
    hp: Math.min(Math.max(0, character.hp.current + buffs.hp), maxHp),
    maxHp,
    armor,
    maxArmor: armor,
    shield,
    maxShield: shield,
    baseDamage,
    damage: Math.max(0, baseDamage + buffs.damage),
    hit: buffs.hit,
    dodge: Math.max(0, buffs.dodge),
    enemyDodgeModifier: buffs.enemyDodgeModifier,
    energy: `${character.energy.current} / ${character.energy.max}`,
    skills: unique([...character.techniques, ...character.skills]),
    activeSkills: unique(buffs.activeSkills),
    activeEffects: unique([
      ...character.active_effects,
      ...buffs.activeEffects,
    ]),
    buffNotes: buffs.notes,
    manualEffects: [],
    damageDealt: 0,
    damageTaken: 0,
    kills: 0,
  }
}

function healthPercent(combatant: Combatant) {
  return Math.round((combatant.hp / combatant.maxHp) * 100)
}

function layerPercent(current: number, max: number) {
  if (max <= 0) {
    return 0
  }

  return Math.round((current / max) * 100)
}

function alive(combatant: Combatant) {
  return combatant.hp > 0
}

function skillAttackModifiers(
  skillName: string,
  skillsByName: Map<string, Record<string, unknown>>
) {
  if (!skillName) {
    return emptyAttackModifiers
  }

  const skill = skillsByName.get(skillName)

  if (!skill) {
    return emptyAttackModifiers
  }

  const modifiers: AttackModifiers = {
    damage: 0,
    hit: 0,
    enemyDodgeModifier: 0,
    notes: [],
  }

  for (const record of [
    recordValue(skill.bonuses),
    recordValue(skill.effects),
  ]) {
    if (!record) {
      continue
    }

    for (const [key, value] of Object.entries(record)) {
      const amount = numberValue(value)

      if (amount === 0) {
        continue
      }

      switch (key) {
        case "attack":
        case "attack_bonus":
        case "damage":
        case "damage_bonus":
          modifiers.damage += amount
          modifiers.notes.push(
            `${key.replace(/_/g, " ")} ${amount > 0 ? "+" : ""}${amount}`
          )
          break
        case "hit":
        case "counter_hit_bonus":
          modifiers.hit += amount
          modifiers.notes.push(
            `${key.replace(/_/g, " ")} ${amount > 0 ? "+" : ""}${amount}`
          )
          break
        case "enemy_dodge":
          modifiers.enemyDodgeModifier += amount
          modifiers.notes.push(
            `${key.replace(/_/g, " ")} ${amount > 0 ? "+" : ""}${amount}`
          )
          break
      }
    }
  }

  return modifiers
}

function applyLayerDamage(target: Combatant, damage: number) {
  let remainingDamage = damage
  let nextShield = target.shield
  let nextArmor = target.armor
  let nextHp = target.hp
  const messages: string[] = []

  if (nextShield > 0 && remainingDamage > 0) {
    const absorbed = Math.min(nextShield, remainingDamage)
    nextShield -= absorbed
    remainingDamage -= absorbed
    messages.push(`Щит поглотил ${absorbed}. Осталось щита: ${nextShield}.`)
  }

  if (nextArmor > 0 && remainingDamage > 0) {
    const absorbed = Math.min(nextArmor, remainingDamage)
    nextArmor -= absorbed
    remainingDamage -= absorbed
    messages.push(`Броня поглотила ${absorbed}. Осталось брони: ${nextArmor}.`)
  }

  if (remainingDamage > 0) {
    nextHp = Math.max(0, nextHp - remainingDamage)
    messages.push(`HP получил ${remainingDamage} урона.`)
  }

  return {
    target: {
      ...target,
      hp: nextHp,
      armor: nextArmor,
      shield: nextShield,
    },
    messages,
  }
}

function attackResult(
  attacker: Combatant,
  target: Combatant,
  skillName: string,
  skillsByName: Map<string, Record<string, unknown>>
): AttackResult {
  const skillModifiers = skillAttackModifiers(skillName, skillsByName)
  const effectiveDodge = Math.max(
    0,
    target.dodge +
      attacker.enemyDodgeModifier +
      skillModifiers.enemyDodgeModifier
  )
  const hitChance = clamp(
    75 + attacker.hit + skillModifiers.hit - effectiveDodge,
    5,
    95
  )
  const roll = Math.ceil(Math.random() * 100)

  if (roll > hitChance) {
    return {
      attacker,
      target,
      damageDealt: 0,
      killed: false,
      messages: [
        `${attacker.name} промахнулся по ${target.name}. Бросок ${roll}, нужно ≤${hitChance}.`,
      ],
    }
  }

  const rawDamage = Math.max(0, attacker.damage + skillModifiers.damage)
  const skillText = skillName ? ` через "${skillName}"` : ""
  const messages = [
    `${attacker.name}${skillText} попадает по ${target.name}. Бросок ${roll}/${hitChance}, урон ${rawDamage}.`,
  ]

  if (skillName && skillModifiers.notes.length > 0) {
    messages.push(`Активный скилл: ${skillModifiers.notes.join(", ")}.`)
  }

  if (rawDamage <= 0) {
    messages.push(`${attacker.name} не наносит урон.`)

    return {
      attacker,
      target,
      damageDealt: 0,
      killed: false,
      messages,
    }
  }

  const before = target.hp + target.armor + target.shield
  const layerResult = applyLayerDamage(target, rawDamage)
  const after =
    layerResult.target.hp + layerResult.target.armor + layerResult.target.shield
  const actualDamage = before - after
  let nextTarget: Combatant = layerResult.target

  messages.push(...layerResult.messages)

  nextTarget = {
    ...nextTarget,
    damageTaken: nextTarget.damageTaken + actualDamage,
  }

  messages.push(
    `${target.name}: ${nextTarget.hp} / ${nextTarget.maxHp} HP, щит ${nextTarget.shield}, броня ${nextTarget.armor}.`
  )

  const killed = target.hp > 0 && nextTarget.hp === 0

  if (killed) {
    messages.push(`💀 ${target.name} побежден.`)
  }

  const nextAttacker: Combatant = {
    ...attacker,
    damageDealt: attacker.damageDealt + actualDamage,
    kills: attacker.kills + (killed ? 1 : 0),
  }

  return {
    attacker: nextAttacker,
    target: nextTarget,
    damageDealt: actualDamage,
    killed,
    messages,
  }
}

function nextAfterStatChange(
  combatant: Combatant,
  stat: StatKey,
  value: number
) {
  switch (stat) {
    case "hp":
      return { ...combatant, hp: clamp(Math.round(value), 0, combatant.maxHp) }
    case "maxHp": {
      const maxHp = Math.max(1, Math.round(value))

      return { ...combatant, maxHp, hp: clamp(combatant.hp, 0, maxHp) }
    }
    case "damage":
      return { ...combatant, damage: Math.max(0, Math.round(value)) }
    case "armor": {
      const armor = Math.max(0, Math.round(value))

      return {
        ...combatant,
        armor,
        maxArmor: Math.max(combatant.maxArmor, armor),
      }
    }
    case "shield": {
      const shield = Math.max(0, Math.round(value))

      return {
        ...combatant,
        shield,
        maxShield: Math.max(combatant.maxShield, shield),
      }
    }
    case "hit":
      return { ...combatant, hit: Math.round(value) }
    case "dodge":
      return { ...combatant, dodge: Math.max(0, Math.round(value)) }
  }
}

function statLabel(stat: StatKey) {
  return statOptions.find((option) => option.value === stat)?.label ?? stat
}

export function BattleSimulator({ characters, skills }: BattleSimulatorProps) {
  const skillsByName = useMemo(() => namedSkillMap(skills), [skills])
  const initialCombatants = useMemo(
    () =>
      characters.map((character, index) =>
        toCombatant(character, index, skillsByName, characters.length)
      ),
    [characters, skillsByName]
  )
  const [combatants, setCombatants] = useState(initialCombatants)
  const idCounter = useRef(initialCombatants.length)
  const [attackingTeam, setAttackingTeam] = useState<Team>("A")
  const [assignments, setAssignments] = useState<Record<string, string>>({})
  const [effectTargetId, setEffectTargetId] = useState(
    initialCombatants[0]?.id ?? ""
  )
  const [effectStat, setEffectStat] = useState<StatKey>("damage")
  const [effectAmount, setEffectAmount] = useState("1")
  const [effectName, setEffectName] = useState("")
  const [log, setLog] = useState<string[]>([])
  const [history, setHistory] = useState<Snapshot[]>([])
  const [selectedSourceIds, setSelectedSourceIds] = useState<
    Record<Team, string>
  >({
    A: initialCombatants[0]?.id ?? "",
    B: initialCombatants[1]?.id ?? initialCombatants[0]?.id ?? "",
  })

  const teamA = combatants.filter((combatant) => combatant.team === "A")
  const teamB = combatants.filter((combatant) => combatant.team === "B")
  const aliveA = teamA.filter(alive)
  const aliveB = teamB.filter(alive)
  const winner: Team | null =
    aliveA.length === 0 && aliveB.length > 0
      ? "B"
      : aliveB.length === 0 && aliveA.length > 0
        ? "A"
        : null
  const offenseList = attackingTeam === "A" ? aliveA : aliveB
  const defenseList = attackingTeam === "A" ? aliveB : aliveA
  const teamsLocked = offenseList.length === 0 || defenseList.length === 0
  const validAssignments = offenseList.filter((offender) => {
    const targetId = assignments[offender.id]

    if (!targetId) {
      return false
    }

    const candidate = combatants.find((combatant) => combatant.id === targetId)

    return Boolean(
      candidate && alive(candidate) && candidate.team !== offender.team
    )
  })

  function pushHistory(currentCombatants: Combatant[], currentLog: string[]) {
    setHistory((prev) =>
      [{ combatants: currentCombatants, log: currentLog }, ...prev].slice(0, 20)
    )
  }

  function makeBlankCombatant(team: Team): Combatant {
    const id = `new-${idCounter.current++}`

    return {
      id,
      name: "Новый боец",
      team,
      hp: 20,
      maxHp: 20,
      armor: 0,
      maxArmor: 0,
      shield: 0,
      maxShield: 0,
      baseDamage: 2,
      damage: 2,
      hit: 0,
      dodge: 0,
      enemyDodgeModifier: 0,
      energy: "0 / 0",
      skills: [],
      activeSkills: [],
      activeEffects: [],
      buffNotes: [],
      manualEffects: [],
      damageDealt: 0,
      damageTaken: 0,
      kills: 0,
    }
  }

  function addCombatant(team: Team) {
    const nextCombatant = makeBlankCombatant(team)

    setCombatants((current) => [...current, nextCombatant])
    setEffectTargetId((current) => current || nextCombatant.id)
  }

  function makeSourceCombatant(source: Combatant, team: Team): Combatant {
    return {
      ...source,
      id: `new-${idCounter.current++}`,
      team,
      manualEffects: [],
      damageDealt: 0,
      damageTaken: 0,
      kills: 0,
    }
  }

  function addSourceCombatant(team: Team, sourceId: string) {
    const source = initialCombatants.find(
      (combatant) => combatant.id === sourceId
    )

    if (!source) {
      return
    }

    const nextCombatant = makeSourceCombatant(source, team)

    setCombatants((current) => [...current, nextCombatant])
    setEffectTargetId((current) => current || nextCombatant.id)
  }

  function selectSourceCombatant(team: Team, sourceId: string) {
    setSelectedSourceIds((current) => ({
      ...current,
      [team]: sourceId,
    }))
  }

  function removeCombatant(id: string) {
    setCombatants((current) =>
      current.filter((combatant) => combatant.id !== id)
    )
    setAssignments((current) => {
      const next = { ...current }

      delete next[id]

      for (const [attackerId, targetId] of Object.entries(next)) {
        if (targetId === id) {
          delete next[attackerId]
        }
      }

      return next
    })
    setEffectTargetId((current) => {
      if (current !== id) {
        return current
      }

      const fallback = combatants.find((combatant) => combatant.id !== id)

      return fallback?.id ?? ""
    })
  }

  function cloneCombatant(id: string) {
    setCombatants((current) => {
      const source = current.find((combatant) => combatant.id === id)

      if (!source) {
        return current
      }

      const cloneId = `new-${idCounter.current++}`
      const sourceIndex = current.findIndex((combatant) => combatant.id === id)
      const clone: Combatant = {
        ...source,
        id: cloneId,
        name: `${source.name} (копия)`,
        manualEffects: [],
        damageDealt: 0,
        damageTaken: 0,
        kills: 0,
      }
      const next = [...current]

      next.splice(sourceIndex + 1, 0, clone)

      return next
    })
  }

  function renameCombatant(id: string, name: string) {
    setCombatants((current) =>
      current.map((combatant) =>
        combatant.id === id ? { ...combatant, name } : combatant
      )
    )
  }

  function setTeam(id: string, team: Team) {
    setCombatants((current) =>
      current.map((combatant) =>
        combatant.id === id ? { ...combatant, team } : combatant
      )
    )
    setAssignments((current) => {
      const next = { ...current }

      delete next[id]

      for (const [attackerId, targetId] of Object.entries(next)) {
        if (targetId === id) {
          delete next[attackerId]
        }
      }

      return next
    })
  }

  function assignTarget(attackerId: string, targetId: string) {
    setAssignments((current) => {
      const next = { ...current }

      if (targetId) {
        next[attackerId] = targetId
      } else {
        delete next[attackerId]
      }

      return next
    })
  }

  function appendLog(messages: string[]) {
    setLog((currentLog) => [...messages, ...currentLog].slice(0, 80))
  }

  function applyTeamRound() {
    const offense = attackingTeam
    const defense: Team = offense === "A" ? "B" : "A"
    let nextCombatants = combatants.map((combatant) => ({ ...combatant }))
    const offenders = nextCombatants
      .filter((combatant) => combatant.team === offense)
      .filter(alive)
    const defenders = nextCombatants
      .filter((combatant) => combatant.team === defense)
      .filter(alive)

    if (offenders.length === 0 || defenders.length === 0) {
      return
    }

    const planned = offenders
      .map((offender) => {
        const targetId = assignments[offender.id]

        if (!targetId) {
          return null
        }

        const target = nextCombatants.find(
          (combatant) => combatant.id === targetId
        )

        if (!target || target.team === offender.team) {
          return null
        }

        return { offenderId: offender.id, targetId }
      })
      .filter(
        (entry): entry is { offenderId: string; targetId: string } =>
          entry !== null
      )

    if (planned.length === 0) {
      return
    }

    pushHistory(combatants, log)

    const messages: string[] = [
      `🛡 Раунд: ${teamLabel[offense]} → ${teamLabel[defense]}.`,
    ]

    for (const { offenderId, targetId } of planned) {
      const currentAttacker = nextCombatants.find(
        (combatant) => combatant.id === offenderId
      )
      const currentTarget = nextCombatants.find(
        (combatant) => combatant.id === targetId
      )

      if (!currentAttacker || !alive(currentAttacker)) {
        continue
      }

      if (!currentTarget || !alive(currentTarget)) {
        messages.push(
          `${currentAttacker.name}: цель уже выбыла, атака пропущена.`
        )
        continue
      }

      const result = attackResult(
        currentAttacker,
        currentTarget,
        "",
        skillsByName
      )

      nextCombatants = nextCombatants.map((combatant) => {
        if (combatant.id === result.attacker.id) {
          return result.attacker
        }

        if (combatant.id === result.target.id) {
          return result.target
        }

        return combatant
      })
      messages.push(...result.messages)
    }

    setCombatants(nextCombatants)
    appendLog(messages)
  }

  function setCombatantStat(id: string, stat: StatKey, value: number) {
    setCombatants((currentCombatants) =>
      currentCombatants.map((combatant) =>
        combatant.id === id
          ? nextAfterStatChange(combatant, stat, value)
          : combatant
      )
    )
  }

  function applyManualEffect(direction: "buff" | "debuff" | "heal") {
    const targetCombatant = combatants.find(
      (combatant) => combatant.id === effectTargetId
    )

    if (!targetCombatant) {
      return
    }

    const baseAmount = Math.abs(Math.round(inputNumber(effectAmount)))

    if (baseAmount === 0) {
      return
    }

    pushHistory(combatants, log)

    if (direction === "heal") {
      const healed = Math.min(
        baseAmount,
        targetCombatant.maxHp - targetCombatant.hp
      )
      const note = `Лечение: HP +${healed}`
      const nextValue = targetCombatant.hp + healed

      setCombatants((currentCombatants) =>
        currentCombatants.map((combatant) =>
          combatant.id === targetCombatant.id
            ? {
                ...nextAfterStatChange(combatant, "hp", nextValue),
                manualEffects: [note, ...combatant.manualEffects].slice(0, 8),
              }
            : combatant
        )
      )
      appendLog([`💚 ${targetCombatant.name}: ${note}.`])

      return
    }

    const signedAmount = direction === "buff" ? baseAmount : -baseAmount
    const currentValue = targetCombatant[effectStat]
    const label =
      effectName.trim() || (direction === "buff" ? "Бафф" : "Дебафф")
    const note = `${label}: ${statLabel(effectStat)} ${signedAmount > 0 ? "+" : ""}${signedAmount}`
    const nextValue =
      typeof currentValue === "number"
        ? currentValue + signedAmount
        : signedAmount

    setCombatants((currentCombatants) =>
      currentCombatants.map((combatant) =>
        combatant.id === targetCombatant.id
          ? {
              ...nextAfterStatChange(combatant, effectStat, nextValue),
              manualEffects: [note, ...combatant.manualEffects].slice(0, 8),
            }
          : combatant
      )
    )
    appendLog([`${targetCombatant.name}: ${note}.`])
  }

  function undoLast() {
    setHistory((prev) => {
      const [last, ...rest] = prev

      if (last) {
        setCombatants(last.combatants)
        setLog(last.log)
      }

      return rest
    })
  }

  function resetBattle() {
    setCombatants(initialCombatants)
    idCounter.current = initialCombatants.length
    setAttackingTeam("A")
    setAssignments({})
    setEffectTargetId(initialCombatants[0]?.id ?? "")
    setEffectStat("damage")
    setEffectAmount("1")
    setEffectName("")
    setLog([])
    setHistory([])
    setSelectedSourceIds({
      A: initialCombatants[0]?.id ?? "",
      B: initialCombatants[1]?.id ?? initialCombatants[0]?.id ?? "",
    })
  }

  return (
    <div className="space-y-6">
      {winner ? (
        <section
          className={cn(
            "flex items-center gap-3 rounded-lg border-2 p-4",
            teamAccent[winner]
          )}
        >
          <Trophy className="size-6" />
          <div>
            <div className="text-sm tracking-wide text-muted-foreground uppercase">
              Победа
            </div>
            <div className="text-lg font-semibold">{teamLabel[winner]}</div>
          </div>
        </section>
      ) : null}

      <section className="flex flex-wrap items-center justify-end gap-2 rounded-lg border border-border bg-card p-4">
        <Button
          type="button"
          variant="outline"
          onClick={undoLast}
          disabled={history.length === 0}
        >
          <Undo2 />
          Отмена
        </Button>
        <Button type="button" variant="ghost" onClick={resetBattle}>
          <RotateCcw />
          Сброс
        </Button>
      </section>

      <section className="space-y-3 rounded-lg border border-border bg-card p-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="text-sm font-medium">Атакующая команда</div>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={attackingTeam === "A" ? "default" : "outline"}
                onClick={() => setAttackingTeam("A")}
              >
                {teamLabel.A} ({aliveA.length}/{teamA.length})
              </Button>
              <Button
                type="button"
                variant={attackingTeam === "B" ? "default" : "outline"}
                onClick={() => setAttackingTeam("B")}
              >
                {teamLabel.B} ({aliveB.length}/{teamB.length})
              </Button>
            </div>
          </div>

          <Button
            type="button"
            onClick={applyTeamRound}
            disabled={
              teamsLocked || winner !== null || validAssignments.length === 0
            }
          >
            <Swords />
            Раунд атак ({validAssignments.length})
          </Button>
        </div>

        {offenseList.length > 0 && defenseList.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {offenseList.map((offender) => (
              <label
                key={offender.id}
                className="flex flex-col gap-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{offender.name}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                      teamBadge[offender.team]
                    )}
                  >
                    {offender.team}
                  </span>
                </span>
                <select
                  value={assignments[offender.id] ?? ""}
                  onChange={(event) =>
                    assignTarget(offender.id, event.target.value)
                  }
                  className="h-8 rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
                >
                  <option value="">— не атакует —</option>
                  {defenseList.map((defender) => (
                    <option key={defender.id} value={defender.id}>
                      {defender.name} ({defender.hp}/{defender.maxHp} HP)
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Нужны живые бойцы в обеих командах.
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          Сами назначьте каждому бойцу цель. Раунд проигрывает все назначенные
          атаки по очереди. Команду бойца можно сменить кнопками A/B в его
          карточке.
        </p>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4" />
          <h2 className="font-medium">Баффы, дебаффы и лечение</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-[1fr_1fr_120px_1fr_auto_auto_auto] lg:items-end">
          <label className="text-sm font-medium">
            Персонаж
            <select
              value={effectTargetId}
              onChange={(event) => setEffectTargetId(event.target.value)}
              className={selectClassName}
            >
              {combatants.map((combatant) => (
                <option key={combatant.id} value={combatant.id}>
                  {combatant.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium">
            Параметр
            <select
              value={effectStat}
              onChange={(event) => setEffectStat(event.target.value as StatKey)}
              className={selectClassName}
            >
              {statOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium">
            Значение
            <input
              type="number"
              min={0}
              value={effectAmount}
              onChange={(event) => setEffectAmount(event.target.value)}
              className={inputClassName}
            />
          </label>

          <label className="text-sm font-medium">
            Название
            <input
              value={effectName}
              onChange={(event) => setEffectName(event.target.value)}
              placeholder="Например, Яд"
              className={inputClassName}
            />
          </label>

          <Button type="button" onClick={() => applyManualEffect("buff")}>
            <Sparkles />
            Бафф
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => applyManualEffect("debuff")}
          >
            <Settings2 />
            Дебафф
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => applyManualEffect("heal")}
            title="Восстановить HP на указанное значение"
          >
            <Plus />
            Лечить
          </Button>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <TeamColumn
          team="A"
          combatants={teamA}
          sourceCombatants={initialCombatants}
          selectedSourceId={selectedSourceIds.A}
          setTeam={setTeam}
          setCombatantStat={setCombatantStat}
          addCombatant={addCombatant}
          addSourceCombatant={addSourceCombatant}
          selectSourceCombatant={selectSourceCombatant}
          removeCombatant={removeCombatant}
          cloneCombatant={cloneCombatant}
          renameCombatant={renameCombatant}
        />
        <TeamColumn
          team="B"
          combatants={teamB}
          sourceCombatants={initialCombatants}
          selectedSourceId={selectedSourceIds.B}
          setTeam={setTeam}
          setCombatantStat={setCombatantStat}
          addCombatant={addCombatant}
          addSourceCombatant={addSourceCombatant}
          selectSourceCombatant={selectSourceCombatant}
          removeCombatant={removeCombatant}
          cloneCombatant={cloneCombatant}
          renameCombatant={renameCombatant}
        />
      </section>

      <BattleStats combatants={combatants} />

      <section className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <HeartPulse className="size-4" />
          <h2 className="font-medium">Боевой лог</h2>
          {log.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              · последние {log.length}
            </span>
          ) : null}
        </div>
        <div className="mt-3 max-h-[400px] space-y-1.5 overflow-y-auto pr-1">
          {log.length > 0 ? (
            log.map((entry, index) => (
              <div
                key={`${entry}-${index}`}
                className={cn(
                  "rounded-md px-3 py-2 text-sm",
                  index === 0
                    ? "bg-primary/10 ring-1 ring-primary/20"
                    : "bg-muted"
                )}
              >
                {entry}
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              Действий пока не было.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

type TeamColumnProps = {
  team: Team
  combatants: Combatant[]
  sourceCombatants: Combatant[]
  selectedSourceId: string
  setTeam: (id: string, team: Team) => void
  setCombatantStat: (id: string, stat: StatKey, value: number) => void
  addCombatant: (team: Team) => void
  addSourceCombatant: (team: Team, sourceId: string) => void
  selectSourceCombatant: (team: Team, sourceId: string) => void
  removeCombatant: (id: string) => void
  cloneCombatant: (id: string) => void
  renameCombatant: (id: string, name: string) => void
}

function TeamColumn({
  team,
  combatants,
  sourceCombatants,
  selectedSourceId,
  setTeam,
  setCombatantStat,
  addCombatant,
  addSourceCombatant,
  selectSourceCombatant,
  removeCombatant,
  cloneCombatant,
  renameCombatant,
}: TeamColumnProps) {
  const aliveCount = combatants.filter(alive).length
  const totalHp = combatants.reduce((sum, combatant) => sum + combatant.hp, 0)
  const totalMaxHp = combatants.reduce(
    (sum, combatant) => sum + combatant.maxHp,
    0
  )
  const teamHpPercent =
    totalMaxHp > 0 ? Math.round((totalHp / totalMaxHp) * 100) : 0

  return (
    <div
      className={cn(
        "space-y-3 rounded-lg border-2 p-3",
        teamAccent[team],
        aliveCount === 0 && "opacity-60"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded px-2 py-0.5 text-xs font-semibold",
              teamBadge[team]
            )}
          >
            {teamLabel[team]}
          </span>
          <span className="text-xs text-muted-foreground">
            живых {aliveCount} / {combatants.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {totalHp} / {totalMaxHp} HP
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => addCombatant(team)}
            className="h-7 px-2 text-xs"
            title="Добавить нового бойца"
          >
            <UserPlus />
            Добавить
          </Button>
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full transition-all",
            team === "A" ? "bg-sky-500" : "bg-rose-500"
          )}
          style={{ width: `${teamHpPercent}%` }}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <select
          value={selectedSourceId}
          onChange={(event) => selectSourceCombatant(team, event.target.value)}
          className="h-8 rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
        >
          {sourceCombatants.length === 0 ? (
            <option value="">No saved characters</option>
          ) : null}
          {sourceCombatants.map((combatant) => (
            <option key={combatant.id} value={combatant.id}>
              {combatant.name}
            </option>
          ))}
        </select>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => addSourceCombatant(team, selectedSourceId)}
          disabled={!selectedSourceId}
          className="h-8 px-2 text-xs"
          title="Add selected saved character"
        >
          <UserPlus />
          Add selected
        </Button>
      </div>

      {combatants.length === 0 ? (
        <p className="text-sm text-muted-foreground">Нет бойцов в команде.</p>
      ) : (
        combatants.map((combatant) => (
          <CombatantCard
            key={combatant.id}
            combatant={combatant}
            setTeam={setTeam}
            setCombatantStat={setCombatantStat}
            removeCombatant={removeCombatant}
            cloneCombatant={cloneCombatant}
            renameCombatant={renameCombatant}
          />
        ))
      )}
    </div>
  )
}

type CombatantCardProps = {
  combatant: Combatant
  setTeam: (id: string, team: Team) => void
  setCombatantStat: (id: string, stat: StatKey, value: number) => void
  removeCombatant: (id: string) => void
  cloneCombatant: (id: string) => void
  renameCombatant: (id: string, name: string) => void
}

function CombatantCard({
  combatant,
  setTeam,
  setCombatantStat,
  removeCombatant,
  cloneCombatant,
  renameCombatant,
}: CombatantCardProps) {
  const hpPercent = healthPercent(combatant)
  const shieldPercent = layerPercent(combatant.shield, combatant.maxShield)
  const armorPercent = layerPercent(combatant.armor, combatant.maxArmor)

  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-4 transition",
        !alive(combatant) && "opacity-60",
        teamAccent[combatant.team]
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
                teamBadge[combatant.team]
              )}
            >
              {teamLabel[combatant.team]}
            </span>
            {!alive(combatant) ? (
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                Побежден
              </span>
            ) : null}
          </div>
          <input
            value={combatant.name}
            onChange={(event) =>
              renameCombatant(combatant.id, event.target.value)
            }
            className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 font-medium outline-none focus:border-input focus:bg-background"
          />
          <p className="text-sm text-muted-foreground">
            Атака {combatant.damage} · Энергия {combatant.energy}
          </p>
          <p className="text-sm text-muted-foreground">
            Попадание {combatant.hit} · Уклонение {combatant.dodge}
          </p>
        </div>
        <div className="text-right text-sm font-medium">
          <div>
            {combatant.hp} / {combatant.maxHp} HP
          </div>
          <div className="text-xs text-muted-foreground">
            Щит {combatant.shield} · Броня {combatant.armor}
          </div>
          <div className="mt-1 flex flex-wrap justify-end gap-1">
            <Button
              type="button"
              variant={combatant.team === "A" ? "default" : "outline"}
              size="sm"
              onClick={() => setTeam(combatant.id, "A")}
              className="h-6 px-2 text-xs"
            >
              A
            </Button>
            <Button
              type="button"
              variant={combatant.team === "B" ? "default" : "outline"}
              size="sm"
              onClick={() => setTeam(combatant.id, "B")}
              className="h-6 px-2 text-xs"
            >
              B
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => cloneCombatant(combatant.id)}
              className="h-6 px-2 text-xs"
              title="Клонировать"
            >
              <Copy />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => removeCombatant(combatant.id)}
              className="h-6 px-2 text-xs text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
              title="Удалить"
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full transition-all",
              hpPercent > 60
                ? "bg-emerald-500"
                : hpPercent > 25
                  ? "bg-amber-500"
                  : "bg-rose-500"
            )}
            style={{ width: `${hpPercent}%` }}
          />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-sky-500 transition-all"
              style={{ width: `${shieldPercent}%` }}
            />
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${armorPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 text-sm">
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-xs font-medium text-muted-foreground">
            HP
            <input
              type="number"
              min={0}
              max={combatant.maxHp}
              value={combatant.hp}
              onChange={(event) =>
                setCombatantStat(
                  combatant.id,
                  "hp",
                  inputNumber(event.target.value)
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="text-xs font-medium text-muted-foreground">
            Макс. HP
            <input
              type="number"
              min={1}
              value={combatant.maxHp}
              onChange={(event) =>
                setCombatantStat(
                  combatant.id,
                  "maxHp",
                  inputNumber(event.target.value)
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="text-xs font-medium text-muted-foreground">
            Атака
            <input
              type="number"
              min={0}
              value={combatant.damage}
              onChange={(event) =>
                setCombatantStat(
                  combatant.id,
                  "damage",
                  inputNumber(event.target.value)
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="text-xs font-medium text-muted-foreground">
            Щит
            <input
              type="number"
              min={0}
              value={combatant.shield}
              onChange={(event) =>
                setCombatantStat(
                  combatant.id,
                  "shield",
                  inputNumber(event.target.value)
                )
              }
              className={inputClassName}
            />
          </label>
          <label className="text-xs font-medium text-muted-foreground">
            Броня
            <input
              type="number"
              min={0}
              value={combatant.armor}
              onChange={(event) =>
                setCombatantStat(
                  combatant.id,
                  "armor",
                  inputNumber(event.target.value)
                )
              }
              className={inputClassName}
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-md bg-muted/50 px-3 py-2 text-xs">
          <div>
            <div className="text-muted-foreground">Нанес</div>
            <div className="font-semibold">{combatant.damageDealt}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Получил</div>
            <div className="font-semibold">{combatant.damageTaken}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Убийств</div>
            <div className="font-semibold">{combatant.kills}</div>
          </div>
        </div>

        <Detail label="Активные эффекты" values={combatant.activeEffects} />
        <Detail label="Изменения в бою" values={combatant.manualEffects} />
      </div>
    </div>
  )
}

function Detail({ label, values }: { label: string; values: string[] }) {
  return (
    <div>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1">
        {values.length > 0 ? values.join(", ") : "Нет"}
      </div>
    </div>
  )
}

type BattleStatsProps = { combatants: Combatant[] }

function BattleStats({ combatants }: BattleStatsProps) {
  const hasAction = combatants.some(
    (combatant) =>
      combatant.damageDealt > 0 ||
      combatant.damageTaken > 0 ||
      combatant.kills > 0
  )

  if (!hasAction) {
    return null
  }

  const sorted = [...combatants].sort((a, b) => b.damageDealt - a.damageDealt)

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Trophy className="size-4" />
        <h2 className="font-medium">Сводка боя</h2>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-2 py-1 text-left">Боец</th>
              <th className="px-2 py-1 text-left">Команда</th>
              <th className="px-2 py-1 text-right">HP</th>
              <th className="px-2 py-1 text-right">Нанес</th>
              <th className="px-2 py-1 text-right">Получил</th>
              <th className="px-2 py-1 text-right">Убийств</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((combatant) => (
              <tr
                key={combatant.id}
                className={cn(
                  "border-t border-border/50",
                  !alive(combatant) && "text-muted-foreground"
                )}
              >
                <td className="px-2 py-1.5">{combatant.name}</td>
                <td className="px-2 py-1.5">
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-xs font-semibold",
                      teamBadge[combatant.team]
                    )}
                  >
                    {combatant.team}
                  </span>
                </td>
                <td className="px-2 py-1.5 text-right">
                  {combatant.hp} / {combatant.maxHp}
                </td>
                <td className="px-2 py-1.5 text-right font-medium">
                  {combatant.damageDealt}
                </td>
                <td className="px-2 py-1.5 text-right">
                  {combatant.damageTaken}
                </td>
                <td className="px-2 py-1.5 text-right">{combatant.kills}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
