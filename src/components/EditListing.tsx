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
} from "../features/api/itemApi";
import {
  useGetAllConditionsQuery,
  useGetBrandsQuery,
} from "../features/api/transApi";
import { useAppSelector } from "../store";
import type { TbrandResponse } from "../types/TBrandResponse";
import type { TListTrans } from "../types/TListTrans";
import type { TProductData } from "../types/TProductData";
import { sanitizeBackendKey } from "../util/util";
import CategoryDropdownSelect from "./CategoryDropdownSelect";
import CityDropdownSelect from "./CityDropdownSelect";
import SearchSelect from "./SearchSelect";

const MAX_IMAGES = 8;
const MAX_TOTAL_IMAGE_BYTES = 5_000_000;
const IMAGE_TARGET_BYTES = 600_000;

export type TFile = {
  file: Blob;
  preview: string;
};

/**
 * Compress an image progressively until it meets its target size.
 */
const compressListingImage = async (
  file: File,
  targetBytes: number,
): Promise<File> => {
  if (targetBytes <= 0) {
    throw new Error("Usuń zdjęcie, aby zwolnić miejsce.");
  }

  const attempts = [
    { width: 1920, quality: 0.85 },
    { width: 1600, quality: 0.78 },
    { width: 1400, quality: 0.7 },
    { width: 1200, quality: 0.62 },
    { width: 1000, quality: 0.55 },
    { width: 800, quality: 0.45 },
  ];

  let source = file;

  for (const attempt of attempts) {
    try {
      const compressed = await imageCompression(source, {
        maxSizeMB: targetBytes / (1024 * 1024),
        maxWidthOrHeight: attempt.width,
        initialQuality: attempt.quality,
        useWebWorker: false,
        fileType: "image/webp",
        preserveExif: false,
      });

      if (
        compressed.size > 0 &&
        compressed.size <= targetBytes &&
        ["image/webp", "image/jpeg", "image/png"].includes(
          compressed.type,
        )
      ) {
        const extensions: Record<string, string> = {
          "image/webp": "webp",
          "image/jpeg": "jpg",
          "image/png": "png",
        };

        const extension = extensions[compressed.type];

        return new File(
          [compressed],
          `${file.name.replace(/\.[^.]+$/, "")}.${extension}`,
          {
            type: compressed.type,
            lastModified: file.lastModified,
          },
        );
      }

      if (compressed.size > 0) {
        source = new File([compressed], file.name, {
          type: compressed.type || file.type,
          lastModified: file.lastModified,
        });
      }
    } catch (error) {
      console.warn("Image compression attempt failed:", error);
    }
  }

  throw new Error(
    `Nie udało się zmniejszyć zdjęcia "${file.name}" do wymaganego rozmiaru. Wybierz inne zdjęcie.`,
  );
};

