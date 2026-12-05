import { useState } from "react";

export const CHARACTERS = [
  {
    id: "fox",
    name: "Atlas",
    role: "Lead Agent",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M18 106C22 78 38 68 60 68C82 68 98 78 102 106V120H18V106Z" fill="#141510" />
        <path d="M44 74L60 86L76 74" fill="#FFFFFF" />
        <path d="M34 40L25 14L48 27C54 25 62 25 68 27L88 14L81 39C88 45 92 53 90 61C86 73 72 79 56 79C38 79 26 69 28 55C29 49 31 44 34 40Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M31 21L41 27L35 35Z" fill="#141510" />
        <path d="M84 20L75 27L81 34Z" fill="#141510" />
        <circle cx="48" cy="51" r="3" fill="#141510" />
        <circle cx="68" cy="50" r="3" fill="#141510" />
        <ellipse cx="62" cy="60" rx="4" ry="2.8" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "pig",
    name: "Porky",
    role: "Data Sync",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 80 38 70 60 70C82 70 98 80 100 106V120H20V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M25 86H95M23 96H97M21 106H99" stroke="#141510" strokeWidth="3.2" />
        <path d="M34 38L26 18L46 28C51 26 57 25 63 26L84 17L79 37C86 43 90 52 88 61C84 73 70 79 55 79C38 79 27 69 28 55C29 48 31 43 34 38Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="50" cy="48" r="2.8" fill="#141510" />
        <circle cx="69" cy="47" r="2.8" fill="#141510" />
        <ellipse cx="64" cy="59" rx="10" ry="7.5" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <circle cx="60.5" cy="59" r="2" fill="#141510" />
        <circle cx="67.5" cy="59" r="2" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "cow",
    name: "Moo",
    role: "Metrics",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 80 38 70 60 70C82 70 98 80 100 106V120H20V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M25 88H95M23 99H97" stroke="#141510" strokeWidth="3" />
        <ellipse cx="28" cy="42" rx="10" ry="6" transform="rotate(-25 28 42)" fill="#141510" />
        <ellipse cx="88" cy="42" rx="10" ry="6" transform="rotate(25 88 42)" fill="#141510" />
        <path d="M40 26L36 15M76 26L80 15" stroke="#141510" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="58" cy="52" rx="26" ry="26" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M40 32C46 32 52 38 48 45C44 52 34 48 34 40Z" fill="#141510" />
        <circle cx="51" cy="47" r="2.8" fill="#141510" />
        <circle cx="69" cy="47" r="2.8" fill="#141510" />
        <ellipse cx="62" cy="64" rx="15" ry="10" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <circle cx="56" cy="63" r="2" fill="#141510" />
        <circle cx="68" cy="63" r="2" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "tvrobot",
    name: "Unit-01",
    role: "RAG Scorer",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <line x1="60" y1="12" x2="60" y2="25" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="10" r="4" fill="#141510" />
        <path d="M22 106C24 80 38 70 60 70C82 70 96 80 98 106V120H22V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M26 88H94M24 98H96" stroke="#141510" strokeWidth="3" />
        <rect x="27" y="25" width="66" height="47" rx="15" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <circle cx="25" cy="49" r="6" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <circle cx="95" cy="49" r="6" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <rect x="38" y="36" width="46" height="24" rx="8" fill="#141510" />
        <circle cx="52" cy="47" r="3.2" fill="#FFFFFF" />
        <circle cx="71" cy="47" r="3.2" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: "horse",
    name: "Gallop",
    role: "Fast Apply",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 80 38 70 58 70C78 70 92 80 96 106V120H20V106Z" fill="#141510" />
        <path d="M30 74C24 54 28 32 42 22L38 34L30 44L36 52L28 62Z" fill="#141510" />
        <path d="M42 24L48 12L54 23C60 22 66 24 70 30L88 46C92 50 92 58 86 62C80 66 72 64 66 60L54 68C44 72 34 62 36 48C37 38 39 30 42 24Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="62" cy="40" r="3" fill="#141510" />
        <circle cx="83" cy="51" r="2" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "dog",
    name: "Biscuit",
    role: "Alert Bot",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 80 38 70 60 70C82 70 98 80 100 106V120H20V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M25 86H95M23 96H97" stroke="#141510" strokeWidth="3" />
        <path d="M32 48C32 30 46 20 62 20C76 20 86 30 88 44L96 47C100 49 100 56 94 59C88 62 80 62 76 60C70 68 60 72 50 70C38 68 32 59 32 48Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <ellipse cx="40" cy="48" rx="10" ry="18" transform="rotate(10 40 48)" fill="#141510" />
        <circle cx="62" cy="40" r="3" fill="#141510" />
        <circle cx="77" cy="40" r="3" fill="#141510" />
        <ellipse cx="95" cy="50" rx="4" ry="3" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "croc",
    name: "Snap",
    role: "Live Scraper",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 80 38 70 58 70C78 70 92 80 96 106V120H20V106Z" fill="#141510" />
        <path d="M30 46C30 34 42 26 56 26C66 26 73 32 75 40L104 42C108 43 110 47 109 52C108 57 103 60 96 60H76C73 70 64 76 52 76C38 76 30 64 30 46Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="52" cy="40" r="5.5" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" />
        <circle cx="53" cy="40" r="2.2" fill="#141510" />
        <circle cx="65" cy="40" r="5" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" />
        <circle cx="66" cy="40" r="2.2" fill="#141510" />
        <circle cx="101" cy="47" r="2" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "elephant",
    name: "Jumbo",
    role: "Memory",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M22 106C24 80 40 70 60 70C80 70 94 80 96 106V120H22V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <ellipse cx="32" cy="50" rx="14" ry="20" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M38 48C38 32 50 22 66 22C82 22 92 34 92 50C92 60 88 68 80 72C76 74 74 78 76 84C78 90 85 90 88 86C91 82 96 86 92 92C86 98 72 96 68 84C66 76 62 74 56 74C44 74 38 64 38 48Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="58" cy="46" r="3" fill="#141510" />
        <circle cx="77" cy="45" r="3" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "owl",
    name: "Scout",
    role: "Job Finder",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 104C22 72 40 60 60 60C80 60 98 72 100 104V120H20V104Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M44 84C46 88 50 88 52 84M66 84C68 88 72 88 74 84M55 95C57 99 61 99 63 95" stroke="#141510" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="60" cy="48" rx="28" ry="25" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M32 30L44 24L40 36Z" fill="#141510" />
        <path d="M88 30L76 24L80 36Z" fill="#141510" />
        <circle cx="49" cy="47" r="9.5" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <circle cx="71" cy="47" r="9.5" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <circle cx="49" cy="47" r="3.2" fill="#141510" />
        <circle cx="71" cy="47" r="3.2" fill="#141510" />
        <path d="M56 55L60 62L64 55Z" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "rabbit",
    name: "Pip",
    role: "India Hub",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <ellipse cx="46" cy="24" rx="7.5" ry="20" transform="rotate(-6 46 24)" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <ellipse cx="74" cy="24" rx="7.5" ry="20" transform="rotate(6 74 24)" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M22 106C24 80 40 68 60 68C80 68 96 80 98 106V120H22V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M30 88H90M28 98H92" stroke="#141510" strokeWidth="3" />
        <ellipse cx="60" cy="58" rx="25" ry="21" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <circle cx="50" cy="55" r="3" fill="#141510" />
        <circle cx="70" cy="55" r="3" fill="#141510" />
        <path d="M56 62L60 66L64 62" stroke="#141510" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "penguin",
    name: "Pingo",
    role: "Remote Feed",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 54 38 28 60 28C82 28 98 54 100 106V120H20V106Z" fill="#141510" />
        <ellipse cx="60" cy="64" rx="22" ry="24" fill="#FFFFFF" />
        <circle cx="51" cy="55" r="3" fill="#141510" />
        <circle cx="69" cy="55" r="3" fill="#141510" />
        <path d="M54 63L60 69L66 63Z" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "raccoon",
    name: "Bandit",
    role: "Skill Matcher",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M20 106C22 80 38 68 60 68C82 68 98 80 100 106V120H20V106Z" fill="#141510" />
        <path d="M34 40L26 20L46 32C50 30 55 29 60 29C65 29 70 30 74 32L94 20L86 40C91 46 94 54 92 62C89 76 76 84 60 84C44 84 31 76 28 62C26 54 29 46 34 40Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <ellipse cx="46" cy="55" rx="11" ry="8" fill="#141510" />
        <ellipse cx="74" cy="55" rx="11" ry="8" fill="#141510" />
        <circle cx="46" cy="55" r="2.6" fill="#FFFFFF" />
        <circle cx="74" cy="55" r="2.6" fill="#FFFFFF" />
        <ellipse cx="60" cy="66" rx="5" ry="3.5" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "deer",
    name: "Bambi",
    role: "Tracker",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M40 34L32 14M36 24L26 22M80 34L88 14M84 24L94 22" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 106C26 80 40 68 60 68C80 68 94 80 96 106V120H24V106Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <ellipse cx="60" cy="55" rx="23" ry="22" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <circle cx="50" cy="52" r="3" fill="#141510" />
        <circle cx="70" cy="52" r="3" fill="#141510" />
        <ellipse cx="60" cy="62" rx="4.5" ry="3" fill="#141510" />
      </svg>
    ),
  },
  {
    id: "duck",
    name: "Quack",
    role: "Auto-Apply",
    svg: (
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <path d="M22 106C24 80 40 70 58 70C76 70 92 80 94 106V120H22V106Z" fill="#141510" />
        <path d="M34 50C34 33 46 22 60 22C74 22 84 33 84 48C84 64 74 74 58 74C44 74 34 64 34 50Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
        <path d="M74 48L102 45C106 45 108 49 106 53C104 57 96 58 74 57Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="54" cy="44" r="3" fill="#141510" />
        <circle cx="70" cy="43" r="3" fill="#141510" />
      </svg>
    ),
  },
];

