export function BirdWithPencil() {
  return (
    <svg viewBox="0 0 110 86" fill="none" className="inline-block w-16 h-12 sm:w-20 sm:h-16 align-middle -mt-3 ml-2">
      {/* Legs */}
      <path d="M48 56L40 72M58 56L66 72" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M36 72H43M63 72H70" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      {/* Bird body */}
      <path d="M30 42C30 24 44 16 56 16C68 16 74 26 72 40C70 52 58 60 44 58C35 56 30 50 30 42Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
      {/* Beak & Eye */}
      <path d="M68 24L78 27L69 31Z" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="62" cy="25" r="2.2" fill="#141510" />
      {/* Giant Pencil */}
      <g transform="rotate(-24 56 44)">
        <rect x="20" y="38" width="58" height="14" rx="2" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
        <path d="M78 38L92 45L78 52Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
        <path d="M87 42.5L92 45L87 47.5Z" fill="#141510" />
        <line x1="28" y1="38" x2="28" y2="52" stroke="#141510" strokeWidth="2.8" />
      </g>
    </svg>
  );
}

export function CatWithPlant() {
  return (
    <svg viewBox="0 0 88 96" fill="none" className="inline-block w-12 h-14 sm:w-14 sm:h-16 align-baseline mx-1 -mb-2">
      {/* Plant pot on head */}
      <path d="M44 22V10M44 14C39 10 34 11 33 15C36 16 40 16 44 14ZM44 14C49 9 54 10 55 14C52 15 48 15 44 14Z" stroke="#141510" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M35 22H53L50 33H38L35 22Z" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      {/* Cat ears & body */}
      <path d="M28 46L26 35L37 42C41 40 47 40 51 42L62 35L60 46C63 52 64 60 62 72V86H26V72C24 60 25 52 28 46Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      {/* Tail */}
      <path d="M62 78C72 78 76 68 72 60" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      {/* Paw holding pot */}
      <path d="M26 58C20 52 21 40 28 36" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      {/* Face */}
      <circle cx="38" cy="51" r="2.2" fill="#141510" />
      <circle cx="50" cy="51" r="2.2" fill="#141510" />
      <path d="M42 56L44 58L46 56" stroke="#141510" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function PenguinOnLaptop() {
  return (
    <svg viewBox="0 0 180 120" fill="none" className="w-40 h-28 sm:w-48 sm:h-32">
      {/* Desk line */}
      <line x1="12" y1="104" x2="168" y2="104" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      {/* Penguin */}
      <path d="M32 104C32 54 46 28 68 28C88 28 98 52 98 104H32Z" fill="#141510" />
      <path d="M62 46C62 36 72 34 80 38C88 44 90 62 88 86H58C56 70 58 54 62 46Z" fill="#FFFFFF" />
      <circle cx="76" cy="48" r="2.8" fill="#141510" />
      <path d="M88 49L100 52L88 56Z" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      {/* Flipper reaching to laptop */}
      <path d="M56 76C68 82 82 88 96 92" stroke="#141510" strokeWidth="8" strokeLinecap="round" />
      {/* Laptop */}
      <path d="M104 102L114 64H158L148 102H104Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" strokeLinejoin="round" />
      <line x1="94" y1="102" x2="148" y2="102" stroke="#141510" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="132" cy="84" r="4" stroke="#141510" strokeWidth="2.5" />
    </svg>
  );
}

export function StackedCrocs() {
  return (
    <svg viewBox="0 0 140 170" fill="none" className="w-32 h-40 mx-auto">
      {[12, 62, 112].map((y, idx) => (
        <g key={idx} transform={`translate(10, ${y})`}>
          <path d="M18 46C20 34 32 28 46 28C58 28 66 34 68 46H18Z" fill="#141510" />
          <path d="M22 20C22 10 32 4 44 4C54 4 60 8 62 14L96 15C102 16 104 20 103 25C102 29 96 32 88 32H62C58 38 50 40 40 40C28 40 22 32 22 20Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="42" cy="14" r="4.5" fill="#FFFFFF" stroke="#141510" strokeWidth="2.4" />
          <circle cx="43" cy="14" r="2" fill="#141510" />
          <circle cx="53" cy="14" r="4.5" fill="#FFFFFF" stroke="#141510" strokeWidth="2.4" />
          <circle cx="54" cy="14" r="2" fill="#141510" />
          <circle cx="96" cy="20" r="1.8" fill="#141510" />
        </g>
      ))}
    </svg>
  );
}

export function DuckOnScooter() {
  return (
    <svg viewBox="0 0 120 110" fill="none" className="w-28 h-24 shrink-0">
      {/* Scooter */}
      <circle cx="30" cy="92" r="9" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
      <circle cx="30" cy="92" r="3" fill="#141510" />
      <circle cx="96" cy="92" r="9" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
      <circle cx="96" cy="92" r="3" fill="#141510" />
      <path d="M38 92H88M34 92L26 44H36" stroke="#141510" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Duck */}
      <path d="M46 66C46 50 56 42 66 42C76 42 84 50 84 64C84 76 74 82 62 82C50 82 46 74 46 66Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
      <circle cx="62" cy="30" r="13" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
      <path d="M50 28L38 30L50 34Z" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="57" cy="27" r="2" fill="#141510" />
      <path d="M68 80L72 90M58 80L56 90" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function WalkingMonitor() {
  return (
    <svg viewBox="0 0 96 86" fill="none" className="w-20 h-18">
      <path d="M34 56L26 76M54 56L62 76" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="16" y="16" width="54" height="42" rx="6" fill="#FFFFFF" stroke="#141510" strokeWidth="3" />
      <path d="M70 22L78 26V52L70 56" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      <rect x="24" y="23" width="38" height="24" rx="3" fill="#FFFFFF" stroke="#141510" strokeWidth="2.5" />
      <circle cx="36" cy="34" r="2" fill="#141510" />
      <circle cx="50" cy="34" r="2" fill="#141510" />
      <line x1="40" y1="40" x2="46" y2="40" stroke="#141510" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function BirdWithKey() {
  return (
    <svg viewBox="0 0 130 100" fill="none" className="w-32 h-24 mx-auto">
      <path d="M52 68L44 86M68 68L76 86" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M30 48C30 30 44 20 58 20C72 20 80 30 78 46C76 60 62 68 46 66C36 64 30 56 30 48Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
      <path d="M74 30L84 33L75 37Z" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="66" cy="30" r="2.4" fill="#141510" />
      {/* Key */}
      <circle cx="36" cy="54" r="12" fill="#141510" />
      <circle cx="36" cy="54" r="4.5" fill="#FFFFFF" />
      <path d="M48 52H106V60H96V67H88V60H80V67H72V60H48Z" fill="#141510" />
    </svg>
  );
}

export function RunningFloppy() {
  return (
    <svg viewBox="0 0 96 86" fill="none" className="w-20 h-18">
      <path d="M34 58L24 76M56 58L68 74M24 38L14 32M68 38L78 32" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24 16H64L70 22V60H24V16Z" fill="#141510" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      <rect x="34" y="16" width="24" height="14" fill="#FFFFFF" />
      <rect x="32" y="34" width="30" height="22" rx="2" fill="#FFFFFF" />
      <circle cx="42" cy="43" r="2.2" fill="#141510" />
      <circle cx="52" cy="43" r="2.2" fill="#141510" />
      <path d="M44 49C46 51 49 51 50 49" stroke="#141510" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function CatInMug() {
  return (
    <svg viewBox="0 0 96 86" fill="none" className="w-20 h-18">
      {/* Cat head peeking */}
      <path d="M30 34L28 18L40 26C44 25 50 25 54 26L66 18L64 34V42H30V34Z" fill="#141510" />
      <circle cx="41" cy="34" r="2" fill="#FFFFFF" />
      <circle cx="53" cy="34" r="2" fill="#FFFFFF" />
      {/* Mug */}
      <path d="M24 40H68V62C68 72 60 78 46 78C32 78 24 72 24 62V40Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3.2" />
      <path d="M68 46H76C80 46 82 50 82 55C82 60 80 64 76 64H68" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="40" cy="56" r="2" fill="#141510" />
      <circle cx="54" cy="56" r="2" fill="#141510" />
      <path d="M45 62L47 64L49 62" stroke="#141510" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function BirdWithTieBriefcase({ className = "w-28 h-24" }) {
  return (
    <svg viewBox="0 0 130 110" fill="none" className={className}>
      {/* Legs */}
      <path d="M54 80L46 96M68 80L76 96" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      <path d="M42 96H48M74 96H81" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      {/* Bird body */}
      <path d="M26 70C38 66 46 52 50 32C52 22 60 18 67 22C73 25 74 34 72 44C78 48 86 54 90 64C78 68 72 78 56 80C42 82 32 76 26 70Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      {/* Beak & Eye */}
      <path d="M72 28L84 31L73 35Z" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="66" cy="27" r="2.2" fill="#141510" />
      {/* Tie */}
      <path d="M51 46L61 52L72 46" stroke="#141510" strokeWidth="2.4" />
      <path d="M61 52L57 70L61 75L65 70L61 52Z" fill="#141510" />
      <circle cx="61" cy="52" r="3" fill="#141510" />
      {/* Briefcase */}
      <path d="M84 66V61C84 58 92 58 92 61V66" stroke="#141510" strokeWidth="2.6" />
      <rect x="76" y="65" width="24" height="17" rx="2.5" transform="rotate(-8 76 65)" fill="#141510" />
      <line x1="77" y1="73" x2="100" y2="70" stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  );
}

export function BananaOnLaptop({ className = "w-28 h-24" }) {
  return (
    <svg viewBox="0 0 130 110" fill="none" className={className}>
      {/* Desk line */}
      <line x1="12" y1="92" x2="112" y2="92" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      {/* Chair */}
      <path d="M18 92V66C18 62 24 60 28 62V92H18Z" fill="#141510" />
      {/* Banana body */}
      <path d="M28 92C28 58 40 30 56 16L62 18C56 36 56 60 58 92H28Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      <path d="M55 15L62 12L64 19L57 20Z" fill="#141510" />
      {/* Spots */}
      <ellipse cx="46" cy="36" rx="4" ry="6" transform="rotate(20 46 36)" fill="#141510" />
      <ellipse cx="34" cy="56" rx="3.5" ry="5" fill="#141510" />
      {/* Eyes & mouth */}
      <circle cx="44" cy="50" r="4.5" fill="#FFFFFF" stroke="#141510" strokeWidth="2.5" />
      <circle cx="44" cy="50" r="1.6" fill="#141510" />
      <circle cx="53" cy="50" r="4.5" fill="#FFFFFF" stroke="#141510" strokeWidth="2.5" />
      <circle cx="53" cy="50" r="1.6" fill="#141510" />
      <line x1="46" y1="58" x2="51" y2="58" stroke="#141510" strokeWidth="2.2" strokeLinecap="round" />
      {/* Arms typing */}
      <path d="M36 74C42 82 52 84 62 84" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
      {/* Laptop */}
      <path d="M58 90L68 62H106L96 90H58Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      <line x1="44" y1="90" x2="96" y2="90" stroke="#141510" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CrocOnUnicycle({ className = "w-28 h-26" }) {
  return (
    <svg viewBox="0 0 130 120" fill="none" className={className}>
      {/* Unicycle wheel */}
      <circle cx="54" cy="96" r="16" fill="#FFFFFF" stroke="#141510" strokeWidth="4" />
      <circle cx="54" cy="96" r="3.5" fill="#141510" />
      <path d="M54 80V112M38 96H70M43 85L65 107M65 85L43 107" stroke="#141510" strokeWidth="2" />
      <path d="M54 80V68M46 68H62" stroke="#141510" strokeWidth="3.2" strokeLinecap="round" />
      {/* Tail & Legs */}
      <path d="M38 66L14 60L24 72L42 74" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M44 68L40 84H48M64 68L68 84H60" stroke="#141510" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* Black Shirt */}
      <path d="M34 44C40 38 64 38 72 44L84 56L78 62L68 54V70H42V54L30 58L26 50L34 44Z" fill="#141510" />
      {/* Croc Head */}
      <path d="M40 30C40 18 50 12 62 12C70 12 75 16 77 20L96 20C102 20 104 24 103 29C102 34 96 36 88 36H64C54 38 40 36 40 30Z" fill="#FFFFFF" stroke="#141510" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="58" cy="22" r="4.2" fill="#FFFFFF" stroke="#141510" strokeWidth="2.4" />
      <circle cx="58" cy="22" r="1.8" fill="#141510" />
      <circle cx="67" cy="22" r="4.2" fill="#FFFFFF" stroke="#141510" strokeWidth="2.4" />
      <circle cx="67" cy="22" r="1.8" fill="#141510" />
      <circle cx="96" cy="24" r="1.8" fill="#141510" />
      {/* Briefcase */}
      <rect x="74" y="62" width="22" height="16" rx="2.5" transform="rotate(-10 74 62)" fill="#FFFFFF" stroke="#141510" strokeWidth="2.8" />
    </svg>
  );
}
