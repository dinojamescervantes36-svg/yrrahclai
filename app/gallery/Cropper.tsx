"use client";

import { useRef, useState, type PointerEvent } from "react";
import styles from "./gallery.module.css";
import Button from "../components/Button";

/** width / height; null lets the corners move independently. */
const SHAPES = [
  { label: "Free", ratio: null },
  { label: "3:4", ratio: 3 / 4 },
  { label: "1:1", ratio: 1 },
  { label: "4:3", ratio: 4 / 3 },
];

const CORNERS = [
  { name: "top left", sx: -1, sy: -1 },
  { name: "top right", sx: 1, sy: -1 },
  { name: "bottom left", sx: -1, sy: 1 },
  { name: "bottom right", sx: 1, sy: 1 },
];

/** Smallest side of the box, as a share of the photo. */
const MIN = 0.15;

/** All values are shares (0 to 1) of the photo's width or height. */
type Box = { x: number; y: number; w: number; h: number };

/** Starts a little inside the edges, so it can be moved every way at once. */
const START: Box = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Drag the box to move it, or a corner to resize it. */
export default function Cropper({
  src,
  confirmLabel,
  busy = false,
  onDone,
  onCancel,
}: {
  /** A blob: link, so the canvas is allowed to read the pixels. */
  src: string;
  confirmLabel: string;
  busy?: boolean;
  onDone: (file: File) => void;
  onCancel: () => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; box: Box; sx: number; sy: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [box, setBox] = useState<Box>(START);

  /** For a fixed shape: the box height that goes with a width of 1. */
  const heightPerWidth = (shape: number) => size!.w / (shape * size!.h);

  const pickShape = (shape: number | null) => {
    setRatio(shape);
    if (shape === null || !size) return setBox(START);
    const k = heightPerWidth(shape);
    const w = 0.8 * Math.min(1, 1 / k);
    setBox({ x: (1 - w) / 2, y: (1 - w * k) / 2, w, h: w * k });
  };

  /** sx and sy say which corner is held; both 0 means the box itself. */
  const start = (e: PointerEvent, sx: number, sy: number) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, box, sx, sy };
  };

  const move = (e: PointerEvent) => {
    const from = drag.current;
    if (!from || !image.current) return;
    const dx = (e.clientX - from.x) / image.current.clientWidth;
    const dy = (e.clientY - from.y) / image.current.clientHeight;
    const { box: b, sx, sy } = from;

    if (!sx) {
      setBox({ ...b, x: clamp(b.x + dx, 0, 1 - b.w), y: clamp(b.y + dy, 0, 1 - b.h) });
      return;
    }
    // The opposite corner stays put; the box can't pass the photo's edge.
    const anchorX = sx > 0 ? b.x : b.x + b.w;
    const anchorY = sy > 0 ? b.y : b.y + b.h;
    const roomW = sx > 0 ? 1 - anchorX : anchorX;
    const roomH = sy > 0 ? 1 - anchorY : anchorY;
    let w = clamp(b.w + sx * dx, MIN, roomW);
    let h = clamp(b.h + sy * dy, MIN, roomH);
    if (ratio !== null) {
      const k = heightPerWidth(ratio);
      w = Math.min(w, roomH / k);
      h = w * k;
    }
    setBox({ x: sx > 0 ? anchorX : anchorX - w, y: sy > 0 ? anchorY : anchorY - h, w, h });
  };

  const stop = () => (drag.current = null);

  const save = () => {
    if (!size || !image.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(box.w * size.w);
    canvas.height = Math.round(box.h * size.h);
    canvas
      .getContext("2d")!
      .drawImage(image.current, box.x * size.w, box.y * size.h, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => blob && onDone(new File([blob], "cropped.jpg", { type: blob.type })),
      "image/jpeg",
      0.92,
    );
  };

  const percent = (value: number) => `${value * 100}%`;

  return (
    <div className={styles.overlay} onClick={(e) => e.stopPropagation()}>
      <div className={styles.frame}>
        <p className={styles.frameCaption}>Crop photo</p>
        <div className={styles.cropStage}>
          {/* eslint-disable-next-line @next/next/no-img-element -- needs the raw pixels for the canvas */}
          <img
            ref={image}
            src={src}
            alt="Photo being cropped"
            draggable={false}
            onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          />
          {size && (
            <div
              className={styles.cropBox}
              style={{ left: percent(box.x), top: percent(box.y), width: percent(box.w), height: percent(box.h) }}
              onPointerDown={(e) => start(e, 0, 0)}
              onPointerMove={move}
              onPointerUp={stop}
              onPointerCancel={stop}
            >
              {CORNERS.map(({ name, sx, sy }) => (
                <span
                  key={name}
                  aria-label={`Resize from ${name}`}
                  className={styles.handle}
                  style={{ left: sx < 0 ? 0 : "100%", top: sy < 0 ? 0 : "100%" }}
                  // Its move and release events bubble up to the box.
                  onPointerDown={(e) => start(e, sx, sy)}
                />
              ))}
            </div>
          )}
        </div>
        <p className={styles.frameHint}>Drag the box to move it, or a corner to resize.</p>
        <div className={styles.shapes} role="group" aria-label="Shape">
          {SHAPES.map((shape) => (
            <button
              key={shape.label}
              type="button"
              className={styles.shape}
              aria-pressed={ratio === shape.ratio}
              onClick={() => pickShape(shape.ratio)}
            >
              {shape.label}
            </button>
          ))}
        </div>
        <Button fullWidth icon={null} disabled={!size || busy} onClick={save}>
          {busy ? "Saving..." : confirmLabel}
        </Button>
        <Button variant="text" icon={null} disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
