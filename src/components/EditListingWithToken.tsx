import imageCompression from "browser-image-compression";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { FiArrowLeft, FiImage, FiX } from "react-icons/fi";
import { Link, useNavigate, useParams } from "react-router-dom";
import "../css/AddListing.css";
import { ITEM_SIZE } from "../data/data";
import {
  useEditListingMutation,
  useLazyGetListingQuery,
} from "../features/api/sellerApi";

import {
  useGetAllConditionsQuery,
  useGetBrandsQuery,
} from "../features/api/sellerApi";
import type { TbrandResponse } from "../types/TBrandResponse";
import type { TListTrans } from "../types/TListTrans";
import type { TProductData } from "../types/TProductData";
import { sanitizeBackendKey } from "../util/util";
import CategoryDropdownSelect from "./CategoryDropdownSelect";
import CityDropdownSelect from "./CityDropdownSelect";
import SearchSelect from "./SearchSelect";

const MAX_IMAGES = 8;
const MAX_TOTAL_IMAGE_BYTES = 5_000_000;
const MAX_IMAGE_BYTES = 600_000;

const SUPPORTED_OUTPUT_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export type TFile = {
  file: File;
  preview: string;
};

/**
 * Compress one image to the requested byte limit.
 *
 * The helper retries with progressively smaller dimensions and quality.
 * Files that are already within the limit are kept as-is.
 */
const compressListingImage = async (
  input: File,
  targetBytes: number,
): Promise<File> => {
  if (!Number.isFinite(targetBytes) || targetBytes <= 0) {
    throw new Error("Usuń zdjęcie, aby zwolnić miejsce.");
  }

  if (!input.type.startsWith("image/") || input.type === "image/svg+xml") {
    throw new Error("Wybierz prawidłowy plik zdjęcia.");
  }

  if (input.size > 0 && input.size <= targetBytes) {
    return input;
  }

  const attempts = [
    { maxWidthOrHeight: 1920, initialQuality: 0.85 },
    { maxWidthOrHeight: 1600, initialQuality: 0.78 },
    { maxWidthOrHeight: 1400, initialQuality: 0.70 },
    { maxWidthOrHeight: 1200, initialQuality: 0.62 },
    { maxWidthOrHeight: 1000, initialQuality: 0.55 },
    { maxWidthOrHeight: 800, initialQuality: 0.45 },
  ];

  let source: File = input;
  let lastError: unknown;

  for (const attempt of attempts) {
    try {
      const compressed = await imageCompression(source, {
        maxSizeMB: targetBytes / (1024 * 1024),
        maxWidthOrHeight: attempt.maxWidthOrHeight,
        initialQuality: attempt.initialQuality,
        useWebWorker: false,
        fileType: "image/webp",
        preserveExif: false,
      });

      const extension = SUPPORTED_OUTPUT_TYPES[compressed.type];

      if (
        extension &&
        compressed.size > 0 &&
        compressed.size <= targetBytes
      ) {
        const baseName = input.name.replace(/\.[^.]+$/, "") || "listing-image";

        return new File(
          [compressed],
          `${baseName}.${extension}`,
          {
            type: compressed.type,
            lastModified: input.lastModified || Date.now(),
          },
        );
      }

      if (compressed.size > 0 && compressed.type.startsWith("image/")) {
        source = new File(
          [compressed],
          input.name,
          {
            type: compressed.type,
            lastModified: input.lastModified || Date.now(),
          },
        );
      }
    } catch (compressionError) {
      lastError = compressionError;
      // Try the next, more aggressive compression profile.
    }
  }

  console.error("Unable to compress listing image:", lastError);

  throw new Error(
    `Nie udało się zmniejszyć zdjęcia "${input.name}" do wymaganego rozmiaru. Wybierz inne zdjęcie.`,
  );
};

