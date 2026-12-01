"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/use-toast"
import { formatDate } from "@/lib/utils"
import { throwIfNotOk } from "@/lib/api-errors"
import { AdminErrorState } from "@/components/admin/error-state"
import { AdminRefreshButton } from "../admin-refresh"

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

type Filter = "unanswered" | "answered" | "all"

interface AdminQuestion {
  id: string
  askerName: string
  question: string
  answer: string | null
  isPublished: boolean
  answeredAt: string | null
  createdAt: string
  product: { id: string; name: string; slug: string } | null
}

export default function AdminQuestionsPage() {
  const { toast } = useToast()
  const [filter, setFilter] = useState<Filter>("unanswered")
  const [items, setItems] = useState<AdminQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/admin/questions", { cache: "no-store" })
      await throwIfNotOk(res, "Gagal memuat pertanyaan.")
      const data = (await res.json()) as { questions?: AdminQuestion[] }
      setItems(data.questions ?? [])
    } catch (caught) {
      setError(toMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pola fetch-saat-mount; setState ada di dalam load()
    void load()
  }, [load])

  async function patch(id: string, body: Record<string, unknown>, successMessage: string) {
    setBusyId(id)
    try {
      const res = await fetch("/api/admin/questions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...body }),
      })
      await throwIfNotOk(res, "Gagal menyimpan.")
      toast({ title: successMessage })
      setDraft((current) => {
        const next = { ...current }
        delete next[id]
        return next
      })
      await load()
    } catch (caught) {
      toast({ title: "Gagal menyimpan", description: toMessage(caught), variant: "destructive" })
    } finally {
      setBusyId(null)
    }
  }

  const visible = items.filter((item) => {
    if (filter === "unanswered") return !item.answer
    if (filter === "answered") return Boolean(item.answer)
    return true
  })

  const unanswered = items.filter((item) => !item.answer).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tanya Jawab Produk</h1>
          <p className="text-sm text-muted-foreground">
            {items.length} pertanyaan · {unanswered} belum dijawab
          </p>
        </div>
        <AdminRefreshButton endpointPrefixes={["/api/admin/questions"]} onRefresh={load} loading={loading} />
      </div>

      <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
        <TabsList>
          <TabsTrigger value="unanswered">Belum dijawab</TabsTrigger>
          <TabsTrigger value="answered">Sudah dijawab</TabsTrigger>
          <TabsTrigger value="all">Semua</TabsTrigger>
        </TabsList>
      </Tabs>

      {error ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Memuat…</p>
      ) : visible.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Tidak ada pertanyaan pada filter ini.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-3 pt-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.answer ? "secondary" : "default"}>
                        {item.answer ? (item.isPublished ? "Terjawab" : "Disembunyikan") : "Menunggu"}
                      </Badge>
                      {item.product ? (
                        <Link
                          href={`/admin/products/${item.product.id}`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          {item.product.name}
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Produk dihapus</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.askerName} · {formatDate(item.createdAt)}
                    </p>
                  </div>
                </div>

                <p className="text-sm">{item.question}</p>

                {item.answer ? (
                  <div className="rounded-lg bg-muted px-3 py-2 text-sm">
                    <p className="text-xs font-semibold text-muted-foreground">Jawaban admin</p>
                    <p>{item.answer}</p>
                    {item.answeredAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(item.answeredAt)}</p>
                    ) : null}
                  </div>
                ) : null}

                <textarea
                  value={draft[item.id] ?? item.answer ?? ""}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, [item.id]: event.target.value }))
                  }
                  rows={2}
                  placeholder="Tulis jawaban untuk pembeli…"
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={busyId === item.id || !(draft[item.id] ?? item.answer ?? "").trim()}
                    onClick={() =>
                      patch(
                        item.id,
                        { answer: (draft[item.id] ?? item.answer ?? "").trim() },
                        "Jawaban tersimpan"
                      )
                    }
                  >
                    {item.answer ? "Perbarui jawaban" : "Kirim jawaban"}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busyId === item.id}
                    onClick={() =>
                      patch(
                        item.id,
                        { isPublished: !item.isPublished },
                        item.isPublished ? "Pertanyaan disembunyikan" : "Pertanyaan ditampilkan"
                      )
                    }
                  >
                    {item.isPublished ? "Sembunyikan" : "Tampilkan"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
