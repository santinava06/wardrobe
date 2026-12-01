import { Shirt } from "lucide-react";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Shirt size={21} strokeWidth={1.65} aria-hidden />
      </span>
      Wardrobe<span className="brand-dot">.</span>
    </span>
  );
}