const EditListingWithToken = () => {
  const { listingId } = useParams<{ listingId: string }>();
  const [images, setImages] = useState<TFile[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const compressionLock = useRef(false);
  const previewUrls = useRef(new Set<string>());
  const mounted = useRef(true);
  const listingLoadRequest = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    };
  }, []);


  //conditions
  const { data: conditions } = useGetAllConditionsQuery();
  //listings
  const [getListing] = useLazyGetListingQuery();
  const [isCollectAvailable, setIsCollectAvailable] = useState<boolean>(false)
  const [collectionCity, setCollectionCity] = useState("");

  const [category, setCategory] = useState<{ name: string; path: string }>({
    name: "",
    path: "",
  });


  /**
   * Brand query
   */
  const { data: brands = [] } = useGetBrandsQuery();



  /**
   *
   * TRANSLATION
   */
  const { t } = useTranslation();

  async function fetchListing() {
    if (!listingId) return;

    const requestId = ++listingLoadRequest.current;

    try {
      setIsCompressing(true);
      setError("");

      const response = await getListing(parseInt(listingId, 10));

      if (!response.data) {
        throw new Error("Nie udało się pobrać ogłoszenia.");
      }

      const listing = response.data as TListTrans;

      if (!Array.isArray(listing.media)) {
        throw new Error("Nie udało się pobrać zdjęć ogłoszenia.");
      }

      if (listing.media.length > MAX_IMAGES) {
        throw new Error("Ogłoszenie zawiera więcej niż 8 zdjęć.");
      }

      // Process sequentially to limit peak memory use on mobile devices.
      const mediaObj: TFile[] = [];

      for (const item of listing.media) {
        const res = await fetch(item.image);

        if (!res.ok) {
          throw new Error("Nie udało się pobrać zdjęcia ogłoszenia.");
        }

        const rawBlob = await res.blob();
        const extractedFileName =
          new URL(item.image, window.location.href).pathname.split("/").pop() ||
          "image.jpg";

        const originalFile = new File([rawBlob], extractedFileName, {
          type: rawBlob.type || "image/jpeg",
          lastModified: Date.now(),
        });

        const optimizedFile = await compressListingImage(
          originalFile,
          MAX_IMAGE_BYTES,
        );

        if (
          !mounted.current ||
          requestId !== listingLoadRequest.current
        ) {
          return;
        }

        mediaObj.push({
          file: optimizedFile,
          // Preserve the remote preview URL; submit the optimized File.
          preview: item.image,
        });
      }

      const totalBytes = mediaObj.reduce(
        (total, image) => total + image.file.size,
        0,
      );

      if (totalBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error("Łączny rozmiar zdjęć przekracza 5 MB.");
      }

      if (
        !mounted.current ||
        requestId !== listingLoadRequest.current
      ) {
        return;
      }

      setImages(mediaObj);

      setFormData({
        id: listing.listingId,
        name: listing.productName,
        category: {
          name: listing?.category.name,
          path: listing?.category.path,
        },
        description: listing.productDescription,
        price: String(listing.newPrice),
        condition: listing.productCondition,
        brand: listing.brand,
        minPrice: String(listing.minPrice),
        sku: listing.sku || "EA",
        shippingInfo: listing.shipping,
        status: listing.inventoryStatus,
        images: [],
        imageSortOrder: [],
        quantity: String(listing.quantity),
        shippingMethod: listing.shippingMethod,
        itemSize: listing.itemSize,
        shippingCostPayer: listing.shippingCostPayer ?? "BUYER",
        model: listing.model,
        collectionCity: "",
        itemNumber: listing.itemNumber,
        width: String(listing.width),
        height: String(listing.height),
        depth: String(listing.depth),
        yearMade: String(listing.productionYear),
      });

      setIsCollectAvailable(Boolean(listing.personalCollectionAvailable));
      setCollectionCity(listing.collectionCity || "");
      setCategory(listing.category);
    } catch (loadError) {
      console.error("Failed to load listing:", loadError);

      if (
        mounted.current &&
        requestId === listingLoadRequest.current
      ) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Nie udało się pobrać ogłoszenia.",
        );
      }
    } finally {
      if (
        mounted.current &&
        requestId === listingLoadRequest.current
      ) {
        setIsCompressing(false);
      }
    }
  }



  useEffect(() => {
    void fetchListing();

    return () => {
      listingLoadRequest.current += 1;
    };
  }, [listingId]);
  /**
   * * navigate hook
   */

  const navigate = useNavigate();
  /**
   * Errors
   */
  const [error, setError] = useState<string>("");
  /**
   * * crud hooks
   */
  const [editLisitng] = useEditListingMutation();

  const [formData, setFormData] = useState<TProductData>({
    id: 1,
    name: "",
    category: {
      name: "",
      path: "",
    },
    description: "",
    price: "2",
    quantity: "1",
    condition: "",
    brand: "",
    sku: "",
    shippingInfo: "",
    status: "",
    images: [],
    imageSortOrder: [],
    shippingMethod: "",
    itemSize: "",
    shippingCostPayer: "BUYER",
    yearMade: "",
    model: "",
    minPrice: "",
    itemNumber: "",
    width: "",
    height: "",
    depth: "",
    personalCollectionAvailable: false,
    collectionCity: ''
  });

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setError("");
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setError("");
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTextInputChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setError("");
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = "";

    if (!selectedFiles.length || compressionLock.current) return;

    const availableSlots = MAX_IMAGES - images.length;

    if (availableSlots <= 0) {
      setError("Możesz dodać maksymalnie 8 zdjęć.");
      return;
    }

    const filesToProcess = selectedFiles.slice(0, availableSlots);

    if (selectedFiles.length > availableSlots) {
      setError("Możesz dodać maksymalnie 8 zdjęć. Przetwarzam tylko dostępne miejsca.");
    } else {
      setError("");
    }

    const currentBytes = images.reduce(
      (total, image) => total + image.file.size,
      0,
    );
    const remainingBytes = MAX_TOTAL_IMAGE_BYTES - currentBytes;

    if (remainingBytes <= 0) {
      setError("Łączny rozmiar zdjęć osiągnął 5 MB. Usuń zdjęcie, aby dodać kolejne.");
      return;
    }

    const targetBytes = Math.min(
      MAX_IMAGE_BYTES,
      Math.floor(remainingBytes / filesToProcess.length),
    );

    if (targetBytes <= 0) {
      setError("Nie ma wystarczającego miejsca na kolejne zdjęcie.");
      return;
    }

    compressionLock.current = true;
    setIsCompressing(true);

    const newImages: TFile[] = [];

    try {
      for (const file of filesToProcess) {
        const optimizedFile = await compressListingImage(
          file,
          targetBytes,
        );

        if (!mounted.current) return;

        const preview = URL.createObjectURL(optimizedFile);
        previewUrls.current.add(preview);

        newImages.push({
          file: optimizedFile,
          preview,
        });
      }

      const combined = [...images, ...newImages];
      const combinedBytes = combined.reduce(
        (total, image) => total + image.file.size,
        0,
      );

      if (combined.length > MAX_IMAGES) {
        throw new Error("Możesz dodać maksymalnie 8 zdjęć.");
      }

      if (combinedBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error("Łączny rozmiar zdjęć przekracza 5 MB.");
      }

      if (mounted.current) {
        setImages(combined);
      }
    } catch (uploadError) {
      newImages.forEach(({ preview }) => {
        URL.revokeObjectURL(preview);
        previewUrls.current.delete(preview);
      });

      console.error("Image compression failed:", uploadError);

      if (mounted.current) {
        setError(
          uploadError instanceof Error
            ? uploadError.message
            : "Nie udało się przetworzyć zdjęć.",
        );
      }
    } finally {
      compressionLock.current = false;

      if (mounted.current) {
        setIsCompressing(false);
      }
    }
  };

  /**
   * REMOVE IMAGE
   * @param index
   */
  const removeImage = (index: number) => {
    if (compressionLock.current) return;
    const image = images[index];
    if (image && previewUrls.current.delete(image.preview)) URL.revokeObjectURL(image.preview);
    setImages((prev) => prev.filter((_, i) => i !== index));
  };




  /**
   *  FORM SUBMIT
   *
   */

  const handleButtonClick = (action: string) => {
    handleSubmit(action);
  };
  const handleSubmit = async (action: string) => {
    if (compressionLock.current || isCompressing) {
      setError("Poczekaj, aż optymalizacja zdjęć zostanie zakończona.");
      return;
    }

    if (
      images.length > MAX_IMAGES ||
      images.reduce((sum, image) => sum + image.file.size, 0) >
      MAX_TOTAL_IMAGE_BYTES
    ) {
      setError("Maksymalnie 8 zdjęć o łącznym rozmiarze do 5 MB. Usuń lub zastąp zbyt duże zdjęcia.");
      return;
    }

    const productData: TProductData = {
      ...formData,
      images,
    };

    productData.status = action;

    const dataToSend = new FormData();
    dataToSend.append("name", productData.name);
    dataToSend.append("id", String(listingId));
    dataToSend.append("description", productData.description);
    dataToSend.append("condition", productData.condition);
    dataToSend.append("shippingInfo", productData.shippingInfo);
    dataToSend.append("brand", productData.brand);
    dataToSend.append("quantity", String(productData.quantity));
    dataToSend.append("status", productData.status);
    dataToSend.append("categoryPath", category.path);
    dataToSend.append("price", productData.price || "0.00");
    dataToSend.append("minPrice", productData.minPrice || "0.00");
    dataToSend.append("sku", productData.sku);
    dataToSend.append("itemSize", productData.itemSize);
    dataToSend.append("shippingCostPayer", productData.shippingCostPayer);
    dataToSend.append("productionYear", productData.yearMade);
    dataToSend.append("model", productData.model);
    dataToSend.append("itemNumber", productData.itemNumber);
    dataToSend.append("width", productData.width);
    dataToSend.append("height", productData.height);
    dataToSend.append("depth", productData.depth);
    dataToSend.append("personalCollectionAvailable",
      String(isCollectAvailable),
    );
    dataToSend.append('token', String(localStorage.getItem('update-token')))
    dataToSend.append(
      "collectionCity",
      collectionCity
    );

    images.forEach((image, index) => {
      dataToSend.append(
        "images",
        image.file,
        image.file.name || `listing-image-${index + 1}.webp`,
      );
      dataToSend.append("imageSortOrder", String(index));
    });

    // console.log(Object.fromEntries(dataToSend));

    try {
      const response = await editLisitng(dataToSend);

      if (response?.data == true) {
        localStorage.removeItem('update-token')
        navigate("/shop");
      }

      if (response.error) {
        const errorResponse = response.error as {
          data?: {
            message?: unknown;
          };
          status?: number;
          message?: string;
        };

        const responseMessage = errorResponse.data?.message;

        if (typeof responseMessage === "string") {
          setError(responseMessage);
        } else if (
          responseMessage &&
          typeof responseMessage === "object"
        ) {
          setError(
            Object.values(responseMessage as Record<string, unknown>)
              .map((value) => String(value))
              .join("\n"),
          );
        } else {
          setError(
            errorResponse.message ||
            "Nie udało się zaktualizować ogłoszenia.",
          );
        }
      }
    } catch (submitError) {
      console.error("Listing update failed:", submitError);
      setError("Wystąpił błąd podczas aktualizacji ogłoszenia.");
    }
  };

  const handleCategoryChange = (category: string, path: string) => {
    setCategory({ name: category, path });
  };

  const handleCityChange = (city: string, region: String) => {
    setCollectionCity(`${city},${region}`)
  };


  const token = localStorage.getItem('update-token')
  if (!token) {
    navigate('/shop')
  }

  return (
    <main className="add-product">
      {/* =====================================================
                HEADER
            ====================================================== */}
      <header className="add-product__header">
        <div className="add-product__header-left">
          <Link
            to={"/account/listings/me"}
            className="add-product__back"
          >
            <FiArrowLeft />
          </Link>

          <div>
            <h1>{t("add_listing.header.title_edit")}</h1>
            <p>{t("add_listing.header.subtitle")}</p>
          </div>
        </div>

        <div className="add-product__header-actions">
          <button
            type="button"
            className="add-product__draft-btn"
            onClick={() => handleButtonClick("DRAFT")}
            disabled={isCompressing}
          >
            {t("add_listing.header.actions.save_draft")}
          </button>

          <button
            type="button"
            form="add-product-form"
            className="add-product__publish-btn"
            onClick={() => handleButtonClick("PUBLISH")}
            disabled={isCompressing}
          >
            {t("add_listing.header.actions.publish")}
          </button>
        </div>
      </header>
      <div
        className="add-product__error-container"
        role="alert"
      >
        {error && <span className="add-product__error-text">{error}</span>}
      </div>

      {/* =====================================================
                FORM
            ====================================================== */}
      <form
        id="add-product-form"
        className="add-product__form"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="add-product__layout">
          {/* =================================================
                        LEFT COLUMN
                    ================================================== */}
          <div className="add-product__main">
            {/* Product Images */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>{t("add_listing.sections.images.title")}</h2>
                  <p>{t("add_listing.sections.images.subtitle")}</p>
                </div>

                <span>{images.length}/8</span>
                {isCompressing && <span role="status">Optymalizowanie zdjęć...</span>}
              </div>

              <div className="product-images">
                {images.map((image, index) => (
                  <div
                    className="product-image"
                    key={index}
                  >
                    <img
                      src={image.preview}
                      alt={`Product ${index + 1}`}
                    />

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      disabled={isCompressing}
                      className="product-image__remove"
                    >
                      <FiX />
                    </button>

                    {index === 0 && (
                      <span className="product-image__primary">
                        {t("add_listing.sections.images.main_label")}
                      </span>
                    )}
                  </div>
                ))}

                {images.length < 8 && (
                  <label className="product-image__upload">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={isCompressing}
                    />

                    <FiImage />

                    <span>{t("add_listing.sections.images.add_btn")}</span>

                    <small>{t("add_listing.sections.images.hint")}</small>
                  </label>
                )}
              </div>
            </section>

            {/* Basic Information */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>{t("add_listing.sections.info.title")}</h2>
                  <p>{t("add_listing.sections.info.subtitle")}</p>
                </div>
              </div>

              <div className="form-grid">
                <div>
                  <div className="form-field form-field--full">
                    <label htmlFor="name">
                      {t("add_listing.fields.name.label")}
                    </label>

                    <input
                      id="name"
                      name="name"
                      type="text"
                      placeholder={t("add_listing.fields.name.placeholder")}
                      value={formData.name || ""}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                {/** CATEGORY */}

                <CategoryDropdownSelect
                  onChange={handleCategoryChange}
                  name={"category"}
                  value={category.name}
                />

                <div className="form-field">
                  <label htmlFor="condition">
                    {t("add_listing.fields.condition.label")}
                  </label>

                  <select
                    id="condition"
                    name="condition"
                    value={formData.condition || ""}
                    onChange={handleSelectChange}
                  >
                    <option
                      value=""
                      disabled
                    >
                      {t("add_listing.fields.condition.placeholder")}
                    </option>

                    {conditions?.map((condition) => {
                      return (
                        <option
                          key={condition.id}
                          value={condition.name}
                        >
                          {t(
                            `product_conditions.conditions.${sanitizeBackendKey(condition.name.toLowerCase())}`,
                          )}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="model">
                    {t("add_listing.fields.automotive.model")}
                  </label>

                  <input
                    id="model"
                    name="model"
                    type="text"
                    placeholder={""}
                    value={formData.model || ""}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="oem_number">
                    {t("add_listing.fields.automotive.oem_number")}
                  </label>

                  <input
                    id="itemNumber"
                    name="itemNumber"
                    type="text"
                    placeholder={""}
                    value={formData.itemNumber || ""}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="year">
                    {t("add_listing.fields.automotive.year")}
                  </label>

                  <input
                    id="yearMade"
                    name="yearMade"
                    type="text"
                    placeholder={""}
                    value={formData.yearMade || ""}
                    onChange={handleInputChange}
                  />
                </div>

                <div>
                  <div className="form-field form-field--full">
                    <label htmlFor="description">
                      {t("add_listing.fields.description.label")}
                    </label>

                    <textarea
                      id="description"
                      name="description"
                      rows={7}
                      placeholder={t(
                        "add_listing.fields.description.placeholder",
                      )}
                      value={formData.description || ""}
                      onChange={handleTextInputChange}
                    />

                    <span className="form-field__hint">
                      {t("add_listing.fields.description.hint")}
                    </span>
                    <div className="description-guidance">
                      <strong>{t("add_listing.fields.description.measurement_tips.title")}</strong>
                      <ul>
                        <li>{t("add_listing.fields.description.measurement_tips.items.tip_1")}</li>
                        <li>{t("add_listing.fields.description.measurement_tips.items.tip_2")}</li>
                        <li>{t("add_listing.fields.description.measurement_tips.items.tip_3")}</li>
                        <li>{t("add_listing.fields.description.measurement_tips.items.tip_4")}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Pricing & Inventory */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>{t("add_listing.sections.pricing.title")}</h2>
                  <p>{t("add_listing.sections.pricing.subtitle")}</p>
                </div>
              </div>

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="price">
                    {t("add_listing.fields.price.price")}
                  </label>

                  <div className="input-with-prefix">
                    <span>zł</span>

                    <input
                      id="price"
                      name="price"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.price}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="price">
                    {t("add_listing.fields.price.min_price")}
                  </label>

                  <div className="input-with-prefix">
                    <span>zł</span>

                    <input
                      id="minPrice"
                      name="minPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.minPrice}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="quantity">
                    {t("add_listing.fields.quantity.label")}
                  </label>

                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    placeholder="1"
                    value={formData.quantity}
                    onChange={handleInputChange}
                  />
                </div>

                <div>
                  <label htmlFor="brand">
                    {t("add_listing.fields.brand.label")}
                  </label>
                  <SearchSelect
                    brands={brands as TbrandResponse[]}
                    value={formData.brand || ""}
                    onChange={handleSelectChange}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="sku">
                    {t("add_listing.fields.sku.label")}
                  </label>

                  <input
                    id="sku"
                    name="sku"
                    type="text"
                    placeholder={t("add_listing.fields.sku.placeholder")}
                    value={formData.sku || ""}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </section>

            {/* Shipping */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>{t("add_listing.sections.shipping.title")}</h2>
                </div>
              </div>

              {/* Personal collection */}
              <div className="personal-collection-section">
                <div className="form-field">
                  <label
                    className="personal-collection-toggle"
                    htmlFor="personalCollectionAvailable"
                  >
                    <input
                      id="personalCollectionAvailable"
                      name="personalCollectionAvailable"
                      type="checkbox"
                      checked={isCollectAvailable}
                      onChange={(e) => setIsCollectAvailable(e.target.checked)}
                    />
                    <span>{t("add_listing.fields.shipping_info.personal_collection.header")}</span>
                  </label>
                  <small>
                    {t("add_listing.fields.shipping_info.personal_collection.sub_header")}
                  </small>
                </div>

                {isCollectAvailable && (
                  <CityDropdownSelect name={"collectionCity"} value={collectionCity.split(",")[0]} onChange={handleCityChange} />
                )}
              </div>

              <div className="form-field">
                <label htmlFor="shippingCostPayer">
                  {t("add_listing.fields.shipping_cost_payer.label")}
                </label>
                <select
                  id="shippingCostPayer"
                  name="shippingCostPayer"
                  value={formData.shippingCostPayer}
                  onChange={handleSelectChange}
                >
                  <option value="BUYER">
                    {t("add_listing.fields.shipping_cost_payer.buyer")}
                  </option>
                  <option value="SELLER">
                    {t("add_listing.fields.shipping_cost_payer.seller")}
                  </option>
                </select>
                <span className="form-field__hint">
                  {t(formData.shippingCostPayer === "SELLER"
                    ? "add_listing.fields.shipping_cost_payer.seller_hint"
                    : "add_listing.fields.shipping_cost_payer.buyer_hint")}
                </span>
              </div>

              {/** ITEM SIZE */}
              <div className="form-field">
                <label htmlFor="shippingMethod">
                  {t("add_listing.fields.cargo_sizes.label")}
                </label>

                <select
                  id="itemSize"
                  name="itemSize"
                  value={formData.itemSize || ""}
                  onChange={handleSelectChange}
                >
                  <option
                    value=""
                    disabled
                  >
                    {t("add_listing.fields.cargo_sizes.placeholder")}
                  </option>

                  {ITEM_SIZE.map((size) => {
                    return (
                      <option
                        key={size.id}
                        value={size.value}
                      >
                        {t(
                          `add_listing.fields.cargo_sizes.item_size.${size.value}`,
                        )}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <div className="form-field">
                  <label htmlFor="width">
                    {t("add_listing.fields.dimension.width")}
                  </label>

                  <input
                    id="width"
                    name="width"
                    type="text"
                    placeholder={""}
                    value={formData.width}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="height">
                    {t("add_listing.fields.dimension.height")}
                  </label>

                  <input
                    id="height"
                    name="height"
                    type="text"
                    placeholder={""}
                    value={formData.height}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="depth">
                    {t("add_listing.fields.dimension.depth")}
                  </label>

                  <input
                    id="depth"
                    name="depth"
                    type="text"
                    placeholder={""}
                    value={formData.depth}
                    onChange={handleInputChange}
                  />
                </div>
              </div>

              <div className="form-field shippingInfo">
                <label htmlFor="shippingInfo">
                  {t("add_listing.fields.shipping_info.label")}
                </label>

                <textarea
                  id="shippingInfo"
                  name="shippingInfo"
                  rows={4}
                  placeholder={t(
                    "add_listing.fields.shipping_info.placeholder",
                  )}
                  value={formData.shippingInfo}
                  onChange={handleTextInputChange}
                />
              </div>
            </section>
          </div>

          {/* =================================================
                        RIGHT SIDEBAR
                    ================================================== */}
          <aside className="add-product__sidebar">
            {/* Publish */}
            <section className="product-card">
              <div className="product-card__header">
                <h3>{t("add_listing.sidebar.status.title")}</h3>
              </div>

              <div className="status-option">
                <div className="status-option__icon">
                  <span className="primary" />
                </div>

                <div className="status-option__message">
                  <div>
                    <strong>
                      {t("add_listing.sidebar.status.publish_label")}
                    </strong>
                    <p>{t("add_listing.sidebar.status.publish_desc")}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Tips */}
            <section className="product-card">
              <div className="product-card__header">
                <h3>{t("add_listing.sidebar.tips.title")}</h3>
              </div>

              <ul className="product-tips">
                <li>{t("add_listing.sidebar.tips.tip1")}</li>
                <li>{t("add_listing.sidebar.tips.tip2")}</li>
                <li>{t("add_listing.sidebar.tips.tip3")}</li>
                <li>{t("add_listing.sidebar.tips.tip4")}</li>
              </ul>
            </section>

            {/* Preview */}
            <section className="product-card product-card--preview">
              <div className="product-card__header">
                <h3>{t("add_listing.sidebar.preview.title")}</h3>
              </div>

              <div className="product-preview">
                <div className="product-preview__image">
                  {images.length > 0 ? (
                    <img
                      src={images[0].preview}
                      alt="Product preview"
                    />
                  ) : (
                    <FiImage />
                  )}
                </div>

                <div className="product-preview__content">
                  <span>
                    {formData.category.name ||
                      t("add_listing.sidebar.preview.fallback_category")}
                  </span>
                  <h4>
                    {formData.name ||
                      t("add_listing.sidebar.preview.fallback_name")}
                  </h4>
                  <strong>{formData.price || "0.00"} zł</strong>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </main>
  );
};

export default EditListingWithToken;
