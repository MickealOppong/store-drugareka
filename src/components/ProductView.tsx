import { useState } from "react";
import { FiEdit2, FiSearch, FiTrash2 } from "react-icons/fi";
import { Link, useSearchParams } from "react-router-dom";

import "../css/GenericViewLayout.css";
import { useGetStorelistingsQuery } from "../features/api/itemApi";
import { useDeleteBrandMutation } from "../features/api/transApi";
import { useAppSelector } from "../store";
import type { TListTrans } from "../types/TListTrans";
import { isFetchBaseQueryError } from "../util/util";
import Pagination from "./Pagination";

const ProductView = () => {
  const [searchParams] = useSearchParams();

  const page = Math.max(
    1,
    parseInt(searchParams.get("page") ?? "1", 10) || 1
  );

  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  /**
   * ROLE AUTH CHECK
   */
  const roles = useAppSelector(
    (state) => state.userSlice.roles
  ) ?? [];

  const isAdmin = roles.includes("ROLE_ADMIN");

  /**
   * FETCH PRODUCT LISTINGS
   */
  const {
    data,
    isLoading: productsLoading,
    error,
  } = useGetStorelistingsQuery({
    page,
    size: 50,
  });

  const productListings: TListTrans[] = data?.listings ?? [];

  /**
   * DELETE MUTATION
   */
  const [deleteListing] = useDeleteBrandMutation();

  const handleDelete = async (listingId: number) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Do you want to delete listing "${listingId}"?`
    );

    if (!confirmed) return;

    setDeletingId(listingId);
    setDeleteError(null);

    try {
      await deleteListing(listingId).unwrap();
    } catch (error) {
      console.error("Failed to delete listing:", error);
      setDeleteError("Failed to delete listing. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  /**
   * FILTER PRODUCTS
   */
  const searchTerm = search.trim().toLowerCase();

  const filteredList = productListings.filter((product) =>
    (product.productName ?? "")
      .toLowerCase()
      .includes(searchTerm)
  );

  return (
    <main className="panel-view">

      {/* HEADER */}
      <header
        className="panel-view__header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <span className="panel-view__eyebrow">
            Catalog
          </span>

          <h1 className="panel-view__title">
            All Products
          </h1>

          <p className="panel-view__description">
            Manage products.
          </p>
        </div>
      </header>

      {/* TOOLBAR */}
      <div className="panel-view__toolbar">
        <div className="panel-view__search-wrapper">
          <FiSearch />

          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="panel-view__metrics-counter">
          {filteredList.length}{" "}
          {filteredList.length === 1 ? "product" : "products"}
        </div>
      </div>

      {/* API ERROR */}
      {error && (
        <div className="panel-view__error-box">
          {isFetchBaseQueryError(error)}
        </div>
      )}

      {/* DELETE ERROR */}
      {deleteError && (
        <div className="panel-view__error-box">
          {deleteError}
        </div>
      )}

      {/* TABLE CONTAINER */}
      <section className="panel-view__content-card">

        {productsLoading ? (
          <div className="panel-view__loading-overlay">
            Loading products...
          </div>
        ) : error && !data ? (
          <div className="panel-view__empty-state">
            <div className="panel-view__empty-title">
              Unable to load products
            </div>
            <p>Please try again later.</p>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="panel-view__empty-state">
            <div className="panel-view__empty-title">
              No products
            </div>

            <p>
              {searchTerm
                ? "Nie znaleziono produktów pasujących do wyszukiwania."
                : "Nie utworzono jeszcze żadnych produktów."}
            </p>
          </div>
        ) : (
          <div className="panel-view__scroll-table-container">
            <table className="data-table">

              <thead>
                <tr>
                  <th>Name</th>
                  <th>Nr</th>
                  <th>Description</th>

                  {isAdmin && <th>Seller</th>}

                  <th>Slug</th>
                  <th>Brand</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Product Status</th>
                  <th>Listing Status</th>

                  <th className="data-table__actions-header">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredList.map((product) => (
                  <tr key={product.listingId}>

                    {/* PRODUCT NAME */}
                    <td>
                      <div className="data-table__user-profile">
                        <span className="data-table__avatar-badge">
                          {product.productName
                            ?.charAt(0)
                            .toUpperCase() || "?"}
                        </span>

                        <span className="font-semibold text-main">
                          {product.productName ?? "—"}
                        </span>
                      </div>
                    </td>

                    {/* LISTING ID */}
                    <td>
                      <span className="data-table__text text-muted">
                        #{product.listingId}
                      </span>
                    </td>

                    {/* DESCRIPTION */}
                    <td>
                      <span
                        className="data-table__text text-muted"
                        title={product.productDescription}
                      >
                        {product.productDescription
                          ? product.productDescription.length > 30
                            ? `${product.productDescription.substring(0, 30)}...`
                            : product.productDescription
                          : "—"}
                      </span>
                    </td>

                    {/* SELLER — ADMIN ONLY */}
                    {isAdmin && (
                      <td>
                        <span className="data-table__text text-muted">
                          {product.sellerId ?? "—"}
                        </span>
                      </td>
                    )}

                    {/* SLUG */}
                    <td>
                      <span className="data-table__text text-muted">
                        {product.productSlug ?? "—"}
                      </span>
                    </td>

                    {/* BRAND */}
                    <td>
                      <span className="data-table__text font-semibold">
                        {product.brand ?? "—"}
                      </span>
                    </td>

                    {/* CATEGORY */}
                    <td>
                      <span className="data-table__text">
                        {product.category?.name ?? "—"}
                      </span>
                    </td>

                    {/* PRICE */}
                    <td>
                      <span className="data-table__text font-bold text-primary">
                        {product.newPrice ?? "—"}
                      </span>
                    </td>

                    {/* INVENTORY STATUS */}
                    <td>
                      <span
                        className={`status-badge status-badge--${product.inventoryStatus
                          ?.toLowerCase()
                          .replace(/_/g, "-") ?? "unknown"
                          }`}
                      >
                        {product.inventoryStatus?.replace(/_/g, " ") ?? "—"}
                      </span>
                    </td>

                    {/* LISTING STATUS */}
                    <td>
                      <span
                        className={`status-badge status-badge--${product.listingStatus
                          ?.toLowerCase()
                          .replace(/_/g, "-") ?? "unknown"
                          }`}
                      >
                        {product.listingStatus?.replace(/_/g, " ") ?? "—"}
                      </span>
                    </td>

                    {/* ACTIONS */}
                    <td>
                      <div
                        className="data-table__actions"
                        style={{ gap: "0.5rem" }}
                      >
                        <Link
                          to={`/account/admin/listings/${product.listingId}/edit`}
                          className="data-table__action-link"
                          title="Edytuj"
                        >
                          <FiEdit2 />
                        </Link>

                        <button
                          type="button"
                          className="data-table__action-link"
                          style={{ color: "#e11d48" }}
                          title={
                            deletingId === product.listingId
                              ? "Usuwanie..."
                              : "Usuń"
                          }
                          disabled={deletingId !== null}
                          onClick={() =>
                            handleDelete(product.listingId)
                          }
                        >
                          <FiTrash2 />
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
      {data && (
        <Pagination
          accumulated={data.accumulatedItems}
          page={page}
          totalPage={data.totalPages}
          size={data.pageSize}
          totalElements={data.totalElements}
        />
      )}

    </main>
  );
};

export default ProductView;