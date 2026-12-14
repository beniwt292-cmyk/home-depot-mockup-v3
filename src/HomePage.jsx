import { bannerImageStyle } from "./bannerImage.js";
import React, { useEffect, useState } from "react";
import {
  Star,
  Truck,
  Ruler,
  PaintBucket,
  Blinds,
  Wrench,
  Clock,
  Zap,
  Sparkles,
  Tag,
  Sun,
  Layers,
  Grid2x2,
  PanelTop,
  SlidersHorizontal,
  ShieldCheck,
  Home,
  CreditCard,
  Palette,
  Package,
  Award,
  CheckCircle2
} from "lucide-react";

// Home page (mockup). Styled to closely match The Home Depot homepage layout,
// typography, rounded banner proportions, and section rhythm while keeping
// content focused on window treatments and BEHR x VENETA.

export const DEFAULT_HOME_PAGE_SETTINGS = {
  sponsoredMain: {
    label: "Sponsored",
    mode: "template",
    fullImageUrl: "",
    imageZoom: 1,
    imagePosX: 50,
    imagePosY: 50,
    tileImageZoom: 1,
    tileImagePosX: 50,
    tileImagePosY: 50,
    brand: "BEHR × VENETA",
    logoUrl: "",
    headline: "PAINT MEETS SHADES",
    subhead: "Pick your BEHR paint color and get VENETA roller shades matched to your walls.",
    ctaText: "Find Your Match",
    ctaUrl: "/window-treatments/product/535414-BEHR",
    imageUrl: "",
    productModel: "535414-BEHR"
  },
  sponsoredSecond: {
    label: "Sponsored",
    mode: "template",
    fullImageUrl: "",
    imageZoom: 1,
    imagePosX: 50,
    imagePosY: 50,
    tileImageZoom: 1,
    tileImagePosX: 50,
    tileImagePosY: 50,
    brand: "VENETA",
    logoUrl: "/veneta-logo.svg",
    headline: "DARKER ROOMS, BETTER SLEEP",
    subhead: "Custom Room Darkening Roller Shades",
    ctaText: "Shop Now",
    ctaUrl: "/window-treatments/product/535415",
    imageUrl: "",
    productModel: "535415"
  }
};

function mergeTile(defaults, value) {
  const source = value && typeof value === "object" ? value : {};
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [
      key,
      typeof source[key] === typeof fallback ? source[key] : fallback
    ])
  );
}

export function mergeHomePageSettings(value) {
  const source = value && typeof value === "object" ? value : {};
  return {
    sponsoredMain: mergeTile(DEFAULT_HOME_PAGE_SETTINGS.sponsoredMain, source.sponsoredMain),
    sponsoredSecond: mergeTile(DEFAULT_HOME_PAGE_SETTINGS.sponsoredSecond, source.sponsoredSecond)
  };
}

const RECENTLY_VIEWED_MODELS = ["10793478808588", "535414-BEHR", "535415", "534305", "706321"];
const FEATURED_SHELF_MODELS = ["535414-BEHR", "535415-BEHR", "535406", "534305", "534896", "501914"];
const SHELF_TABS = [
  { label: "All", category: "" },
  { label: "Roller Shades", category: "Roller Shades" },
  { label: "Cellular Shades", category: "Cellular Shades" },
  { label: "Blinds", category: "Faux Wood Blinds" },
  { label: "Shutters", category: "Plantation Shutters" }
];

const SHOP_BY_CATEGORY_ITEMS = [
  { label: "Daily Deals", icon: Tag, action: "grid" },
  { label: "BEHR Paint Collection", icon: Palette, action: "behr" },
  { label: "Roller Shades", icon: PanelTop, category: "Roller Shades" },
  { label: "Cellular Shades", icon: Layers, category: "Cellular Shades" },
  { label: "Faux Wood Blinds", icon: Blinds, category: "Faux Wood Blinds" },
  { label: "Vertical Blinds", icon: SlidersHorizontal, category: "Vertical Blinds" },
  { label: "Plantation Shutters", icon: Grid2x2, category: "Plantation Shutters" },
  { label: "Woven Wood Shades", icon: Sun, category: "Woven Wood Shades" },
  { label: "Banded Shades", icon: Sparkles, category: "Banded Shades" },
  { label: "Solar Shades", icon: Sun, category: "Solar Shades" },
  { label: "Vinyl Mini Blinds", icon: Blinds, category: "Vinyl Mini Blinds" },
  { label: "Paint & Color", icon: PaintBucket, path: "/paint" },
  { label: "Window Treatments", icon: Home, path: "/window-treatments" },
  { label: "Measure & Install", icon: Ruler, action: "grid" },
  { label: "In-Stock Quick Ship", icon: Package, action: "grid" }
];

function findByModel(products, model) {
  const key = String(model || "").trim();
  const exact = products.find((product) => String(product?.model || "").trim() === key);
  if (exact) return exact;
  if (key === "535414-COPY") {
    return products.find((product) => String(product?.model || "").trim() === "535414-BEHR");
  }
  return undefined;
}

function pickProducts(products, models, count) {
  const picked = models.map((model) => findByModel(products, model)).filter(Boolean);
  const extras = products.filter((product) => !picked.includes(product) && product?.price);
  return [...picked, ...extras].slice(0, count);
}

function toNumber(value) {
  const n = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function money(value) {
  return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function Price({ value }) {
  const [dollars, cents = "00"] = money(value).split(".");
  return (
    <span className="hd-home-price">
      <sup>$</sup>
      {dollars}
      <sup>{cents}</sup>
    </span>
  );
}

function Stars({ rating = 4.6, reviews = 0 }) {
  return (
    <div className="hd-home-rating">
      <span className="hd-home-stars">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} size={11} className={i < Math.round(rating) ? "filled" : ""} />
        ))}
      </span>
      {reviews ? <span>({Number(reviews).toLocaleString()})</span> : null}
    </div>
  );
}

function RecentlyViewedCard({ product, imgSrc, onOpen }) {
  const price = toNumber(product.price);
  const badge = product.badge || (String(product.brand || "").includes("Home Decorators") ? "Exclusive" : "");
  return (
    <article
      className="hd-home-rv-card"
      onClick={() => onOpen?.(product)}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen?.(product);
      }}
    >
      <div className="hd-home-rv-badge-row">
        {badge ? <span className="hd-home-exclusive-pill">{badge}</span> : <span className="hd-home-rv-badge-spacer" />}
      </div>
      <div className="hd-home-rv-image">
        {product.imageUrl ? <img src={imgSrc(product.imageUrl)} alt="" /> : <Blinds size={42} strokeWidth={1.2} />}
      </div>
      <p className="hd-home-rv-title">
        <b>{product.brand} </b>
        {product.name}
      </p>
      <Stars rating={toNumber(product.rating) || 4.6} reviews={toNumber(product.reviews)} />
      {price ? (
        <div className="hd-home-rv-price">
          <Price value={price} />
        </div>
      ) : null}
      <button type="button" className="hd-home-add-cart" onClick={(e) => e.stopPropagation()}>
        Add to Cart
      </button>
    </article>
  );
}

