type Shape = "daisy" | "tulip" | "cluster" | "star" | "rose" | "bell" | "lavender";

const OUTLINE = "rgba(45,35,65,0.55)";

/** One flower per letter: its shape and colour. */
const FLOWERS: Record<string, [Shape, string]> = {
  A: ["cluster", "#d9d9e3"], B: ["rose", "#f2a7d8"], C: ["daisy", "#d6a8f5"],
  D: ["tulip", "#f27d5c"], E: ["cluster", "#f5ee7a"], F: ["star", "#6fd3f2"],
  G: ["rose", "#f2766b"], H: ["star", "#57e66a"], I: ["cluster", "#f59a52"],
  J: ["daisy", "#f5792a"], K: ["tulip", "#c59cf2"], L: ["lavender", "#a995d6"],
  M: ["cluster", "#a9aef5"], N: ["rose", "#ffd93b"], O: ["cluster", "#d8f04a"],
  P: ["daisy", "#f59ab0"], Q: ["bell", "#f7dc4a"], R: ["daisy", "#b78cf0"],
  S: ["tulip", "#e6e83f"], T: ["star", "#b9bdf7"], U: ["daisy", "#f5d33b"],
  V: ["star", "#f7a6c4"], W: ["bell", "#93a2f0"], X: ["tulip", "#7a6cf0"],
  Y: ["rose", "#f5b83d"], Z: ["bell", "#f5922a"],
};

export const RIBBONS = {
  lavender: "#b7a6e0",
  pink: "#f58fb8",
  red: "#e0414b",
  gold: "#e8b93c",
  blue: "#5aa9f0",
  white: "#f4f1ea",
} as const;

export type Ribbon = keyof typeof RIBBONS;

export const RIBBON_STYLES = {
  classic: "Classic bow",
  double: "Double bow",
  long: "Long tails",
  band: "Bands",
  twine: "Twine",
} as const;

export type RibbonStyle = keyof typeof RIBBON_STYLES;

const LOOPS = [
  "M0 0 C-14 -20 -36 -16 -32 -2 C-36 14 -12 14 0 0Z",
  "M0 0 C14 -20 36 -16 32 -2 C36 14 12 14 0 0Z",
];
const SHORT_TAILS = ["M-3 2 L-20 34 L-12 31 L-8 39 L2 4Z", "M3 2 L20 34 L12 31 L8 39 L-2 4Z"];

/** The ribbon shape, drawn around (0, 0) where the stems pinch together. */
function Bow({ color, style }: { color: string; style: RibbonStyle }) {
  const paths = (list: string[]) => list.map((d) => <path key={d} d={d} />);
  const knot = <rect x={-7} y={-7} width={14} height={14} rx={5} />;
  const edge = "rgba(45,35,65,0.55)";

  if (style === "twine") {
    // String is all line and no fill: a dark line with the colour on top.
    const string = [...LOOPS, "M0 0 Q-6 18 -18 32", "M0 0 Q8 16 14 36", "M-11 4 L11 4", "M-11 8 L11 8"];
    return (
      <g fill="none" strokeLinecap="round">
        <g stroke={edge} strokeWidth={4}>{paths(string)}</g>
        <g stroke={color} strokeWidth={2.2}>{paths(string)}</g>
        <circle r={3.5} fill={color} stroke={edge} />
      </g>
    );
  }

  return (
    <g fill={color} stroke={edge} strokeWidth={1} strokeLinejoin="round">
      {style === "classic" && (
        <>
          {paths([...SHORT_TAILS, ...LOOPS])}
          {knot}
        </>
      )}
      {style === "double" && (
        <>
          {paths(SHORT_TAILS)}
          <g transform="rotate(-28)">{paths(LOOPS)}</g>
          <g transform="rotate(28)">{paths(LOOPS)}</g>
          {knot}
        </>
      )}
      {style === "long" && (
        <>
          {paths([
            "M-4 2 C-26 16 -4 32 -28 52 L-18 49 L-17 58 C4 36 -16 20 3 5Z",
            "M4 2 C26 16 4 32 28 52 L18 49 L17 58 C-4 36 16 20 -3 5Z",
          ])}
          <g transform="scale(0.8)">{paths(LOOPS)}</g>
          {knot}
        </>
      )}
      {style === "band" && (
        <>
          {[-4, 4, 12].map((y) => (
            <rect key={y} x={-14} y={y} width={28} height={8} rx={4} />
          ))}
          <g transform="translate(0 -5)">
            {paths([...LOOPS, "M2 3 C14 14 16 30 26 44 L34 38 C24 26 22 12 8 0Z"])}
            {knot}
          </g>
        </>
      )}
    </g>
  );
}

