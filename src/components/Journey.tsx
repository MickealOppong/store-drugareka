import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import agd from "../assets/images/kasoa-agd.jpg";
import bags from "../assets/images/kasoa-bags.jpg";
import carParts from "../assets/images/kasoa-car-parts.jpg";
import fashion from "../assets/images/kasoa-fashion.jpg";
import furniture from "../assets/images/kasoa-furniture.jpg";

const items = [
  ["furniture", furniture],
  ["agd", agd],
  ["fashion", fashion],
  ["bags", bags],
  ["car-parts", carParts],
];

const stopKeys = [
  "seller",
  "listing",
  "order",
  "new_owner",
];

export function Journey() {
  const { t } = useTranslation();

  const [item, setItem] = useState(0);
  const [stop, setStop] = useState(0);
  const [auto, setAuto] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (!auto) return;

    const timer = window.setTimeout(() => {
      setStop((currentStop) => {
        if (currentStop === stopKeys.length - 1) {
          setItem((currentItem) => (currentItem + 1) % items.length);
          return 0;
        }

        return currentStop + 1;
      });
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [auto, stop]);

  return (
    <div className="journey">
      <figure>
        {items.map(([key, image], i) => (
          <img
            key={key}
            src={image}
            alt={i === item ? t(`sell_page.journey.assets.${key}`) : ""}
            className={i === item ? "is-on" : ""}
          />
        ))}

        <figcaption>
          <strong>
            {t(`sell_page.journey.assets.${items[item][0]}`)}
          </strong>
          <span>
            {t(`sell_page.journey.stops.${stopKeys[stop]}`)}
          </span>
        </figcaption>
      </figure>

      <ol
        style={
          {
            "--progress": stop / (stopKeys.length - 1),
          } as React.CSSProperties & { "--progress": number }
        }
      >
        {stopKeys.map((key, i) => (
          <li key={key} className={i <= stop ? "is-done" : ""}>
            <button
              type="button"
              aria-current={i === stop ? "step" : undefined}
              onClick={() => {
                setAuto(false);
                setStop(i);
              }}
            >
              {t(`sell_page.journey.stops.${key}`)}
            </button>
          </li>
        ))}
      </ol>

      <div className="journey-items">
        {items.map(([key, file], i) => (
          <button
            type="button"
            key={file}
            aria-pressed={i === item}
            onClick={() => {
              setAuto(false);
              setItem(i);
              setStop(0);
            }}
          >
            {t(`sell_page.journey.assets.${key}`)}
          </button>
        ))}

        <button type="button" onClick={() => setAuto((current) => !current)} style={{ display: 'none' }}>
          {auto
            ? t("sell_page.journey.pause")
            : t("sell_page.journey.play")}
        </button>
      </div>
    </div>
  );
}