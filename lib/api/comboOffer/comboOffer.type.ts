export type ComboOfferType = "batch" | "course";

export type ComboOfferStatus = "draft" | "active" | "inactive";

export interface ComboSelectableItem {
  _id?: string;
  id: string;
  slug: string;

  title: string;
  subtitle?: string;
  description?: string;

  image?: string;
  thumbnail?: string;

  /**
   * Combo endpoints may return either their compact `price` shape or the
   * populated Batch pricing fields. Supporting both keeps the card aligned
   * with the normal BatchCard.
   */
  price?: number;
  originalPrice?: number;
  actualPrice?: number;
  offerPrice?: number;
}

export type ComboOffer = {
  id: string;
  _id?: string;

  title: string;
  description?: string;

  type: ComboOfferType;

  itemIds: string[];

  originalPrice: number;
  price: number;

  status: ComboOfferStatus;

  items?: ComboSelectableItem[];

  createdAt?: string;
  updatedAt?: string;
};

export type ComboOfferApiData = Omit<ComboOffer, "id"> & {
  _id: string;
  id?: string;
};

export type GetComboOffersParams = {
  page?: number;
  limit?: number;

  type?: ComboOfferType;
  status?: ComboOfferStatus;

  search?: string;
  sort?: string;
  fields?: string;
};

export type ComboOfferListResponse = {
  status: "success" | "fail";

  results?: number;
  dataCount?: number;

  data: {
    comboOffers: ComboOfferApiData[];
  };

  message?: string;
};

export type ComboOfferSingleResponse = {
  status: "success" | "fail";

  data: {
    comboOffer: ComboOfferApiData;
  };

  message?: string;
};

export type ComboOfferListResult = {
  comboOffers: ComboOffer[];
  total: number;
};