export const WRAPPINGS = {
  kraft: { label: "Kraft", fill: "#c9a273" },
  blush: { label: "Blush", fill: "#f7c6d5" },
  lilac: { label: "Lilac", fill: "#b7a6e0" },
  white: { label: "White", fill: "#fbf8f2" },
  dots: { label: "Dots", fill: "#f9d9a8" },
  stripes: { label: "Stripes", fill: "#bfe0d2" },
} as const;

export type Wrapping = keyof typeof WRAPPINGS;

const BACK_SHEET =
  "M132 262 C104 214 62 160 40 62 Q70 70 84 36 Q150 22 222 34 Q232 66 260 60 C240 160 196 214 168 262Z";
const FOOT = "M132 258 L168 258 Q174 310 190 346 Q150 360 110 346 Q126 310 132 258Z";
const FRONT_SHEETS = [
  "M40 116 Q72 196 176 238 L166 266 L133 266 C100 224 56 180 40 116Z",
  "M260 112 Q236 204 118 248 L134 266 L167 266 C200 224 250 180 260 112Z",
];
/** White tissue peeking out between the flowers and the paper. */
const TISSUE =
  "M56 142 Q70 162 88 154 Q92 178 116 174 Q126 198 150 186 Q174 200 186 176 Q212 180 214 156 Q234 164 246 140 Q232 206 166 260 L134 260 Q72 206 56 142Z";

/** A sheet of paper in the chosen colour, with its print if it has one. */
function Paper({ wrapping, d }: { wrapping: Wrapping; d: string }) {
  const printed = wrapping === "dots" || wrapping === "stripes";
  return (
    <>
      <path d={d} fill={WRAPPINGS[wrapping].fill} stroke={OUTLINE} strokeWidth={1} strokeLinejoin="round" />
      {printed && <path d={d} fill={`url(#paper-${wrapping})`} />}
    </>
  );
}

/** Sprays of leaves that fill the gaps between the flower heads. */
function Greenery() {
  return (
    <g stroke="#4f7a35" strokeWidth={1.5}>
      {[-42, -28, -14, 0, 14, 28, 42].map((angle, i) => (
        <g key={angle} transform={`translate(150 205) rotate(${angle})`}>
          <path d={`M0 0 L0 ${i % 2 ? -128 : -146}`} fill="none" />
          {[-50, -72, -94, -116].map((y) => (
            <g key={y} fill={i % 2 ? "#8fb35a" : "#6a9446"} strokeWidth={0.5}>
              <ellipse cx={-6} cy={y} rx={4} ry={11} transform={`rotate(-38 -6 ${y})`} />
              <ellipse cx={6} cy={y - 9} rx={4} ry={11} transform={`rotate(38 6 ${y - 9})`} />
            </g>
          ))}
        </g>
      ))}
      {/* Little red berry clusters tucked between the leaves. */}
      {[[86, 112], [214, 108], [150, 58], [78, 150], [222, 150]].map(([x, y]) => (
        <g key={`${x},${y}`} transform={`translate(${x} ${y})`} fill="#c8384f" stroke={OUTLINE} strokeWidth={0.5}>
          {[[-6, 2], [2, -6], [6, 4], [-1, 8], [0, 0]].map(([dx, dy]) => (
            <circle key={`${dx},${dy}`} cx={dx} cy={dy} r={4} />
          ))}
        </g>
      ))}
    </g>
  );
}

