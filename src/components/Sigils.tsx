import type { CouncilorId } from "../types/game";

interface SigilProps {
  className?: string;
}

export function IronCrownSigil({ className = "w-7 h-7" }: SigilProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M10 46L14 20L24 31L32 14L40 31L50 20L54 46H10Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M12 52H52" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="11" r="2.5" fill="currentColor" />
      <circle cx="14" cy="17" r="2" fill="currentColor" />
      <circle cx="50" cy="17" r="2" fill="currentColor" />
      <path d="M22 40H42" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function WaxSealIcon({ className = "w-5 h-5" }: SigilProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M24 4C27.5 4 29.2 6.8 32.3 7.6C35.4 8.4 38.4 7 40.5 9.5C42.6 12 41.1 15 41.9 18.1C42.7 21.2 45 23 44 26.2C43 29.4 40.2 30.8 39.2 33.9C38.2 37 38.8 40.2 36 41.8C33.2 43.4 30.4 41.2 27.3 42.1C24.2 43 22 45 19.2 43.5C16.4 42 15.2 39 12.4 37.8C9.6 36.6 6.4 36.6 5.2 33.6C4 30.6 6.6 28 6.1 24.8C5.6 21.6 3.5 19.2 4.8 16.1C6.1 13 9.4 12.4 11 9.7C12.6 7 12.7 4 16 3.4C19.3 2.8 20.5 4 24 4Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="11" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M19 28L20.5 19L24 23L27.5 19L29 28H19Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CouncilorSigil({
  councilorId,
  className = "w-10 h-10",
}: {
  councilorId: CouncilorId;
  className?: string;
}) {
  switch (councilorId) {
    case "whisperers":
      // Spider & Silver Eye escutcheon
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M32 6L52 15V33C52 45 43 53 32 58C21 53 12 45 12 33V15L32 6Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M18 30C22 24 27 22 32 22C37 22 42 24 46 30C42 36 37 38 32 38C27 38 22 36 18 30Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="32" cy="30" r="4" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="32" cy="30" r="1.5" fill="currentColor" />
          <path d="M24 21L18 17M40 21L46 17M23 39L17 43M41 39L47 43" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case "coin":
      // Sovereign Scales & Crowned Bullion
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="2" />
          <circle cx="32" cy="32" r="19" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M32 16V46M24 46H40M19 23H45" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 23L15 33H23L19 23Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M45 23L41 33H49L45 23Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="15" r="2" fill="currentColor" />
        </svg>
      );

    case "war":
      // Crossed Greatswords & Iron Shield
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M16 14L48 46M48 14L16 46"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M14 42L22 50M50 42L42 50"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M32 16L44 22V33C44 41 38.5 46.5 32 50C25.5 46.5 20 41 20 33V22L32 16Z"
            fill="var(--shield-fill, none)"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M32 23V41M26 29H38" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case "faith":
      // Seven-Pointed Star & Chalice
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M32 8L37 21L50 18L42 29L52 39L39 40L32 54L25 40L12 39L22 29L14 18L27 21L32 8Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="31" r="6" stroke="currentColor" strokeWidth="1.7" />
          <path d="M32 25V37M26 31H38" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
}
