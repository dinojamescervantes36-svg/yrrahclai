"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import styles from "./gallery.module.css";
import MemoryForm from "./MemoryForm";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import Toast from "../components/Toast";
import Button from "../components/Button";
import { CloseIcon, HeartOutlineIcon } from "../components/icons";
import { useSession } from "../components/SessionProvider";
import { firstName } from "@/lib/accounts";
import {
  deleteMemory,
  deletePhotos,
  fetchMemories,
  listPhotos,
  photoUrl,
  saveMemory,
  uploadPhoto,
  type Memory,
  type MemoryDetails,
  type Photo,
} from "@/lib/photos";

const MAX_PHOTOS = 10;

/** Ships with the app. Editing it saves a memory with the same id. */
const BUILT_IN: Memory = {
  id: "/photo-1.png",
  title: "Flower 💚",
  takenOn: "2026-06-28",
  note: "",
  uploadedBy: null,
  photos: ["/photo-1.png"],
};

/** "2026-06-28" -> "28.06.2026", without any timezone shifting. */
const showDate = (isoDate: string) => isoDate.split("-").reverse().join(".");

/** The local calendar day of a timestamp, as a date input wants it. */
const toIsoDate = (time: number) => new Date(time).toLocaleDateString("sv-SE");

const captionOf = (memory: Memory) =>
  [memory.title, showDate(memory.takenOn)].filter(Boolean).join(" · ");

/** Photos picked but not yet uploaded, with local preview links. */
type Picked = { files: File[]; previews: string[] };

