
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import type { TServiceInvoiceDto } from "../../types/TServiceInvoiceDto";
import { CookieService } from "../../util/util";
import { baseUrl } from "./baseUrl";

interface InvoicePageResponse {
  invoiceList: TServiceInvoiceDto[];
  page?: number;
  totalPages: number;
  totalElements: number;
  pageSize: number;
  accumulatedItems: number;
}

interface InvoiceDateRange {
  startDate: string;
  endDate: string;
}

interface InvoiceListRequest extends InvoiceDateRange {
  page: number;
  size: number;
}

interface InvoiceExportRequest {
  invoiceIds: number[];
}

interface CustomerInvoicePdfRequest {
  invoiceId: number;
  download?: boolean;
}

export const invoiceApi = createApi({
  reducerPath: "invoiceApi",

  baseQuery: fetchBaseQuery({
    baseUrl,

    prepareHeaders: (headers) => {
      const token = CookieService.get("tk") ?? "";

      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      const currentLanguage =
        localStorage.getItem("i18nextLng") || "pl";

      headers.set("Accept-Language", currentLanguage);

      return headers;
    },
  }),

  tagTypes: ["invoices"],

  endpoints: (build) => ({
    // ADMIN INVOICES
    getAllInvoices: build.query<
      InvoicePageResponse,
      InvoiceListRequest
    >({
      query: ({ startDate, endDate, page, size }) => ({
        url: "/api/admin/invoices",
        params: {
          startDate,
          endDate,
          page: page - 1,
          size,
        },
      }),
      providesTags: ["invoices"],
    }),

    // CUSTOMER'S OWN INVOICES
    getCustomerInvoices: build.query<
      InvoicePageResponse,
      InvoiceListRequest
    >({
      query: ({ startDate, endDate, page, size }) => ({
        url: "/api/invoices",
        params: {
          startDate,
          endDate,
          page: page - 1,
          size,
        },
      }),
      providesTags: ["invoices"],
    }),

    // ADMIN PDF
    downloadInvoicePdf: build.mutation<Blob, number>({
      query: (invoiceId) => ({
        url: `/api/admin/invoices/${invoiceId}/pdf`,
        method: "GET",
        responseHandler: async (response) => response.blob(),
      }),
    }),

    // CUSTOMER PDF: PREVIEW OR DOWNLOAD
    downloadCustomerInvoicePdf: build.mutation<
      Blob,
      CustomerInvoicePdfRequest
    >({
      query: ({ invoiceId, download = false }) => ({
        url: `/api/invoices/${invoiceId}/pdf`,
        method: "GET",
        params: {
          download,
        },
        responseHandler: async (response) => response.blob(),
      }),
    }),

    // ADMIN CSV EXPORT
    exportInvoicesCsv: build.mutation<
      Blob,
      InvoiceExportRequest
    >({
      query: (request) => ({
        url: "/api/admin/invoices/export/csv",
        method: "POST",
        body: request,
        responseHandler: async (response) => response.blob(),
      }),
    }),

    // ADMIN EXCEL EXPORT
    exportInvoicesExcel: build.mutation<
      Blob,
      InvoiceExportRequest
    >({
      query: (request) => ({
        url: "/api/admin/invoices/export/excel",
        method: "POST",
        body: request,
        responseHandler: async (response) => response.blob(),
      }),
    }),
  }),
});

export const {
  useGetAllInvoicesQuery,
  useLazyGetAllInvoicesQuery,
  useGetCustomerInvoicesQuery,
  useLazyGetCustomerInvoicesQuery,
  useDownloadInvoicePdfMutation,
  useDownloadCustomerInvoicePdfMutation,
  useExportInvoicesCsvMutation,
  useExportInvoicesExcelMutation,
} = invoiceApi;
