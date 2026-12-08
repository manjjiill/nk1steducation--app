/** The book as public batch endpoints return it inside a batch's offer. */
export interface PublicOfferBook {
  deliveryPricing?: "NCM" | "fixed";
  deliveryDiscountPercent?: number;
  freeDelivery?: boolean;
  onlineDeliveryDiscountPercent?: number;
  codDeliverySurchargePercent?: number;
  codEnabled?: boolean;

  _id: string;
  title: string;
  description: string;
  coverImage: string;
  price: number;
  /** Legacy fixed fee; current checkout uses NCM rates and delivery promotions. */
  deliveryChargeOutsideValley?: number;
  inStock: boolean;
}

/*
 * `book` is the book itself on the batch detail and course endpoints, which
 * only send it while the book is active. The batch list and category
 * endpoints send just the book's id.
 */
export interface BatchBookOffer {
  book: string | PublicOfferBook;
  combinedPrice: number;
}

export type PublicBookOffer = {
  book: PublicOfferBook;
  combinedPrice: number;
};

/** The offer with its book filled in, or null when there is none to show. */
export function getPublicBookOffer(
  offer?: BatchBookOffer | null,
): PublicBookOffer | null {
  if (!offer || !offer.book || typeof offer.book !== "object") return null;

  return { book: offer.book, combinedPrice: Number(offer.combinedPrice ?? 0) };
}

/** Whether the batch comes with a book, filled in or as an id. */
export function hasBookOffer(offer?: BatchBookOffer | null) {
  return Boolean(offer?.book);
}

/** What the batch + book bundle saves compared with buying both apart. */
export function getBookOfferSavings(
  batchPrice: number,
  book: PublicOfferBook,
  combinedPrice: number,
) {
  return Math.max(0, batchPrice + Number(book.price ?? 0) - combinedPrice);
}

export function formatNpr(amount: number) {
  return `रु ${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/** Where to send a printed book. */
export interface BookDelivery {
  paymentMode?: "ONLINE" | "COD";
  ncmQuotedCharge?: number;
  name: string;
  phone: string;
  address: string;
  city: string;
  note?: string;
  /** The spot pinned on the map; the server sets the delivery charge from it. */
  location: { lat: number; lng: number };
}

/**
 * What the book adds to the batch price in the bundle, the number students
 * actually weigh ("the book for just रु21 more"). 0 when the bundle costs no
 * more than the batch alone.
 */
export function getBookExtraCost(batchPrice: number, combinedPrice: number) {
  return Math.max(0, Math.round(combinedPrice - batchPrice));
}

/** The bundle in one short phrase, e.g. "Book for just रु 21 more". */
export function describeBookExtra(batchPrice: number, combinedPrice: number) {
  const extra = getBookExtraCost(batchPrice, combinedPrice);

  return extra === 0
    ? "Book free with this batch"
    : `Book for just ${formatNpr(extra)} more`;
}

export function getDeliveryOfferLabel(book: PublicOfferBook) {
  if (book.freeDelivery) return "Free delivery across Nepal";
  if ((book.deliveryDiscountPercent ?? 0) > 0)
    return `${book.deliveryDiscountPercent}% off delivery`;
  return "Delivery across Nepal";
}
