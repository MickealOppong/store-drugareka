import { useEffect, useMemo, useRef, useState } from "react";
import { FiChevronDown, FiPackage, FiSearch } from "react-icons/fi";

import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Loading, Pagination } from "../components";
import { CollectionCityFilter } from "../components/CollectionCityFilter";
import CookieBanner from "../components/CookieBanner";
import { ErrorToast } from "../components/ErrorTaost";
import Footer from "../components/Footer";
import ProductListing from "../components/ProductListing";
import SEO from "../components/SEO";
import ShopBanner from "../components/ShopBanner";
import "../css/Shop.css";
import {
  useAddWishListMutation,
  useGetWishListsQuery,
} from "../features/api/itemApi";
import {
  useGetAllParentCategoriesQuery,
  useGetStoreListingsFeedQuery,
} from "../features/api/storeApi";
import { useAddToCart } from "../hooks/useAddTocart";
import { useRecentViews } from "../hooks/useRecentViews";
import { useAppSelector } from "../store";
import type { TQueryDto } from "../types/TQueryDto";
import { trackEvent } from "../util/analytics";
import { sanitizeCategoryKey } from "../util/util";

const Shop = () => {
  //translation hook
  const { t } = useTranslation();

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addItemToCart, isLoading: addCartLoading, error } = useAddToCart();
  const { addView } = useRecentViews();

  const { search, pathname } = useLocation();

  //GENERIC SEARCH
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // 1. Core State Trackers synchronized natively with standard parameters
  const [sort, setSort] = useState<string>("newest");

  //default city and region from localStorage
  /*
  const default_city = localStorage.getItem('default-city') || ''
  const default_region = localStorage.getItem('default-region')||""
    const default_toggle= localStorage.getItem('isCollection-toggle') || ''
    */


  // Safely extract the default active category from URL line, falling back to global state
  const page = parseInt(searchParams.get("page") || "1", 10);
  const selectedCategory = searchParams.get("category") || "all";
  const condition = searchParams.get("condition") || "";
  const selectedCollectionCity = searchParams.get("collectionCity") || ''
  const region = searchParams.get("region") || ''
  const isCollectionAvailable =
    searchParams.get("isCollectionAvailable")


  const queryDto: TQueryDto = {
    category: selectedCategory,
    collectionCity: selectedCollectionCity,
    isCollectionAvailable: isCollectionAvailable === "true" ? true : false,
    search: debouncedSearch,
    condition,
    region,
    page,
    size: 50,
  };

  // Replaced useLazy Query hooks entirely. These automatically trigger an optimized
  // backend network fetch pass the split second a user mounts or lands on this route path!
  const { data, currentData, isFetching, isError, isLoading: isProductsLoading } = useGetStoreListingsFeedQuery(
    queryDto,
    { refetchOnFocus: true, refetchOnMountOrArgChange: true },
  );
  const lastSearch = useRef("");
  const pendingSearch = useRef(false);
  useEffect(() => {
    if (lastSearch.current !== debouncedSearch) {
      lastSearch.current = debouncedSearch;
      pendingSearch.current = Boolean(debouncedSearch);
      if (pendingSearch.current) trackEvent("product_searched", { searchTerm: debouncedSearch });
    }
    if (pendingSearch.current && !isFetching && !isError && currentData) {
      pendingSearch.current = false;
      if (currentData.totalElements === 0) trackEvent("search_no_results", { searchTerm: debouncedSearch });
    }
  }, [debouncedSearch, currentData, isFetching, isError]);
  const products = data?.listings || [];

  const { data: categories = [] } = useGetAllParentCategoriesQuery();

  const { data: wishlist = [] } = useGetWishListsQuery();
  const wishlists = wishlist.map((item) => item.listingId);

  const [addToWish] = useAddWishListMutation();
  const { email, sellerId: sellerProfileId } = useAppSelector(
    (state) => state.userSlice,
  );

  // ==========================================================================
  // HIGH-PERFORMANCE CLIENT FILTERS MEMOIZATION MATRIX
  // ==========================================================================
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Chronological and Pricing Sorting Configurations
    switch (sort) {
      case "price-low":
        result.sort((a, b) => a.newPrice - b.newPrice);
        break;

      case "price-high":
        result.sort((a, b) => b.oldPrice - a.oldPrice);
        break;

      case "discount":
        result.sort((a, b) => {
          const discountA = ((a.oldPrice - a.newPrice) / a.newPrice) * 100;
          const discountB = ((b.newPrice - b.oldPrice) / b.oldPrice) * 100;
          return discountB - discountA;
        });
        break;

      case "oldest":
        result.sort((a, b) => {
          const dateDiff =
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          return dateDiff !== 0 ? dateDiff : a.listingId - b.listingId;
        });
        break;

      default: // Newest (Chronological Summary Snapshot Sort)
        result.sort((a, b) => {
          const dateDiff =
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          return dateDiff !== 0 ? dateDiff : b.listingId - a.listingId;
        });
        break;
    }
    return result;
  }, [products, searchTerm, sort]);

  // ==========================================================================
  // ACTION CONTROLLER HOOK HANDLERS
  // ==========================================================================
  const handleCategoryButtonClick = (categorySlug: string) => {
    const nextParams = new URLSearchParams(search);

    const category = categories.find(
      (item) => item.slug === categorySlug
    );

    nextParams.set(
      "category",
      `${categorySlug}_${category?.id ?? 0}`
    );

    nextParams.set("page", "1");

    navigate(
      `${pathname}?${nextParams.toString()}#shop-products`
    );
  };

  const toggleWishlist = async (listingId: number) => {
    if (!email) return navigate("/login");
    await addToWish(listingId);
  };

  //handle modal state
  /*
  const onModalButtonClick = () => {
    setOpenModal(false);
  };
  */

  //handle make offer click
  /*
  const handleMakeOffer = (product: TListTrans) => {
    if (!email) return navigate("/login");
    if (product) {
      setModalData({
        name: product.productName,
        id: product.listingId,
        currentPrice: product.newPrice,
        isNegotiable: product.negotiable,
      });
      setOpenModal(true);
    }
  };
  */

  const handldeIsAvailableParam = (selected: boolean) => {
    const searchParams = new URLSearchParams(search);
    searchParams.set("isCollectionAvailable", String(selected));
    localStorage.setItem('isCollection-toggle', String(selected))
    navigate(`${pathname}?${searchParams.toString()}`);
  };

  const handleClearFilters = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("collectionCity");
    nextParams.delete("isCollectionAvailable");
    nextParams.set("page", "1");
    nextParams.delete("condition");
    nextParams.delete("region");
    nextParams.delete("brand");
    nextParams.set("category", "all_0");
    localStorage.removeItem('isCollection-toggle')
    localStorage.removeItem('default-city')
    localStorage.removeItem('default-region')
    navigate(`${window.location.pathname}?${nextParams.toString()}`);

  };

  const { hash } = useLocation();

  useEffect(() => {
    if (hash !== "#shop-products" || isProductsLoading) return;

    const frame = requestAnimationFrame(() => {
      const element = document.getElementById("shop-products");
      if (!element) return;

      const position =
        element.getBoundingClientRect().top + window.scrollY - 100;

      window.scrollTo({
        top: position,
        behavior: "smooth",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [hash, pathname, search, isProductsLoading, products.length]);

  return (
    <>
      <main className="shop-page">
        <SEO
          title="Kasoa.pl – Kupuj i sprzedawaj z drugiej ręki. Kup teraz, zapłać później."
          description="Masz przedmioty, których już nie potrzebujesz — używane lub nowe, pozostające w dobrym stanie? Kupuj i sprzedawaj odzież damską i męską, elektronikę, części samochodowe,meble, produkty dla dzieci, dom i ogród oraz wiele więcej."
          canonical="https://kasoa.pl/"
        />
        {/* =====================================================
                SHOP HEADER
            ====================================================== */}

        <section className="shop-page__header">
          <div className="shop-page__heading">
            <span className="shop-page__eyebrow">Druga Ręka</span>
            <h1>{t("shop.header.title")}</h1>
            <p>{t("shop.header.description")}</p>
          </div>
        </section>

        {/* SHOP HEADER */}

        <ShopBanner />

        {/* =====================================================
                CATEGORY NAVIGATION
            ====================================================== */}

        <section className="shop-page__categories">
          <button
            className={selectedCategory === "all_0" ? "active" : ""}
            onClick={() => handleCategoryButtonClick("all")}
          >
            {t("shop.categories.all")}
          </button>

          {categories.map((category) => (
            <button
              key={category.id}
              className={
                selectedCategory === `${category.slug}_${category.id}`
                  ? "active"
                  : ""
              }
              onClick={() => handleCategoryButtonClick(category.slug)}
            >
              {t(`categories.${sanitizeCategoryKey(category.name)}.name`)}
            </button>
          ))}
        </section>

        {/** FILTER BY CITY FOR PRODUCTS WITH PERSONAL COLLECTION ENABLED */}
        <div className="collection-city-filter">
          <div className="collection-city-filter__toggle">
            <div className="collection-city-filter__info">
              <strong>{t("categories.collection.collection_available")}</strong>
              <span>
                {t("categories.collection.collection_description", {
                  defaultValue:
                    "Find products you can collect directly from the seller.",
                })}
              </span>
            </div>

            <input
              type="checkbox"
              id="isCollectionAvailable"
              checked={isCollectionAvailable === "true"}
              onChange={(e) => handldeIsAvailableParam(e.target.checked)}
            />
          </div>

          {isCollectionAvailable === "true" && (
            <div className="collection-city-filter__locations">
              <CollectionCityFilter
                name={"collectionCity"}
                value={selectedCollectionCity.split("_")[0]}
              />
            </div>
          )}
        </div>

        {/* SEARCH — directly after the banner, before product discovery controls */}
        <div className="shop-page__search">
          <FiSearch />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t("shop.header.search_placeholder")}
            aria-label={t("shop.header.search_placeholder")}
          />
        </div>

        {/* =====================================================
                TOOLBAR
            ====================================================== */}

        <section className="shop-page__toolbar">
          <div className="shop-page__result-count">
            <strong>{filteredProducts.length}</strong>
            <span> {t("shop.toolbar.products_count")}</span>
          </div>

          <div className="shop-page__toolbar-actions">
            {/* SORT */}
            <div className="shop-page__sort">
              <span>{t("shop.toolbar.sort_label")}</span>
              <div>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">
                    {t("shop.toolbar.sort_options.newest")}
                  </option>
                  <option value="oldest">
                    {t("shop.toolbar.sort_options.oldest")}
                  </option>
                  <option value="price-low">
                    {t("shop.toolbar.sort_options.price_low")}
                  </option>
                  <option value="price-high">
                    {t("shop.toolbar.sort_options.price_high")}
                  </option>
                  <option value="discount">
                    {t("shop.toolbar.sort_options.discount")}
                  </option>
                </select>
                <FiChevronDown />
              </div>
            </div>
          </div>
        </section>

        {error && <ErrorToast errorMessage={error} />}

        {/* =====================================================
                PRODUCTS
            ====================================================== */}

        {isProductsLoading || addCartLoading ? (
          <Loading />
        ) : (
          <section>
            {filteredProducts.length === 0 ? (
              <div className="shop-page__empty">
                <FiPackage />

                <h2>{t("shop.empty.title")}</h2>

                <p>{t("shop.empty.description")}</p>

                <p className="shop-page__empty-bnpl">
                  <strong>{t("shop.empty.bnpl_title")}</strong>
                  <br />
                  {t("shop.empty.bnpl_description")}
                </p>

                <button onClick={handleClearFilters}>
                  {t("shop.empty.clear_btn")}
                </button>

                <button onClick={() => {
                  navigate("/account/listings/me")
                  trackEvent("sell_clicked")
                }}>
                  {t("shop.empty.sell_btn")}
                </button>
              </div>
            ) : (
              <div
                className="shop-page__products"
                id="shop-products"
              >
                {filteredProducts.map((product) => (
                  <ProductListing
                    key={product.listingId}
                    product={product}
                    isWishlisted={wishlists.includes(product.listingId)}
                    isOwner={Number(sellerProfileId) === product.sellerId}
                    variant="shop"
                    onToggleWishlist={toggleWishlist}
                    onAddToCart={addItemToCart}
                    onEdit={(listingId) =>
                      navigate(`/account/listings/${listingId}/edit`)
                    }
                    onView={addView}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {data && (
          <Pagination
            accumulated={data.accumulatedItems}
            page={page}
            totalPage={data?.totalPages}
            size={data?.pageSize}
            totalElements={data?.totalElements}
          />
        )}
        <Footer />
        <CookieBanner />
      </main>
    </>
  );
};

export default Shop;
