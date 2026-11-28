import { Bird, Cat, Dog, Fish, Rabbit, Rat, Squirrel, Turtle } from "lucide-react";
import type { Species } from "@/lib/animals";

const MAP = { dog: Dog, cat: Cat, rabbit: Rabbit, rodent: Rat, bird: Bird, fish: Fish, turtle: Turtle, ferret: Squirrel };

export function SpeciesIcon({ icon, className }: { icon: Species["icon"]; className?: string }) {
  const I = MAP[icon];
  return <I className={className} strokeWidth={1.5} />;
}
