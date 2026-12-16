import {
  createApi,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";

import type { TrackingAnalytics } from "../../types/TAnalytics";
import { CookieService } from "../../util/util";
import { baseUrl } from "./baseUrl";

export const analyticsApi = createApi({
  reducerPath: "analyticsApi",

  baseQuery: fetchBaseQuery({
    baseUrl,

    prepareHeaders: (headers) => {
      const token = CookieService.get("tk") ?? "";

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      const currentLanguage =
        localStorage.getItem("i18nextLng") ?? "pl";

      headers.set("Accept-Language", currentLanguage);

      return headers;
    },
  }),

  tagTypes: ["analytics"],

  endpoints: (build) => ({
    getTrackingAnalytics: build.query<
      TrackingAnalytics,
      number
    >({
      query: (days = 30) => ({
        url: "/api/analytics/tracking",
        params: {
          days,
        },
        method: "GET",
      }),

      providesTags: ["analytics"],
    }),
  }),
});

export const {
  useGetTrackingAnalyticsQuery,
  useLazyGetTrackingAnalyticsQuery,
} = analyticsApi;