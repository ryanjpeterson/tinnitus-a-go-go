/**
 * Venue detail — cover photo, stats, show history, inline editor, and alias management.
 */

import { useState, useRef } from "react";
import { Link, Navigate, useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type VenueAlias } from "@/lib/api";
import { MapView } from "@/components/MapView";
import { useAuth } from "@/lib/auth-context";
import { fmtDate, plural } from "@/lib/format";
import { showSubtitle, showTitle } from "@/lib/showTitle";
import { Button } from "@/components/ui/button";
import { EmptyState, EventRow, Hero, List, Loading, RankedList, Section, StatTile } from "@/components/ui/kit";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// ─────────────────────────────────────────────────────────────────────────────
// Venue edit form
// ─────────────────────────────────────────────────────────────────────────────

interface VenueEditFormProps {
  venue: {
    name: string;
    slug: string;
    city: string | null;
    region: string | null;
    country: string | null;
    lat: number | null;
    lng: number | null;
    capacity: number | null;
    address: string | null;
    history: string | null;
  };
  onCancel: () => void;
  onSaved: (newSlug: string) => void;
}

function VenueEditForm({ venue, onCancel, onSaved }: VenueEditFormProps) {
  const [name,     setName]     = useState(venue.name);
  const [city,     setCity]     = useState(venue.city     ?? "");
  const [region,   setRegion]   = useState(venue.region   ?? "");
  const [country,  setCountry]  = useState(venue.country  ?? "");
  const [lat,      setLat]      = useState(venue.lat      != null ? String(venue.lat)  : "");
  const [lng,      setLng]      = useState(venue.lng      != null ? String(venue.lng)  : "");
  const [capacity, setCapacity] = useState(venue.capacity != null ? String(venue.capacity) : "");
  const [address,  setAddress]  = useState(venue.address  ?? "");
  const [history,  setHistory]  = useState(venue.history  ?? "");
  const [saveError, setSaveError] = useState<string | null>(null);

  const patchMutation = useMutation({
    mutationFn: () =>
      api.patchVenue(venue.slug, {
        name:     name.trim()     || venue.name,
        city:     city.trim()     || null,
        region:   region.trim()   || null,
        country:  country.trim()  || null,
        lat:      lat.trim()      ? parseFloat(lat)      : null,
        lng:      lng.trim()      ? parseFloat(lng)      : null,
        capacity: capacity.trim() ? parseInt(capacity, 10) : null,
        address:  address.trim()  || null,
        history:  history.trim()  || null,
      }),
    onSuccess: ({ slug: newSlug }) => onSaved(newSlug),
    onError: (err) => setSaveError(err instanceof Error ? err.message : "Save failed."),
  });

  return (
    <div className="rounded-lg border border-primary/30 bg-card p-5 mb-6">
      <h2 className="font-display text-sm text-primary tracking-widest mb-4">Edit Venue</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label className="mb-1">Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)}
            className="w-full" />
        </div>

        <div className="sm:col-span-2">
          <Label className="mb-1">Address</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g. 40 Bay Street"
            className="w-full" />
        </div>

        <div>
          <Label className="mb-1">City</Label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Toronto"
            className="w-full" />
        </div>

        <div>
          <Label className="mb-1">State / Province</Label>
          <Input value={region} onChange={(e) => setRegion(e.target.value)} placeholder="e.g. ON"
            className="w-full" />
        </div>

        <div>
          <Label className="mb-1">Country</Label>
          <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. Canada"
            className="w-full" />
        </div>

        <div>
          <Label className="mb-1">Capacity</Label>
          <Input value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="e.g. 19800"
            type="number" min="1"
            className="w-full" />
        </div>

        <div>
          <Label className="mb-1">Latitude</Label>
          <Input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="e.g. 43.6435"
            type="number" step="any"
            className="w-full" />
        </div>

        <div>
          <Label className="mb-1">Longitude</Label>
          <Input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="e.g. -79.3791"
            type="number" step="any"
            className="w-full" />
        </div>

        <div className="sm:col-span-2">
          <Label className="mb-1">History</Label>
          <Textarea rows={4} value={history} onChange={(e) => setHistory(e.target.value)}
            placeholder="When it opened, what it was before…"
            className="w-full" />
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4">
        {saveError && <span className="text-sm text-highlight">{saveError}</span>}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" size="sm" type="button" onClick={onCancel} disabled={patchMutation.isPending}
