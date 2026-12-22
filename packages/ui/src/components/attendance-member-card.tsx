"use client"

import { useId, useState, type ReactNode } from "react"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "cn"
import { Checkbox } from "./checkbox"

export type AttendanceCardCheck = {
  id: string
  label: string
  detail?: string
  title?: string
  checked: boolean
  disabled?: boolean
  ariaLabel: string
  onCheckedChange: (checked: boolean) => void
}

export type AttendanceCardGroup = {
  id: string
  label?: string
  checks: AttendanceCardCheck[]
}

function AttendanceMemberCard({
  avatar,
  name,
  subtitle,
  action,
  progress,
  groups,
  tinted = false,
  collapsible = false,
  className,
}: {
  avatar: ReactNode
  name: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  progress?: { checked: number; total: number } | null
  groups?: AttendanceCardGroup[]
  tinted?: boolean
  collapsible?: boolean
  className?: string
}) {
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const percent =
    progress && progress.total > 0
      ? Math.round((progress.checked / progress.total) * 100)
      : 0

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-lg border p-3",
        tinted
          ? "bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))]"
          : "bg-card",
        className
      )}
    >
      <div className="flex items-start gap-3">
        {avatar}
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{name}</div>
          {subtitle ? (
            <div className="text-xs text-muted-foreground">{subtitle}</div>
          ) : null}
        </div>
        {action}
        {collapsible && groups?.length ? (
          <button
            type="button"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Hide sessions" : "Show sessions"}
            onClick={() => setOpen((current) => !current)}
          >
            <ChevronDownIcon
              className={cn("size-4 transition-transform", open && "rotate-180")}
            />
          </button>
        ) : null}
      </div>
      {progress ? (
        collapsible && groups?.length ? (
          <button
            type="button"
            className="flex w-full flex-col gap-1 text-left"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((current) => !current)}
          >
            <span className="text-sm font-medium">
              {progress.checked}/{progress.total}
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${percent}%` }}
              />
            </span>
          </button>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">
              {progress.checked}/{progress.total}
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${percent}%` }}
              />
            </span>
          </div>
        )
      ) : null}
      {groups?.length ? (
        <div
          id={panelId}
          className={cn(
            "flex flex-col gap-3",
            collapsible && !open && "hidden"
          )}
        >
          {groups?.map((group) => (
            <div key={group.id} className="flex flex-col gap-2">
              {group.label ? (
                <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {group.checks.map((check) => (
                  <label
                    key={check.id}
                    title={check.title}
                    className="flex min-w-12 flex-col items-center gap-1 rounded-md px-1 py-1"
                  >
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {check.label}
                    </span>
                    {check.detail ? (
                      <span className="text-[10px] text-muted-foreground">
                        {check.detail}
                      </span>
                    ) : null}
                    <Checkbox
                      checked={check.checked}
                      disabled={check.disabled}
                      aria-label={check.ariaLabel}
                      onCheckedChange={(value) =>
                        check.onCheckedChange(value === true)
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  )
}

export { AttendanceMemberCard }