function ShelfProductCard({ product, pct = 0.2, imgSrc, onOpen }) {
  const price = toNumber(product.price);
  const was = pct ? price / (1 - pct) : toNumber(product.was);
  const savePct = was > price ? Math.round(((was - price) / was) * 100) : 0;
  return (
    <article
      className="hd-home-shelf-card"
      onClick={() => onOpen?.(product)}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen?.(product);
      }}
    >
      {savePct ? (
        <span className="hd-home-shelf-flag">
          SAVE
          <strong>{savePct}%</strong>
        </span>
      ) : null}
      <div className="hd-home-shelf-image">
        {product.imageUrl ? <img src={imgSrc(product.imageUrl)} alt="" /> : <Blinds size={42} strokeWidth={1.2} />}
      </div>
      <p className="hd-home-shelf-title">
        <b>{product.brand} </b>
        {product.name}
      </p>
      <Stars rating={toNumber(product.rating) || 4.6} reviews={toNumber(product.reviews)} />
      {price ? (
        <div className="hd-home-shelf-price-row">
          <Price value={price} />
          {was > price ? <s className="hd-home-shelf-was">${money(was)}</s> : null}
        </div>
      ) : null}
    </article>
  );
}

function HeroSponsoredMain({ tile, products, imgSrc, onClick }) {
  const fallbackProduct = findByModel(products, tile.productModel);
  const image = tile.imageUrl || fallbackProduct?.imageUrl || "";
  if (tile.mode === "image" && String(tile.fullImageUrl || "").trim()) {
    return (
      <button
        type="button"
        className="hd-home-hero-main hd-home-full-img-tile"
        onClick={() => onClick(tile.ctaUrl)}
        aria-label={`${tile.brand} sponsored promotion`}
      >
        <img src={imgSrc(tile.fullImageUrl)} alt="Sponsored promotion" style={bannerImageStyle(tile)} />
      </button>
    );
  }
  return (
    <section
      className="hd-home-hero-main is-link"
      onClick={() => onClick(tile.ctaUrl)}
      role="link"
      aria-label={`${tile.brand} sponsored promotion`}
    >
      <div className="hd-home-hero-main-copy">
        <div className="hd-home-hero-brand-row">
          <span className="hd-home-sponsored-pill">{tile.label || "Sponsored"}</span>
          {tile.logoUrl ? (
            <img className="hd-home-hero-logo" src={imgSrc(tile.logoUrl)} alt={tile.brand} />
          ) : /behr\s*[×x]\s*veneta/i.test(tile.brand || "") ? (
            <span className="hd-home-cobrand" aria-label={tile.brand}>
              <img src="/behr-logo.svg" alt="BEHR" className="hd-home-cobrand-behr" />
              <span className="hd-home-cobrand-x">×</span>
              <img src="/veneta-logo.svg" alt="VENETA" className="hd-home-cobrand-veneta" />
            </span>
          ) : (
            <strong className="hd-home-hero-brand-text">{tile.brand}</strong>
          )}
        </div>
        <h2>{tile.headline}</h2>
        {tile.subhead ? <p>{tile.subhead}</p> : null}
        <button
          type="button"
          className="hd-home-orange-btn"
          onClick={(e) => {
            e.stopPropagation();
            onClick(tile.ctaUrl);
          }}
        >
          {tile.ctaText || "Shop Now"}
        </button>
      </div>
      <div className="hd-home-hero-main-media">
        {image ? (
          <img src={imgSrc(image)} alt="" style={bannerImageStyle(tile, "tileImage")} />
        ) : (
          <Blinds size={72} strokeWidth={1.1} />
        )}
      </div>
    </section>
  );
}

function SponsoredStrip({ tile, products, imgSrc, onClick }) {
  const fallbackProduct = findByModel(products, tile.productModel);
  const altProduct = findByModel(products, "535414") || findByModel(products, "535406") || fallbackProduct;
  const rightImage = tile.imageUrl || fallbackProduct?.imageUrl || "";
  const leftImage = altProduct?.imageUrl || rightImage;

  if (tile.mode === "image" && String(tile.fullImageUrl || "").trim()) {
    return (
      <button
        type="button"
        className="hd-home-sponsored-strip hd-home-full-img-tile"
        onClick={() => onClick(tile.ctaUrl)}
        aria-label={`${tile.brand} sponsored promotion`}
      >
        <img src={imgSrc(tile.fullImageUrl)} alt="Sponsored promotion" style={bannerImageStyle(tile)} />
      </button>
    );
  }

  return (
    <section
      className="hd-home-sponsored-strip is-link"
      onClick={() => onClick(tile.ctaUrl)}
      role="link"
      aria-label={`${tile.brand} sponsored promotion`}
    >
      <div className="hd-home-strip-photo is-left">
        {leftImage ? <img src={imgSrc(leftImage)} alt="" /> : <Blinds size={40} strokeWidth={1.2} />}
      </div>
      <div className="hd-home-strip-brand">
        <span className="hd-home-strip-label">{tile.label || "Sponsored"}</span>
        {tile.logoUrl ? (
          <img src={imgSrc(tile.logoUrl)} alt={tile.brand} className="hd-home-strip-logo" />
        ) : (
          <strong>{tile.brand}</strong>
        )}
      </div>
      <div className="hd-home-strip-copy">
        <h2>{tile.headline}</h2>
        {tile.subhead ? <span className="hd-home-strip-sub">{tile.subhead}</span> : null}
      </div>
      <div className="hd-home-strip-cta-wrap">
        <button
          type="button"
          className="hd-home-strip-cta"
          onClick={(e) => {
            e.stopPropagation();
            onClick(tile.ctaUrl);
          }}
        >
          {tile.ctaText || "Shop Now"}
        </button>
      </div>
      <div className="hd-home-strip-photo is-right">
        {rightImage ? (
          <img src={imgSrc(rightImage)} alt="" style={bannerImageStyle(tile, "tileImage")} />
        ) : (
          <Blinds size={40} strokeWidth={1.2} />
        )}
      </div>
      <div className="hd-home-strip-dots" aria-hidden="true">
        <span className="active" />
        <span />
      </div>
    </section>
  );
}

function useCountdown() {
  const compute = () => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    const mins = Math.max(0, Math.floor((end - now) / 60000));
    return { hrs: Math.floor(mins / 60), mins: mins % 60 };
  };
  const [left, setLeft] = useState(compute);
  useEffect(() => {
    const id = setInterval(() => setLeft(compute()), 30000);
    return () => clearInterval(id);
  }, []);
  return left;
}

