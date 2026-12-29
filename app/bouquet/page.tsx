"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./bouquet.module.css";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import Button from "../components/Button";
import Textarea from "../components/Textarea";
import Toast from "../components/Toast";
import Bouquet, {
  RIBBONS,
  RIBBON_STYLES,
  RibbonIcon,
  Stem,
  WRAPPINGS,
  WrappingIcon,
  type Ribbon,
  type RibbonStyle,
  type Wrapping,
} from "../components/Bouquet";
import { sendMessage } from "@/lib/messages";
import { useSession } from "../components/SessionProvider";

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const MAX_FLOWERS = 30;

export default function BouquetPage() {
  const router = useRouter();
  const { account, otherAccount } = useSession();
  const [letters, setLetters] = useState("");
  const [note, setNote] = useState("");
  const [ribbon, setRibbon] = useState<Ribbon | null>(null);
  const [ribbonStyle, setRibbonStyle] = useState<RibbonStyle>("classic");
  const [wrapping, setWrapping] = useState<Wrapping | null>(null);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  if (!account || !otherAccount) return null;

  const handleSend = async () => {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      await sendMessage(account, otherAccount, note.trim() || "A bouquet for you 💐", {
        bouquet: letters,
        ribbon,
        ribbonStyle,
        wrapping,
      });
      router.push("/messages");
    } catch {
      setError("Couldn't send your bouquet. Please try again.");
      setSending(false);
    }
  };

  return (
    <div className="app-shell">
      <Header variant="back" onBack={() => (done ? setDone(false) : router.push("/"))} />
      <main className={`app-scroll ${styles.body}`}>
        <div className={styles.stage}>
          {letters ? (
            <Bouquet letters={letters} ribbon={ribbon} ribbonStyle={ribbonStyle} wrapping={wrapping} />
          ) : (
            <p className={styles.hint}>Type a word and watch it bloom 🌷</p>
          )}
        </div>

        {done ? (
          <>
            <div className={styles.label}>Wrapping</div>
            <div className={styles.ribbons} role="group" aria-label="Wrapping">
              {[null, ...(Object.keys(WRAPPINGS) as Wrapping[])].map((choice) => (
                <button
                  key={choice ?? "none"}
                  type="button"
                  className={styles.style}
                  aria-pressed={wrapping === choice}
                  onClick={() => setWrapping(choice)}
                >
                  {choice ? <WrappingIcon wrapping={choice} /> : <span className={styles.none}>✕</span>}
                  {choice ? WRAPPINGS[choice].label : "None"}
                </button>
              ))}
            </div>
            <div className={styles.label}>Ribbon</div>
            <div className={styles.ribbons} role="group" aria-label="Ribbon">
              {[null, ...(Object.keys(RIBBONS) as Ribbon[])].map((choice) => (
                <button
                  key={choice ?? "none"}
                  type="button"
                  className={styles.swatch}
                  style={{ background: choice ? RIBBONS[choice] : undefined }}
                  aria-label={choice ? `${choice} ribbon` : "No ribbon"}
                  aria-pressed={ribbon === choice}
                  onClick={() => setRibbon(choice)}
                >
                  {!choice && "✕"}
                </button>
              ))}
            </div>
            {ribbon && (
              <div className={styles.ribbons} role="group" aria-label="Ribbon style">
                {(Object.keys(RIBBON_STYLES) as RibbonStyle[]).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    className={styles.style}
                    aria-pressed={ribbonStyle === choice}
                    onClick={() => setRibbonStyle(choice)}
                  >
                    <RibbonIcon color={ribbon} style={choice} />
                    {RIBBON_STYLES[choice]}
                  </button>
                ))}
              </div>
            )}
            <Textarea value={note} onChange={setNote} placeholder="Add a note (optional)" rows={3} />
            <Button fullWidth disabled={sending} onClick={handleSend}>
              {sending ? "Sending..." : `Send to ${otherAccount}`}
            </Button>
          </>
        ) : (
          <div>
            {ROWS.map((row, index) => (
              <div key={row} className={styles.row} style={{ marginBottom: 6 }}>
                {Array.from(row, (letter) => (
                  <button
                    key={letter}
                    type="button"
                    className={styles.key}
                    disabled={letters.length >= MAX_FLOWERS}
                    onClick={() => setLetters((current) => current + letter)}
                  >
                    <Stem letter={letter} />
                    {letter}
                  </button>
                ))}
                {index === ROWS.length - 1 && (
                  <>
                    <button
                      type="button"
                      className={`${styles.action} ${styles.del}`}
                      disabled={!letters}
                      onClick={() => setLetters((current) => current.slice(0, -1))}
                    >
                      DEL
                    </button>
                    <button
                      type="button"
                      className={`${styles.action} ${styles.ok}`}
                      disabled={!letters}
                      onClick={() => setDone(true)}
                    >
                      OK
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
      <BottomNav />
      {error && <Toast type="error" message={error} onClose={() => setError("")} />}
    </div>
  );
}
