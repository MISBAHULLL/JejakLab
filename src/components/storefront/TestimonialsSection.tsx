import { ArrowRight, Star } from "lucide-react";
import type { CustomerReview } from "@/domain/catalog/types";

interface TestimonialsSectionProps {
  readonly reviews: readonly CustomerReview[];
}

const STAR_SLOTS = [1, 2, 3, 4, 5] as const;

function getAuthorInitials(authorName: string): string {
  return authorName
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

function getAverageRating(reviews: readonly CustomerReview[]): string {
  if (reviews.length === 0) return "0.0";
  const sum = reviews.reduce((total, item) => total + item.rating, 0);
  return (sum / reviews.length).toFixed(1);
}

export function TestimonialsSection({ reviews }: TestimonialsSectionProps) {
  if (reviews.length === 0) {
    return null;
  }

  const averageRating = getAverageRating(reviews);

  return (
    <section
      id="testimonials"
      aria-label="Customer testimonials"
      className="bg-surface py-12"
    >
      <div className="site-container">
        {/* Panel Kontras Putih Bersih ala Kartu Top Creators Zellerfeld */}
        <div className="rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-950 shadow-sm sm:p-8 lg:p-10">
          {/* Header Panel */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
                Perfect Fit Reviews
              </h2>
              <p className="mt-1 text-xs text-neutral-500">
                Real feedback from runners and everyday wearers.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-md border border-neutral-900 bg-white px-3.5 py-2 text-[11px] font-bold tracking-[0.14em] uppercase text-neutral-950">
              <Star className="h-3.5 w-3.5 fill-[#ff5226] text-[#ff5226]" />
              <span>
                {averageRating} / 5 · {reviews.length} Reviews
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* Grid 3 Kolom Rapi dengan Card Berwarna Abu-Abu Studio Lembut */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review, index) => (
              <article
                key={review.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200/80 bg-[#f3f4f6] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:bg-[#ebedf0]"
              >
                <div className="flex items-start gap-3">
                  {/* Nomor Urut Ringkas + Avatar Inisial */}
                  <span className="pt-0.5 text-xs font-bold text-neutral-400">
                    {index + 1}
                  </span>

                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-xs font-extrabold tracking-wider text-neutral-900 shadow-2xs">
                    {getAuthorInitials(review.authorName)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-bold text-neutral-950">
                        {review.authorName}
                      </h3>
                      <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                        {review.source}
                      </span>
                    </div>

                    {/* Deretan 5 Bintang */}
                    <div
                      aria-label={`Rated ${review.rating} out of 5 stars`}
                      className="mt-1 flex items-center gap-0.5"
                    >
                      {STAR_SLOTS.map((slot) => {
                        const isFilled = slot <= review.rating;
                        return (
                          <Star
                            key={slot}
                            className={`h-3.5 w-3.5 ${
                              isFilled
                                ? "fill-[#ff5226] text-[#ff5226]"
                                : "fill-neutral-200 text-neutral-200"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Isi Testimoni */}
                <p className="pl-6 text-xs leading-relaxed text-neutral-600">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