function PaperPrint({ wrapping }: { wrapping: Wrapping }) {
  if (wrapping !== "dots" && wrapping !== "stripes") return null;
  return (
    <defs>
      <pattern
        id={`paper-${wrapping}`}
        width={14}
        height={14}
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(35)"
      >
        {wrapping === "dots" ? (
          <circle cx={7} cy={7} r={2.6} fill="#e87f6c" />
        ) : (
          <rect width={6} height={14} fill="#fff" opacity={0.7} />
        )}
      </pattern>
    </defs>
  );
}

/** A small wrapped cone, used on the picker buttons. */
export function WrappingIcon({ wrapping }: { wrapping: Wrapping }) {
  return (
    <svg viewBox="30 20 240 345" aria-hidden="true">
      <PaperPrint wrapping={wrapping} />
      {[BACK_SHEET, FOOT, ...FRONT_SHEETS].map((d) => (
        <Paper key={d} wrapping={wrapping} d={d} />
      ))}
    </svg>
  );
}

/** A ribbon on its own, used on the picker buttons. */
export function RibbonIcon({ color, style }: { color: Ribbon; style: RibbonStyle }) {
  return (
    <svg viewBox="-40 -28 80 90" aria-hidden="true">
      <Bow color={RIBBONS[color]} style={style} />
    </svg>
  );
}

function Head({ letter }: { letter: string }) {
  const [shape, color] = FLOWERS[letter];
  const around = (n: number) => Array.from({ length: n }, (_, i) => (360 / n) * i);

  switch (shape) {
    // A tall spike of small buds, narrowing to the tip, between thin leaves.
    case "lavender":
      return (
        <g>
          <g fill="#8fa874">
            <path d="M0 16 Q-13 8 -12 -6 Q-5 3 0 16Z" />
            <path d="M0 16 Q13 8 12 -6 Q5 3 0 16Z" />
          </g>
          <path d="M0 16 L0 -16" stroke="#8fa874" strokeWidth={1.5} />
          <g fill={color} stroke="#5d4a85" strokeWidth={0.5}>
            {[[-3.5, 9], [3.5, 7], [-3.5, 3], [3.5, 1], [-3, -3], [3, -5], [-2.5, -9], [2.5, -11], [0, -15], [0, -19]].map(
              ([x, y]) => (
                <ellipse key={y} cx={x} cy={y} rx={3} ry={3.6} transform={`rotate(${x * 8} ${x} ${y})`} />
              ),
            )}
          </g>
        </g>
      );
    case "daisy":
      return (
        <g fill={color}>
          {around(14).map((angle) => (
            <ellipse key={angle} cy={-8.5} rx={2.6} ry={7.5} transform={`rotate(${angle})`} />
          ))}
          {around(10).map((angle) => (
            <ellipse key={`in${angle}`} cy={-5} rx={1.8} ry={4.5} transform={`rotate(${angle + 18})`} />
          ))}
          <circle r={4.6} fill="#4a2b2a" />
          <circle r={2.2} fill="#7a3f2c" stroke="none" />
        </g>
      );
    case "star":
      return (
        <g fill={color}>
          {around(5).map((angle) => (
            <ellipse key={angle} cy={-8} rx={4.6} ry={8} transform={`rotate(${angle})`} />
          ))}
          <circle r={4} fill="#fff3a6" />
        </g>
      );
    case "rose":
      return (
        <g fill={color}>
          {around(6).map((angle) => (
            <circle key={angle} cy={-7} r={6.8} transform={`rotate(${angle})`} />
          ))}
          <circle r={8.5} />
          <path
            d="M-6 1 C-6 -7 6 -8 6 0 C6 6 -3 7 -3 1 C-3 -3 3 -3 2 1"
            fill="none"
            stroke="rgba(90,20,50,0.55)"
            strokeWidth={1.2}
          />
        </g>
      );
    case "tulip":
      return <path fill={color} d="M-9 -11 L-4 -4 L0 -13 L4 -4 L9 -11 Q12 9 0 10 Q-12 9 -9 -11Z" />;
    case "bell":
      return <path fill={color} d="M0 -10 Q9 -10 9 4 L12 9 L5 6 L0 10 L-5 6 L-12 9 L-9 4 Q-9 -10 0 -10Z" />;
    case "cluster":
      return (
        <g fill={color}>
          {[[0, -9], [-8, -3], [8, -4], [-3, 3], [6, 6], [-10, 8], [1, 11]].map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={4} />
          ))}
        </g>
      );
  }
}

