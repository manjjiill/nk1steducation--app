export type ProductType = "BATCH";
export type ProductModel = "Batch";

export type CreatePurchaseInput = {
  productType: ProductType;
  product: string;
  unitPrice: number;
  subTotal: number;
  discount?: number;
  total: number;
  productModel: ProductModel;
};

export type Purchase = {
  _id: string;
  user: string;
  productType: ProductType;
  product: string;
  productModel: ProductModel;
  unitPrice: number;
  subTotal: number;
  discount?: number;
  total: number;
  status: "PENDING" | "PAID" | "FAILED" | "NOT_STARTED";
  paidAt?: string;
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
  amount: number;
  processId: string;
  instrumentCode: string;
  transactionRemarks: string;
  paymentCurrency: string;
  responseUrl: string;
}

export type PurchaseResponse = {
  status: "success" | "fail";
  message?: string;
  data?: {
    purchase?: Purchase;
    paymentData?: PaymentFormData;
  };
};
