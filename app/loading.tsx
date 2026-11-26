import { CARD, HERO } from "@/components/ui";

// Shown while a route streams in: same header + card rhythm as the real pages.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-1 flex-col">
      <div className={`${HERO} h-[180px] rounded-b-[32px]`} />
      <div className="-mt-8 space-y-3 px-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${CARD} bb-skeleton h-[92px]`} />
        ))}
      </div>
    </div>
  );
}
