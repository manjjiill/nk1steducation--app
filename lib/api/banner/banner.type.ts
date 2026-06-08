export type ImageAsset = {
  url: string;
  key: string;
};

export type Banner = {
  _id: string;
  title: string;
  images: {
    desktop: ImageAsset;
    mobile: ImageAsset;
  };
  url: string;
  isActive?: boolean;
};

export type BannersResponse = {
  status: "success" | "fail";
  data: {
    banners: Banner[];
  };
};
