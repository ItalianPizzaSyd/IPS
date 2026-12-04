"use client";

import { useEffect, useMemo, useState } from "react";
import CanapeWrappedForm from "../componenta/wrapped/CanapeWrappedForm";

type Canape = {
  id: string;
  name: string;
  description: string;
  category: "Traditional" | "Premium";
};

const packageOptions = [
  {
    id: "classic",
    name: "Classic",
    price: 30,
    description: "A familiar selection of five traditional canapés.",
    selection: "5 traditional canapés",
    style: "border-amber-300 bg-amber-50",
    badge: "bg-amber-700",
  },
  {
    id: "gourmet",
    name: "Gourmet",
    price: 35,
    description: "A balanced mix, combining traditional favourites and premium bites.",
    selection: "3 traditional + 2 premium",
    style: "border-emerald-300 bg-emerald-50",
    badge: "bg-emerald-800",
  },
  {
    id: "lusso",
    name: "Lusso",
    price: 40,
    description: "Build your own refined selection from the entire canapés menu.",
    selection: "Any 5 canapés",
    style: "border-yellow-400 bg-yellow-50",
    badge: "bg-yellow-700",
  },
] as const;

type PackageId = (typeof packageOptions)[number]["id"];

const requirements: Record<PackageId, { traditional: number; premium: number }> = {
  classic: { traditional: 5, premium: 0 },
  gourmet: { traditional: 3, premium: 2 },
  lusso: { traditional: 5, premium: 5 },
};