const EditListing = () => {
  const roles = useAppSelector((state) => state.userSlice.roles);

  const { listingId } = useParams<{ listingId: string }>();

  const [images, setImages] = useState<TFile[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);

  const compressionLock = useRef(false);
  const previewUrls = useRef(new Set<string>());
  const mounted = useRef(true);

  const { data: conditions } = useGetAllConditionsQuery();
  const [getListing] = useLazyGetListingQuery();
  const [editLisitng] = useEditListingMutation();

  const { data: brands = [] } = useGetBrandsQuery();

  const { t } = useTranslation();
  const navigate = useNavigate();

  const [isCollectAvailable, setIsCollectAvailable] =
    useState<boolean>(false);

  const [collectionCity, setCollectionCity] = useState("");

  const [category, setCategory] = useState<{
    name: string;
    path: string;
  }>({
    name: "",
    path: "",
  });

  const [error, setError] = useState<string>("");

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
    collectionCity: "",
  });

  /**
   * Component lifecycle and preview cleanup.
   */
  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;

      previewUrls.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });

      previewUrls.current.clear();
    };
  }, []);

  /**
   * Load listing and compress its existing images.
   */
  async function fetchListing() {
    if (!listingId) return;

    try {
      setIsCompressing(true);
      setError("");

      const response = await getListing(
        parseInt(listingId, 10),
      );


      console.log(response);

      if (!response.data) {
        throw new Error("Nie udało się pobrać ogłoszenia.");
      }

      const listing = response.data as TListTrans;

      const mediaObj: TFile[] = await Promise.all(
        listing.media.map(async (item) => {
          const res = await fetch(item.image);

          if (!res.ok) {
            throw new Error("Nie udało się pobrać zdjęcia.");
          }

          const rawBlob = await res.blob();

          const extractedFileName =
            new URL(item.image).pathname.split("/").pop() ||
            "image.jpg";

          const originalFile = new File(
            [rawBlob],
            extractedFileName,
            {
              type: rawBlob.type || "image/jpeg",
              lastModified: Date.now(),
            },
          );

          const optimizedFile = await compressListingImage(
            originalFile,
            IMAGE_TARGET_BYTES,
          );

          return {
            file: optimizedFile,
            preview: item.image,
          };
        }),
      );

      if (!mounted.current) return;

      if (mediaObj.length > MAX_IMAGES) {
        throw new Error(
          "Ogłoszenie zawiera więcej zdjęć niż dozwolona liczba 8.",
        );
      }

      const totalBytes = mediaObj.reduce(
        (sum, image) => sum + image.file.size,
        0,
      );

      if (totalBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error(
          "Łączny rozmiar zdjęć przekracza 5 MB.",
        );
      }

      setImages(mediaObj);

      setFormData({
        id: listing.listingId,
        name: listing.productName,
        category: {
          name: listing.category.name,
          path: listing.category.path,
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
        shippingCostPayer:
          listing.shippingCostPayer ?? "BUYER",
        model: listing.model,
        collectionCity: "",
        itemNumber: listing.itemNumber,
        width: String(listing.width),
        height: String(listing.height),
        depth: String(listing.depth),
        yearMade: String(listing.productionYear),
      });

      setIsCollectAvailable(
        Boolean(listing.personalCollectionAvailable),
      );

      setCollectionCity(listing.collectionCity || "");
      setCategory(listing.category);
    } catch (loadError) {
      console.error("Failed to load listing:", loadError);

      if (mounted.current) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Nie udało się pobrać ogłoszenia.",
        );
      }
    } finally {
      if (mounted.current) {
        setIsCompressing(false);
      }
    }
  }

  useEffect(() => {
    fetchListing();
  }, [listingId]);

  /**
   * Input handlers.
   */
  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const { name, value } = e.target;

    setError("");

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectChange = (
    e: ChangeEvent<HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setError("");

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTextInputChange = (
    e: ChangeEvent<HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setError("");

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /**
   * Compress and add selected images.
   */
  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files ?? []);

    e.target.value = "";

    if (!files.length || compressionLock.current) return;

    const available = MAX_IMAGES - images.length;

    if (available <= 0) {
      setError("Możesz dodać maksymalnie 8 zdjęć.");
      return;
    }

    const selectedFiles = files.slice(0, available);

    const currentBytes = images.reduce(
      (sum, image) => sum + image.file.size,
      0,
    );

    const remainingBytes =
      MAX_TOTAL_IMAGE_BYTES - currentBytes;

    if (remainingBytes <= 0) {
      setError(
        "Łączny rozmiar zdjęć przekracza 5 MB. Usuń zdjęcie, aby dodać kolejne.",
      );
      return;
    }

    const targetBytes = Math.min(
      IMAGE_TARGET_BYTES,
      Math.floor(remainingBytes / selectedFiles.length),
    );

    if (targetBytes <= 0) {
      setError(
        "Nie ma wystarczającego miejsca na kolejne zdjęcie.",
      );
      return;
    }

    compressionLock.current = true;
    setIsCompressing(true);
    setError("");

    const newImages: TFile[] = [];

    try {
      for (const file of selectedFiles) {
        if (!file.type.startsWith("image/")) {
          throw new Error(
            "Wybierz prawidłowy plik zdjęcia.",
          );
        }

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
        (sum, image) => sum + image.file.size,
        0,
      );

      if (combined.length > MAX_IMAGES) {
        throw new Error(
          "Możesz dodać maksymalnie 8 zdjęć.",
        );
      }

      if (combinedBytes > MAX_TOTAL_IMAGE_BYTES) {
        throw new Error(
          "Łączny rozmiar zdjęć przekracza 5 MB.",
        );
      }

      if (mounted.current) {
        setImages(combined);
      }
    } catch (uploadError) {
      newImages.forEach(({ preview }) => {
        URL.revokeObjectURL(preview);
        previewUrls.current.delete(preview);
      });

      console.error(
        "Image compression failed:",
        uploadError,
      );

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
   * Remove image.
   */
  const removeImage = (index: number) => {
    if (compressionLock.current) return;

    const image = images[index];

    if (
      image &&
      previewUrls.current.has(image.preview)
    ) {
      URL.revokeObjectURL(image.preview);
      previewUrls.current.delete(image.preview);
    }

    setImages((prev) =>
      prev.filter((_, i) => i !== index),
    );
  };

  /**
   * Category and city handlers.
   */
  const handleCategoryChange = (
    categoryName: string,
    path: string,
  ) => {
    setCategory({
      name: categoryName,
      path,
    });
  };

  const handleCityChange = (
    city: string,
    region: string,
  ) => {
    setCollectionCity(`${city},${region}`);
  };

  /**
   * Form submission.
   */
  const handleButtonClick = (action: string) => {
    void handleSubmit(action);
  };

  const handleSubmit = async (action: string) => {
    if (compressionLock.current || isCompressing) {
      setError(
        "Poczekaj, aż optymalizacja zdjęć zostanie zakończona.",
      );
      return;
    }

    const totalBytes = images.reduce(
      (sum, image) => sum + image.file.size,
      0,
    );

    if (images.length > MAX_IMAGES) {
      setError(
        "Maksymalnie 8 zdjęć. Usuń nadmiarowe zdjęcia.",
      );
      return;
    }

    if (totalBytes > MAX_TOTAL_IMAGE_BYTES) {
      setError(
        "Łączny rozmiar zdjęć przekracza 5 MB. Usuń lub zastąp zbyt duże zdjęcia.",
      );
      return;
    }

    if (images.length === 0) {
      setError("Dodaj przynajmniej jedno zdjęcie.");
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
    dataToSend.append(
      "description",
      productData.description,
    );
    dataToSend.append(
      "condition",
      productData.condition,
    );
    dataToSend.append(
      "shippingInfo",
      productData.shippingInfo,
    );
    dataToSend.append("brand", productData.brand);
    dataToSend.append(
      "quantity",
      String(productData.quantity),
    );
    dataToSend.append("status", productData.status);
    dataToSend.append(
      "categoryPath",
      category.path,
    );
    dataToSend.append(
      "price",
      productData.price || "0.00",
    );
    dataToSend.append(
      "minPrice",
      productData.minPrice || "0.00",
    );
    dataToSend.append("sku", productData.sku);
    dataToSend.append(
      "itemSize",
      productData.itemSize,
    );
    dataToSend.append(
      "shippingCostPayer",
      productData.shippingCostPayer,
    );
    dataToSend.append(
      "productionYear",
      productData.yearMade,
    );
    dataToSend.append("model", productData.model);
    dataToSend.append(
      "itemNumber",
      productData.itemNumber,
    );
    dataToSend.append("width", productData.width);
    dataToSend.append("height", productData.height);
    dataToSend.append("depth", productData.depth);

    dataToSend.append(
      "personalCollectionAvailable",
      String(isCollectAvailable),
    );

    dataToSend.append(
      "collectionCity",
      collectionCity,
    );

    images.forEach((image, index) => {
      const file = image.file;

      if (file instanceof File) {
        dataToSend.append("images", file, file.name);
      } else {
        dataToSend.append(
          "images",
          file,
          `image-${index + 1}.webp`,
        );
      }

      dataToSend.append(
        "imageSortOrder",
        String(index),
      );
    });

    try {
      setError("");

      const response = await editLisitng(dataToSend);

      if (response.data === true) {
        navigate(
          roles.includes("ROLE_ADMIN")
            ? "/account/admin/listings"
            : "/account/listings/me",
        );

        return;
      }

      if (response.error) {
        const errorResponse = response.error as {
          data?: {
            message?: string | Record<string, string>;
            error?: Record<string, unknown>;
          };
          status?: number;
          message?: string;
        };

        const responseMessage =
          errorResponse.data?.message;

        if (typeof responseMessage === "string") {
          setError(responseMessage);
        } else if (responseMessage) {
          setError(
            Object.values(responseMessage).join("\n"),
          );
        } else {
          setError(
            errorResponse.message ||
            "Nie udało się zaktualizować ogłoszenia.",
          );
        }
      }
    } catch (submitError) {
      console.error(
        "Listing update failed:",
        submitError,
      );

      setError(
        "Wystąpił błąd podczas aktualizacji ogłoszenia.",
      );
    }
  };

  return (
    <main className="add-product">
      <header className="add-product__header">
        <div className="add-product__header-left">
          <Link
            to="/account/listings/me"
            className="add-product__back"
          >
            <FiArrowLeft />
          </Link>

          <div>
            <h1>
              {t("add_listing.header.title_edit")}
            </h1>

            <p>
              {t("add_listing.header.subtitle")}
            </p>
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
        {error && (
          <span className="add-product__error-text">
            {error}
          </span>
        )}
      </div>

      <form
        id="add-product-form"
        className="add-product__form"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="add-product__layout">
          <div className="add-product__main">
            {/* Product images */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>
                    {t("add_listing.sections.images.title")}
                  </h2>

                  <p>
                    {t("add_listing.sections.images.subtitle")}
                  </p>
                </div>

                <span>{images.length}/8</span>

                {isCompressing && (
                  <span role="status">
                    Optymalizowanie zdjęć...
                  </span>
                )}
              </div>

              <div className="product-images">
                {images.map((image, index) => (
                  <div
                    className="product-image"
                    key={`${image.preview}-${index}`}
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
                        {t(
                          "add_listing.sections.images.main_label",
                        )}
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

                    <span>
                      {t(
                        "add_listing.sections.images.add_btn",
                      )}
                    </span>

                    <small>
                      {t(
                        "add_listing.sections.images.hint",
                      )}
                    </small>
                  </label>
                )}
              </div>
            </section>

            {/* Basic information */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>
                    {t("add_listing.sections.info.title")}
                  </h2>

                  <p>
                    {t("add_listing.sections.info.subtitle")}
                  </p>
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
                      placeholder={t(
                        "add_listing.fields.name.placeholder",
                      )}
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
                      {t(
                        "add_listing.fields.condition.placeholder",
                      )}
                    </option>

                    {conditions?.map((condition) => (
                      <option
                        key={condition.id}
                        value={condition.name}
                      >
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
                    {t(
                      "add_listing.fields.automotive.oem_number",
                    )}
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
                      {t(
                        "add_listing.fields.description.label",
                      )}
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
                      {t(
                        "add_listing.fields.description.hint",
                      )}
                    </span>

                    <div className="description-guidance">
                      <strong>
                        {t(
                          "add_listing.fields.description.measurement_tips.title",
                        )}
                      </strong>

                      <ul>
                        <li>
                          {t(
                            "add_listing.fields.description.measurement_tips.items.tip_1",
                          )}
                        </li>

                        <li>
                          {t(
                            "add_listing.fields.description.measurement_tips.items.tip_2",
                          )}
                        </li>

                        <li>
                          {t(
                            "add_listing.fields.description.measurement_tips.items.tip_3",
                          )}
                        </li>

                        <li>
                          {t(
                            "add_listing.fields.description.measurement_tips.items.tip_4",
                          )}
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Pricing and inventory */}
            <section className="product-section">
              <div className="product-section__header">
                <div>
                  <h2>
                    {t("add_listing.sections.pricing.title")}
                  </h2>

                  <p>
                    {t("add_listing.sections.pricing.subtitle")}
                  </p>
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
                    placeholder={t(
                      "add_listing.fields.sku.placeholder",
                    )}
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
                  <h2>
                    {t("add_listing.sections.shipping.title")}
                  </h2>
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="shippingCostPayer">
                  {t(
                    "add_listing.fields.shipping_cost_payer.label",
                  )}
                </label>

                <select
                  id="shippingCostPayer"
                  name="shippingCostPayer"
                  value={formData.shippingCostPayer}
                  onChange={handleSelectChange}
                >
                  <option value="BUYER">
                    {t(
                      "add_listing.fields.shipping_cost_payer.buyer",
                    )}
                  </option>

                  <option value="SELLER">
                    {t(
                      "add_listing.fields.shipping_cost_payer.seller",
                    )}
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
                      onChange={(e) =>
                        setIsCollectAvailable(e.target.checked)
                      }
                    />

                    <span>
                      {t(
                        "add_listing.fields.shipping_info.personal_collection.header",
                      )}
                    </span>
                  </label>

                  <small>
                    {t(
                      "add_listing.fields.shipping_info.personal_collection.sub_header",
                    )}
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

              {/* Item size */}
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
                    {t(
                      "add_listing.fields.cargo_sizes.placeholder",
                    )}
                  </option>

                  {ITEM_SIZE.map((size) => (
                    <option
                      key={size.id}
                      value={size.value}
                    >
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
                  {t(
                    "add_listing.fields.shipping_info.label",
                  )}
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

          {/* Right sidebar */}
          <aside className="add-product__sidebar">
            {/* Publish */}
            <section className="product-card">
              <div className="product-card__header">
                <h3>
                  {t("add_listing.sidebar.status.title")}
                </h3>
              </div>

              <div className="status-option">
                <div className="status-option__icon">
                  <span className="primary" />
                </div>

                <div className="status-option__message">
                  <div>
                    <strong>
                      {t(
                        "add_listing.sidebar.status.publish_label",
                      )}
                    </strong>

                    <p>
                      {t(
                        "add_listing.sidebar.status.publish_desc",
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Tips */}
            <section className="product-card">
              <div className="product-card__header">
                <h3>
                  {t("add_listing.sidebar.tips.title")}
                </h3>
              </div>

              <ul className="product-tips">
                <li>
                  {t("add_listing.sidebar.tips.tip1")}
                </li>

                <li>
                  {t("add_listing.sidebar.tips.tip2")}
                </li>

                <li>
                  {t("add_listing.sidebar.tips.tip3")}
                </li>

                <li>
                  {t("add_listing.sidebar.tips.tip4")}
                </li>
              </ul>
            </section>

            {/* Preview */}
            <section className="product-card product-card--preview">
              <div className="product-card__header">
                <h3>
                  {t("add_listing.sidebar.preview.title")}
                </h3>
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
                      t(
                        "add_listing.sidebar.preview.fallback_category",
                      )}
                  </span>

                  <h4>
                    {formData.name ||
                      t(
                        "add_listing.sidebar.preview.fallback_name",
                      )}
                  </h4>

                  <strong>
                    {formData.price || "0.00"} zł
                  </strong>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </form>
    </main>
  );
};

export default EditListing;