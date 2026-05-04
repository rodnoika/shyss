import { Shield, Swords } from "lucide-react"
import Link from "next/link"

export default function Page() {
  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Battle Data</h1>
          <p className="text-sm text-muted-foreground">
            Choose which list you want to view.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/characters"
            className="rounded-lg border border-border bg-card p-4 transition hover:bg-muted"
          >
            <div className="text-xs text-muted-foreground">Characters</div>
            <h2 className="mt-2 font-medium">Characters</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              View character stats, titles, achievements, techniques, and
              effects.
            </p>
          </Link>

          <Link
            href="/skills"
            className="rounded-lg border border-border bg-card p-4 transition hover:bg-muted"
          >
            <div className="text-xs text-muted-foreground">
              Skills Description
            </div>
            <h2 className="mt-2 font-medium">Skills Description</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              View techniques, combat stances, bonuses, mechanics, and effects.
            </p>
          </Link>

          <Link
            href="/equipment"
            className="rounded-lg border border-border bg-card p-4 transition hover:bg-muted"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Shield className="size-3.5" />
              Equipment
            </div>
            <h2 className="mt-2 font-medium">Equipment</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              View weapons, armor, and artifacts with their bonuses,
              enchantments, and skills.
            </p>
          </Link>

          <Link
            href="/battle"
            className="rounded-lg border border-border bg-card p-4 transition hover:bg-muted"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Swords className="size-3.5" />
              Battle
            </div>
            <h2 className="mt-2 font-medium">Battle Simulator</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Run a temporary fight between characters and inspect the battle
              log.
            </p>
          </Link>
        </div>
      </div>
    </main>
  )
}