export default function CanapeExperience() {
  const [canapes, setCanapes] = useState<Canape[]>([]);
  const [packageId, setPackageId] = useState<PackageId | "">("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [extraTraditional, setExtraTraditional] = useState(0);
  const [extraPremium, setExtraPremium] = useState(0);
  const [additionalCanapeQuantities, setAdditionalCanapeQuantities] = useState<Record<string, number>>({});
  const [guestCount, setGuestCount] = useState(30);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/canapes")
      .then(async (response) => {
        if (!response.ok) throw new Error("The canapés menu could not be loaded.");
        return (await response.json()) as Canape[];
      })
      .then((items) => {
        if (active) setCanapes(items);
      })
      .catch(() => {
        if (active) setNotice({ type: "error", text: "The menu is temporarily unavailable. Please try again later." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedCounts = useMemo(
    () =>
      selectedIds.reduce(
        (counts, id) => {
          const item = canapes.find((canape) => canape.id === id);
          if (item) counts[item.category === "Traditional" ? "traditional" : "premium"] += 1;
          return counts;
        },
        { traditional: 0, premium: 0 },
      ),
    [canapes, selectedIds],
  );

  const additionalCanapeCounts = useMemo(
    () =>
      Object.entries(additionalCanapeQuantities).reduce(
        (counts, [id, quantity]) => {
          const item = canapes.find((canape) => canape.id === id);
          if (item) counts[item.category === "Traditional" ? "traditional" : "premium"] += quantity;
          return counts;
        },
        { traditional: 0, premium: 0 },
      ),
    [additionalCanapeQuantities, canapes],
  );

  const selectedPackage = packageOptions.find((option) => option.id === packageId);
  const selectionComplete = selectedIds.length === 5;
  const [isSelectionCelebrating, setIsSelectionCelebrating] = useState(false);

  useEffect(() => {
    if (!selectionComplete) {
      setIsSelectionCelebrating(false);
      return;
    }

    setIsSelectionCelebrating(true);
    const timeout = window.setTimeout(() => setIsSelectionCelebrating(false), 900);
    return () => window.clearTimeout(timeout);
  }, [selectionComplete]);

  useEffect(() => {
    if (packageId && !selectionComplete) {
      const menuElement = document.getElementById("canape-menu-title")?.closest("section");
      if (menuElement) {
        setTimeout(() => {
          menuElement.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
      }
    }
  }, [packageId, selectionComplete]);

  useEffect(() => {
    if (selectionComplete) {
      const timeout = window.setTimeout(() => {
        const optionsElement = document.getElementById("additional-canape-options");
        if (optionsElement) {
          optionsElement.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
      return () => window.clearTimeout(timeout);
    }
  }, [selectionComplete]);
  const baseTotal = selectedPackage ? selectedPackage.price * guestCount : 0;
  const additionalTotal =
    (extraTraditional * 5 + extraPremium * 7.5) * guestCount;
  const totalWithAdditional = baseTotal + additionalTotal;


  const toggleCanape = (canape: Canape) => {
    setNotice(null);
    setSelectedIds((current) => {
      if (current.includes(canape.id)) return current.filter((id) => id !== canape.id);
      if (!packageId || current.length >= 5) return current;

      const limits = requirements[packageId];
      const categoryCount = current.filter((id) => {
        const item = canapes.find((entry) => entry.id === id);
        return item?.category === canape.category;
      }).length;
      const categoryLimit = canape.category === "Traditional" ? limits.traditional : limits.premium;
      if (categoryCount >= categoryLimit) return current;
      return [...current, canape.id];
    });
  };

  const canSelect = (canape: Canape) => {
    if (!packageId) return false;
    const alreadySelected = selectedIds.includes(canape.id);
    if (alreadySelected) return true;
    if (selectedIds.length >= 5) return false;
    const limits = requirements[packageId];
    const categoryCount = selectedCounts[canape.category === "Traditional" ? "traditional" : "premium"];
    const categoryLimit = canape.category === "Traditional" ? limits.traditional : limits.premium;
    return categoryCount < categoryLimit;
  };

  const handleEnquirySuccess = () => {
    setPackageId("");
    setSelectedIds([]);
    setExtraTraditional(0);
    setExtraPremium(0);
    setAdditionalCanapeQuantities({});
    setGuestCount(30);
  };

  const canapesByCategory = ["Traditional", "Premium"] as const;

  return (
    <div className="space-y-14">
      <section
        aria-labelledby="canape-packages-title"
        className={`scroll-mt-24 rounded-3xl border-2 p-4 transition-all duration-500 sm:p-6 ${
          packageId
            ? "border-transparent bg-transparent"
            : "border-amber-300 bg-amber-50/70 shadow-xl shadow-amber-900/10 ring-4 ring-amber-100"
        }`}
      >
        <div className="mb-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-800">Choose your experience</p>
          <h2 id="canape-packages-title" className="mt-2 font-serif text-3xl text-stone-900 sm:text-4xl">Three ways to entertain</h2>
          <p className="mx-auto mt-3 max-w-2xl text-stone-600">Every package includes five handmade canapés per guest. Choose the style that suits your event.</p>
          {!packageId ? (
            <p className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-amber-800 px-4 py-2 text-sm font-semibold text-white shadow-md" role="status">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs text-amber-900">1</span>
              Step 1 — Choose your package
            </p>
          ) : null}
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {packageOptions.map((option) => (
            <label
              key={option.id}
              className={`relative cursor-pointer rounded-2xl border-2 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${option.style} ${packageId === option.id ? "ring-2 ring-stone-800 ring-offset-2" : ""}`}
            >
              <input
                type="radio"
                name="packageChoice"
                value={option.id}
                checked={packageId === option.id}
                onChange={() => {
                  setPackageId(option.id);
                  setSelectedIds([]);
                  setExtraTraditional(0);
                  setExtraPremium(0);
                  setAdditionalCanapeQuantities({});
                  setNotice(null);
                }}
                className="sr-only"
              />
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-white ${option.badge}`}>{option.selection}</span>
              <span className="mt-4 flex items-start justify-between gap-3">
                <span className="font-serif text-2xl text-stone-900">{option.name}</span>
                <span className="whitespace-nowrap text-lg font-bold text-stone-900">${option.price}<span className="text-sm font-normal text-stone-600"> / guest</span></span>
              </span>
              <p className="mt-2 text-sm leading-6 text-stone-700">{option.description}</p>
              <span className="mt-5 inline-block text-sm font-semibold text-stone-800">
                {packageId === option.id ? "Selected" : "Choose this package"}
              </span>
            </label>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="canape-menu-title"
        className={`scroll-mt-24 rounded-3xl transition-all duration-500 sm:grid sm:grid-cols-[minmax(0,1fr)_13rem] sm:items-start ${
          packageId
            ? "border-2 border-amber-400 bg-amber-50/70 p-4 shadow-xl shadow-amber-900/10 ring-4 ring-amber-100 sm:p-6"
            : "border-2 border-transparent"
        }`}
      >
        <div className="mb-6 flex flex-col gap-2 sm:col-start-1 sm:row-start-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-800">Made for sharing</p>
            <h2 id="canape-menu-title" className="mt-2 font-serif text-3xl text-stone-900 sm:text-4xl">The canapé menu</h2>
            {packageId ? (
              <div className="mt-2 flex flex-wrap items-center gap-2" aria-live="polite">
                <p className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-950">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-800 text-xs text-white">2</span>
                  Step 2 — Select your 5 canapés
                </p>
                {selectedPackage ? (
                  <p className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-sm text-stone-700">
                    <span className="font-semibold text-stone-900">Package:</span>
                    <span>{selectedPackage.name}</span>
                    <span aria-hidden="true" className="text-stone-400">·</span>
                    <span>{selectedPackage.selection}</span>
                    <span aria-hidden="true" className="text-stone-400">·</span>
                    <span className="font-semibold text-stone-900">${selectedPackage.price} / guest</span>
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        {packageId ? (
          <div
            className={`min-w-52 rounded-xl border border-amber-200 bg-white p-3 shadow-sm sm:col-start-2 sm:row-start-1 sm:justify-self-end sm:border-stone-200 sm:bg-white/80 sm:shadow-none ${
              selectionComplete && !isSelectionCelebrating
                ? "mb-6"
                : "sticky top-20 z-10 mb-4 sm:static sm:z-auto sm:mb-6"
            }`}
            aria-live="polite"
          >
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-stone-800">
                {selectionComplete ? "Selection complete!" : `${5 - selectedIds.length} left to choose`}
              </span>
              {selectionComplete ? (
                <span
                  aria-label="5 of 5 selected"
                  className="flex h-7 w-7 animate-[bounce_700ms_ease-in-out_1] items-center justify-center rounded-full bg-emerald-700 text-sm font-bold text-white motion-reduce:animate-none"
                >
                  ✓
                </span>
              ) : (
                <span className="font-bold tabular-nums text-amber-900">{selectedIds.length}/5</span>
              )}
            </div>
            <div className="flex gap-1.5" role="progressbar" aria-label="Canapés selected" aria-valuemin={0} aria-valuemax={5} aria-valuenow={selectedIds.length}>
              {Array.from({ length: 5 }, (_, index) => (
                <span
                  key={index}
                  className={`h-2.5 flex-1 rounded-full transition-colors duration-300 ${
                    index < selectedIds.length ? "bg-emerald-600" : "bg-stone-200"
                  }`}
                />
              ))}
            </div>
          </div>
        ) : (
          <p className="mb-6 text-sm text-stone-600 sm:col-start-2 sm:row-start-1 sm:justify-self-end">Choose a package to select your five canapés.</p>
        )}

        {selectionComplete ? (
          <p role="status" className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 font-semibold text-emerald-900 shadow-sm sm:col-span-2">
            <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-white">✓</span>
            All five selected — review the additional options below.
          </p>
        ) : null}

        {loading ? <p className="rounded-xl bg-white p-5 text-stone-600 sm:col-span-2">Loading the canapés menu…</p> : null}
        {!loading && canapes.length > 0 ? (
          <div className="grid gap-8 sm:col-span-2 lg:grid-cols-2">
            {canapesByCategory.map((category) => (
              <div key={category} className={`overflow-hidden rounded-2xl border ${category === "Premium" ? "border-emerald-200" : "border-amber-200"} bg-white shadow-sm`}>
                <h3 className={`px-5 py-4 font-serif text-2xl ${category === "Premium" ? "bg-emerald-800 text-white" : "bg-amber-800 text-white"}`}>
                  {category} canapés
                </h3>
                <ul className="divide-y divide-stone-100">
                  {canapes.filter((canape) => canape.category === category).map((canape) => {
                    const checked = selectedIds.includes(canape.id);
                    return (
                      <li key={canape.id}>
                        <label className={`flex min-h-24 gap-4 p-4 transition ${canSelect(canape) ? "cursor-pointer hover:bg-amber-50" : "cursor-not-allowed opacity-60"} ${checked ? "bg-amber-50" : ""}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!canSelect(canape)}
                            onChange={() => toggleCanape(canape)}
                            className="mt-1 h-5 w-5 shrink-0 accent-amber-700"
                          />
                          <span>
                            <span className="block font-semibold text-stone-900">{canape.name}</span>
                            <span className="mt-1 block text-sm leading-5 text-stone-600">{canape.description}</span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
        {!loading && canapes.length === 0 && !notice ? <p className="rounded-xl bg-white p-5 text-stone-600 sm:col-span-2">No canapés are available right now.</p> : null}
      </section>

      <section
        id="additional-canape-options"
        aria-labelledby="additional-canape-options-title"
        className="scroll-mt-24 rounded-3xl border-2 border-amber-300 bg-amber-50/70 p-4 shadow-xl shadow-amber-900/10 sm:p-6"
      >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-800">Make it extra special</p>
            <h2 id="additional-canape-options-title" className="mt-1 font-serif text-2xl text-stone-900">Additional canapé options</h2>
            <p className="mt-1 text-sm text-stone-600">Add more than five canapés per guest to your package.</p>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <span>
                <span className="block font-semibold text-stone-900">Traditional canapés</span>
                <span className="mt-0.5 block text-xs text-stone-600">$5.00 per extra canapé / guest</span>
              </span>
              <input
                type="number"
                name="extraTraditional"
                min={additionalCanapeCounts.traditional}
                step={1}
                value={extraTraditional}
                onChange={(event) =>
                  setExtraTraditional(
                    Math.max(additionalCanapeCounts.traditional, Math.floor(Number(event.target.value) || 0)),
                  )
                }
                className="h-9 w-16 rounded-lg border border-stone-300 bg-white px-2 text-center font-semibold outline-none focus:ring-2 focus:ring-amber-600"
                aria-label="Additional traditional canapés per guest"
              />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <span>
                <span className="block font-semibold text-stone-900">Premium canapés</span>
                <span className="mt-0.5 block text-xs text-stone-600">$7.50 per extra canapé / guest</span>
              </span>
              <input
                type="number"
                name="extraPremium"
                min={additionalCanapeCounts.premium}
                step={1}
                value={extraPremium}
                onChange={(event) =>
                  setExtraPremium(
                    Math.max(additionalCanapeCounts.premium, Math.floor(Number(event.target.value) || 0)),
                  )
                }
                className="h-9 w-16 rounded-lg border border-stone-300 bg-white px-2 text-center font-semibold outline-none focus:ring-2 focus:ring-amber-600"
                aria-label="Additional premium canapés per guest"
              />
            </label>
          </div>
          <fieldset className="mt-3 rounded-xl border border-stone-200 bg-white p-3">
            <legend className="px-1 text-sm font-semibold text-stone-900">Choose additional canapés</legend>
            <p className="mb-3 text-xs text-stone-600">Select items and use + to add another portion of the same canapé.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {canapesByCategory.map((category) => {
                const categoryKey = category === "Traditional" ? "traditional" : "premium";
                const extraCount = categoryKey === "traditional" ? extraTraditional : extraPremium;
                const selectedCount = additionalCanapeCounts[categoryKey];
                const categoryCanapes = canapes.filter((canape) => canape.category === category);

                return (
                  <fieldset
                    key={category}
                    className={`rounded-lg border p-2.5 ${extraCount === 0 ? "border-stone-200 bg-stone-50" : "border-stone-200 bg-white"}`}
                    disabled={extraCount === 0}
                  >
                    <legend className="px-1 text-xs font-semibold text-stone-800">{category}</legend>
                    <p className="mb-1 text-[11px] text-stone-500">
                      Selected {selectedCount} of {extraCount} allowed
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {categoryCanapes.map((canape) => {
                        const quantity = additionalCanapeQuantities[canape.id] ?? 0;
                        const isSelected = quantity > 0;
                        const isAtLimit = selectedCount >= extraCount;
                        const isDisabled = extraCount === 0 || (!isSelected && isAtLimit);

                        return (
                          <div
                            key={canape.id}
                            title={canape.description}
                            className={`flex min-h-9 items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-xs ${
                              extraCount === 0
                                ? "border-stone-200 text-stone-500"
                                : "border-stone-200 text-stone-800"
                            }`}
                          >
                            <label className={`flex min-w-0 items-center gap-1.5 ${isDisabled ? "cursor-not-allowed" : "cursor-pointer"}`}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={isDisabled}
                                onChange={(event) => {
                                  if (event.target.checked) {
                                    setAdditionalCanapeQuantities((current) => ({
                                      ...current,
                                      [canape.id]: (current[canape.id] ?? 0) + 1,
                                    }));
                                  } else {
                                    setAdditionalCanapeQuantities((current) => {
                                      const next = { ...current };
                                      delete next[canape.id];
                                      return next;
                                    });
                                  }
                                }}
                                className="h-4 w-4 shrink-0 accent-amber-700"
                              />
                              <span className="whitespace-normal break-words">{canape.name}</span>
                            </label>
                            <span className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Remove one ${canape.name}`}
                                disabled={quantity === 0}
                                onClick={() =>
                                  setAdditionalCanapeQuantities((current) => {
                                    const next = { ...current };
                                    if (quantity <= 1) delete next[canape.id];
                                    else next[canape.id] = quantity - 1;
                                    return next;
                                  })
                                }
                                className="h-5 w-5 rounded border border-stone-300 font-semibold leading-none disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                −
                              </button>
                              <span className="w-3 text-center tabular-nums">{quantity}</span>
                              <button
                                type="button"
                                aria-label={`Add one ${canape.name}`}
                                disabled={isAtLimit || extraCount === 0}
                                onClick={() =>
                                  setAdditionalCanapeQuantities((current) => ({
                                    ...current,
                                    [canape.id]: (current[canape.id] ?? 0) + 1,
                                  }))
                                }
                                className="h-5 w-5 rounded border border-stone-300 font-semibold leading-none disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                +
                              </button>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {extraCount === 0 ? (
                      <p className="mt-1.5 text-xs text-stone-500">Set an extra quantity to enable.</p>
                    ) : null}
                  </fieldset>
                );
              })}
            </div>
          </fieldset>
          <label className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm font-medium text-stone-700">
            <span>
              <span className="block font-semibold text-stone-900">Number of guests</span>
              <span className="mt-0.5 block text-xs font-normal text-stone-600">Minimum 30 guests</span>
            </span>
            <input
              type="number"
              min={30}
              step={1}
              value={guestCount || ""}
              onChange={(event) => setGuestCount(Math.max(0, Math.floor(Number(event.target.value) || 0)))}
              className="h-9 w-20 rounded-lg border border-stone-300 bg-white px-2 text-center font-semibold outline-none focus:ring-2 focus:ring-amber-600"
              aria-label="Number of guests"
            />
          </label>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Total without additional options</p>
              <p className="mt-1 text-xl font-bold text-stone-900">
                {selectedPackage && guestCount > 0 ? `$${baseTotal.toFixed(2)} AUD` : "$0.00 AUD"}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Total with additional options</p>
              <p className="mt-1 text-xl font-bold text-emerald-950">
                {selectedPackage && guestCount > 0 ? `$${totalWithAdditional.toFixed(2)} AUD` : "$0.00 AUD"}
              </p>
            </div>
          </div>
      </section>

      {selectionComplete && selectedPackage && (
        <CanapeWrappedForm
          packageName={selectedPackage.name}
          packagePrice={selectedPackage.price}
          selectedIds={selectedIds}
          extraTraditional={extraTraditional}
          extraPremium={extraPremium}
          additionalCanapes={Object.entries(additionalCanapeQuantities)
            .map(([id, quantity]) => {
              const canape = canapes.find((entry) => entry.id === id);
              return canape ? { name: canape.name, category: canape.category, quantity } : null;
            })
            .filter((canape): canape is { name: string; category: "Traditional" | "Premium"; quantity: number } => canape !== null)}
          guestCount={guestCount}
          selectedCanapeNames={selectedIds
            .map((id) => canapes.find((canape) => canape.id === id)?.name)
            .filter(Boolean)
            .join(", ")}
          baseTotal={baseTotal}
          additionalTotal={additionalTotal}
          totalWithAdditional={totalWithAdditional}
          onSuccess={handleEnquirySuccess}
          formId="canape-form"
        />
      )}
    </div>
  );
}