>
            Cancel
          </Button>
          <Button size="sm" type="button"
            onClick={() => { setSaveError(null); patchMutation.mutate(); }}
            disabled={patchMutation.isPending || !name.trim()}
>
            {patchMutation.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Alias management
// ─────────────────────────────────────────────────────────────────────────────

function AliasesSection({
  venueSlug,
  aliases,
  isAdmin = false,
}: {
  venueSlug: string;
  aliases: VenueAlias[];
  isAdmin?: boolean;
}) {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [aliasName, setAliasName]         = useState("");
  const [aliasFrom, setAliasFrom]         = useState("");
  const [aliasUntil, setAliasUntil]       = useState("");
  const [aliasNotes, setAliasNotes]       = useState("");
  const [addError, setAddError]           = useState<string | null>(null);
  const [deletingId, setDeletingId]       = useState<string | null>(null);

  const addMutation = useMutation({
    mutationFn: () =>
      api.addVenueAlias(venueSlug, {
        name:        aliasName.trim(),
        activeFrom:  aliasFrom.trim()  || null,
        activeUntil: aliasUntil.trim() || null,
        notes:       aliasNotes.trim() || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["venues", venueSlug] });
      setAdding(false);
      setAliasName(""); setAliasFrom(""); setAliasUntil(""); setAliasNotes("");
    },
    onError: (err) => setAddError(err instanceof Error ? err.message : "Failed to add alias."),
  });

  const deleteMutation = useMutation({
    mutationFn: (aliasId: string) => api.deleteVenueAlias(venueSlug, aliasId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["venues", venueSlug] });
      setDeletingId(null);
    },
  });

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="h-section">
          Also known as
        </h2>
        {isAdmin && !adding && (
          <button onClick={() => setAdding(true)}
            className="link-action">
            + Add alias
          </button>
        )}
      </div>

      {aliases.length === 0 && !adding && (
        <p className="text-sm text-subtle-foreground">No aliases recorded.</p>
      )}

      {aliases.length > 0 && (
        <ul className="space-y-2 mb-3">
          {aliases.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <span className="text-sm text-foreground">{a.name}</span>
                {(a.activeFrom || a.activeUntil) && (
                  <span className="ml-2 text-sm text-subtle-foreground">
                    {a.activeFrom ?? "?"} – {a.activeUntil ?? "present"}
                  </span>
                )}
                {a.notes && (
                  <p className="text-sm text-subtle-foreground italic mt-0.5">{a.notes}</p>
                )}
              </div>
              {isAdmin && (deletingId === a.id ? (
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => deleteMutation.mutate(a.id)} disabled={deleteMutation.isPending}
                    className="text-xs px-2 py-0.5 rounded bg-highlight text-highlight-foreground hover:opacity-90 disabled:opacity-50">
                    {deleteMutation.isPending ? "…" : "Remove"}
                  </button>
                  <Button variant="secondary" size="sm" onClick={() => setDeletingId(null)}
>
                    Cancel
                  </Button>
                </div>
              ) : (
                <button onClick={() => setDeletingId(a.id)}
                  className="shrink-0 link-action hover:text-highlight">
                  ✕
                </button>
              ))}
            </li>
          ))}
        </ul>
      )}

      {isAdmin && adding && (
        <div className="border-t border-border pt-3 mt-2 space-y-2">
          <div>
            <Label className="mb-1">Alias name</Label>
            <Input value={aliasName} onChange={(e) => setAliasName(e.target.value)}
              placeholder="e.g. Air Canada Centre"
              className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="mb-1">Used from</Label>
              <Input value={aliasFrom} onChange={(e) => setAliasFrom(e.target.value)}
                type="date"
                className="w-full" />
            </div>
            <div>
              <Label className="mb-1">Used until</Label>
              <Input value={aliasUntil} onChange={(e) => setAliasUntil(e.target.value)}
                type="date"
                className="w-full" />
            </div>
          </div>
          <div>
            <Label className="mb-1">Notes <span className="text-subtle-foreground">(optional)</span></Label>
            <Input value={aliasNotes} onChange={(e) => setAliasNotes(e.target.value)}
              placeholder="e.g. former name before 2018 renovation"
              className="w-full" />
          </div>
          {addError && <p className="text-sm text-highlight">{addError}</p>}
          <div className="flex gap-2 justify-end pt-1">
            <Button variant="secondary" size="sm" onClick={() => { setAdding(false); setAddError(null); }}
>
              Cancel
            </Button>
            <Button size="sm" onClick={() => { setAddError(null); addMutation.mutate(); }}
              disabled={addMutation.isPending || !aliasName.trim()}
>
              {addMutation.isPending ? "Saving…" : "Add alias"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export function VenuePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.isAdmin ?? false;
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);

  // Photo upload state
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showPhotoUrlInput, setShowPhotoUrlInput] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState("");
  const [photoUrlImporting, setPhotoUrlImporting] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const q = useQuery({
    queryKey: ["venues", slug],
    queryFn: () => api.getVenue(slug!),
    enabled: !!slug,
  });

  if (q.isLoading) return <Loading />;
  if (q.isError || !q.data) {
    return (
      <EmptyState tone="error" title="Venue not found."
        action={<Link to="/venues"><Button variant="secondary">Back to venues</Button></Link>} />
    );
  }

  const { venue, concerts, stats, artistsSeen = [] } = q.data;

  // Reached through an old or merged name: show the venue under its current URL.
  if (slug && venue.slug !== slug) return <Navigate to={`/venues/${venue.slug}`} replace />;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !slug) return;
    setUploadingPhoto(true);
    setPhotoError(null);
    try {
      await api.uploadVenuePhoto(slug, file);
      await qc.invalidateQueries({ queryKey: ["venues", slug] });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingPhoto(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handlePhotoUrlImport = async (): Promise<void> => {
    if (!photoUrlInput.trim() || !slug) return;
    setPhotoUrlImporting(true);
    setPhotoError(null);
    try {
      await api.uploadVenuePhotoFromUrl(slug, photoUrlInput.trim());
      await qc.invalidateQueries({ queryKey: ["venues", slug] });
      setPhotoUrlInput("");
      setShowPhotoUrlInput(false);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Failed to import image from URL.");
    } finally {
      setPhotoUrlImporting(false);
    }
  };

  const handleDeletePhoto = async (): Promise<void> => {
    if (!slug || !window.confirm("Remove this photo?")) return;
    try {
      await api.deleteVenuePhoto(slug);
      await qc.invalidateQueries({ queryKey: ["venues", slug] });
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const hasCoords = venue.lat != null && venue.lng != null;

  const busy = uploadingPhoto || photoUrlImporting;
  const place = [venue.city, venue.region, venue.country].filter(Boolean).join(", ");

  return (
    <div className="space-y-6">
      {!editing && (
        <Hero
          back={{ to: "/venues", label: "Venues" }}
          imageUrl={venue.imageUrl}
          square
          eyebrow="Venue"
          title={venue.name}
          accent="highlight"
          actions={isAdmin && (
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>Edit venue</Button>
              <label className={`inline-flex h-10 cursor-pointer items-center rounded-control border border-border bg-muted px-4 text-sm font-semibold transition-colors hover:bg-card ${busy ? "pointer-events-none opacity-50" : ""}`}>
                {uploadingPhoto ? "Uploading…" : venue.imageUrl ? "Replace photo" : "Upload photo"}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
                  onChange={(e) => void handlePhotoUpload(e)} disabled={busy} />
              </label>
              <Button variant="ghost" disabled={busy} onClick={() => setShowPhotoUrlInput((v) => !v)}>Photo URL</Button>
              {venue.imageUrl && (
                <Button variant="ghost" className="text-muted-foreground hover:text-highlight" disabled={busy} onClick={() => void handleDeletePhoto()}>
                  Remove photo
                </Button>
              )}
            </>
          )}
        >
          {place && <p className="font-semibold text-foreground">{place}</p>}
          {venue.address && <p>{venue.address}</p>}
          <p>
            {plural(stats.total, "show")}
            {stats.firstVisit && <> · first visit {fmtDate(stats.firstVisit)}</>}
            {venue.capacity != null && <> · cap. {venue.capacity.toLocaleString()}</>}
          </p>
        </Hero>
      )}

      {isAdmin && (showPhotoUrlInput || photoError) && (
        <div className="space-y-2">
          {showPhotoUrlInput && (
            <div className="flex gap-2">
              <Input type="url" placeholder="Paste image URL" value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handlePhotoUrlImport()}
                disabled={photoUrlImporting} className="flex-1" />
              <Button onClick={() => void handlePhotoUrlImport()} disabled={photoUrlImporting || !photoUrlInput.trim()} className="h-12 sm:h-11">
                {photoUrlImporting ? "Importing…" : "Import"}
              </Button>
            </div>
          )}
          {photoError && <p className="text-sm text-highlight">{photoError}</p>}
        </div>
      )}

      {/* Edit form (admin only) */}
      {isAdmin && editing && (
        <VenueEditForm
          venue={venue}
          onCancel={() => setEditing(false)}
          onSaved={(newSlug) => {
            setEditing(false);
            if (newSlug !== slug) {
              navigate(`/venues/${newSlug}`, { replace: true });
            } else {
              qc.invalidateQueries({ queryKey: ["venues", slug] });
            }
          }}
        />
      )}

      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Shows" value={stats.total} accent="highlight" />
        <StatTile label="Artists seen" value={stats.uniqueArtists} />
      </div>

      <section className="space-y-3">
        <h2 className="h-section px-0.5">Shows here<span className="ml-2 text-sm font-body font-medium text-subtle-foreground">{concerts.length}</span></h2>
        {concerts.length === 0 ? (
          <EmptyState title="No shows logged." />
        ) : (
          <List>
            {concerts.map((c) => (
              <EventRow
                key={c.id}
                to={`/shows/${c.slug || c.id}`}
                date={c.date}
                title={showTitle(c.info, c.headlinerName ?? c.headlinerHint ?? c.eventSeries?.name)}
                subtitle={showSubtitle(c.info) ?? (c.info?.type !== "festival_day" ? c.eventSeries?.name : undefined)}
                status={c.attendance?.status}
              />
            ))}
          </List>
        )}
      </section>

      {artistsSeen.length > 0 && (
        <Section title="Artists seen here" count={artistsSeen.length} flush>
          <RankedList unit="show" items={artistsSeen.slice(0, 20).map((a) => ({
            id: a.slug, name: a.name, sub: `last ${a.last.slice(0, 4)}`, count: a.times, href: `/artists/${a.slug}`,
          }))} />
        </Section>
      )}

      {hasCoords && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-3 px-0.5">
            <h2 className="h-section">Location</h2>
            <a href={`https://www.openstreetmap.org/?mlat=${venue.lat}&mlon=${venue.lng}#map=16/${venue.lat}/${venue.lng}`}
              target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-muted-foreground hover:text-primary">
              Open map ↗
            </a>
          </div>
          <MapView pins={[{ id: venue.id, lat: venue.lat!, lng: venue.lng!, label: venue.name }]} selected={venue.id} />
        </section>
      )}

      {venue.history && (
        <Section title="History">
          <p className="whitespace-pre-wrap text-sm text-foreground">{venue.history}</p>
        </Section>
      )}

      {/* A merged duplicate leaves an alias of the same name, only there for its old link. */}
      <AliasesSection venueSlug={slug!} aliases={venue.aliases.filter((a) => a.name.toLowerCase() !== venue.name.toLowerCase())} isAdmin={isAdmin} />
    </div>
  );
}
