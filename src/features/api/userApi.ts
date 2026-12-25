
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { TListPagePayout } from "../../types/TListPagePayouts";
import type { TListPageUsers } from "../../types/TListPageUsers";
import type { TResponseDto } from "../../types/TResponseDto";
import type { TListShipmentPage } from "../../types/TShipment";
import type { TUserDto } from "../../types/TUserDto";
import type { TVipMember } from "../../types/TVipMember";
import { CookieService } from "../../util/util";
import { baseUrl } from "./baseUrl";

type TRegisterDeviceRequest = {
  token: string;
  platform: "ANDROID" | "IOS";
  language: "pl" | "en";
};

type TUnregisterDeviceRequest = {
  token: string;
};

export const userApi = createApi({
  reducerPath: "userApi",
  baseQuery: fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers) => {
      const token = CookieService.get("tk") ?? "";

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      const currentLanguage = localStorage.getItem("i18nextLng") as string;
      headers.set("Accept-Language", currentLanguage);

      return headers;
    },
  }),
  tagTypes: ["users", "user", "roles", "vip"],
  endpoints: (build) => ({
    getUser: build.query<TResponseDto, void>({
      query: () => ({
        url: `/api/users/user`,
      }),
      providesTags: ["user"],
    }),

    stripeConnect: build.mutation<{ url: string }, void>({
      query: () => ({
        url: `/api/seller/stripe/onboarding`,
        method: "POST",
      }),
      invalidatesTags: ["user", "users"],
    }),

    getStripeUpdate: build.query<TUserDto, void>({
      query: () => ({
        url: `/api/users/stripe-update`,
      }),
      providesTags: ["user", "users"],
    }),

    changePassword: build.mutation<
      TResponseDto,
      { currentPassword: string; newPassword: string }
    >({
      query: ({ currentPassword, newPassword }) => ({
        url: `/api/users/change-password`,
        params: {
          currentPassword,
          newPassword,
        },
        method: "PUT",
      }),
      invalidatesTags: ["user"],
    }),

    getAllUsers: build.query<TListPageUsers, { page: number; size: number }>({
      query: ({ page, size }) => ({
        url: `/api/users/all`,
        params: {
          page,
          size,
        },
      }),
      providesTags: ["users"],
    }),

    getVipMembers: build.query<TVipMember[], void>({
      query: () => ({
        url: `/api/users/vip`,
      }),
      providesTags: ["vip"],
    }),

    newUser: build.mutation<void, FormData>({
      query: (body) => ({
        url: `/api/users/new`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["user", "users"],
    }),

    editUser: build.mutation<TResponseDto, FormData>({
      query: (body) => ({
        url: `/api/users/edit`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["user", "users"],
    }),

    deleteUser: build.mutation<TResponseDto, number>({
      query: (userId) => ({
        url: `/api/users/delete`,
        method: "DELETE",
        params: {
          userId,
        },
      }),
      invalidatesTags: ["user", "users"],
    }),

    allRoles: build.query<string[], void>({
      query: () => ({
        url: `/api/users/roles`,
      }),
    }),

    getMyPayouts: build.query<
      TListPagePayout,
      { page: number; size: number; query: string }
    >({
      query: ({ page, size, query }) => ({
        url: "/api/users/payouts",
        params: {
          page,
          size,
          query,
        },
      }),
    }),

    getShipments: build.query<
      TListShipmentPage,
      { page: number; size: number; type: string; query: string }
    >({
      query: ({ page, size, type, query }) => ({
        url: "/api/shipment/shipments",
        params: {
          page,
          size,
          type,
          query,
        },
      }),
    }),

    getPayUPaymentStatus: build.query<String, string>({
      query: (orderNumber) => ({
        url: "/api/payment/payu/status",
        params: {
          orderNumber,
        },
      }),
    }),

    getPaymentStatus: build.query<String, string>({
      query: (orderNumber) => ({
        url: "/api/payment/stripe/status",
        params: {
          orderNumber,
        },
      }),
    }),

    stripeConnectDashboard: build.query<TResponseDto, void>({
      query: () => ({
        url: "/api/users/stripe/dashboard",
      }),
    }),

    // Register or update a device for push notifications
    registerDevice: build.mutation<void, TRegisterDeviceRequest>({
      query: (body) => ({
        url: "/api/notifications/devices",
        method: "POST",
        body,
      }),
    }),

    // Unregister a device from push notifications
    unregisterDevice: build.mutation<void, TUnregisterDeviceRequest>({
      query: (body) => ({
        url: "/api/notifications/devices",
        method: "DELETE",
        body,
      }),
    }),
  }),
});

export const {
  useNewUserMutation,
  useEditUserMutation,
  useDeleteUserMutation,
  useLazyGetUserQuery,
  useLazyGetAllUsersQuery,
  useLazyAllRolesQuery,
  useGetMyPayoutsQuery,
  useGetShipmentsQuery,
  useChangePasswordMutation,
  useLazyGetStripeUpdateQuery,
  useStripeConnectMutation,
  useGetAllUsersQuery,
  useLazyStripeConnectDashboardQuery,
  useGetVipMembersQuery,
  useRegisterDeviceMutation,
  useUnregisterDeviceMutation,
} = userApi;
