export type ProductType = "BATCH" | "COMBO";

export type ProductModel = "Batch" | "ComboOffer";

export type PurchaseStatus = "PENDING" | "PAID" | "FAILED" | "NOT_STARTED";

export type CreatePurchaseInput = {
  productType: ProductType;
  product: string;
  client: "MOBILE";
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

  type: "ONLINE" | "MANUAL";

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