export function CharacterAvatar({ id, className = "w-8 h-8" }) {
  const char = CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  return <div className={className}>{char.svg}</div>;
}

export default function CrowdPortraits() {
  const [activeKey, setActiveKey] = useState(null);
  const [hoveredKey, setHoveredKey] = useState(null);

  // Balanced 9 rows x 16 cols with clean breathing room
  const rows = 9;
  const cols = 16;
  const items = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const char = CHARACTERS[(r * 7 + c * 5) % CHARACTERS.length];
      const key = `${r}-${c}`;
      const flip = (r + c) % 2 === 0;
      const offsetX = r % 2 === 1 ? 3.2 : 0;
      items.push({
        key,
        char,
        flip,
        left: `${c * 6.5 - 1 + offsetX}%`,
        top: `${r * 11.2 - 3}%`,
        baseZ: r,
      });
    }
  }

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#F1F2EE]">
      {items.map((item) => {
        const isPopped = activeKey === item.key;
        const isHovered = hoveredKey === item.key;
        const scaleVal = isPopped ? 1.26 : isHovered ? 1.15 : 1;
        return (
          <button
            key={item.key}
            type="button"
            onMouseEnter={() => setHoveredKey(item.key)}
            onMouseLeave={() => setHoveredKey(null)}
            onClick={() => setActiveKey(isPopped ? null : item.key)}
            aria-label={`${item.char.name} (${item.char.role})`}
            style={{
              left: item.left,
              top: item.top,
              zIndex: isPopped ? 30 : isHovered ? 25 : item.baseZ,
              opacity: isPopped || isHovered ? 1 : 0.8,
              transform: `translate(-50%, 0) scale(${scaleVal}) ${
                item.flip ? "scaleX(-1)" : ""
              }`,
              transformOrigin: "50% 72%",
              transition:
                "transform 150ms cubic-bezier(0.2, 0.9, 0.3, 1.2), opacity 180ms ease",
            }}
            className="absolute w-[92px] sm:w-[104px] h-[92px] sm:h-[104px] cursor-pointer focus:outline-none"
          >
            <div
              className={`w-full h-full ${
                isPopped || isHovered
                  ? "drop-shadow-[0_6px_12px_rgba(20,21,16,0.18)]"
                  : ""
              }`}
            >
              {item.char.svg}
            </div>
            {isPopped && (
              <div
                style={{ transform: item.flip ? "scaleX(-1)" : "none" }}
                className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#141510] text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full shadow-md"
              >
                {item.char.name} · {item.char.role}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
