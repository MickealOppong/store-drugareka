
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FiDownload,
  FiEye,
  FiFileText,
  FiRefreshCw,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useSearchParams } from "react-router-dom";

import { Loading, Pagination } from "../components";
import "../css/GenericViewLayout.css";
import {
  useDownloadCustomerInvoicePdfMutation,
  useGetCustomerInvoicesQuery,
} from "../features/api/InvoiceApi";
import type { TServiceInvoiceDto } from "../types/TServiceInvoiceDto";

const UserInvoiceView = () => {
  const { t, i18n } = useTranslation();

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [previewInvoiceNumber, setPreviewInvoiceNumber] =
    useState<string | null>(null);

  const [searchParams] = useSearchParams();

  const page = Math.max(
    1,
    Number(searchParams.get("page") || "1")
  );

  const currentLanguage =
    i18n.resolvedLanguage || i18n.language || "pl";

  // The application uses "tw" as a language code, which is not
  // a standard Intl locale. Use English formatting as a fallback.
  const locale = currentLanguage.toLowerCase().startsWith("pl")
    ? "pl-PL"
    : currentLanguage.toLowerCase().startsWith("de")
      ? "de-DE"
      : currentLanguage.toLowerCase().startsWith("fr")
        ? "fr-FR"
        : "en-GB";

  const getCurrentDate = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getFirstDayOfMonth = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    return `${year}-${month}-01`;
  };

  const [startDate, setStartDate] = useState(getFirstDayOfMonth);
  const [endDate, setEndDate] = useState(getCurrentDate);

  // =========================================================
  // RTK QUERY
  // =========================================================

  const {
    data,
    isLoading,
    isFetching,
    refetch,
  } = useGetCustomerInvoicesQuery({
    startDate,
    endDate,
    page,
    size: 20,
  });
  console.log(data);


  const [
    downloadCustomerInvoicePdf,
    { isLoading: isPdfLoading },
  ] = useDownloadCustomerInvoicePdfMutation();

  const invoices = data?.invoiceList ?? [];

  // =========================================================
  // PDF OBJECT URL CLEANUP
  // =========================================================

  useEffect(() => {
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [pdfUrl]);

  // =========================================================
  // SEARCH FILTER
  // =========================================================

  const filteredInvoices = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return invoices;
    }

    return invoices.filter((invoice: TServiceInvoiceDto) => {
      const searchableFields = [
        invoice.invoiceNumber,
        invoice.description,
        invoice.status,
        invoice.currency,
      ];

      return searchableFields.some((value) =>
        value?.toLowerCase().includes(term)
      );
    });
  }, [invoices, search]);

  // =========================================================
  // FORMATTERS
  // =========================================================

  const formatMoney = (
    amount: number,
    currency: string
  ): string => {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currency || "PLN",
      }).format(amount ?? 0);
    } catch {
      return `${(amount ?? 0).toFixed(2)} ${currency || "PLN"}`;
    }
  };

  const formatDate = (value?: string): string => {
    if (!value) {
      return "—";
    }

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return new Intl.DateTimeFormat(locale).format(date);
  };

  const getApiError = (
    err: unknown,
    fallback: string
  ): string => {
    const apiError = err as {
      data?: {
        message?: string;
        error?: string;
      };
      error?: string;
      message?: string;
    };

    return (
      apiError.data?.message ||
      apiError.data?.error ||
      apiError.message ||
      apiError.error ||
      fallback
    );
  };

  // =========================================================
  // CREATE PDF OBJECT URL
  // =========================================================

  const createPdfUrl = (blob: Blob): string => {
    const pdfBlob = new Blob([blob], {
      type: "application/pdf",
    });

    return URL.createObjectURL(pdfBlob);
  };

  // =========================================================
  // PREVIEW PDF
  // =========================================================

  const handlePdfPreview = async (
    invoice: TServiceInvoiceDto
  ) => {
    setError("");
    setSuccess("");

    try {
      const blob = await downloadCustomerInvoicePdf({
        invoiceId: invoice.id,
        download: false,
      }).unwrap();

      const url = createPdfUrl(blob);

      setPdfUrl(url);
      setPreviewInvoiceNumber(invoice.invoiceNumber);
    } catch (err) {
      setError(
        getApiError(
          err,
          t("invoiceView.errors.preview")
        )
      );
    }
  };

  // =========================================================
  // DOWNLOAD PDF
  // =========================================================

  const handlePdfDownload = async (
    invoice: TServiceInvoiceDto
  ) => {
    setError("");
    setSuccess("");

    try {
      const blob = await downloadCustomerInvoicePdf({
        invoiceId: invoice.id,
        download: true,
      }).unwrap();

      const url = createPdfUrl(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `${invoice.invoiceNumber}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);

      setSuccess(
        t("invoiceView.messages.downloadSuccess", {
          invoiceNumber: invoice.invoiceNumber,
        })
      );
    } catch (err) {
      setError(
        getApiError(
          err,
          t("invoiceView.errors.download")
        )
      );
    }
  };

  // =========================================================
  // CLOSE PDF PREVIEW
  // =========================================================

  const closePdfPreview = () => {
    setPdfUrl(null);
    setPreviewInvoiceNumber(null);
  };

  // =========================================================
  // DATE VALIDATION
  // =========================================================

  const invalidDateRange =
    !startDate ||
    !endDate ||
    startDate > endDate;

  // =========================================================
  // INITIAL LOADING
  // =========================================================

  if (isLoading) {
    return <Loading />;
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <main className="panel-view">

      {/* HEADER */}

      <header
        className="panel-view__header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <span className="panel-view__eyebrow">
            {t("invoiceView.account")}
          </span>

          <h1 className="panel-view__title">
            {t("invoiceView.title")}
          </h1>

          <p className="panel-view__description">
            {t("invoiceView.subtitle")}
          </p>
        </div>

        <button
          type="button"
          className="data-table__action-link"
          onClick={() => refetch()}
          disabled={isFetching}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            padding: "0 1rem",
            width: "auto",
            minWidth: "120px",
            height: "40px",
            borderRadius: "12px",
            fontWeight: 600,
          }}
        >
          <FiRefreshCw />
          {isFetching
            ? t("invoiceView.refreshing")
            : t("invoiceView.refresh")}
        </button>
      </header>

      {/* INVOICE FILTERS */}

      <section
        className="panel-view__content-card"
        style={{
          padding: "1.25rem",
          marginBottom: "1rem",
        }}
      >
        <div style={{ marginBottom: "1rem" }}>
          <h2
            style={{
              margin: 0,
              fontSize: "1.05rem",
              color: "inherit",
            }}
          >
            {t("invoiceView.period")}
          </h2>

          <p
            className="panel-view__description"
            style={{ marginTop: "0.35rem" }}
          >
            {t("invoiceView.periodDescription")}
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "end",
            gap: "0.75rem",
          }}
        >
          <div style={{ flex: "1 1 170px" }}>
            <label
              htmlFor="invoiceStartDate"
              style={{
                display: "block",
                marginBottom: "0.4rem",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              {t("invoiceView.from")}
            </label>

            <input
              id="invoiceStartDate"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => {
                setStartDate(event.target.value);
                setError("");
                setSuccess("");
              }}
              style={{
                width: "100%",
                minHeight: "42px",
                padding: "0.6rem",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
              }}
            />
          </div>

          <div style={{ flex: "1 1 170px" }}>
            <label
              htmlFor="invoiceEndDate"
              style={{
                display: "block",
                marginBottom: "0.4rem",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              {t("invoiceView.to")}
            </label>

            <input
              id="invoiceEndDate"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => {
                setEndDate(event.target.value);
                setError("");
                setSuccess("");
              }}
              style={{
                width: "100%",
                minHeight: "42px",
                padding: "0.6rem",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
              }}
            />
          </div>
        </div>
      </section>

      {/* FEEDBACK */}

      {error && (
        <div
          className="panel-view__error-box"
          role="alert"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            padding: "0.85rem 1rem",
            marginBottom: "1rem",
            borderRadius: "8px",
            background: "#ecfdf5",
            color: "#166534",
            border: "1px solid #bbf7d0",
          }}
        >
          {success}
        </div>
      )}

      {/* INVOICE TOOLBAR */}

      <div className="panel-view__toolbar">
        <div className="panel-view__search-wrapper">
          <FiSearch />

          <input
            type="text"
            placeholder={t("invoiceView.searchPlaceholder")}
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className="panel-view__metrics-counter">
          {t("invoiceView.invoiceCount", {
            count: data?.totalElements ?? 0,
          })}
        </div>
      </div>

      {/* INVOICE TABLE */}

      <section className="panel-view__content-card">
        {isFetching && (
          <div
            className="panel-view__loading-overlay"
            style={{ padding: "0.75rem" }}
          >
            {t("invoiceView.updating")}
          </div>
        )}

        {filteredInvoices.length === 0 ? (
          <div className="panel-view__empty-state">
            <div className="panel-view__empty-title">
              {t("invoiceView.empty.title")}
            </div>

            <p>
              {search
                ? t("invoiceView.empty.search")
                : invalidDateRange
                  ? t("invoiceView.empty.invalidDateRange")
                  : t("invoiceView.empty.period")}
            </p>
          </div>
        ) : (
          <div className="panel-view__scroll-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("invoiceView.table.invoiceNumber")}</th>
                  <th>{t("invoiceView.table.order_number")}</th>
                  <th>{t("invoiceView.table.issueDate")}</th>
                  <th>{t("invoiceView.table.serviceDate")}</th>
                  <th>{t("invoiceView.table.description")}</th>
                  <th>{t("invoiceView.table.netAmount")}</th>
                  <th>{t("invoiceView.table.vat")}</th>
                  <th>{t("invoiceView.table.grossAmount")}</th>
                  <th>{t("invoiceView.table.currency")}</th>
                  <th>{t("invoiceView.table.status")}</th>

                  <th className="data-table__actions-header">
                    {t("invoiceView.table.actions")}
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredInvoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                        }}
                      >
                        <FiFileText />

                        <strong>
                          {invoice.invoiceNumber}
                        </strong>
                      </div>
                    </td>
                    <td>
                      {invoice.orderNumber}
                    </td>
                    <td>
                      {formatDate(invoice.issueDate)}
                    </td>

                    <td>
                      {formatDate(invoice.serviceDate)}
                    </td>

                    <td>
                      {invoice.description || "—"}
                    </td>

                    <td>
                      {formatMoney(
                        invoice.netAmount,
                        invoice.currency
                      )}
                    </td>

                    <td>
                      {invoice.vatRate}% (
                      {formatMoney(
                        invoice.vatAmount,
                        invoice.currency
                      )}
                      )
                    </td>

                    <td>
                      <strong>
                        {formatMoney(
                          invoice.grossAmount,
                          invoice.currency
                        )}
                      </strong>
                    </td>

                    <td>{invoice.currency}</td>

                    <td>
                      <span className="status-badge status-badge--active">
                        {invoice.status || "ISSUED"}
                      </span>
                    </td>

                    <td>
                      <div
                        className="data-table__actions"
                        style={{ gap: "0.5rem" }}
                      >
                        <button
                          type="button"
                          className="data-table__action-link"
                          title={t("invoiceView.preview")}
                          aria-label={t(
                            "invoiceView.previewAria",
                            { invoiceNumber: invoice.invoiceNumber }
                          )}
                          disabled={isPdfLoading}
                          onClick={() =>
                            handlePdfPreview(invoice)
                          }
                        >
                          <FiEye />
                        </button>

                        <button
                          type="button"
                          className="data-table__action-link"
                          title={t("invoiceView.download")}
                          aria-label={t(
                            "invoiceView.downloadAria",
                            { invoiceNumber: invoice.invoiceNumber }
                          )}
                          disabled={isPdfLoading}
                          onClick={() =>
                            handlePdfDownload(invoice)
                          }
                        >
                          <FiDownload />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* PAGINATION */}

      {data && data.totalPages > 1 && (
        <Pagination
          accumulated={data.accumulatedItems}
          page={page}
          totalPage={data.totalPages}
          size={data.pageSize}
          totalElements={data.totalElements}
        />
      )}

      {/* PDF PREVIEW MODAL */}

      {pdfUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("invoiceView.previewDialog", {
            invoiceNumber: previewInvoiceNumber,
          })}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closePdfPreview();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
            background: "rgba(0, 0, 0, 0.7)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "min(1100px, 100%)",
              height: "90vh",
              background: "#fff",
              borderRadius: "10px",
              overflow: "hidden",
              boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                padding: "0.75rem 1rem",
                borderBottom: "1px solid #ddd",
                color: "#111827",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  minWidth: 0,
                }}
              >
                <FiFileText />

                <strong
                  style={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {previewInvoiceNumber}
                </strong>
              </div>

              <button
                type="button"
                onClick={closePdfPreview}
                aria-label={t("invoiceView.closePreview")}
                title={t("invoiceView.closePreview")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "36px",
                  height: "36px",
                  flexShrink: 0,
                  border: "none",
                  borderRadius: "6px",
                  background: "#f3f4f6",
                  color: "#111827",
                  cursor: "pointer",
                }}
              >
                <FiX size={20} />
              </button>
            </div>

            <iframe
              src={pdfUrl}
              title={t("invoiceView.previewDialog", {
                invoiceNumber: previewInvoiceNumber,
              })}
              style={{
                flex: 1,
                width: "100%",
                border: 0,
              }}
            />
          </div>
        </div>
      )}
    </main>
  );
};

export default UserInvoiceView;
