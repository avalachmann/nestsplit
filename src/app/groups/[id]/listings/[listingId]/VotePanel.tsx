"use client";

import { useState, useTransition } from "react";
import { buttonClass, Card, ErrorMessage, inputClass } from "@/components/ui";
import type { Vote } from "@/lib/data";
import { castVote, deleteVote } from "./voteActions";

type Props = {
  groupId: string;
  listingId: string;
  userId: string;
  votes: Vote[];
  memberCount: number;
};

export default function VotePanel({ groupId, listingId, userId, votes, memberCount }: Props) {
  const mine = votes.find((v) => v.user_id === userId);
  const [value, setValue] = useState<1 | -1 | null>(mine?.value ?? null);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const up = votes.filter((v) => v.value === 1).length;
  const down = votes.filter((v) => v.value === -1).length;
  const changed = value !== (mine?.value ?? null) || comment.trim() !== (mine?.comment ?? "");

  function submit() {
    if (value === null) {
      setError("Pick thumbs up or thumbs down first.");
      return;
    }
    setError(undefined);
    start(async () => {
      const res = await castVote({ groupId, listingId, value, comment });
      if (res.error) setError(res.error);
    });
  }

  function remove() {
    if (!window.confirm("Remove your vote and comment?")) return;
    start(async () => {
      const res = await deleteVote({ groupId, listingId });
      if (res.error) setError(res.error);
      else {
        setValue(null);
        setComment("");
      }
    });
  }

  const thumb = (v: 1 | -1) => {
    const active = value === v;
    const isUp = v === 1;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => setValue(v)}
        className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-3 font-medium transition ${
          active
            ? isUp
              ? "border-brand bg-brand-light text-brand-dark ring-2 ring-brand/20"
              : "border-accent bg-accent/15 text-[#b4472f] ring-2 ring-accent/20"
            : "border-line bg-white hover:border-brand"
        }`}
      >
        <span aria-hidden className="text-lg">
          {isUp ? "👍" : "👎"}
        </span>
        {isUp ? "Yes, interested" : "Not for me"}
      </button>
    );
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Group vote</h2>
          <p className="text-sm text-muted">
            {votes.length} of {memberCount} {memberCount === 1 ? "member has" : "members have"}{" "}
            voted
          </p>
        </div>
        <div className="flex gap-2 text-sm font-semibold">
          <span className="rounded-full bg-brand-light px-3 py-1 text-brand-dark">👍 {up}</span>
          <span className="rounded-full bg-accent/15 px-3 py-1 text-[#b4472f]">👎 {down}</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{mine ? "Your vote" : "Cast your vote"}</h3>
          <div className="flex gap-2">
            {thumb(1)}
            {thumb(-1)}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Add a comment (optional): what do you like or dislike?"
            className={inputClass}
            aria-label="Comment"
          />
          <ErrorMessage message={error} />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {mine && (
              <button
                type="button"
                onClick={remove}
                disabled={pending}
                className="mr-auto rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
              >
                Delete my vote
              </button>
            )}
            <button
              type="button"
              onClick={submit}
              disabled={pending || !changed}
              className={buttonClass}
            >
              {pending ? "Saving…" : mine ? "Update vote" : "Submit vote"}
            </button>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">What everyone thinks</h3>
          {votes.length === 0 ? (
            <p className="text-sm text-muted">No votes yet. Be the first.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {votes.map((v) => (
                <li key={v.id} className="flex gap-3">
                  <span aria-hidden className="text-lg">
                    {v.value === 1 ? "👍" : "👎"}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {v.display_name}
                      {v.user_id === userId && <span className="text-muted"> (you)</span>}
                      <span className="sr-only">
                        {v.value === 1 ? " voted yes" : " voted no"}
                      </span>
                    </p>
                    {v.comment && (
                      <p className="whitespace-pre-wrap break-words text-sm text-muted">
                        {v.comment}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </section>
  );
}
