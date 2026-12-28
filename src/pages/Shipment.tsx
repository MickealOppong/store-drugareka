import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FiCornerDownLeft,
  FiEdit,
  FiSearch,
  FiTruck,
} from "react-icons/fi";
import { useSearchParams } from "react-router-dom";

import { ShipmentStatusModal } from "../components";
import "../css/GenericViewLayout.css";
import { useGetShipmentsQuery } from "../features/api/userApi";
import type { TShipment } from "../types/TShipment";

const Shipment = () => {
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParamsState] = useSearchParams();
  const { t } = useTranslation();

  /**
   * ACTUAL = outgoing shipments
   * RETURN = return shipments
   */

  const activeTab =
    searchParams.get("type") ||
    localStorage.getItem("tab") ||
    "ACTUAL";

  const activePage = searchParams.get("page") || "1";

  useEffect(() => {
    if (!searchParams.has("type") || !searchParams.has("page")) {
      setSearchParamsState(
        {
          type: activeTab,
          page: activePage,
        },
        { replace: true }
      );
    }
  }, [
    searchParams,
    setSearchParamsState,
    activeTab,
    activePage,
  ]);

  /**
   * Status modal
   */
  const [modalOpen, setModalOpen] = useState(false);

  const [selectedShipment, setSelectedShipment] =
    useState<TShipment | null>(null);

  /**
   * Pagination
   */
  const page = parseInt(
    searchParams.get("page") || "1",
    10
  );

  /**
   * Change between outgoing shipments and returns.
   */
  const handleTabChange = (type: "ACTUAL" | "RETURN") => {
    setSearchParamsState({
      type,
      page: "1",
    });

    setSearch("");
    localStorage.setItem("tab", type);
  };

  /**
   * Fetch shipments.
   */
  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useGetShipmentsQuery(
    {
      page,
      size: 5,
      type: activeTab,
      query: search,
    },
    {
      refetchOnMountOrArgChange: true,
    }
  );

  /**
   * Shipment list.
   */
  const shipments = (data?.shipments as TShipment[]) || [];

  const filteredList = shipments;

  /**
   * Open shipment status modal.
   */
  const openStatusModal = (shipment: TShipment) => {
    setSelectedShipment(shipment);
    setModalOpen(true);
  };

  /**
   * Close shipment status modal.
   */
  const closeStatusModal = () => {
    setModalOpen(false);
    setSelectedShipment(null);
  };

  return (
    <main className="panel-view">

      {/* =================================================
          HEADER
      ================================================== */}

      <header className="panel-view__header">
        <div>
          <span className="panel-view__eyebrow">
            {activeTab === "ACTUAL"
              ? t("shipments.header.eyebrow")
              : t("shipments.header.eyebrow_returns")}
          </span>

          <h1 className="panel-view__title">
            {activeTab === "ACTUAL"
              ? t("shipments.header.title")
              : t("shipments.header.title_returns")}
          </h1>

          <p className="panel-view__description">
            {activeTab === "ACTUAL"
              ? t("shipments.header.description")
              : t("shipments.header.description_returns")}
          </p>
        </div>
      </header>

      {/* =================================================
          TAB SWITCHER
      ================================================== */}

      <div className="panel-view__switcher-wrapper">

        {/* OUTGOING */}

        <button
          type="button"
          className={`panel-view__switch-btn ${activeTab === "ACTUAL"
            ? "panel-view__switch-btn--active"
            : ""
            }`}
          onClick={() => handleTabChange("ACTUAL")}
        >
          <FiTruck />
          {t("shipments.tabs.outgoing")}
        </button>

        {/* RETURNS */}

        <button
          type="button"
          className={`panel-view__switch-btn ${activeTab === "RETURN"
            ? "panel-view__switch-btn--active"
            : ""
            }`}
          onClick={() => handleTabChange("RETURN")}
        >
          <FiCornerDownLeft />
          {t("shipments.tabs.returns")}
        </button>

      </div>

      {/* =================================================
          SEARCH TOOLBAR
      ================================================== */}

      <div className="panel-view__toolbar">

        <div className="panel-view__search-wrapper">
          <FiSearch />

          <input
            type="text"
            placeholder={
              activeTab === "ACTUAL"
                ? t("shipments.toolbar.search_placeholder")
                : t(
                  "shipments.toolbar.search_placeholder_returns"
                )
            }
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className="panel-view__metrics-counter">
          {filteredList.length}{" "}
          {filteredList.length === 1
            ? t("shipments.toolbar.count_singular")
            : t("shipments.toolbar.count_plural")}
        </div>

      </div>

      {/* =================================================
          ERROR
      ================================================== */}

      {isError && (
        <div className="panel-view__error-box">
          {t("shipments.table.error")}
        </div>
      )}

      {/* =================================================
          SHIPMENT TABLE
      ================================================== */}

      <section className="panel-view__content-card">

        {isLoading ? (

          <div className="panel-view__loading-overlay">
            {t("shipments.table.loading")}
          </div>

        ) : filteredList.length === 0 ? (

          <div className="panel-view__empty-state">

            <div className="panel-view__empty-title">
              {activeTab === "ACTUAL"
                ? t("shipments.empty.title")
                : t("shipments.empty.title_returns")}
            </div>

            <p>
              {search
                ? t("shipments.empty.search_desc")
                : activeTab === "ACTUAL"
                  ? t("shipments.empty.default_desc")
                  : t("shipments.empty.default_desc_returns")}
            </p>

          </div>

        ) : (

          <div className="panel-view__scroll-table-container">

            <table className="data-table">

              <thead>
                <tr>

                  <th>
                    {t("shipments.table.headers.order")}
                  </th>

                  <th>
                    {activeTab === "ACTUAL"
                      ? t("shipments.table.headers.seller")
                      : t(
                        "shipments.table.headers.buyer_returning"
                      )}
                  </th>

                  <th>
                    {activeTab === "ACTUAL"
                      ? t("shipments.table.headers.collection_address")
                      : t(
                        "shipments.table.headers.return_address"
                      )}
                  </th>

                  <th>
                    {activeTab === "ACTUAL"
                      ? t("shipments.table.headers.address")
                      : t(
                        "shipments.table.headers.return_address"
                      )}
                  </th>

                  {/* SHIPPING COST PAYER */}

                  <th>
                    {t(
                      "shipments.table.headers.shipping_cost_payer"
                    )}
                  </th>

                  {/* SHIPPING METHOD */}

                  <th>
                    {t(
                      "shipments.table.headers.shipping_method"
                    )}
                  </th>

                  <th>
                    {t(
                      "shipments.table.headers.tracking_number"
                    )}
                  </th>

                  <th>
                    {t(
                      "shipments.table.headers.confirmation_status"
                    )}
                  </th>

                  <th>
                    {t("shipments.table.headers.size")}
                  </th>

                  <th>
                    {activeTab === "ACTUAL"
                      ? t(
                        "shipments.table.headers.shipped_at"
                      )
                      : t(
                        "shipments.table.headers.shipped_at_return"
                      )}
                  </th>

                  <th>
                    {activeTab === "ACTUAL"
                      ? t(
                        "shipments.table.headers.delivered_at"
                      )
                      : t(
                        "shipments.table.headers.delivered_at_return"
                      )}
                  </th>

                  <th>
                    {t("shipments.table.headers.status")}
                  </th>

                  <th className="data-table__actions-header">
                    {t("shipments.table.headers.action")}
                  </th>

                </tr>
              </thead>

              <tbody>

                {filteredList.map((item) => {

                  const normalizedStatusClass =
                    item.status
                      ?.toLowerCase()
                      .replace(/_/g, "-") || "";

                  const shippingCostPayer =
                    item.shippingCostPayer
                      ?.trim()
                      .toUpperCase() || "";

                  const shippingMethod =
                    item.shippingMethod
                      ?.trim()
                      .toLowerCase() || "";

                  const isPersonalPickup =
                    shippingMethod === "personal_pickup";

                  const isSellerManaged =
                    activeTab === "ACTUAL" &&
                    shippingCostPayer === "SELLER" &&
                    !isPersonalPickup;

                  return (

                    <tr key={item.id}>

                      {/* ORDER */}

                      <td>
                        <span className="data-table__text font-semibold text-main">
                          #{item.orderNumber}
                        </span>
                      </td>

                      {/* SELLER / BUYER */}

                      <td>
                        <span className="data-table__text text-muted">
                          {item.seller
                            ? t(
                              `shipments.${item.seller
                                .replace(" ", "_")
                                .toLowerCase()}`,
                              {
                                defaultValue: item.seller,
                              }
                            )
                            : "-"}
                        </span>
                      </td>

                      {/* ADDRESS */}
                      <td>
                        <span className="data-table__text data-table__text--wrap">
                          {item.collectionAddress || "-"}
                        </span>
                      </td>
                      {
                        !isPersonalPickup && <td>
                          <span className="data-table__text data-table__text--wrap">
                            {item.deliveryAddress || "-"}
                          </span>
                        </td>
                      }



                      {/* SHIPPING COST PAYER */}

                      <td>
                        <span className="data-table__text data-table__text--wrap">
                          {isPersonalPickup
                            ? "-"
                            : shippingCostPayer
                              ? t(
                                `shipments.shipping_cost_payer.${shippingCostPayer.toLowerCase()}`,
                                {
                                  defaultValue:
                                    shippingCostPayer,
                                }
                              )
                              : "-"}
                        </span>
                      </td>

                      {/* SHIPPING METHOD */}

                      <td>
                        <span className="data-table__text data-table__text--wrap">
                          {isSellerManaged
                            ? t(
                              "shipments.shipping_method.seller_managed"
                            )
                            : shippingMethod
                              ? t(
                                `shipments.shipping_method.${shippingMethod}`,
                                {
                                  defaultValue:
                                    item.shippingMethod,
                                }
                              )
                              : "-"}
                        </span>
                      </td>

                      {/* TRACKING NUMBER */}

                      <td>
                        <span className="data-table__text data-table__text--wrap">
                          {item.trackingNumber || "-"}
                        </span>
                      </td>

                      {/* CONFIRMATION STATUS */}

                      <td>
                        <span className="data-table__text data-table__text--wrap">
                          {item.confirmationStatus
                            ? t(
                              `shipments.${item.confirmationStatus.toLowerCase()}`,
                              "-"
                            )
                            : "-"}
                        </span>
                      </td>

                      {/* ITEM SIZE */}

                      <td>
                        {item.itemSize && (
                          <span className="data-table__text data-table__text--wrap">
                            {t(
                              `add_listing.fields.cargo_sizes.item_size.${item.itemSize.toLowerCase()}`
                            )}
                          </span>
                        )}
                      </td>

                      {/* SHIPPED AT */}

                      <td>
                        <span className="data-table__text text-muted">
                          {item.shippedAt
                            ? new Date(
                              item.shippedAt
                            ).toLocaleDateString("pl-PL")
                            : "-"}
                        </span>
                      </td>

                      {/* DELIVERED AT */}

                      <td>
                        <span className="data-table__text text-muted">
                          {item.deliveredAt
                            ? new Date(
                              item.deliveredAt
                            ).toLocaleDateString("pl-PL")
                            : "-"}
                        </span>
                      </td>

                      {/* STATUS */}

                      <td>
                        <span
                          className={`status-badge status-badge--${normalizedStatusClass}`}
                        >
                          {t(
                            `buyer_view.table.statuses.${item.status?.toLowerCase()}`
                          )}
                        </span>
                      </td>

                      {/* ACTION */}

                      <td>
                        <button
                          type="button"
                          className="data-table__action-link"
                          title={t(
                            "shipments.actions.edit_hint"
                          )}
                          onClick={() =>
                            openStatusModal(item)
                          }
                        >
                          <FiEdit />
                        </button>
                      </td>

                    </tr>

                  );
                })}

              </tbody>

            </table>

          </div>

        )}

      </section>

      {/* =================================================
          SHIPMENT STATUS MODAL
      ================================================== */}

      {
        modalOpen && selectedShipment && (
          <ShipmentStatusModal
            shipment={selectedShipment}
            onClose={closeStatusModal}
            onSaveSuccess={() => {
              closeStatusModal();
              refetch();
            }}
            type={activeTab}
          />
        )
      }

    </main >
  );
};

export default Shipment;