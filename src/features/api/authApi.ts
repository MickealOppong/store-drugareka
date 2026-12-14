import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { TChangePasswordDto } from "../../types/TChangePasswordDto";
import type { TLogin } from "../../types/TLogin";
import type { TRegisterDto } from "../../types/TRegisterDto";
import type { TResponseDto } from "../../types/TResponseDto";



import type { TGoogleLinkAndLoginRequest, TGoogleLinkRequest, TGoogleLoginRequest, TGoogleRegistrationRequest } from "../../types/TGoogleAuths";
import { baseUrl } from "./baseUrl";

export const authApi = createApi({
  reducerPath: "authApi",

  baseQuery: fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers) => {
      const currentLanguage = localStorage.getItem(
        "i18nextLng"
      ) as string;

      headers.set("Accept-Language", currentLanguage);

      return headers;
    },
  }),

  tagTypes: ["wishlists", "shipment", "user", "vip"],

  endpoints: (build) => ({

    addUser: build.mutation<TResponseDto, TRegisterDto>({
      query: (body) => ({
        url: "/api/auth/register",
        method: "POST",
        body,
        headers: {
          "Content-Type": "application/json",
        },
      }),
    }),

    login: build.mutation<TResponseDto, TLogin>({
      query: (body) => ({
        url: "/api/auth/login",
        method: "POST",
        body,
        headers: {
          "Content-Type": "application/json",
        },
      }),
    }),

    // Google login
    googleLogin: build.mutation<
      TResponseDto,
      TGoogleLoginRequest
    >({
      query: (body) => ({
        url: "/api/auth/google",
        method: "POST",
        body,
      }),
    }),

    // Complete Google registration
    googleRegister: build.mutation<
      TResponseDto,
      TGoogleRegistrationRequest
    >({
      query: (body) => ({
        url: "/api/auth/google/register",
        method: "POST",
        body,
      }),
    }),

    // Link Google to an existing Kasoa account
    linkGoogleAccount: build.mutation<
      void,
      TGoogleLinkRequest
    >({
      query: ({ credential, accessToken }) => ({
        url: "/api/auth/google/link",
        method: "POST",
        body: {
          credential,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }),
      invalidatesTags: ["user"],
    }),


    logout: build.mutation<boolean, string>({
      query: (refreshToken) => ({
        url: "/api/auth/logout",
        method: "DELETE",
        params: {
          refreshToken,
        },
        headers: {
          "Content-Type": "application/json",
        },
      }),
      invalidatesTags: ["wishlists", "user"],
    }),

    confirmShipment: build.mutation<boolean, FormData>({
      query: (body) => ({
        url: "/api/seller/shipment/ship",
        method: "POST",
        body,
      }),
      invalidatesTags: ["wishlists"],
    }),

    getSellerShipments: build.query<TResponseDto, string>({
      query: (token) => ({
        url: "/api/seller/shipment/token",
        params: {
          token,
        },
      }),
      providesTags: ["shipment"],
    }),

    ResetPasswordRequest: build.mutation<TResponseDto, string>({
      query: (email) => ({
        url: "/api/auth/reset-password-request",
        params: {
          email,
        },
        method: "POST",
      }),
    }),
    googleLinkAndLogin: build.mutation<
      TResponseDto,
      TGoogleLinkAndLoginRequest
    >({
      query: (request) => ({
        url: "/api/auth/google/link-and-login",
        method: "POST",
        body: request,
      }),
    }),

    changePassword: build.mutation<
      TResponseDto,
      TChangePasswordDto
    >({
      query: (body) => ({
        url: "/api/auth/change-password",
        body,
        method: "PUT",
      }),
    }),
    joinVip: build.mutation<boolean, FormData>({
      query: (body) => ({
        url: `/api/auth/joinVip`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["vip"],
    }),
  }),
});

export const {
  useAddUserMutation,
  useLoginMutation,
  useLogoutMutation,
  useConfirmShipmentMutation,
  useLazyGetSellerShipmentsQuery,
  useResetPasswordRequestMutation,
  useGetSellerShipmentsQuery,
  useChangePasswordMutation,
  useJoinVipMutation,

  // Google authentication
  useGoogleLoginMutation,
  useGoogleRegisterMutation,
  useLinkGoogleAccountMutation,
  useGoogleLinkAndLoginMutation,
} = authApi;