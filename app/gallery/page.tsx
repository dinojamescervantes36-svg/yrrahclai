"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import styles from "./gallery.module.css";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import Toast from "../components/Toast";
import { CloseIcon, HeartOutlineIcon } from "../components/icons";
import { deletePhoto, listPhotos, uploadPhoto, type Photo } from "@/lib/photos";

/**
 * Photos that ship with the app. Uploaded ones are listed from Supabase.
 * `rotate` gives each card its slight scrapbook tilt.
 */
const GALLERY_ITEMS = [
  {
    id: 1,
    src: "/photo-1.png",
    caption: "Flower 💚 · 28.06.2026",
    rotate: -3,
  },
];

type GalleryItem = {
  id: number | string;
  src: string;
  caption: string;
  rotate: number;
  /** Set for uploaded photos, which can be deleted. */
  path?: string;
};

export default function GalleryPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<GalleryItem | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    listPhotos()
      .then(setPhotos)
      .catch(() => setError("Couldn't load your photos."));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await uploadPhoto(file);
      load();
    } catch {
      setError("Couldn't upload that photo. Please try another one.");
    } finally {
      setUploading(false);
      input.value = "";
    }
  };

  const handleDelete = async (path: string) => {
    if (!window.confirm("Delete this photo for both of you?")) return;
    try {
      await deletePhoto(path);
      setSelected(null);
      load();
    } catch {
      setError("Couldn't delete that photo. Please try again.");
    }
  };

  const items: GalleryItem[] = [
    ...photos.map((photo, i) => ({
      id: photo.path,
      path: photo.path,
      src: photo.url,
      caption: new Date(photo.createdAt).toLocaleDateString("en-GB").replaceAll("/", "."),
      rotate: i % 2 ? 2 : -2,
    })),
    ...GALLERY_ITEMS,
  ];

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

        <label style={{ display: "block", textAlign: "center", marginBottom: 22, fontWeight: 600, cursor: "pointer" }}>
          {uploading ? "Uploading..." : "＋ Add a photo"}
          <input type="file" accept="image/*" hidden disabled={uploading} onChange={handleUpload} />
        </label>

          <div className={styles.grid}>
            {items.map((item) => (
              <button
                type="button"
                key={item.id}
                className={styles.card}
                style={{ "--rotate": `${item.rotate}deg` } as CSSProperties}
                onClick={() => setSelected(item)}
                aria-label={`Open photo: ${item.caption}`}
              >
                <span className={styles.tape} aria-hidden="true" />
                <span className={styles.photo}>
                  <Image src={item.src} alt={item.caption} width={300} height={300} unoptimized={!!item.path} />
                </span>
                <span className={styles.caption}>{item.caption}</span>
              </button>
            ))}
          </div>
      </main>

      {selected && (
        <div className={styles.overlay} onClick={() => setSelected(null)}>
          <div className={styles.frame} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label="Close photo"
              onClick={() => setSelected(null)}
            >
              <CloseIcon size={16} />
            </button>
            <Image
              src={selected.src}
              alt={selected.caption}
              width={600}
              height={600}
              className={styles.frameImage}
              onClick={() => router.push("/flower")}
              priority
              unoptimized={!!selected.path}
            />
            <p className={styles.frameCaption}>{selected.caption}</p>
            <p className={styles.frameHint}>
              <HeartOutlineIcon size={12} style={{ verticalAlign: "-1px", marginRight: 4 }} />
              Tap the photo for a little surprise
            </p>
            {selected.path && (
              <button type="button" className={styles.frameHint} style={{ border: "none", background: "none" }} onClick={() => handleDelete(selected.path!)}>
                Delete photo
              </button>
            )}
          </div>
        </div>
      )}

      <BottomNav />
      {error && <Toast type="error" message={error} onClose={() => setError("")} />}
    </div>
  );
}
