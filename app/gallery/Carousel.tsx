"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import styles from "./gallery.module.css";

/**
 * The photo in view sits large in the middle with its neighbours peeking in.
 * Swipe, or tap a neighbour, to bring it to the middle.
 */
export default function Carousel({
  images,
  alt,
  onImageClick,
}: {
  images: string[];
  alt: string;
  onImageClick?: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = images.length > 1;

  /** How far apart two neighbouring slides are, gap included. */
  const spacing = () => {
    const [first, second] = track.current!.children as unknown as HTMLElement[];
    return second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
  };

  const show = (i: number) => track.current?.scrollTo({ left: i * spacing(), behavior: "smooth" });

  return (
    <div className={styles.carousel}>
      <div
        ref={track}
        className={styles.track}
        // Swiping scrolls natively; this keeps the highlight in step with it.
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / spacing()))}
      >
        {images.map((src, i) => (
          <div
            key={src}
            className={`${styles.slide} ${i === index ? styles.current : ""}`}
            onClick={i === index ? onImageClick : () => show(i)}
          >
            <Image
              src={src}
              alt={many ? `${alt} (${i + 1} of ${images.length})` : alt}
              width={600}
              height={800}
              className={`${styles.slideImage} ${onImageClick || i !== index ? styles.surprise : ""}`}
              unoptimized
            />
          </div>
        ))}
      </div>
      {many && (
        <div className={styles.indicator}>
          <div className={styles.dots}>
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                className={styles.dot}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                onClick={() => show(i)}
              />
            ))}
          </div>
          <span className={styles.position}>
            {index + 1} / {images.length}
          </span>
        </div>
      )}
    </div>
  );
}
