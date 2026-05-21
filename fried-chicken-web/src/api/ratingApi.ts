import axiosClient from './axiosClient';
import type { CreateRatingRequest } from '../types';

interface RatingSummary {
  sellableItemId: number;
  avgRating: number;
  totalRatings: number;
}

export const ratingApi = {
  create: (data: CreateRatingRequest) =>
    axiosClient.post('/ratings', data).then((r) => r.data),

  getSummary: (sellableItemId: number) =>
    axiosClient.get<RatingSummary>(`/sellable-items/${sellableItemId}/ratings/summary`).then((r) => r.data),
};