export default function HomePage({
  products = [],
  settings,
  imgSrc = (url) => url,
  onNavigate,
  onOpenProduct,
  onCategoryFilter,
  onBannerClick
}) {
  const page = mergeHomePageSettings(settings);
  const countdown = useCountdown();
  const [activeShelfTab, setActiveShelfTab] = useState("All");

  const recentlyViewed = pickProducts(products, RECENTLY_VIEWED_MODELS, 5);

  const selectedTabObj = SHELF_TABS.find((t) => t.label === activeShelfTab) || SHELF_TABS[0];
  const shelfPool = selectedTabObj.category
    ? products.filter((p) => String(p.category || "").toLowerCase() === selectedTabObj.category.toLowerCase() && p.price)
    : pickProducts(products, FEATURED_SHELF_MODELS, 6);
  const shelfProducts = (shelfPool.length >= 4 ? shelfPool : pickProducts(products, FEATURED_SHELF_MODELS, 6)).slice(0, 6);

  const imgRoller = findByModel(products, "535415")?.imageUrl || findByModel(products, "535414")?.imageUrl || "";
  const imgRollerLight = findByModel(products, "535414")?.imageUrl || imgRoller;
  const imgCellular = findByModel(products, "535406")?.imageUrl || findByModel(products, "706321")?.imageUrl || "";
  const imgFauxWood = findByModel(products, "534305")?.imageUrl || "";
  const imgBanded = findByModel(products, "534896")?.imageUrl || imgCellular;
  const imgVertical = findByModel(products, "10793478808588")?.imageUrl || findByModel(products, "505214")?.imageUrl || "";
  const imgWoven = findByModel(products, "501914")?.imageUrl || imgFauxWood;

  const go = (path) => () => onNavigate?.(path);

  const handleCategoryTileClick = (item) => {
    if (item.category) {
      onCategoryFilter?.(item.category);
    } else if (item.path) {
      onNavigate?.(item.path);
    } else if (item.action === "behr") {
      onNavigate?.("/window-treatments/products?category=Roller+Shades&special=BEHR+Paint+Collection");
    } else {
      onNavigate?.("/window-treatments/products");
    }
  };

  return (
    <div className="hd-home-page">
      <style>{HOME_CSS}</style>

      {/* TOP HERO CLUSTER (Row 1: 2/3 + 1/3, Row 2: Full-width Sponsored Strip, Row 3: 1/3 + 2/3) */}
      <div className="hd-home-hero-stack">
        <div className="hd-home-hero-row-1">
          <HeroSponsoredMain tile={page.sponsoredMain} products={products} imgSrc={imgSrc} onClick={onBannerClick} />

          <section className="hd-home-hero-side is-link" onClick={go("/window-treatments/products")} role="link">
            <div className="hd-home-hero-side-copy">
              <span className="hd-home-side-eyebrow">UP TO</span>
              <h2>40% OFF</h2>
              <p className="hd-home-side-sub">Select Custom Blinds &amp; Shades</p>
              <div className="hd-home-side-perk">
                <strong>FREE DELIVERY</strong>
                <span>on orders over $45*</span>
              </div>
              <button type="button" className="hd-home-orange-btn">Shop Now</button>
            </div>
            <div className="hd-home-hero-side-media">
              {imgCellular ? <img src={imgSrc(imgCellular)} alt="" /> : <Blinds size={64} strokeWidth={1.1} />}
            </div>
          </section>
        </div>

        <SponsoredStrip tile={page.sponsoredSecond} products={products} imgSrc={imgSrc} onClick={onBannerClick} />

        <div className="hd-home-hero-row-3">
          <section className="hd-home-promo-left is-link" onClick={go("/paint")} role="link">
            {imgFauxWood ? <img className="hd-home-promo-bg" src={imgSrc(imgFauxWood)} alt="" /> : null}
            <div className="hd-home-promo-scrim" />
            <div className="hd-home-promo-overlay">
              <h2>REFRESH EVERY ROOM</h2>
              <p>BEHR Paint &amp; Color-Matched Shades</p>
              <button type="button" className="hd-home-orange-btn">Shop Now</button>
            </div>
          </section>

          <section className="hd-home-promo-wide is-link" onClick={go("/window-treatments/products")} role="link">
            {imgWoven ? <img className="hd-home-promo-bg" src={imgSrc(imgWoven)} alt="" /> : null}
            <div className="hd-home-promo-scrim is-wide" />
            <div className="hd-home-promo-wide-inner">
              <div className="hd-home-promo-overlay">
                <h2>CUSTOM FIT FOR EVERY WINDOW</h2>
                <p>Cordless, Motorized &amp; Room-Darkening Favorites</p>
                <button type="button" className="hd-home-orange-btn">Shop Now</button>
              </div>
              <div className="hd-home-quick-pills" onClick={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => onCategoryFilter?.("Vertical Blinds")}>Under $30</button>
                <button type="button" onClick={() => onCategoryFilter?.("Roller Shades")}>Roller Shades</button>
                <button type="button" onClick={() => onCategoryFilter?.("Cellular Shades")}>Cellular Shades</button>
                <button type="button" onClick={() => onCategoryFilter?.("Plantation Shutters")}>Shutters</button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* DEALS OF THE DAY BAR */}
      <section className="hd-home-section hd-home-dotd-section">
        <div className="hd-home-dotd-header">
          <h2 className="hd-home-dotd-title">Deals of the Day</h2>
          <span className="hd-home-dotd-note">While Supplies Last</span>
        </div>
        <div className="hd-home-dotd-bar">
          <article className="hd-home-dotd-card is-active is-link" onClick={() => onCategoryFilter?.("Roller Shades")} role="link">
            <div className="hd-home-dotd-card-body">
              <div className="hd-home-dotd-copy">
                <span className="hd-home-dotd-upto">UP TO</span>
                <strong>40%<em>OFF</em></strong>
                <p>Select Roller &amp; Solar Shades</p>
              </div>
              <div className="hd-home-dotd-thumb">
                {imgRoller ? <img src={imgSrc(imgRoller)} alt="" /> : <Blinds size={44} />}
              </div>
            </div>
            <div className="hd-home-dotd-tab is-white">Today Only</div>
          </article>

          <article className="hd-home-dotd-card is-upcoming is-link" onClick={() => onCategoryFilter?.("Cellular Shades")} role="link">
            <div className="hd-home-dotd-card-body">
              <div className="hd-home-dotd-copy">
                <span className="hd-home-dotd-upto">UP TO</span>
                <strong>35%<em>OFF</em></strong>
                <p>Select Cordless Cellular Shades</p>
              </div>
              <div className="hd-home-dotd-thumb">
                {imgCellular ? <img src={imgSrc(imgCellular)} alt="" /> : <Blinds size={44} />}
              </div>
            </div>
            <div className="hd-home-dotd-tab is-orange">Coming Tomorrow</div>
          </article>

          <article className="hd-home-dotd-card is-upcoming is-link" onClick={() => onCategoryFilter?.("Plantation Shutters")} role="link">
            <div className="hd-home-dotd-card-body">
              <div className="hd-home-dotd-copy">
                <span className="hd-home-dotd-upto">UP TO</span>
                <strong>25%<em>OFF</em></strong>
                <p>Select Shutters &amp; Wood Blinds</p>
              </div>
              <div className="hd-home-dotd-thumb">
                {imgFauxWood ? <img src={imgSrc(imgFauxWood)} alt="" /> : <Blinds size={44} />}
              </div>
            </div>
            <div className="hd-home-dotd-tab is-orange">Coming This Week</div>
          </article>
        </div>
      </section>

      {/* RECENTLY VIEWED + DAILY DEALS SPLIT ROW */}
      <section className="hd-home-section hd-home-rv-split">
        <div className="hd-home-rv-panel">
          <div className="hd-home-heading-row">
            <h2>Recently Viewed</h2>
          </div>
          <div className="hd-home-rv-grid">
            {recentlyViewed.map((product) => (
              <RecentlyViewedCard key={product.id} product={product} imgSrc={imgSrc} onOpen={onOpenProduct} />
            ))}
          </div>
        </div>

        <aside className="hd-home-daily-card">
          <div className="hd-home-daily-top">
            <div>
              <h3>Up to 40% off Select Blinds, Shades &amp; Shutters</h3>
              <p>Today Only! Fast Free Delivery</p>
            </div>
            <div className="hd-home-daily-badge">
              <span>DAILY</span>
              <strong>DEALS</strong>
            </div>
          </div>
          <div className="hd-home-daily-timer">
            <Clock size={13} />
            <span>
              Ends in <b>{countdown.hrs} hrs {countdown.mins} mins</b>
            </span>
          </div>
          <div className="hd-home-daily-thumbs">
            <button type="button" onClick={() => onCategoryFilter?.("Roller Shades")}>
              <div className="hd-home-daily-thumb-img">
                {imgRoller ? <img src={imgSrc(imgRoller)} alt="" /> : <Blinds size={28} />}
              </div>
              <span>Roller Shades</span>
            </button>
            <button type="button" onClick={() => onCategoryFilter?.("Cellular Shades")}>
              <div className="hd-home-daily-thumb-img">
                {imgCellular ? <img src={imgSrc(imgCellular)} alt="" /> : <Blinds size={28} />}
              </div>
              <span>Cellular Shades</span>
            </button>
            <button type="button" onClick={() => onCategoryFilter?.("Faux Wood Blinds")}>
              <div className="hd-home-daily-thumb-img">
                {imgFauxWood ? <img src={imgSrc(imgFauxWood)} alt="" /> : <Blinds size={28} />}
              </div>
              <span>Faux Wood Blinds</span>
            </button>
          </div>
          <button type="button" className="hd-home-daily-cta" onClick={go("/window-treatments/products")}>
            Shop Daily Deals
          </button>
        </aside>
      </section>

      {/* DARK GREEN FEATURED PROMO SHELF */}
      <section className="hd-home-section hd-home-green-shelf">
        <div className="hd-home-green-head">
          <h2>TOP SAVINGS ON CUSTOM BLINDS &amp; SHADES</h2>
          <div className="hd-home-green-tabs">
            {SHELF_TABS.map((tab) => (
              <button
                type="button"
                key={tab.label}
                className={activeShelfTab === tab.label ? "active" : ""}
                onClick={() => setActiveShelfTab(tab.label)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="hd-home-green-grid">
          {shelfProducts.map((product, index) => (
            <ShelfProductCard
              key={product.id}
              product={product}
              pct={index % 3 === 0 ? 0.3 : index % 3 === 1 ? 0.25 : 0.2}
              imgSrc={imgSrc}
              onOpen={onOpenProduct}
            />
          ))}
        </div>
      </section>

      {/* HOME ESSENTIALS (4 ROUNDED PHOTO CARDS) */}
      <section className="hd-home-section">
        <div className="hd-home-heading-row">
          <h2>Home Essentials</h2>
        </div>
        <div className="hd-home-essentials">
          <article className="is-link" onClick={go("/window-treatments")} role="link">
            <div className="hd-home-essential-photo">
              {imgRoller ? <img src={imgSrc(imgRoller)} alt="Window Treatments" /> : <Blinds size={56} />}
            </div>
            <h3>Window Treatments</h3>
          </article>
          <article className="is-link" onClick={() => onCategoryFilter?.("Cellular Shades")} role="link">
            <div className="hd-home-essential-photo">
              {imgCellular ? <img src={imgSrc(imgCellular)} alt="Energy-Saving Cellular Shades" /> : <Blinds size={56} />}
            </div>
            <h3>Cellular Shades</h3>
          </article>
          <article className="is-link" onClick={() => onCategoryFilter?.("Vertical Blinds")} role="link">
            <div className="hd-home-essential-photo">
              {imgVertical ? <img src={imgSrc(imgVertical)} alt="Vertical Blinds & Louvers" /> : <Blinds size={56} />}
            </div>
            <h3>Vertical Blinds</h3>
          </article>
          <article className="is-link" onClick={go("/paint")} role="link">
            <div className="hd-home-essential-photo">
              {imgRollerLight ? <img src={imgSrc(imgRollerLight)} alt="Paint & Color Match" /> : <PaintBucket size={56} />}
            </div>
            <h3>Paint &amp; Color Match</h3>
          </article>
        </div>
      </section>

      {/* TWO-COLUMN ORANGE PROMO BANNERS */}
      <section className="hd-home-section hd-home-dual-orange">
        <article className="hd-home-orange-card is-link" onClick={go("/window-treatments/products")} role="link">
          <div className="hd-home-orange-card-copy">
            <h2>ONE WEEK ONLY</h2>
            <p>Online Only + Fast Free Delivery on Select Custom Shades</p>
            <button type="button" className="hd-home-black-btn">Shop Now</button>
          </div>
          <div className="hd-home-orange-card-visual">
            <div className="hd-home-sbotw-badge">
              <span>SPECIAL</span>
              <strong>BUY</strong>
              <small>OF THE WEEK</small>
            </div>
            {imgFauxWood ? <img src={imgSrc(imgFauxWood)} alt="" /> : null}
          </div>
        </article>

        <article className="hd-home-orange-card is-link" onClick={go("/window-treatments/products")} role="link">
          <div className="hd-home-orange-card-copy">
            <span className="hd-home-orange-eyebrow">Don&apos;t Miss Out</span>
            <h2>12 MONTHS FINANCING*</h2>
            <p>on Purchases $299 or More with The Home Depot Consumer Credit Card</p>
            <button type="button" className="hd-home-black-btn">Learn More</button>
          </div>
          <div className="hd-home-orange-card-visual is-credit">
            <div className="hd-home-credit-mini">
              <CreditCard size={28} strokeWidth={1.6} />
              <strong>12 MO.</strong>
              <span>FINANCING*</span>
            </div>
          </div>
        </article>
      </section>

      {/* EXPRESS DELIVERY ORANGE STRIP */}
      <section className="hd-home-section hd-home-express is-link" onClick={go("/window-treatments/products")} role="link">
        <div className="hd-home-express-box">
          <Truck size={26} strokeWidth={1.8} />
        </div>
        <div className="hd-home-express-copy">
          <div className="hd-home-express-headline">
            <span className="is-white">EXPRESS DELIVERY</span>
            <Zap size={22} className="hd-home-express-bolt" />
            <span className="is-black">2 HOURS OR LESS</span>
          </div>
          <p>Subject to Availability. Order Select In-Stock Items by 4 p.m. Restrictions &amp; Fees Apply.</p>
        </div>
        <button type="button" className="hd-home-black-btn">SHOP NOW</button>
      </section>

      {/* SHOP BY CATEGORY (5-COLUMN PILL GRID) */}
      <section className="hd-home-section">
        <div className="hd-home-heading-row">
          <h2>Shop By Category</h2>
        </div>
        <div className="hd-home-category-grid">
          {SHOP_BY_CATEGORY_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.label}
                className="hd-home-cat-pill"
                onClick={() => handleCategoryTileClick(item)}
              >
                <Icon size={16} strokeWidth={1.7} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* HOME SERVICES MAROON BANNER */}
      <section className="hd-home-section hd-home-services is-link" onClick={go("/window-treatments")} role="link">
        <div className="hd-home-services-lockup">
          <div className="hd-home-services-mark">
            <Wrench size={18} strokeWidth={2} />
          </div>
          <div>
            <strong>HOME SERVICES</strong>
            <span>MEASURE | INSTALL | REMODEL</span>
          </div>
        </div>
        <div className="hd-home-services-copy">
          <h2>WINDOW TREATMENT INSTALLATION</h2>
          <p>Reliable Pros When You Need It. Free In-Home Measure Available.</p>
        </div>
        <button type="button" className="hd-home-services-cta">Get Started</button>
      </section>

      {/* BOTTOM 3-COLUMN FEATURE CARDS */}
      <section className="hd-home-section hd-home-bottom-cards">
        <article className="hd-home-info-card is-link" onClick={go("/window-treatments/product/535414-BEHR")} role="link">
          <h4>Free Fabric Swatches &amp; Color Samples</h4>
          <div className="hd-home-info-media">
            {imgRollerLight ? <img src={imgSrc(imgRollerLight)} alt="Free swatches" /> : <Palette size={44} />}
          </div>
          <h5>See Colors in Your Room&apos;s Light</h5>
          <p>Order up to 10 free VENETA roller, cellular, and faux wood samples delivered right to your door.</p>
        </article>

        <article className="hd-home-info-card is-link" onClick={go("/window-treatments")} role="link">
          <h4>Leave Your Next Project to Us</h4>
          <div className="hd-home-info-media">
            {imgBanded ? <img src={imgSrc(imgBanded)} alt="Professional installation" /> : <Ruler size={44} />}
          </div>
          <h5>Professional Measure &amp; Installation</h5>
          <p>Get the job done right. The Home Depot adds peace of mind to every custom window treatment project.</p>
          <ul>
            <li><CheckCircle2 size={13} /> Trusted pros at your fingertips</li>
            <li><CheckCircle2 size={13} /> Support every step of the way</li>
          </ul>
        </article>

        <article className="hd-home-info-card">
          <h4>Home Depot Credit Cards</h4>
          <div className="hd-home-info-credit-art">
            <div className="hd-home-credit-box">
              <strong>12</strong>
              <span>MONTHS</span>
              <small>FINANCING*</small>
            </div>
            <div className="hd-home-credit-card-badge">
              <Award size={20} />
              <span>Consumer Card</span>
            </div>
          </div>
          <h5>12 Months Financing* available on purchases of $299 or more.</h5>
          <p>No interest if paid in full within 12 months* on qualifying purchases made with The Home Depot Consumer Credit Card.</p>
        </article>
      </section>
    </div>
  );
}

const HOME_CSS = `
.hd-home-page {
  --hd-display: "Barlow Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif;
  --hd-sans: "Open Sans", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --hd-orange: #f96302;
  --hd-orange-dark: #d95300;
  --hd-green: #0b4d2c;
  --hd-radius: 8px;
  font-family: var(--hd-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #1f1f1f;
  max-width: 1260px;
  margin: 0 auto;
  padding: 6px 0 56px;
}
.hd-root .hd-home-page,
.hd-root .hd-home-page * { font-family: var(--hd-sans); }
.hd-root .hd-home-page .hd-home-hero-brand-text,
.hd-root .hd-home-page .hd-home-hero-main-copy h2,
.hd-root .hd-home-page .hd-home-side-eyebrow,
.hd-root .hd-home-page .hd-home-hero-side-copy h2,
.hd-root .hd-home-page .hd-home-side-perk strong,
.hd-root .hd-home-page .hd-home-strip-brand strong,
.hd-root .hd-home-page .hd-home-strip-copy h2,
.hd-root .hd-home-page .hd-home-promo-overlay h2,
.hd-root .hd-home-page .hd-home-dotd-title,
.hd-root .hd-home-page .hd-home-dotd-upto,
.hd-root .hd-home-page .hd-home-dotd-copy strong,
.hd-root .hd-home-page .hd-home-dotd-copy strong em,
.hd-root .hd-home-page .hd-home-daily-badge,
.hd-root .hd-home-page .hd-home-daily-badge span,
.hd-root .hd-home-page .hd-home-daily-badge strong,
.hd-root .hd-home-page .hd-home-green-head h2,
.hd-root .hd-home-page .hd-home-shelf-flag,
.hd-root .hd-home-page .hd-home-shelf-flag strong,
.hd-root .hd-home-page .hd-home-orange-card-copy h2,
.hd-root .hd-home-page .hd-home-sbotw-badge,
.hd-root .hd-home-page .hd-home-sbotw-badge span,
.hd-root .hd-home-page .hd-home-sbotw-badge strong,
.hd-root .hd-home-page .hd-home-sbotw-badge small,
.hd-root .hd-home-page .hd-home-credit-mini,
.hd-root .hd-home-page .hd-home-credit-mini strong,
.hd-root .hd-home-page .hd-home-credit-mini span,
.hd-root .hd-home-page .hd-home-express-headline,
.hd-root .hd-home-page .hd-home-express-headline span,
.hd-root .hd-home-page .hd-home-services-lockup strong,
.hd-root .hd-home-page .hd-home-services-copy h2,
.hd-root .hd-home-page .hd-home-credit-box,
.hd-root .hd-home-page .hd-home-credit-box strong,
.hd-root .hd-home-page .hd-home-credit-box span,
.hd-root .hd-home-page .hd-home-credit-box small {
  font-family: var(--hd-display);
}
.hd-home-page .is-link,
.hd-home-rv-card,
.hd-home-shelf-card { cursor: pointer; }

/* Reusable buttons */
.hd-home-orange-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 18px;
  border: 0;
  border-radius: 4px;
  background: var(--hd-orange);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s ease;
}
.hd-home-orange-btn:hover { background: var(--hd-orange-dark); }

.hd-home-black-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 16px;
  border: 0;
  border-radius: 4px;
  background: #141414;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .2px;
  cursor: pointer;
  white-space: nowrap;
}
.hd-home-black-btn:hover { background: #2c2c2c; }

.hd-home-full-img-tile {
  padding: 0;
  border: 0;
  background: #f4f4f4;
  overflow: hidden;
  border-radius: var(--hd-radius);
  cursor: pointer;
}
.hd-home-full-img-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* ==================== TOP HERO CLUSTER ==================== */
.hd-home-hero-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 6px;
}
.hd-home-hero-row-1 {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 12px;
}

/* Row 1 Left: Main Hero (editable sponsoredMain) */
.hd-home-hero-main {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  height: 252px;
  border-radius: var(--hd-radius);
  overflow: hidden;
  background: linear-gradient(115deg, #0b4a2b 0%, #105c37 52%, #194d34 100%);
  color: #fff;
}
.hd-home-hero-main-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 8px;
  padding: 20px 24px;
  min-width: 0;
  z-index: 2;
}
.hd-home-hero-brand-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.hd-home-sponsored-pill {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: .5px;
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(255, 255, 255, .16);
  color: rgba(255, 255, 255, .92);
}
.hd-home-cobrand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px;
  border-radius: 4px;
  background: rgba(255, 255, 255, .95);
}
.hd-home-cobrand img { display: block; width: auto; }
.hd-home-cobrand-behr { height: 18px; }
.hd-home-cobrand-veneta { height: 14px; }
.hd-home-cobrand-x { font-size: 14px; font-weight: 700; color: #111; line-height: 1; }
.hd-home-hero-logo {
  max-width: 120px;
  max-height: 28px;
  object-fit: contain;
  background: rgba(255, 255, 255, .95);
  padding: 4px 8px;
  border-radius: 4px;
}
.hd-home-hero-brand-text {
  font-family: var(--hd-display);
  font-size: 18px;
  letter-spacing: .4px;
}
.hd-home-hero-main-copy h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 42px;
  line-height: .94;
  font-weight: 700;
  letter-spacing: -.2px;
  text-transform: uppercase;
  color: #fff;
}
.hd-home-hero-main-copy p {
  margin: 0 0 4px;
  font-size: 13px;
  line-height: 1.35;
  color: rgba(255, 255, 255, .92);
  max-width: 340px;
}
.hd-home-hero-main-media {
  position: relative;
  min-width: 0;
  overflow: hidden;
  background: #1d3c2b;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-hero-main-media::before {
  content: "";
  position: absolute;
  inset: 0 auto 0 0;
  width: 56px;
  background: linear-gradient(90deg, #105c37 0%, rgba(16, 92, 55, 0) 100%);
  z-index: 1;
  pointer-events: none;
}
.hd-home-hero-main-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Row 1 Right: Side Promo Tile */
.hd-home-hero-side {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr);
  height: 252px;
  border-radius: var(--hd-radius);
  overflow: hidden;
  background: linear-gradient(135deg, #125634 0%, #093b22 100%);
  color: #fff;
}
.hd-home-hero-side-copy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 18px 18px 18px 20px;
  min-width: 0;
  z-index: 2;
}
.hd-home-side-eyebrow {
  font-family: var(--hd-display);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: .5px;
  color: #d8f2e2;
  line-height: 1;
}
.hd-home-hero-side-copy h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 42px;
  line-height: .94;
  font-weight: 700;
  color: #fff;
}
.hd-home-side-sub {
  margin: 4px 0 8px;
  font-size: 12px;
  line-height: 1.3;
  color: rgba(255, 255, 255, .9);
}
.hd-home-side-perk {
  display: flex;
  flex-direction: column;
  padding-top: 6px;
  margin-bottom: 10px;
  border-top: 1px solid rgba(255, 255, 255, .25);
  width: 100%;
}
.hd-home-side-perk strong {
  font-family: var(--hd-display);
  font-size: 18px;
  line-height: 1;
  letter-spacing: .3px;
}
.hd-home-side-perk span {
  font-size: 11px;
  color: rgba(255, 255, 255, .82);
}
.hd-home-hero-side-media {
  position: relative;
  overflow: hidden;
  background: #0d3f25;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-hero-side-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* Row 2: Full-Width Horizontal Sponsored Strip (editable sponsoredSecond) */
.hd-home-sponsored-strip {
  position: relative;
  display: grid;
  grid-template-columns: 200px 165px minmax(0, 1fr) auto 210px;
  align-items: center;
  height: 114px;
  border-radius: var(--hd-radius);
  overflow: hidden;
  background: #f4f3f1;
  border: 1px solid #e6e4e0;
}
.hd-home-strip-photo {
  height: 100%;
  overflow: hidden;
  background: #e9e6e0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
}
.hd-home-strip-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-strip-brand {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 5px;
  padding: 0 18px;
  min-width: 0;
}
.hd-home-strip-label {
  font-size: 11px;
  color: #666;
  font-weight: 600;
}
.hd-home-strip-logo {
  max-width: 120px;
  max-height: 28px;
  object-fit: contain;
}
.hd-home-strip-brand strong {
  font-family: var(--hd-display);
  font-size: 24px;
  font-weight: 700;
  color: #111;
}
.hd-home-strip-copy {
  padding: 0 16px;
  min-width: 0;
}
.hd-home-strip-copy h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 24px;
  line-height: 1.05;
  font-weight: 600;
  letter-spacing: .2px;
  text-transform: uppercase;
  color: #111;
}
.hd-home-strip-sub {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: #555;
}
.hd-home-strip-cta-wrap {
  padding: 0 24px 0 8px;
}
.hd-home-strip-cta {
  border: 0;
  border-bottom: 1.5px solid #111;
  background: transparent;
  padding: 0 0 2px;
  font-size: 13px;
  font-weight: 600;
  color: #111;
  cursor: pointer;
  white-space: nowrap;
}
.hd-home-strip-dots {
  position: absolute;
  left: 50%;
  bottom: 7px;
  transform: translateX(-50%);
  display: flex;
  gap: 5px;
}
.hd-home-strip-dots span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #bdbdbd;
}
.hd-home-strip-dots span.active { background: #111; }

/* Row 3: 1/3 + 2/3 Promo Row */
.hd-home-hero-row-3 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 12px;
}
.hd-home-promo-left,
.hd-home-promo-wide {
  position: relative;
  height: 208px;
  border-radius: var(--hd-radius);
  overflow: hidden;
  background: #2b2927;
  color: #fff;
  display: flex;
  align-items: stretch;
}
.hd-home-promo-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-promo-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(95deg, rgba(16, 16, 16, .82) 0%, rgba(16, 16, 16, .48) 58%, rgba(16, 16, 16, .18) 100%);
}
.hd-home-promo-scrim.is-wide {
  background: linear-gradient(95deg, rgba(16, 16, 16, .84) 0%, rgba(16, 16, 16, .42) 52%, rgba(16, 16, 16, .58) 100%);
}
.hd-home-promo-overlay {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  padding: 18px 22px;
  max-width: 340px;
}
.hd-home-promo-overlay h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 30px;
  line-height: .98;
  font-weight: 600;
  text-transform: uppercase;
  color: #fff;
}
.hd-home-promo-overlay p {
  margin: 6px 0 auto;
  font-size: 13px;
  line-height: 1.35;
  color: rgba(255, 255, 255, .92);
}
.hd-home-promo-wide-inner {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  width: 100%;
  padding-right: 20px;
}
.hd-home-quick-pills {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  min-width: 148px;
}
.hd-home-quick-pills button {
  padding: 7px 14px;
  border: 1px solid rgba(255, 255, 255, .28);
  border-radius: 4px;
  background: rgba(168, 18, 25, .92);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  cursor: pointer;
  transition: transform .12s ease, background .12s ease;
}
.hd-home-quick-pills button:hover {
  background: #c4161e;
  transform: translateX(-2px);
}

/* ==================== SECTIONS & HEADINGS ==================== */
.hd-home-section { margin-top: 26px; }
.hd-home-heading-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}
.hd-home-heading-row h2 {
  margin: 0;
  font-family: var(--hd-sans);
  font-size: 19px;
  font-weight: 600;
  color: #1f1f1f;
  letter-spacing: -.1px;
}

/* ==================== DEALS OF THE DAY BAR ==================== */
.hd-home-dotd-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
}
.hd-home-dotd-title {
  margin: 0;
  font-family: var(--hd-display);
  font-style: italic;
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
  color: #111;
  letter-spacing: -.2px;
}
.hd-home-dotd-note {
  font-size: 11px;
  color: #666;
}
.hd-home-dotd-bar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--hd-radius);
  background: #141414;
}
.hd-home-dotd-card {
  display: flex;
  flex-direction: column;
  border-radius: 6px;
  overflow: hidden;
  min-width: 0;
}
.hd-home-dotd-card.is-active {
  background: linear-gradient(125deg, #c94709 0%, #f96302 100%);
  color: #fff;
}
.hd-home-dotd-card.is-upcoming {
  background: #d9d5cf;
  color: #2c2c2c;
}
.hd-home-dotd-card-body {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) 110px;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  min-height: 98px;
}
.hd-home-dotd-upto {
  display: block;
  font-family: var(--hd-display);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  opacity: .9;
}
.hd-home-dotd-copy strong {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  font-family: var(--hd-display);
  font-size: 36px;
  line-height: .95;
  font-weight: 700;
}
.hd-home-dotd-copy strong em {
  font-style: normal;
  font-size: 16px;
  font-weight: 700;
}
.hd-home-dotd-copy p {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.25;
  font-weight: 500;
}
.hd-home-dotd-thumb {
  width: 104px;
  height: 82px;
  border-radius: 5px;
  overflow: hidden;
  background: rgba(255, 255, 255, .88);
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-dotd-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-dotd-tab {
  text-align: center;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .2px;
}
.hd-home-dotd-tab.is-white {
  background: #fff;
  color: #111;
}
.hd-home-dotd-tab.is-orange {
  background: var(--hd-orange);
  color: #fff;
}

/* ==================== RECENTLY VIEWED + DAILY DEALS SPLIT ==================== */
.hd-home-rv-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 310px;
  gap: 18px;
  align-items: stretch;
}
.hd-home-rv-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.hd-home-rv-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
  flex: 1;
}
.hd-home-rv-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: transparent;
}
.hd-home-rv-card:hover .hd-home-rv-title { text-decoration: underline; }
.hd-home-rv-badge-row {
  min-height: 18px;
  margin-bottom: 4px;
}
.hd-home-exclusive-pill {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 3px;
  background: #0d6e6e;
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
}
.hd-home-rv-image {
  aspect-ratio: 1 / 1;
  border-radius: 6px;
  overflow: hidden;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
}
.hd-home-rv-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-rv-title {
  margin: 0 0 6px;
  font-size: 12px;
  line-height: 1.32;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 32px;
}
.hd-home-rv-title b { color: #111; font-weight: 600; }
.hd-home-rating {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #555;
  margin-bottom: 5px;
}
.hd-home-stars { display: inline-flex; gap: 1px; }
.hd-home-stars svg { color: #d0d0d0; fill: #d9d9d9; }
.hd-home-stars .filled { color: var(--hd-orange); fill: var(--hd-orange); }
.hd-home-rv-price { margin-bottom: 8px; }
.hd-home-price {
  font-size: 20px;
  font-weight: 700;
  line-height: 1;
  color: #1f1f1f;
}
.hd-home-price sup {
  font-size: 11px;
  top: -.65em;
  position: relative;
  vertical-align: baseline;
  font-weight: 700;
}
.hd-home-add-cart {
  margin-top: auto;
  padding: 6px 8px;
  border: 1.5px solid var(--hd-orange);
  border-radius: 4px;
  background: #fff;
  color: var(--hd-orange);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.hd-home-add-cart:hover {
  background: #fff5ee;
}

/* Right Daily Deals Card */
.hd-home-daily-card {
  display: flex;
  flex-direction: column;
  padding: 16px;
  border-radius: var(--hd-radius);
  border: 1px solid #e4e4e4;
  background: #fff;
}
.hd-home-daily-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}
.hd-home-daily-top h3 {
  margin: 0 0 4px;
  font-size: 16px;
  line-height: 1.25;
  font-weight: 600;
  color: #111;
}
.hd-home-daily-top p {
  margin: 0;
  font-size: 12px;
  color: #555;
}
.hd-home-daily-badge {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 5px 7px;
  border-radius: 4px;
  border: 1.5px solid #111;
  font-family: var(--hd-display);
  line-height: .95;
}
.hd-home-daily-badge span { font-size: 11px; font-weight: 700; color: var(--hd-orange); }
.hd-home-daily-badge strong { font-size: 15px; font-weight: 700; color: #111; }
.hd-home-daily-timer {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 10px 0 12px;
  font-size: 12px;
  color: #555;
}
.hd-home-daily-timer svg { color: #c3201f; }
.hd-home-daily-timer b { color: #c3201f; }
.hd-home-daily-thumbs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 14px;
}
.hd-home-daily-thumbs button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  color: #333;
  font-size: 11px;
  text-align: center;
}
.hd-home-daily-thumbs button:hover span { text-decoration: underline; }
.hd-home-daily-thumb-img {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 5px;
  overflow: hidden;
  background: #f4f4f4;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-daily-thumb-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-daily-cta {
  margin-top: auto;
  width: 100%;
  padding: 9px 14px;
  border: 0;
  border-radius: 4px;
  background: var(--hd-orange);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.hd-home-daily-cta:hover { background: var(--hd-orange-dark); }

/* ==================== DARK GREEN FEATURED SHELF ==================== */
.hd-home-green-shelf {
  padding: 16px 16px 18px;
  border-radius: var(--hd-radius);
  background: var(--hd-green);
}
.hd-home-green-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.hd-home-green-head h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 24px;
  font-weight: 600;
  letter-spacing: .3px;
  color: #fff;
  text-transform: uppercase;
}
.hd-home-green-tabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.hd-home-green-tabs button {
  padding: 5px 12px;
  border: 1px solid rgba(255, 255, 255, .35);
  border-radius: 16px;
  background: transparent;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.hd-home-green-tabs button.active,
.hd-home-green-tabs button:hover {
  background: #fff;
  border-color: #fff;
  color: var(--hd-green);
}
.hd-home-green-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
}
.hd-home-shelf-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 10px;
  border-radius: 6px;
  background: #fff;
  min-width: 0;
}
.hd-home-shelf-card:hover .hd-home-shelf-title { text-decoration: underline; }
.hd-home-shelf-flag {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3px 6px;
  border-radius: 4px;
  background: var(--hd-orange);
  color: #fff;
  font-family: var(--hd-display);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}
.hd-home-shelf-flag strong { font-size: 13px; font-weight: 700; }
.hd-home-shelf-image {
  aspect-ratio: 1 / 1;
  border-radius: 4px;
  overflow: hidden;
  background: #f6f6f6;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-shelf-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-shelf-title {
  margin: 0 0 5px;
  font-size: 12px;
  line-height: 1.3;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 31px;
}
.hd-home-shelf-title b { color: #111; font-weight: 600; }
.hd-home-shelf-price-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: auto;
}
.hd-home-shelf-was {
  font-size: 11px;
  color: #777;
}

/* ==================== HOME ESSENTIALS ==================== */
.hd-home-essentials {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.hd-home-essentials article { min-width: 0; }
.hd-home-essential-photo {
  aspect-ratio: 4 / 3;
  border-radius: var(--hd-radius);
  overflow: hidden;
  background: #f2f0ec;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-essential-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform .2s ease;
}
.hd-home-essentials article:hover img { transform: scale(1.03); }
.hd-home-essentials h3 {
  margin: 8px 0 0;
  font-size: 14px;
  font-weight: 500;
  color: #1f1f1f;
}
.hd-home-essentials article:hover h3 { text-decoration: underline; }

/* ==================== DUAL ORANGE PROMO BANNERS ==================== */
.hd-home-dual-orange {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.hd-home-orange-card {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) 170px;
  align-items: center;
  gap: 12px;
  min-height: 132px;
  padding: 16px 20px;
  border-radius: var(--hd-radius);
  background: linear-gradient(120deg, #f96302 0%, #ff7a1f 100%);
  color: #fff;
  overflow: hidden;
}
.hd-home-orange-eyebrow {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .3px;
  background: #141414;
  color: #fff;
  padding: 2px 7px;
  border-radius: 3px;
  margin-bottom: 4px;
}
.hd-home-orange-card-copy h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 29px;
  line-height: .98;
  font-weight: 600;
  color: #fff;
}
.hd-home-orange-card-copy p {
  margin: 4px 0 12px;
  font-size: 12px;
  line-height: 1.3;
  color: rgba(255, 255, 255, .95);
}
.hd-home-orange-card-visual {
  position: relative;
  height: 102px;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(255, 255, 255, .2);
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-orange-card-visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-sbotw-badge {
  position: absolute;
  left: 6px;
  top: 6px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 4px 6px;
  border-radius: 4px;
  background: #c81b1b;
  color: #fff;
  font-family: var(--hd-display);
  line-height: .95;
}
.hd-home-sbotw-badge span { font-size: 10px; font-weight: 700; }
.hd-home-sbotw-badge strong { font-size: 16px; font-weight: 700; }
.hd-home-sbotw-badge small { font-size: 8px; font-weight: 700; }
.hd-home-orange-card-visual.is-credit {
  background: rgba(20, 20, 20, .18);
}
.hd-home-credit-mini {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 16px;
  border-radius: 6px;
  background: #fff;
  color: var(--hd-orange);
  font-family: var(--hd-display);
  line-height: 1;
}
.hd-home-credit-mini strong { font-size: 24px; font-weight: 700; color: #111; }
.hd-home-credit-mini span { font-size: 11px; font-weight: 700; letter-spacing: .4px; }

/* ==================== EXPRESS DELIVERY STRIP ==================== */
.hd-home-express {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 18px;
  padding: 14px 24px;
  border-radius: var(--hd-radius);
  background: linear-gradient(90deg, #f96302 0%, #ff7b1c 65%, #f96302 100%);
  color: #fff;
}
.hd-home-express-box {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  background: rgba(255, 255, 255, .18);
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-express-headline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-family: var(--hd-display);
  font-style: italic;
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
}
.hd-home-express-headline .is-white { color: #fff; }
.hd-home-express-headline .is-black { color: #141414; }
.hd-home-express-bolt { color: #fff; fill: #fff; }
.hd-home-express-copy p {
  margin: 4px 0 0;
  font-size: 11px;
  color: rgba(255, 255, 255, .94);
}

/* ==================== SHOP BY CATEGORY PILL GRID ==================== */
.hd-home-category-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}
.hd-home-cat-pill {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  background: #fff;
  color: #222;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.hd-home-cat-pill svg {
  flex: 0 0 auto;
  color: #444;
}
.hd-home-cat-pill:hover {
  border-color: var(--hd-orange);
  box-shadow: 0 2px 6px rgba(0, 0, 0, .06);
}
.hd-home-cat-pill:hover svg { color: var(--hd-orange); }

/* ==================== HOME SERVICES MAROON BANNER ==================== */
.hd-home-services {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) auto;
  align-items: center;
  gap: 20px;
  padding: 18px 26px;
  border-radius: var(--hd-radius);
  background: linear-gradient(95deg, #9c0d17 0%, #7d0911 100%);
  color: #fff;
}
.hd-home-services-lockup {
  display: flex;
  align-items: center;
  gap: 10px;
}
.hd-home-services-mark {
  width: 36px;
  height: 36px;
  border-radius: 4px;
  background: var(--hd-orange);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}
.hd-home-services-lockup strong {
  display: block;
  font-family: var(--hd-display);
  font-size: 20px;
  font-weight: 700;
  line-height: 1;
}
.hd-home-services-lockup span {
  display: block;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .5px;
  opacity: .88;
  margin-top: 2px;
}
.hd-home-services-copy h2 {
  margin: 0;
  font-family: var(--hd-display);
  font-size: 25px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: .3px;
}
.hd-home-services-copy p {
  margin: 4px 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, .9);
}
.hd-home-services-cta {
  padding: 8px 18px;
  border: 1.5px solid #fff;
  border-radius: 4px;
  background: transparent;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.hd-home-services-cta:hover {
  background: #fff;
  color: #7d0911;
}

/* ==================== BOTTOM 3-COLUMN INFO CARDS ==================== */
.hd-home-bottom-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.hd-home-info-card {
  display: flex;
  flex-direction: column;
  padding: 16px;
  border: 1px solid #e4e4e4;
  border-radius: var(--hd-radius);
  background: #fff;
}
.hd-home-info-card h4 {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 600;
  color: #111;
}
.hd-home-info-media {
  aspect-ratio: 16 / 9;
  border-radius: 6px;
  overflow: hidden;
  background: #f4f2ee;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hd-home-info-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.hd-home-info-credit-art {
  aspect-ratio: 16 / 9;
  border-radius: 6px;
  background: #fff6f0;
  border: 1px solid #fde1ce;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
}
.hd-home-credit-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 96px;
  height: 96px;
  border-radius: 6px;
  background: var(--hd-orange);
  color: #fff;
  font-family: var(--hd-display);
  line-height: .95;
}
.hd-home-credit-box strong { font-size: 42px; font-weight: 700; }
.hd-home-credit-box span { font-size: 14px; font-weight: 700; }
.hd-home-credit-box small { font-size: 10px; font-weight: 700; letter-spacing: .4px; }
.hd-home-credit-card-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 14px;
  border-radius: 6px;
  background: #fff;
  border: 1px solid #e6d6c8;
  color: #1f1f1f;
  font-size: 12px;
  font-weight: 600;
}
.hd-home-credit-card-badge svg { color: var(--hd-orange); }
.hd-home-info-card h5 {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: #1f1f1f;
}
.hd-home-info-card p {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: #555;
}
.hd-home-info-card ul {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.hd-home-info-card li {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #444;
}
.hd-home-info-card li svg { color: var(--hd-green); flex: 0 0 auto; }

/* ==================== RESPONSIVE ==================== */
@media (max-width: 1120px) {
  .hd-home-hero-row-1,
  .hd-home-hero-row-3,
  .hd-home-rv-split,
  .hd-home-dual-orange { grid-template-columns: 1fr; }
  .hd-home-sponsored-strip { grid-template-columns: 140px 140px minmax(0, 1fr) auto; }
  .hd-home-strip-photo.is-right { display: none; }
  .hd-home-green-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .hd-home-category-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 780px) {
  .hd-home-hero-main,
  .hd-home-hero-side { grid-template-columns: 1fr; height: auto; }
  .hd-home-hero-main-media,
  .hd-home-hero-side-media { height: 170px; }
  .hd-home-hero-main-media::before { display: none; }
  .hd-home-sponsored-strip { grid-template-columns: 1fr; height: auto; padding: 14px; gap: 8px; }
  .hd-home-strip-photo { display: none; }
  .hd-home-dotd-bar,
  .hd-home-bottom-cards { grid-template-columns: 1fr; }
  .hd-home-rv-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hd-home-essentials { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hd-home-green-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hd-home-category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hd-home-express,
  .hd-home-services { grid-template-columns: 1fr; text-align: center; justify-items: center; }
  .hd-home-promo-wide-inner { flex-direction: column; padding-right: 0; }
  .hd-home-quick-pills { flex-direction: row; flex-wrap: wrap; padding: 0 22px 16px; }
}
`;