/** A single stem, used on the letter keys. */
export function Stem({ letter }: { letter: string }) {
  return (
    <svg viewBox="-20 -24 40 66" aria-hidden="true">
      <path d="M0 0 Q4 20 0 42" stroke="#4f9e3a" strokeWidth={2} fill="none" />
      <g stroke={OUTLINE} strokeWidth={0.6}>
        <Head letter={letter} />
      </g>
    </svg>
  );
}

export default function Bouquet({
  letters,
  ribbon,
  ribbonStyle,
  wrapping,
}: {
  letters: string;
  ribbon?: Ribbon | null;
  ribbonStyle?: RibbonStyle | null;
  wrapping?: Wrapping | null;
}) {
  // Sunflower-seed spiral: fills a rounded dome evenly, and the same letters
  // always produce the same bouquet on both phones. Fewer flowers are drawn
  // bigger, so a short word still looks like a full bouquet.
  const count = letters.length;
  const spread = Math.min(70, 30 * Math.sqrt(count - 1));
  const size = Math.max(1.55, 3 - 0.3 * Math.sqrt(count));
  const flowers = Array.from(letters, (letter, i) => {
    const angle = i * 2.39996;
    const radius = spread * Math.sqrt((i + 0.5) / count);
    return { letter, key: i, x: 150 + radius * Math.cos(angle), y: 128 + radius * 0.82 * Math.sin(angle) };
  });

  return (
    <svg viewBox="0 0 300 370" width="100%" height="100%" role="img" aria-label="Flower bouquet">
      {wrapping && (
        <>
          <PaperPrint wrapping={wrapping} />
          <Paper wrapping={wrapping} d={BACK_SHEET} />
        </>
      )}
      {count > 0 && <Greenery />}
      {/* Stems gather at the waist and fan out again underneath. */}
      {flowers.map(({ key, x, y }) => (
        <path
          key={key}
          d={`M${150 - (x - 150) * 0.2} 342 L150 262 Q150 215 ${x} ${y}`}
          stroke="#4f9e3a"
          strokeWidth={3}
          fill="none"
        />
      ))}
      {wrapping && <path d={TISSUE} fill="#fbfaf7" stroke={OUTLINE} strokeWidth={0.8} />}
      {flowers.map(({ key, letter, x, y }) => (
        <g
          key={key}
          transform={`translate(${x} ${y}) rotate(${(x - 150) / 4}) scale(${size})`}
          stroke={OUTLINE}
          strokeWidth={0.45}
        >
          <Head letter={letter} />
        </g>
      ))}
      {wrapping && [FOOT, ...FRONT_SHEETS].map((d) => <Paper key={d} wrapping={wrapping} d={d} />)}
      {ribbon && (
        <>
          {/* A strip around the waist, so the bow looks tied on. */}
          <path
            d="M129 254 Q150 262 171 254 L170 268 Q150 276 130 268Z"
            fill={RIBBONS[ribbon]}
            stroke={OUTLINE}
            strokeWidth={1}
          />
          <g transform="translate(150 262) scale(1.75)">
            <Bow color={RIBBONS[ribbon]} style={ribbonStyle ?? "classic"} />
          </g>
        </>
      )}
    </svg>
  );
}
