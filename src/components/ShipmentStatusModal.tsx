import React, { useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  FiCalendar,
  FiLock,
  FiMessageSquare,
  FiSave,
  FiTruck,
  FiX,
} from "react-icons/fi";
import "../css/ShipmentStatusModal.css";
import {
  useUpdateReturnShipmentStatusMutation,
  useUpdateShipmentStatusMutation,
} from "../features/api/itemApi";
import type { TResponseDto } from "../types/TResponseDto";
import type { TShipment } from "../types/TShipment";

interface ShipmentStatusModalProps {
  shipment: TShipment;
  onClose: () => void;
  onSaveSuccess: () => void;
  type: string;
}

export interface ShipmentRequest {
  status: string;
  shipmentId: number;
  comment: string;
  trackingNumber: string;
  createdAt: string;
  code: string;
}


const SHIPMENT_STATUSES = [
  "AWAITING_SHIPMENT",
  "SHIPPED",
  "DELIVERED",
  "RETURNED",
  "CREATED",
  "REJECTED",
] as const;

const ShipmentStatusModal: React.FC<ShipmentStatusModalProps> = ({
  shipment,
  onClose,
  onSaveSuccess,
  type,
}) => {
  const { t } = useTranslation();

  const [updateShipmentStatus, { isLoading: isSaving }] =
    useUpdateShipmentStatusMutation();

  const [updateReturnShipmentStatus, { isLoading: isReturnSaving }] =
    useUpdateReturnShipmentStatusMutation();

  const [status, setStatus] = useState<string>(shipment.status || "");

  const [trackingNumber, setTrackingNumber] = useState<string>(
    shipment.trackingNumber || ""
  );

  const [comment, setComment] = useState<string>(shipment.comment || "");
  const [code, setCode] = useState<string>("");

  const [createdAt, setCreatedAt] = useState<string>(
    shipment.shippedAt
      ? new Date(shipment.shippedAt).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0]
  );

  const [errorLog, setErrorLog] = useState<string>("");

  const isCreatedOrAwaiting =
    status === "CREATED" || status === "AWAITING_SHIPMENT";

  const isPersonalPickup =
    shipment.shippingMethod?.toLowerCase() === "personal_pickup";

  const requiresCollectionCode =
    type === "ACTUAL" &&
    isPersonalPickup &&
    status === "DELIVERED";

  const isCurrentlyProcessing = isSaving || isReturnSaving;

  const handleFormSubmit = async (e: ChangeEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!status || isCurrentlyProcessing) return;

    setErrorLog("");

    if (!isCreatedOrAwaiting && !createdAt) {
      setErrorLog(t("logistics_modal.validation.date_required"));
      return;
    }

    if (requiresCollectionCode && !/^\d{6}$/.test(code.trim())) {
      setErrorLog(
        t("logistics_modal.validation.collection_code_required", {
          defaultValue: "Enter the valid 6-digit collection code.",
        })
      );
      return;
    }

    const requestPayload: ShipmentRequest = {
      status,
      shipmentId: shipment.id,
      comment,
      trackingNumber,
      createdAt,
      code: code.trim(),
    };

    try {
      let response;

      if (type === "ACTUAL") {
        response = await updateShipmentStatus(requestPayload);
      } else if (type === "RETURN") {
        response = await updateReturnShipmentStatus(requestPayload);
      } else {
        setErrorLog(t("logistics_modal.validation.server_error"));
        return;
      }

      console.log(response);

      if (!response || "error" in response) {
        const errorData =
          response && "error" in response ? response.error : null;

        console.error("Shipment update error:", errorData, response);

        const serverResponse = (errorData as any)?.data;

        setErrorLog(
          serverResponse?.message ||
          t("logistics_modal.validation.server_error")
        );

        return;
      }

      const result: TResponseDto | void = response.data;

      console.log("Shipment update ResponseDto:", result);

      if (result?.data !== true) {
        setErrorLog(
          result?.message ||
          t("logistics_modal.validation.server_error")
        );
        return;
      }

      onSaveSuccess();
    } catch (error) {
      console.error("Failed to commit status updates:", error);

      setErrorLog(t("logistics_modal.validation.network_error"));
    }
  };

  return (
    <div
      className="mn-backdrop mn-backdrop--modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isCurrentlyProcessing) {
          onClose();
        }
      }}
    >
      <div className="logistics-modal" role="dialog" aria-modal="true">
        <div className="logistics-modal__header">
          <div className="logistics-modal__title-group">
            <h3 className="logistics-modal__title">
              {t("logistics_modal.header.title", { id: shipment.id })}
            </h3>

            <span className="logistics-modal__subtitle">
              {t(
                `logistics_modal.header.${shipment.seller
                  .replace(" ", "_")
                  .toLowerCase()}`
              )}
            </span>
          </div>

          <button
            type="button"
            className="logistics-modal__close-btn"
            onClick={onClose}
            disabled={isCurrentlyProcessing}
            aria-label="Close"
          >
            <FiX />
          </button>
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="logistics-modal__form"
        >
          {errorLog && (
            <div className="panel-view__error-box logistics-modal__error">
              {errorLog}
            </div>
          )}

          <div className="logistics-modal__fields-group">
            <div className="logistics-modal__field">
              <label
                htmlFor="modal-shipment-status"
                className="logistics-modal__label"
              >
                {t("logistics_modal.fields.status_label")}
              </label>

              <select
                id="modal-shipment-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="logistics-modal__select"
                disabled={isCurrentlyProcessing}
              >
                <option value="" disabled>
                  {t("logistics_modal.fields.select_placeholder")}
                </option>

                {SHIPMENT_STATUSES.map((stateOption) => (
                  <option key={stateOption} value={stateOption}>
                    {t(
                      `logistics_modal.statuses.${stateOption.toLowerCase()}`,
                      {
                        defaultValue: stateOption.replace(/_/g, " "),
                      }
                    )}
                  </option>
                ))}
              </select>
            </div>

            {requiresCollectionCode && (
              <div className="logistics-modal__field">
                <label
                  htmlFor="modal-collection-code"
                  className="logistics-modal__label logistics-modal__label--icon"
                >
                  <FiLock />
                  {t("logistics_modal.fields.collection_code_label", {
                    defaultValue: "Collection confirmation PIN",
                  })}
                  <span style={{ color: "#E36B53" }}> *</span>
                </label>

                <input
                  id="modal-collection-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  placeholder={t(
                    "logistics_modal.fields.collection_code_placeholder",
                    { defaultValue: "Enter 6-digit PIN" }
                  )}
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="logistics-modal__input"
                  disabled={isCurrentlyProcessing}
                  required
                />
              </div>
            )}

            {!isCreatedOrAwaiting && status && (
              <>
                <div className="logistics-modal__field">
                  <label
                    htmlFor="modal-shipped-date"
                    className="logistics-modal__label logistics-modal__label--icon"
                  >
                    <FiCalendar />
                    {t("logistics_modal.fields.date_label")}
                    <span style={{ color: "#E36B53" }}> *</span>
                  </label>

                  <input
                    id="modal-shipped-date"
                    type="date"
                    value={createdAt}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setCreatedAt(e.target.value)}
                    className="logistics-modal__input"
                    disabled={isCurrentlyProcessing}
                  />
                </div>

                {!isPersonalPickup && (
                  <div className="logistics-modal__field">
                    <label
                      htmlFor="modal-tracking-number"
                      className="logistics-modal__label logistics-modal__label--icon"
                    >
                      <FiTruck />
                      {t("logistics_modal.fields.tracking_label")}

                      {status === "SHIPPED" && (
                        <span style={{ color: "#E36B53" }}> *</span>
                      )}
                    </label>

                    <input
                      id="modal-tracking-number"
                      type="text"
                      placeholder={t(
                        "logistics_modal.fields.tracking_placeholder"
                      )}
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      className="logistics-modal__input"
                      disabled={isCurrentlyProcessing}
                    />
                  </div>
                )}
              </>
            )}

            <div className="logistics-modal__field">
              <label
                htmlFor="modal-shipment-notes"
                className="logistics-modal__label logistics-modal__label--icon"
              >
                <FiMessageSquare />
                {t("logistics_modal.fields.comment_label")}
              </label>

              <textarea
                id="modal-shipment-notes"
                rows={3}
                placeholder={t(
                  "logistics_modal.fields.comment_placeholder"
                )}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="logistics-modal__textarea"
                disabled={isCurrentlyProcessing}
              />
            </div>
          </div>

          <div className="logistics-modal__footer">
            <button
              type="button"
              className="data-table__action-link logistics-modal__btn-cancel"
              onClick={onClose}
              disabled={isCurrentlyProcessing}
            >
              {t("logistics_modal.actions.cancel")}
            </button>

            <button
              type="submit"
              disabled={!status || isCurrentlyProcessing}
              className="cart-address-save-btn logistics-modal__btn-save"
            >
              <FiSave />

              <span>
                {isCurrentlyProcessing
                  ? t("logistics_modal.validation.saving")
                  : t("logistics_modal.actions.save")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ShipmentStatusModal;