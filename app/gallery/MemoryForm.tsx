"use client";

import { useState } from "react";
import styles from "./gallery.module.css";
import Button from "../components/Button";
import Textarea from "../components/Textarea";
import type { MemoryDetails } from "@/lib/photos";

/** Title, date and story: used both before uploading and when editing. */
export default function MemoryForm({
  initial,
  submitLabel,
  busyLabel = "Saving...",
  busy,
  onSubmit,
  onCancel,
}: {
  initial: MemoryDetails;
  submitLabel: string;
  busyLabel?: string;
  busy: boolean;
  onSubmit: (details: MemoryDetails) => void;
  onCancel: () => void;
}) {
  const [details, setDetails] = useState(initial);

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(details);
      }}
    >
      <label className={styles.field}>
        What&rsquo;s the scenario?
        <input
          value={details.title}
          maxLength={60}
          required
          placeholder="e.g. Our JS Prom night"
          onChange={(e) => setDetails({ ...details, title: e.target.value })}
        />
      </label>
      <label className={styles.field}>
        Date
        <input
          type="date"
          value={details.takenOn}
          onChange={(e) => setDetails({ ...details, takenOn: e.target.value })}
        />
      </label>
      <Textarea
        value={details.note}
        onChange={(note) => setDetails({ ...details, note })}
        placeholder="Tell the short story behind it..."
        aria-label="Story"
        rows={3}
      />
      <Button type="submit" fullWidth icon={null} disabled={busy}>
        {busy ? busyLabel : submitLabel}
      </Button>
      <Button type="button" variant="text" icon={null} disabled={busy} onClick={onCancel}>
        Cancel
      </Button>
    </form>
  );
}
