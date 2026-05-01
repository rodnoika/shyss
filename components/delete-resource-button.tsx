"use client"

import { Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"

type DeleteResourceButtonProps = {
  endpoint: string
  label: string
}

export function DeleteResourceButton({
  endpoint,
  label,
}: DeleteResourceButtonProps) {
  const router = useRouter()
  const [isDeleting, setIsDeleting] = useState(false)

  async function handleDelete() {
    if (!window.confirm(`Delete ${label}?`)) {
      return
    }

    setIsDeleting(true)

    try {
      const response = await fetch(endpoint, {
        method: "DELETE",
      })

      if (!response.ok) {
        window.alert("Could not delete item.")
        return
      }

      router.refresh()
    } catch {
      window.alert("Could not delete item.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      onClick={handleDelete}
      disabled={isDeleting}
    >
      <Trash2 />
      {isDeleting ? "Deleting" : "Delete"}
    </Button>
  )
}
