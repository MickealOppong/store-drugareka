
import imageCompression from "browser-image-compression";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { FiArrowLeft, FiImage, FiX } from "react-icons/fi";
import { Link, useNavigate, useParams } from "react-router-dom";
import "../css/AddListing.css";
import { ITEM_SIZE } from "../data/data";
import {
  useEditListingMutation,
  useGetAllConditionsQuery,
  useGetBrandsQuery,
  useLazyGetListingQuery,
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
  file: File | null;
  preview: string;
  mediaId?: number;
};

const compressListingImage = async (
  input: File,
  targetBytes: number,
): Promise<File> => {
  if (!Number.isFinite(targetBytes) || targetBytes <= 0) {
    throw new Error("Usuń zdjęcie, aby zwolnić miejsce.");
  }

  if (
    !input.type.startsWith("image/") ||
    input.type === "image/svg+xml"
  ) {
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

  let source = input;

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
        const baseName =
          input.name.replace(/\.[^.]+$/, "") || "listing-image";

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
        source = new File([compressed], input.name, {
          type: compressed.type,
          lastModified: input.lastModified || Date.now(),
        });
      }
    } catch (error) {
      console.warn("Image compression attempt failed:", error);
    }
  }

  throw new Error(
    `Nie udało się zmniejszyć zdjęcia "${input.name}" do wymaganego rozmiaru. Wybierz inne zdjęcie.`,
  );
};

