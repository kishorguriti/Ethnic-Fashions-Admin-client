import axiosInstance from "./axiosInstance";

export type OfferType = "percentage" | "flat" | "bogo";
export type OfferScope = "product" | "category" | "sitewide";

interface Ref { _id: string; name: string; slug: string }

export interface Offer {
  _id: string;
  title: string;
  description?: string;
  icon?: string;
  iconUrl?: string;
  type: OfferType;
  value: number;
  maxDiscountCap?: number | null;
  buyQty?: number;
  getQty?: number;
  appliesTo: OfferScope;
  product?: Ref | null;
  products?: Ref[];
  category?: Ref | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface OfferPayload {
  title: string;
  description?: string;
  icon?: string;
  iconUrl?: string;
  type: OfferType;
  value?: number;
  maxDiscountCap?: number | null;
  buyQty?: number;
  getQty?: number;
  appliesTo: OfferScope;
  products?: string[];
  product?: string | null;
  category?: string | null;
  startsAt: string;
  endsAt: string;
  isActive?: boolean;
}

export const getOffers = (params?: { page?: number; limit?: number; status?: string }) =>
  axiosInstance.get<{ success: boolean; data: { offers: Offer[]; total: number; page: number; pages: number } }>(
    "/offers", { params },
  );

export const createOffer = (data: OfferPayload) => axiosInstance.post("/offers", data);
export const updateOffer = (id: string, data: Partial<OfferPayload>) => axiosInstance.patch(`/offers/${id}`, data);
export const toggleOfferStatus = (id: string) => axiosInstance.patch(`/offers/${id}/status`);
export const deleteOffer = (id: string) => axiosInstance.delete(`/offers/${id}`);
