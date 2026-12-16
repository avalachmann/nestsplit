"use client";

import { useMemo, useState, useTransition } from "react";
import { buttonClass, Card, ErrorMessage, inputClass, secondaryButtonClass } from "@/components/ui";
import type { Room } from "@/lib/data";
import { money } from "@/lib/format";
import { computeSplit, SPLIT_METHODS, type CostInput, type SplitMethod } from "@/lib/split";
import { saveSplit } from "./splitActions";

// Room as edited in the form: numbers kept as text while typing.
type DraftRoom = {
  key: string;
  id?: string;
  roommate_name: string;
  sqft: string;
  private_bath: boolean;
  has_parking: boolean;
  income: string;
};

let nextKey = 0;
const newKey = () => `new-${nextKey++}`;

const toDraft = (r: Room): DraftRoom => ({
  key: r.id,
  id: r.id,
  roommate_name: r.roommate_name,
  sqft: r.sqft === null ? "" : String(r.sqft),
  private_bath: r.private_bath,
  has_parking: r.has_parking,
  income: r.income === null ? "" : String(r.income),
});

const blankRoom = (name = ""): DraftRoom => ({
  key: newKey(),
  roommate_name: name,
  sqft: "",
  private_bath: false,
  has_parking: false,
  income: "",
});