const EditListingWithToken = () => {
  const { listingId } = useParams<{ listingId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [images, setImages] = useState<TFile[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState("");

  const compressionLock = useRef(false);
  const previewUrls = useRef(new Set<string>());
  const mounted = useRef(true);
  const listingLoadRequest = useRef(0);

  const [getListing] = useLazyGetListingQuery();
  const [editListing] = useEditListingMutation();

  const { data: conditions } = useGetAllConditionsQuery();
  const { data: brands = [] } = useGetBrandsQuery();

  const [isCollectAvailable, setIsCollectAvailable] = useState(false);
  const [collectionCity, setCollectionCity] = useState("");

  const [category, setCategory] = useState({
    name: "",
    path: "",
  });

  const [formData, setFormData] = useState<TProductData>({
    id: 1,
    name: "",
    category: { name: "", path: "" },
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
    collectionCity: "",
  });

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
      listingLoadRequest.current += 1;

      previewUrls.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      previewUrls.current.clear();
    };
  }, []);

  const getUpdateToken = () =>
    localStorage.getItem("update-token");

  useEffect(() => {
    if (!getUpdateToken()) {
      navigate("/shop", { replace: true });
    }
  }, [navigate]);

  const fetchListing = async () => {
    if (!listingId) return;

    const requestId = ++listingLoadRequest.current;

    try {
      setIsCompressing(true);
      setError("");

      const response = await getListing(Number(listingId));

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

      // Existing database images are references only.
      // Do not fetch, compress, or recreate their files.
      const existingImages: TFile[] = listing.media.map((item) => ({
        file: null,
        preview: item.image,
        mediaId: item.id,
      }));

      if (
        !mounted.current ||
        requestId !== listingLoadRequest.current
      ) {
        return;
      }

      setImages(existingImages);

      setFormData({
        id: listing.listingId,
        name: listing.productName,
        category: {
          name: listing.category?.name ?? "",
          path: listing.category?.path ?? "",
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
        collectionCity: listing.collectionCity || "",
        itemNumber: listing.itemNumber,
        width: String(listing.width ?? ""),
        height: String(listing.height ?? ""),
        depth: String(listing.depth ?? ""),
        yearMade: String(listing.productionYear ?? ""),
      });

      setIsCollectAvailable(
        Boolean(listing.personalCollectionAvailable),
      );

      setCollectionCity(listing.collectionCity || "");
      setCategory({
        name: listing.category?.name ?? "",
        path: listing.category?.path ?? "",
      });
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
  };

  useEffect(() => {
    void fetchListing();

    return () => {
      listingLoadRequest.current += 1;
    };
  }, [listingId]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setError("");

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setError("");

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleTextInputChange = (
    e: ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setError("");

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    e.target.value = "";

    if (!selectedFiles.length || compressionLock.current) return;

    const availableSlots = MAX_IMAGES - images.length;

    if (availableSlots <= 0) {
      setError("Możesz dodać maksymalnie 8 zdjęć.");
      return;
    }

    const filesToProcess = selectedFiles.slice(0, availableSlots);

    const currentNewImageBytes = images.reduce(
      (total, image) => total + (image.file?.size ?? 0),
      0,
    );

    const remainingBytes =
      MAX_TOTAL_IMAGE_BYTES - currentNewImageBytes;

    if (remainingBytes <= 0) {
      setError("Łączny rozmiar nowych zdjęć osiągnął 5 MB.");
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
    setError("");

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

      const newBytes = combined.reduce(
        (total, image) => total + (image.file?.size ?? 0),
        0,
      );

      if (combined.length > MAX_IMAGES) {
        throw new Error("Możesz dodać maksymalnie 8 zdjęć.");
      }

      if (newBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error("Łączny rozmiar nowych zdjęć przekracza 5 MB.");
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

  const removeImage = (index: number) => {
    if (compressionLock.current) return;

    const image = images[index];

    if (image && previewUrls.current.has(image.preview)) {
      URL.revokeObjectURL(image.preview);
      previewUrls.current.delete(image.preview);
    }

    setImages((previous) =>
      previous.filter((_, currentIndex) => currentIndex !== index),
    );
  };

  const handleCategoryChange = (name: string, path: string) => {
    setCategory({ name, path });
  };

  const handleCityChange = (city: string, region: string) => {
    setCollectionCity(`${city},${region}`);
  };

  const handleSubmit = async (action: string) => {
    if (compressionLock.current || isCompressing) {
      setError("Poczekaj, aż optymalizacja zdjęć zostanie zakończona.");
      return;
    }

    if (!getUpdateToken()) {
      navigate("/shop", { replace: true });
      return;
    }

    if (images.length === 0) {
      setError("Dodaj przynajmniej jedno zdjęcie.");
      return;
    }

    if (images.length > MAX_IMAGES) {
      setError("Maksymalnie 8 zdjęć.");
      return;
    }

    const newImageBytes = images.reduce(
      (total, image) => total + (image.file?.size ?? 0),
      0,
    );

    if (newImageBytes > MAX_TOTAL_IMAGE_BYTES) {
      setError("Łączny rozmiar nowych zdjęć przekracza 5 MB.");
      return;
    }

    const dataToSend = new FormData();

    dataToSend.append("name", formData.name);
    dataToSend.append("id", String(listingId));
    dataToSend.append("description", formData.description);
    dataToSend.append("condition", formData.condition);
    dataToSend.append("shippingInfo", formData.shippingInfo);
    dataToSend.append("brand", formData.brand);
    dataToSend.append("quantity", String(formData.quantity));
    dataToSend.append("status", action);
    dataToSend.append("categoryPath", category.path);
    dataToSend.append("price", formData.price || "0.00");
    dataToSend.append("minPrice", formData.minPrice || "0.00");
    dataToSend.append("sku", formData.sku);
    dataToSend.append("itemSize", formData.itemSize);
    dataToSend.append("shippingCostPayer", formData.shippingCostPayer);
    dataToSend.append("productionYear", formData.yearMade);
    dataToSend.append("model", formData.model);
    dataToSend.append("itemNumber", formData.itemNumber);
    dataToSend.append("width", formData.width);
    dataToSend.append("height", formData.height);
    dataToSend.append("depth", formData.depth);
    dataToSend.append(
      "personalCollectionAvailable",
      String(isCollectAvailable),
    );
    dataToSend.append("collectionCity", collectionCity);
    dataToSend.append("token", String(getUpdateToken()));

    // Existing media IDs are sent as references, not file uploads.
    // The backend must retain these records and their original paths.
    images.forEach((image, index) => {
      if (image.mediaId != null) {
        dataToSend.append(
          "existingMediaIds",
          String(image.mediaId),
        );
      }

      // Only newly selected images have a File and are uploaded.
      if (image.file instanceof File) {
        dataToSend.append("images", image.file, image.file.name);
      }

      dataToSend.append("imageSortOrder", String(index));
    });

    try {
      setError("");

      const response = await editListing(dataToSend);

      if (response.data === true) {
        localStorage.removeItem("update-token");
        navigate("/shop");
        return;
      }

      if (response.error) {
        const errorResponse = response.error as {
          data?: { message?: unknown };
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
              .map(String)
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

  const token = getUpdateToken();

  if (!token) {
    return null;
  }

  return (
    <main className="add-product">
      <header className="add-product__header">
        <div className="add-product__header-left">
          <Link to="/account/listings/me" className="add-product__back">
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
            onClick={() => void handleSubmit("DRAFT")}
            disabled={isCompressing}
          >
            {t("add_listing.header.actions.save_draft")}
          </button>

          <button
            type="button"
            form="add-product-form"
            className="add-product__publish-btn"
            onClick={() => void handleSubmit("PUBLISH")}
            disabled={isCompressing}
          >
            {t("add_listing.header.actions.publish")}
          </button>
        </div>
      </header>

      <div className="add-product__error-container" role="alert">
        {error && (
          <span className="add-product__error-text">{error}</span>
        )}
      </div>

      <form
        id="add-product-form"
        className="add-product__form"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="add-product__layout">
          <div className="add-product__main">
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>{t("add_listing.sections.images.title")}</h2>
                  <p>{t("add_listing.sections.images.subtitle")}</p>
                </div>

                <span>{images.length}/8</span>

                {isCompressing && (
                  <span role="status">Optymalizowanie zdjęć...</span>
                )}
              </div>

              <div className="product-images">
                {images.map((image, index) => (
                  <div
                    className="product-image"
                    key={image.mediaId ?? image.preview}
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
                      aria-label={`Remove image ${index + 1}`}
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

                {images.length < MAX_IMAGES && (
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

                <CategoryDropdownSelect
                  onChange={handleCategoryChange}
                  name="category"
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
                    <option value="" disabled>
                      {t("add_listing.fields.condition.placeholder")}
                    </option>
                    {conditions?.map((condition) => (
                      <option key={condition.id} value={condition.name}>
                        {t(
                          `product_conditions.conditions.${sanitizeBackendKey(
                            condition.name.toLowerCase(),
                          )}`,
                        )}
                      </option>
                    ))}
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
                    value={formData.model || ""}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="itemNumber">
                    {t("add_listing.fields.automotive.oem_number")}
                  </label>
                  <input
                    id="itemNumber"
                    name="itemNumber"
                    type="text"
                    value={formData.itemNumber || ""}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="yearMade">
                    {t("add_listing.fields.automotive.year")}
                  </label>
                  <input
                    id="yearMade"
                    name="yearMade"
                    type="text"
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
                      placeholder={t("add_listing.fields.description.placeholder")}
                      value={formData.description || ""}
                      onChange={handleTextInputChange}
                    />
                    <span className="form-field__hint">
                      {t("add_listing.fields.description.hint")}
                    </span>
                    <div className="description-guidance">
                      <strong>
                        {t("add_listing.fields.description.measurement_tips.title")}
                      </strong>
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
                  <label htmlFor="minPrice">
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

            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>{t("add_listing.sections.shipping.title")}</h2>
                </div>
              </div>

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
                      onChange={(event) =>
                        setIsCollectAvailable(event.target.checked)
                      }
                    />
                    <span>
                      {t("add_listing.fields.shipping_info.personal_collection.header")}
                    </span>
                  </label>
                  <small>
                    {t("add_listing.fields.shipping_info.personal_collection.sub_header")}
                  </small>
                </div>

                {isCollectAvailable && (
                  <CityDropdownSelect
                    name="collectionCity"
                    value={collectionCity.split(",")[0]}
                    onChange={handleCityChange}
                  />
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
                  {t(
                    formData.shippingCostPayer === "SELLER"
                      ? "add_listing.fields.shipping_cost_payer.seller_hint"
                      : "add_listing.fields.shipping_cost_payer.buyer_hint",
                  )}
                </span>
              </div>

              <div className="form-field">
                <label htmlFor="itemSize">
                  {t("add_listing.fields.cargo_sizes.label")}
                </label>
                <select
                  id="itemSize"
                  name="itemSize"
                  value={formData.itemSize || ""}
                  onChange={handleSelectChange}
                >
                  <option value="" disabled>
                    {t("add_listing.fields.cargo_sizes.placeholder")}
                  </option>
                  {ITEM_SIZE.map((size) => (
                    <option key={size.id} value={size.value}>
                      {t(
                        `add_listing.fields.cargo_sizes.item_size.${size.value}`,
                      )}
                    </option>
                  ))}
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
                  placeholder={t("add_listing.fields.shipping_info.placeholder")}
                  value={formData.shippingInfo}
                  onChange={handleTextInputChange}
                />
              </div>
            </section>
          </div>

          <aside className="add-product__sidebar">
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
                    <p>
                      {t("add_listing.sidebar.status.publish_desc")}
                    </p>
                  </div>
                </div>
              </div>
            </section>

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

            <section className="product-card product-card--preview">
              <div className="product-card__header">
                <h3>{t("add_listing.sidebar.preview.title")}</h3>
              </div>
              <div className="product-preview">
                <div className="product-preview__image">
                  {images.length > 0 ? (
                    <img src={images[0].preview} alt="Product preview" />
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
