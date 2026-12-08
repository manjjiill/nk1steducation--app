import type { BookDelivery } from "../book/book.type";

export type ProductType = "BATCH" | "COMBO" | "BOOK";

export type ProductModel = "Batch" | "ComboOffer" | "Book";

export type PurchaseStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "NOT_STARTED"
  | "COD_PENDING";

export type CreatePurchaseInput = {
  paymentMethod?: "NPS" | "ESEWA" | "COD";
  orderRequestId?: string;
  expectedTotal?: number;
  productType: ProductType;
  product: string;
  client: "MOBILE";
  /** Buy the batch with its book (bundle price); needs `delivery`. */
  includeBook?: boolean;
  /** Where to send a printed book (bundle or a book on its own). */
  delivery?: BookDelivery;
  /** Copies of a book bought on its own (1–10). */
  quantity?: number;
};

export type Purchase = {
  _id: string;
  user: string;

  productType: ProductType;
  product: string;
  productModel: ProductModel;

  unitPrice: number;
  subTotal: number;
  discount: number;
  total: number;

  status: PurchaseStatus;

  paidAt?: string;
  fulfilledAt?: string;

  processId?: string | null;
  merchantTxnId?: string | null;

  photo?: string;

  type: "ONLINE" | "MANUAL" | "COD";

  createdAt: string;
  updatedAt: string;
};

export interface PaymentFormData {
  merchantId: string;
  merchantName: string;
  merchantTxnId: string;

  amount: string | number;

  processId: string;
  instrumentCode: string;
  transactionRemarks: string;

  paymentCurrency?: string;
  responseUrl: string;

  /*
   * Optional URL controlled by the backend.
   * This supports sandbox and production.
   */
  gatewayUrl?: string;
}

export type CreatePurchaseResult = {
  purchase: Purchase;
  paymentData?: PaymentFormData;
  message?: string;
};

export type PurchaseResponse = {
  status: "success" | "fail";
  message?: string;

  data?: {
    purchase?: Purchase;
    paymentData?: PaymentFormData;
  };
};

export type Instrument = {
  InstrumentCode: string;
  InstrumentName: string;
  InstitutionName?: string;
  BankType: string;
  /** Bank or wallet logo sent by NPS. */
  LogoUrl?: string;
};

export type GroupedInstrument = {
  bankType: string;
  instruments: Instrument[];
};

export type InstrumentsResponse = {
  status: "success" | "fail";
  message?: string;

  data?: {
    instruments: GroupedInstrument[] | Record<string, Instrument[]>;
  };
};

export type CheckPurchaseStatusResult = {
  purchaseId: string;
  purchaseStatus: PurchaseStatus;
  productType: ProductType;
  fulfilled: boolean;
};

export type CheckPurchaseStatusResponse = {
  status: "success" | "fail";
  message?: string;
  data?: CheckPurchaseStatusResult;
};