const num = (s: string) => {
  const n = Number(s.replace(/[$,\s]/g, ""));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

type Props = {
  groupId: string;
  listingId: string;
  cost: Omit<CostInput, "split_method" | "bath_premium">;
  bedrooms: number;
  initialMethod: SplitMethod;
  initialPremium: number;
  initialRooms: Room[];
  memberNames: string[];
};

export default function SplitEditor(props: Props) {
  const { groupId, listingId, cost, bedrooms, memberNames } = props;
  const [method, setMethod] = useState<SplitMethod>(props.initialMethod);
  const [premium, setPremium] = useState(String(props.initialPremium));
  const [rooms, setRooms] = useState<DraftRoom[]>(props.initialRooms.map(toDraft));
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<{ error?: string; saved?: boolean }>({});
  const [saving, startSaving] = useTransition();

  const change = () => {
    setDirty(true);
    setStatus({});
  };
  const updateRoom = (key: string, patch: Partial<DraftRoom>) => {
    setRooms((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    change();
  };

  const parsedRooms = rooms.map((r) => ({
    id: r.id,
    roommate_name: r.roommate_name,
    sqft: num(r.sqft),
    private_bath: r.private_bath,
    has_parking: r.has_parking,
    income: num(r.income),
  }));

  // Recalculated on every change, so results update as you type.
  const result = useMemo(
    () =>
      computeSplit(
        { ...cost, split_method: method, bath_premium: num(premium) ?? 0 },
        parsedRooms,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [method, premium, rooms, cost],
  );

  function save() {
    startSaving(async () => {
      const res = await saveSplit({
        groupId,
        listingId,
        method,
        bathPremium: num(premium) ?? 0,
        rooms: parsedRooms,
      });
      if (res.error) setStatus({ error: res.error });
      else {
        setDirty(false);
        setStatus({ saved: true });
      }
    });
  }

  const needsSize = method === "size";
  const needsIncome = method === "income";

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Split the rent</h2>
        <p className="text-sm text-muted">
          Add each bedroom, choose how to split, and see what every person pays.
        </p>
      </div>

      {/* Split method */}
      <Card className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Split method</h3>
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-4">
          {SPLIT_METHODS.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={method === m.value}
              onClick={() => {
                setMethod(m.value);
                change();
              }}
              className={`rounded-lg border px-3 py-2.5 text-left transition ${
                method === m.value
                  ? "border-brand bg-brand-light/60 ring-2 ring-brand/20"
                  : "border-line bg-white hover:border-brand"
              }`}
            >
              <span className="block text-sm font-semibold">{m.label}</span>
              <span className="block text-xs text-muted">{m.description}</span>
            </button>
          ))}
        </div>
        {method === "features" && (
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <span>Each private bathroom pays an extra</span>
            <span className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
                $
              </span>
              <input
                type="number"
                min={0}
                step="5"
                inputMode="decimal"
                value={premium}
                onChange={(e) => {
                  setPremium(e.target.value);
                  change();
                }}
                className={`${inputClass} w-28 pl-7`}
              />
            </span>
            <span>per month.</span>
          </label>
        )}
      </Card>

      {/* Rooms */}
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-medium">
            Rooms{" "}
            <span className="font-normal text-muted">
              ({rooms.length} of {bedrooms} bedrooms)
            </span>
          </h3>
          {rooms.length === 0 && (
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                setRooms(
                  Array.from({ length: bedrooms }, (_, i) => blankRoom(memberNames[i] ?? "")),
                );
                change();
              }}
            >
              Set up {bedrooms} {bedrooms === 1 ? "room" : "rooms"}
            </button>
          )}
        </div>

        <datalist id="member-names">
          {memberNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>

        {rooms.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">
            No rooms yet. Set them up to split the rent.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rooms.map((r, i) => (
              <li
                key={r.key}
                className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3 sm:grid-cols-[1.4fr_0.8fr_0.9fr_auto_auto_auto] sm:items-end"
              >
                <label className="col-span-2 flex flex-col gap-1 sm:col-span-1">
                  <span className="text-xs font-medium text-muted">Room {i + 1}: who</span>
                  <input
                    list="member-names"
                    value={r.roommate_name}
                    placeholder="Roommate's name"
                    maxLength={60}
                    onChange={(e) => updateRoom(r.key, { roommate_name: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted">
                    Sq ft{needsSize && <span className="text-accent"> *</span>}
                  </span>
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={r.sqft}
                    placeholder="e.g. 150"
                    onChange={(e) => updateRoom(r.key, { sqft: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted">
                    Income /mo{needsIncome && <span className="text-accent"> *</span>}
                  </span>
                  <input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={r.income}
                    placeholder="Optional"
                    onChange={(e) => updateRoom(r.key, { income: e.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm sm:pb-2.5">
                  <input
                    type="checkbox"
                    checked={r.private_bath}
                    onChange={(e) => updateRoom(r.key, { private_bath: e.target.checked })}
                    className="h-4 w-4 accent-[#0f766e]"
                  />
                  Private bath
                </label>
                <label className="flex items-center gap-2 text-sm sm:pb-2.5">
                  <input
                    type="checkbox"
                    checked={r.has_parking}
                    onChange={(e) => updateRoom(r.key, { has_parking: e.target.checked })}
                    className="h-4 w-4 accent-[#0f766e]"
                  />
                  Parking
                </label>
                <button
                  type="button"
                  aria-label={`Remove room ${i + 1}`}
                  onClick={() => {
                    setRooms((rs) => rs.filter((x) => x.key !== r.key));
                    change();
                  }}
                  className="justify-self-end rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50 sm:pb-2.5"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        {rooms.length > 0 && rooms.length < 12 && (
          <button
            type="button"
            onClick={() => {
              setRooms((rs) => [...rs, blankRoom()]);
              change();
            }}
            className="self-start text-sm font-medium text-brand hover:underline"
          >
            + Add room
          </button>
        )}
        {rooms.length > 0 && rooms.length !== bedrooms && (
          <p className="text-xs text-muted">
            The listing has {bedrooms} bedrooms but {rooms.length} rooms here. That&rsquo;s fine
            if someone is sharing or a room is empty.
          </p>
        )}
      </Card>

      {/* Results */}
      {rooms.length > 0 &&
        (result.ok ? (
          <div className="flex flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {result.shares.map((s) => (
                <Card key={s.index} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{s.name}</span>
                    {s.monthly === result.max && result.max !== result.min && (
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
                        Pays most
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-brand">
                    {money(s.monthly, true)}
                    <span className="text-sm font-normal text-muted"> /month</span>
                  </p>
                  <dl className="grid grid-cols-3 gap-1 text-xs">
                    <div>
                      <dt className="text-muted">Rent</dt>
                      <dd className="font-medium">{money(s.rent, true)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Utilities</dt>
                      <dd className="font-medium">{money(s.utilities, true)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Parking</dt>
                      <dd className="font-medium">{money(s.parking, true)}</dd>
                    </div>
                  </dl>
                  <p className="border-t border-line pt-2 text-xs text-muted">
                    Due at move-in: <span className="font-medium text-foreground">{money(s.moveIn, true)}</span>
                  </p>
                </Card>
              ))}
            </div>
            <p className="flex items-center gap-2 rounded-lg bg-brand-light/60 px-3 py-2 text-sm text-brand-dark">
              <span aria-hidden>✓</span>
              Rent shares add up to {money(result.rentTotal, true)}, the full rent. Everyone
              together pays {money(result.total, true)}/month including utilities and parking.
            </p>
          </div>
        ) : (
          <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {result.error}
          </p>
        ))}

      {/* Save */}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="mr-auto text-sm text-muted">
          {saving
            ? "Saving…"
            : dirty
              ? "You have unsaved changes."
              : status.saved
                ? "Saved. Your roommates will see this split."
                : "Split is saved."}
        </span>
        <ErrorMessage message={status.error} />
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className={buttonClass}
        >
          Save split
        </button>
      </div>
    </section>
  );
}
