import type { SVGProps } from "react";
import { Dumbbell, Heart, Mountain, Ruler, Smile, Star, Waves, Venus, Zap } from "lucide-react";
import type { StatCategory } from "@/lib/types";

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  );
}

export function GlutesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8.5 16.5C5.5 18 4 21 4 21h16s-1.5-3-4.5-4.5" />
      <path d="M16.5 16.5c-1.5 1-2.5 2-2.5 2" />
      <path d="M7.5 16.5c1.5 1 2.5 2 2.5 2" />
      <path d="M12 18.5V21" />
      <path d="M12 3a4 4 0 0 1 4 4c0 2-2 4-4 4s-4-2-4-4a4 4 0 0 1 4-4z" />
    </svg>
  );
}

export function AbsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 6L8 12h8L12 6z" />
      <path d="M8 12h8" />
      <path d="M8 18h8" />
      <path d="M10 12v6" />
      <path d="M14 12v6" />
    </svg>
  );
}

export function BreastIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg 
            {...props}
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
        >
            <path d="M12 2C6.477 2 2 6.477 2 12c0 2.87 1.205 5.46 3.128 7.332.22.21.464.397.72.56A9.955 9.955 0 0 0 12 22a9.955 9.955 0 0 0 6.152-2.108c.256-.163.5-.35.72-.56A9.96 9.96 0 0 0 22 12c0-5.523-4.477-10-10-10Z"/>
            <path d="M12 2v20"/>
            <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" transform="translate(4 0)" />
            <path d="M12 12a3 3 0 1 1 0-6 3 3 0 0 1 0 6Z" transform="translate(-4 0)"/>
        </svg>
    )
}

export function SuperLeagueLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 100"
      fill="none"
      stroke="currentColor"
    >
      <style>
        {`
          .super-league-text { font-family: 'Alegreya', serif; font-size: 32px; font-weight: bold; fill: hsl(var(--primary-foreground)); }
          .tournament-text { font-family: 'PT Sans', sans-serif; font-size: 16px; fill: hsl(var(--muted-foreground)); }
        `}
      </style>
      <g>
        <path d="M50 10 L10 50 L50 90" strokeWidth="4" stroke="hsl(var(--primary))" />
        <path d="M350 10 L390 50 L350 90" strokeWidth="4" stroke="hsl(var(--primary))" />
      </g>
      <text x="200" y="45" textAnchor="middle" className="super-league-text">
        SUPER LEAGUE
      </text>
      <text x="200" y="70" textAnchor="middle" className="tournament-text">
        REAL WOMAN'S TOURNAMENT
      </text>
    </svg>
  );
}


export function StatIcon({ category, ...props }: { category: StatCategory } & SVGProps<SVGSVGElement>) {
  switch (category) {
    case "muscleTone":
      return <Dumbbell {...props} />;
    case "glutes":
      return <GlutesIcon {...props} />;
    case "face":
      return <Smile {...props} />;
    case "height":
      return <Ruler {...props} />;
    case "bustSize":
        return <Mountain {...props} />;
    case "bustGeneral":
        return <BreastIcon {...props} />;
    case "extremeCurves":
      return <Waves {...props} />;
    case "femininity":
      return <Venus {...props} />;
    case "overall":
      return <Star {...props} />;
    case "energia":
      return <Zap {...props} />;
    default:
      return <Heart {...props} />;
  }
}