export default function GalleryPage() {
  const router = useRouter();
  const { account } = useSession();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    listPhotos()
      .then(setPhotos)
      .catch(() => setError("Couldn't load your photos."));
    // Photos still show (one per card) if the memories can't be loaded.
    fetchMemories()
      .then(setMemories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Photos that aren't part of any memory yet each get their own card.
  const grouped = new Set(memories.flatMap((memory) => memory.photos));
  const loose: Memory[] = photos
    .filter((photo) => !grouped.has(photo.path))
    .map((photo) => ({
      id: photo.path,
      title: "",
      takenOn: toIsoDate(photo.createdAt),
      note: "",
      uploadedBy: null,
      photos: [photo.path],
    }));
  const items = [
    ...memories,
    ...loose,
    ...(memories.some((memory) => memory.id === BUILT_IN.id) ? [] : [BUILT_IN]),
  ];
  const selected = items.find((item) => item.id === selectedId);

  const close = () => {
    setSelectedId(null);
    setEditing(false);
  };

  const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (files.length > MAX_PHOTOS) {
      setError(`You can add up to ${MAX_PHOTOS} photos at a time.`);
      return;
    }
    setError("");
    setPicked({ files, previews: files.map((file) => URL.createObjectURL(file)) });
  };

  const discardPicked = () => {
    picked?.previews.forEach((url) => URL.revokeObjectURL(url));
    setPicked(null);
  };

  const handleUpload = async (details: MemoryDetails) => {
    if (!picked || !account || busy) return;
    setBusy(true);
    setError("");
    const uploaded: string[] = [];
    try {
      for (const file of picked.files) uploaded.push(await uploadPhoto(file));
      await saveMemory({ ...details, id: crypto.randomUUID(), uploadedBy: account, photos: uploaded });
      discardPicked();
      load();
    } catch {
      // Don't leave half an upload behind.
      await deletePhotos(uploaded).catch(() => {});
      setError("Couldn't upload that. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (details: MemoryDetails) => {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    try {
      await saveMemory({ ...selected, ...details });
      setEditing(false);
      load();
    } catch {
      setError("Couldn't save those details. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (memory: Memory) => {
    if (!window.confirm(`Delete this memory and its ${memory.photos.length} photo(s) for both of you?`)) return;
    try {
      await deleteMemory(memory);
      close();
      load();
    } catch {
      setError("Couldn't delete that. Please try again.");
    }
  };

  return (
    <div className="app-shell">
      <Header variant="title" title="Gallery" />

      <main className={`app-scroll ${styles.body}`}>
        <div className={styles.intro}>
          <div className={styles.title}>
            Our Gallery <span className={styles.heart}>💚</span>
          </div>
          <p className={styles.subtitle}>
            Little moments, kept safe — tap a photo to see it up close.
          </p>
        </div>

        <label className={styles.add}>
          ＋ Add a memory
          <input type="file" accept="image/*" multiple hidden onChange={handlePick} />
        </label>

        <div className={styles.grid}>
          {items.map((item, i) => (
            <button
              type="button"
              key={item.id}
              className={styles.card}
              style={{ "--rotate": `${i % 2 ? 2 : -2}deg` } as CSSProperties}
              onClick={() => setSelectedId(item.id)}
              aria-label={`Open memory: ${captionOf(item)}`}
            >
              <span className={styles.tape} aria-hidden="true" />
              <span className={styles.photo}>
                <Image src={photoUrl(item.photos[0])} alt={captionOf(item)} width={300} height={300} unoptimized />
              </span>
              {item.photos.length > 1 && <span className={styles.count}>{item.photos.length} photos</span>}
              <span className={styles.caption}>{captionOf(item)}</span>
            </button>
          ))}
        </div>
      </main>

      {picked && (
        <div className={styles.overlay}>
          <div className={styles.frame}>
            <p className={styles.frameCaption}>New memory</p>
            <div className={styles.thumbs}>
              {picked.previews.map((url) => (
                <Image key={url} src={url} alt="" width={96} height={96} className={styles.thumb} unoptimized />
              ))}
            </div>
            <MemoryForm
              initial={{ title: "", takenOn: toIsoDate(picked.files[0].lastModified), note: "" }}
              submitLabel="Upload"
              busy={busy}
              onSubmit={handleUpload}
              onCancel={discardPicked}
            />
          </div>
        </div>
      )}

      {selected && (
        <div className={styles.overlay} onClick={close}>
          <div className={styles.frame} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.closeBtn} aria-label="Close memory" onClick={close}>
              <CloseIcon size={16} />
            </button>
            {editing ? (
              <MemoryForm
                initial={{ title: selected.title, takenOn: selected.takenOn, note: selected.note }}
                submitLabel="Save"
                busy={busy}
                onSubmit={handleSave}
                onCancel={() => setEditing(false)}
              />
            ) : (
              <>
                <p className={styles.frameCaption}>{captionOf(selected)}</p>
                {selected.uploadedBy && (
                  <p className={styles.frameHint}>Uploaded by {firstName(selected.uploadedBy)}</p>
                )}
                {selected.note && <p className={styles.frameNote}>{selected.note}</p>}
                {selected.photos.map((path) => (
                  <Image
                    key={path}
                    src={photoUrl(path)}
                    alt={captionOf(selected)}
                    width={600}
                    height={600}
                    // Only the flower that ships with the app hides a surprise.
                    className={`${styles.frameImage} ${path === BUILT_IN.id ? styles.surprise : ""}`}
                    onClick={path === BUILT_IN.id ? () => router.push("/flower") : undefined}
                    unoptimized
                  />
                ))}
                {selected.id === BUILT_IN.id && (
                  <p className={styles.frameHint}>
                    <HeartOutlineIcon size={12} style={{ verticalAlign: "-1px", marginRight: 4 }} />
                    Tap the photo for a little surprise
                  </p>
                )}
                <Button variant="secondary" fullWidth icon={null} onClick={() => setEditing(true)}>
                  Edit details
                </Button>
                {selected.id !== BUILT_IN.id && (
                  <button type="button" className={styles.deleteBtn} onClick={() => handleDelete(selected)}>
                    Delete memory
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <BottomNav />
      {error && <Toast type="error" message={error} onClose={() => setError("")} />}
    </div>
  );
}
