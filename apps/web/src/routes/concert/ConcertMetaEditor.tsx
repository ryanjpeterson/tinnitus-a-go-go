/** Show page: editor for the shared show fields (date, venue, type, festival). */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clsx } from "clsx";
import { api, type ConcertDetail } from "@/lib/api";
import { VenueAutocomplete } from "@/components/VenueAutocomplete";
import { fmtDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// ─────────────────────────────────────────────────────────────────────────────
// Concert metadata editor (shared fields: date, venue, type, series)
// ─────────────────────────────────────────────────────────────────────────────

interface MetaForm {
  date: string;
  type: "concert" | "festival_day";
  venueName: string;
  venueCity: string;
  venueRegion: string;
  eventSeriesName: string;
  eventSeriesYear: string;
}

export function ConcertMetaEditor({ concert }: { concert: ConcertDetail }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const enterEdit = () => {
    setForm({
      date: concert.date,
      type: concert.type,
      venueName: concert.venue?.name ?? "",
      venueCity: concert.venue?.city ?? "",
      venueRegion: concert.venue?.region ?? "",
      eventSeriesName: concert.eventSeries?.name ?? "",
      eventSeriesYear: concert.type === "festival_day" ? (concert.eventSeries?.year?.toString() ?? "") : "",
    });
    setSaveError(null);
    setEditing(true);
  };

  const [form, setForm] = useState<MetaForm>({
    date: concert.date,
    type: concert.type,
    venueName: concert.venue?.name ?? "",
    venueCity: concert.venue?.city ?? "",
    venueRegion: concert.venue?.region ?? "",
    eventSeriesName: concert.eventSeries?.name ?? "",
    eventSeriesYear: concert.type === "festival_day" ? (concert.eventSeries?.year?.toString() ?? "") : "",
  });

  const setField = <K extends keyof MetaForm>(k: K, v: MetaForm[K]) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleTypeChange = (t: "concert" | "festival_day") => {
    setField("type", t);
    // Clear year when switching to concert (year only applies to festival)
    if (t === "concert") setField("eventSeriesYear", "");
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const body: Parameters<typeof api.patchConcert>[1] = {
        date: form.date,
        type: form.type,
        venueName: form.venueName.trim(),
        venueCity: form.venueCity.trim() || null,
        venueRegion: form.venueRegion.trim() || null,
        // A festival day belongs to its festival; a concert to none.
        eventSeriesName: form.type === "festival_day" ? form.eventSeriesName.trim() || null : null,
        eventSeriesYear: (form.type === "festival_day" && form.eventSeriesYear)
          ? parseInt(form.eventSeriesYear, 10)
          : null,
      };
      await api.patchConcert(concert.id, body);
      await qc.invalidateQueries({ queryKey: ["concerts", concert.id] });
      void qc.invalidateQueries({ queryKey: ["concerts"] });
      setEditing(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="h-section">Concert info</span>
        {!editing ? (
          <button
            onClick={enterEdit}
            className="link-action"
          >
            Edit
          </button>
        ) : (
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {saveError && <span className="text-sm text-highlight">{saveError}</span>}
            <button
              onClick={() => setEditing(false)}
              className="text-xs text-subtle-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <Button size="sm"
              onClick={() => void handleSave()}
              disabled={saving}

            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        )}
      </div>

      {!editing ? (
        /* ── Read mode ── */
        <dl className="space-y-1.5 text-sm">
          <div className="flex items-baseline gap-2">
            <dt className="text-xs text-subtle-foreground w-16 shrink-0">Date</dt>
            <dd className="text-foreground">
              {fmtDate(concert.date)}
            </dd>
          </div>
          <div className="flex items-baseline gap-2">
            <dt className="text-xs text-subtle-foreground w-16 shrink-0">Type</dt>
            <dd>
              <span className="text-sm px-1.5 py-0.5 rounded border border-border text-muted-foreground">
                {concert.type === "festival_day" ? "Festival day" : "Concert"}
              </span>
            </dd>
          </div>
          {concert.venue && (
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-subtle-foreground w-16 shrink-0">Venue</dt>
              <dd className="text-foreground">
                {concert.venue.name}
                {concert.venue.city && <span className="text-subtle-foreground"> · {concert.venue.city}</span>}
                {concert.venue.region && <span className="text-subtle-foreground">, {concert.venue.region}</span>}
              </dd>
            </div>
          )}
          {concert.eventSeries && (
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-subtle-foreground w-16 shrink-0">
                {concert.type === "festival_day" ? "Festival" : "Tour"}
              </dt>
              <dd className="text-foreground">
                {concert.eventSeries.name}
              </dd>
            </div>
          )}
        </dl>
      ) : (
        /* ── Edit mode ── */
        <div className="space-y-3">
          <div>
            <Label className="mb-1">Date</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setField("date", e.target.value)}
              className="w-full"
            />
          </div>

          {/* Type */}
          <div>
            <Label className="mb-1">Type</Label>
            <div className="flex rounded border border-border overflow-hidden w-fit">
              {(["concert", "festival_day"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTypeChange(t)}
                  className={clsx(
                    "px-3 py-1.5 text-xs  transition-colors",
                    form.type === t
                      ? "bg-primary text-primary-foreground font-bold"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t === "concert" ? "Concert" : "Festival day"}
                </button>
              ))}
            </div>
          </div>

          {/* Venue with autocomplete */}
          <div className="flex gap-2">
            <div className="flex-2">
              <Label className="mb-1">Venue name</Label>
              <VenueAutocomplete
                value={form.venueName}
                onChange={(v) => setField("venueName", v)}
                onSelect={(name, city, region) => {
                  setField("venueName", name);
                  setField("venueCity", city);
                  setField("venueRegion", region);
                }}
                placeholder="Venue name"
              />
            </div>
            <div className="flex-1">
              <Label className="mb-1">City</Label>
              <Input
                type="text"
                value={form.venueCity}
                onChange={(e) => setField("venueCity", e.target.value)}
                placeholder="City"
                className="w-full"
              />
            </div>
            <div className="flex-1">
              <Label className="mb-1">State/province</Label>
              <Input
                type="text"
                value={form.venueRegion}
                onChange={(e) => setField("venueRegion", e.target.value)}
                placeholder="State / province"
                className="w-full"
              />
            </div>
          </div>

          {/* A festival day names its festival; a concert has none. */}
          {form.type === "concert" ? null : (
            <div>
              <Label className="mb-1">
                Festival name <span className="text-highlight">*</span>
              </Label>
              <Input
                type="text"
                value={form.eventSeriesName}
                onChange={(e) => setField("eventSeriesName", e.target.value)}
                placeholder="Festival name…"
                className="w-full"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
