"use client";

/**
 * "Ratings and reviews" on a product page: the average and how the stars are spread, the reviews themselves,
 * and a form for a signed-in shopper to write, change or remove their own. The first page comes from the
 * server (so it is in the page for search engines); everything after that is loaded here.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount } from "@/components/account/AccountProvider";
import { CheckIcon } from "@/components/header/icons";
import { AccountError } from "@/lib/account";
import type { ReviewSort, StorefrontReview, StorefrontReviewPage } from "@/lib/api";
import { deleteReview, loadReviews, MAX_REVIEW_BODY, MAX_REVIEW_TITLE, saveReview } from "@/lib/reviews";
import { StarIcon, Stars } from "./Stars";

const RATING_WORDS = ["Poor", "Fair", "Good", "Very good", "Excellent"];
const SORTS: Array<{ id: ReviewSort; label: string }> = [
  { id: "newest", label: "Newest" },
  { id: "highest", label: "Highest rated" },
  { id: "lowest", label: "Lowest rated" },
];

const field = "w-full border border-sf-line bg-white px-3 py-2.5 text-sm text-sf-ink placeholder:text-sf-ink-soft focus:border-sf-ink focus:outline-none";
const primary = "inline-flex h-11 cursor-pointer items-center justify-center gap-2 bg-sf-accent px-6 text-xs font-semibold uppercase tracking-wider text-sf-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const outline = "inline-flex h-11 cursor-pointer items-center justify-center gap-2 border border-sf-accent bg-white px-6 text-xs font-semibold uppercase tracking-wider text-sf-accent-ink transition-colors hover:bg-sf-accent hover:text-sf-on-accent disabled:cursor-not-allowed disabled:opacity-50";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function ReviewCard({ review, storeName, mine, onEdit, onDelete, busy }: { review: StorefrontReview; storeName: string; mine?: boolean; onEdit?: () => void; onDelete?: () => void; busy?: boolean }) {
  return (
    <article className={`border-b border-sf-line py-5 first:pt-0 ${mine ? "bg-sf-bg/60 px-4 pt-4" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars size={16} value={review.rating} />
        {mine ? <span className="bg-sf-accent px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-sf-on-accent">Your review</span> : null}
      </div>
      {review.title ? <h3 className="mt-2 text-sm font-semibold text-sf-ink">{review.title}</h3> : null}
      {review.body ? <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-sf-ink-soft">{review.body}</p> : null}
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sf-ink-soft">
        <span className="font-medium text-sf-ink">{review.authorName}</span>
        <span>{formatDate(review.createdAt)}</span>
        {review.verified ? (
          <span className="inline-flex items-center gap-1 font-medium text-green-700">
            <CheckIcon size={14} />
            Verified buyer
          </span>
        ) : null}
      </p>
      {review.reply ? (
        <div className="mt-3 border-l-2 border-sf-accent bg-sf-bg px-4 py-3">
          <p className="text-xs font-semibold text-sf-ink">Reply from {storeName}</p>
          <p className="mt-1 whitespace-pre-line text-sm text-sf-ink-soft">{review.reply.text}</p>
        </div>
      ) : null}
      {mine ? (
        <div className="mt-4 flex gap-4 text-xs font-semibold uppercase tracking-wider">
          <button className="cursor-pointer text-sf-accent-ink underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={onEdit} type="button">
            Edit
          </button>
          <button className="cursor-pointer text-red-700 underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={onDelete} type="button">
            Delete
          </button>
        </div>
      ) : null}
    </article>
  );
}

export function ReviewsSection({ companyCode, slug, storeName, initial }: { companyCode: string; slug: string; storeName: string; initial: StorefrontReviewPage | null }) {
  const { status, shopper, openLogin, setShopper } = useAccount();
  const [data, setData] = useState<StorefrontReviewPage | null>(initial);
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const wantsToWrite = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);

  const summary = data?.summary ?? { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] };
  const mine = data?.mine ?? null;

  const fetchFirst = useCallback(
    async (nextSort: ReviewSort) => {
      setLoading(true);
      setLoadError("");
      try {
        setData(await loadReviews(companyCode, slug, 1, nextSort));
      } catch (e) {
        setLoadError(e instanceof AccountError ? e.message : "We could not load the reviews.");
      } finally {
        setLoading(false);
      }
    },
    [companyCode, slug],
  );

  // The page the server sent has no idea who is looking, so once we know they are signed in, ask again to get their own review.
  useEffect(() => {
    if (status === "in") void fetchFirst(sort);
  }, [status, fetchFirst]);

  const openForm = useCallback(() => {
    setFormError("");
    setNotice("");
    setRating(mine?.rating ?? 0);
    setTitle(mine?.title ?? "");
    setBody(mine?.body ?? "");
    setName("");
    setFormOpen(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }, [mine]);

  // Someone who tapped "Write a review" while signed out lands on the form as soon as they have signed in.
  useEffect(() => {
    if (status === "in" && wantsToWrite.current) {
      wantsToWrite.current = false;
      openForm();
    }
  }, [status, openForm]);

  const startWriting = () => {
    if (status !== "in") {
      wantsToWrite.current = true;
      openLogin({ reason: "Sign in to review this product" });
      return;
    }
    openForm();
  };

  const changeSort = (next: ReviewSort) => {
    setSort(next);
    void fetchFirst(next);
  };

  const loadMore = async () => {
    if (!data || loading) return;
    setLoading(true);
    setLoadError("");
    try {
      const more = await loadReviews(companyCode, slug, data.page + 1, sort);
      setData((cur) => (cur ? { ...more, items: [...cur.items, ...more.items.filter((r) => !cur.items.some((c) => c.id === r.id))], mine: more.mine ?? cur.mine } : more));
    } catch (e) {
      setLoadError(e instanceof AccountError ? e.message : "We could not load more reviews.");
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    if (rating < 1) {
      setFormError("Choose how many stars you give.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await saveReview(companyCode, slug, { rating, title, body, ...(shopper?.name ? {} : { name }) });
      if (!shopper?.name && name.trim() && shopper) setShopper({ ...shopper, name: name.trim() });
      setFormOpen(false);
      setNotice("Thank you. Your review is on the page.");
      await fetchFirst(sort);
    } catch (e) {
      if (e instanceof AccountError && e.status === 401) {
        setFormOpen(false);
        wantsToWrite.current = true;
        openLogin({ reason: "Please sign in again to post your review" });
      } else {
        setFormError(e instanceof AccountError ? e.message : "Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete your review?")) return;
    setSaving(true);
    try {
      await deleteReview(companyCode, slug);
      setNotice("Your review was deleted.");
      await fetchFirst(sort);
    } catch (e) {
      setNotice(e instanceof AccountError ? e.message : "We could not delete your review. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const others = (data?.items ?? []).filter((r) => r.id !== mine?.id);
  const shown = hover || rating;

  return (
    <section aria-labelledby="reviews-heading" className="mt-16 scroll-mt-24 border-t border-sf-line pt-10" id="reviews">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-semibold text-sf-ink sm:text-2xl" id="reviews-heading">
          Ratings and reviews
        </h2>
        {!formOpen && !mine ? (
          <button className={outline} onClick={startWriting} type="button">
            <StarIcon size={16} />
            Write a review
          </button>
        ) : null}
      </div>

      {notice ? (
        <p className="mt-4 flex items-center gap-2 border border-sf-line bg-sf-bg px-4 py-3 text-sm text-sf-ink" role="status">
          <CheckIcon size={16} />
          {notice}
        </p>
      ) : null}

      {formOpen ? (
        <div className="mt-6 border border-sf-line bg-white p-4 sm:p-6" ref={formRef}>
          <h3 className="text-sm font-semibold text-sf-ink">{mine ? "Change your review" : "Your review"}</h3>
          <div className="mt-4">
            <p className="text-sm text-sf-ink-soft" id="rate-label">
              Your rating
            </p>
            <div aria-labelledby="rate-label" className="mt-2 flex items-center gap-1 text-amber-500" role="group">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  aria-pressed={rating === n}
                  className="cursor-pointer p-1 transition-transform hover:scale-110"
                  key={n}
                  onClick={() => setRating(n)}
                  onMouseEnter={() => setHover(n)}
                  onMouseLeave={() => setHover(0)}
                  type="button"
                >
                  <StarIcon filled={n <= shown} size={30} />
                </button>
              ))}
              <span className="ml-2 text-sm font-medium text-sf-ink">{shown ? RATING_WORDS[shown - 1] : ""}</span>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            <input aria-label="Review title" className={field} maxLength={MAX_REVIEW_TITLE} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" value={title} />
            <div>
              <textarea aria-label="Your review" className={`${field} min-h-28 resize-y`} maxLength={MAX_REVIEW_BODY} onChange={(e) => setBody(e.target.value)} placeholder="What did you like or dislike? (optional)" value={body} />
              <p className="mt-1 text-right text-xs text-sf-ink-soft">
                {body.length}/{MAX_REVIEW_BODY}
              </p>
            </div>
            {!shopper?.name ? <input aria-label="Your name" autoComplete="name" className={field} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Your name" value={name} /> : null}
          </div>
          {formError ? (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <button className={primary} disabled={saving} onClick={submit} type="button">
              {saving ? "Saving…" : mine ? "Save changes" : "Post review"}
            </button>
            <button className={outline} disabled={saving} onClick={() => setFormOpen(false)} type="button">
              Cancel
            </button>
          </div>
          <p className="mt-3 text-xs text-sf-ink-soft">Your name is shown as the first name and the first letter of the last name. Links are not allowed.</p>
        </div>
      ) : null}

      {summary.count === 0 && !mine ? (
        <div className="mt-6 border border-dashed border-sf-line px-6 py-10 text-center">
          <span aria-hidden="true" className="mx-auto flex w-fit text-sf-line">
            <StarIcon size={36} />
          </span>
          <p className="mt-3 text-sm font-semibold text-sf-ink">No reviews yet</p>
          <p className="mt-1 text-sm text-sf-ink-soft">Bought this? Be the first to say how it is.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
          <div>
            <div className="flex items-end gap-3">
              <p className="sf-price text-5xl font-semibold leading-none text-sf-ink">{summary.count ? summary.average.toFixed(1) : "–"}</p>
              <p className="pb-1 text-sm text-sf-ink-soft">out of 5</p>
            </div>
            <div className="mt-3">
              <Stars size={20} value={summary.average} />
            </div>
            <p className="mt-2 text-sm text-sf-ink-soft">
              {summary.count} {summary.count === 1 ? "review" : "reviews"}
            </p>
            <ul className="mt-5 space-y-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const n = summary.distribution[star - 1] ?? 0;
                const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
                return (
                  <li className="flex items-center gap-3 text-xs text-sf-ink-soft" key={star}>
                    <span className="w-10 flex-none whitespace-nowrap">{star} star</span>
                    <span aria-hidden="true" className="h-2 flex-1 overflow-hidden bg-sf-bg">
                      <span className="block h-full bg-amber-500" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="sf-price w-8 flex-none text-right">{n}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-sf-ink-soft">
                {summary.count} {summary.count === 1 ? "review" : "reviews"}
              </p>
              <label className="flex items-center gap-2 text-sm text-sf-ink-soft">
                Sort by
                <select className="border border-sf-line bg-white px-2 py-1.5 text-sm text-sf-ink" onChange={(e) => changeSort(e.target.value as ReviewSort)} value={sort}>
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {mine ? <ReviewCard busy={saving} mine onDelete={remove} onEdit={openForm} review={mine} storeName={storeName} /> : null}
            {others.map((r) => (
              <ReviewCard key={r.id} review={r} storeName={storeName} />
            ))}

            {loadError ? (
              <p className="mt-4 text-sm text-red-700" role="alert">
                {loadError}
              </p>
            ) : null}
            {data?.hasMore ? (
              <div className="mt-6 text-center">
                <button className={outline} disabled={loading} onClick={loadMore} type="button">
                  {loading ? "Loading…" : "Show more reviews"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
