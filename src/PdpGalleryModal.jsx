import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, X, ZoomIn, ZoomOut } from "lucide-react";

function normalizeImgUrl(url) {
  if (!url) return "";
  return String(url).trim();
}

function getGalleryImagesFromProduct(product) {
  if (!product) return [];

  const includeHoverInCarousel = product.includeHoverInCarousel !== false;
  const candidates = [
    product.imageUrl,
    ...(includeHoverInCarousel ? [product.hoverImageUrl] : []),
    ...(Array.isArray(product.images) ? product.images : []),
    ...(Array.isArray(product.galleryImages) ? product.galleryImages : []),
    ...(Array.isArray(product.additionalImages) ? product.additionalImages : [])
  ];

  return Array.from(
    new Set(
      candidates
        .flatMap((item) => {
          if (!item) return [];
          if (typeof item === "string") return [item.trim()];
          if (Array.isArray(item)) return item;
          if (typeof item === "object") {
            return [item.url, item.src, item.imageUrl, item.image].filter(Boolean);
          }
          return [];
        })
        .map((item) => normalizeImgUrl(item))
        .filter(Boolean)
    )
  );
}

function findProductFromReactFiber(startNode) {
  let node = startNode;
  while (node && node !== document.body) {
    const fiberKey = Object.keys(node).find((key) => key.startsWith("__reactFiber$"));
    if (fiberKey) {
      let fiber = node[fiberKey];
      while (fiber) {
        const props = fiber.memoizedProps;
        if (props && props.product && typeof props.product === "object") {
          const typeName = fiber.type?.name || fiber.elementType?.name || "";
          if (typeName === "ProductDetailPage" || props.product.imageUrl || props.product.galleryImages) {
            return props.product;
          }
        }
        fiber = fiber.return;
      }
      break;
    }
    node = node.parentElement;
  }
  return null;
}

function collectFallbackImagesFromDom(galleryRoot) {
  if (!galleryRoot) return [];
  const urls = [];
  galleryRoot.querySelectorAll(".pdp-shot-thumb-btn img, .pdp-stock-thumb-btn img, .pdp-shot-hero-stage img").forEach((img) => {
    const src = img.getAttribute("src") || img.src || "";
    if (src && !urls.includes(src)) urls.push(src);
  });
  return urls;
}

function matchImageIndex(images, targetSrc) {
  if (!targetSrc || !images.length) return 0;
  const cleanTarget = String(targetSrc).trim();
  const exact = images.findIndex((url) => url === cleanTarget);
  if (exact >= 0) return exact;

  try {
    const resolvedTarget = new URL(cleanTarget, window.location.origin).href;
    const resolvedMatch = images.findIndex((url) => {
      try {
        return new URL(url, window.location.origin).href === resolvedTarget;
      } catch {
        return false;
      }
    });
    if (resolvedMatch >= 0) return resolvedMatch;
  } catch {
    // Ignore URL resolution errors.
  }
  return 0;
}

export default function PdpGalleryModalHost() {
  const [modalState, setModalState] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const thumbRefs = useRef([]);

  const isOpen = Boolean(modalState && modalState.images.length > 0);
  const images = modalState?.images || [];

  const closeModal = () => {
    setModalState(null);
    setIsZoomed(false);
  };

  useEffect(() => {
    const handleDocumentClick = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      // Ignore clicks inside the modal itself.
      if (target.closest(".pdp-gallery-modal-backdrop")) return;

      // Trigger 1: Clicking the +N remaining carousel images tile (Custom or Stock PDP).
      const thumbBtn = target.closest(".pdp-shot-thumb-btn, .pdp-stock-thumb-btn");
      const isOverlayTile = Boolean(thumbBtn && thumbBtn.querySelector(".pdp-shot-thumb-overlay"));

      // Trigger 2: Clicking the main PDP hero image stage.
      const heroStage = !thumbBtn ? target.closest(".pdp-shot-hero-stage") : null;

      if (!isOverlayTile && !heroStage) return;

      const triggerEl = thumbBtn || heroStage;
      const pdpWrap = triggerEl.closest(".pdp-wrap, .pdp-screenshot-wrap") || document;
      const product = findProductFromReactFiber(triggerEl);

      const resolvedImages = product
        ? getGalleryImagesFromProduct(product)
        : collectFallbackImagesFromDom(pdpWrap);

      if (!resolvedImages.length) return;

      const titleFromDom = pdpWrap.querySelector(".pdp-shot-product-title")?.textContent?.trim() || "";
      const brandFromDom = pdpWrap.querySelector(".pdp-shot-brand-line a")?.textContent?.trim() || "";

      const title =
        product?.pdpTitle ||
        product?.detailTitle ||
        product?.name ||
        titleFromDom ||
        "Product Images";
      const brand = product?.brand || brandFromDom || "Veneta";

      let startIndex = 0;
      if (isOverlayTile) {
        // Open directly to the 6th image (the first of the "+N" remaining images).
        startIndex = Math.min(5, resolvedImages.length - 1);
      } else if (heroStage) {
        const heroImg = heroStage.querySelector("img");
        const heroSrc = heroImg?.getAttribute("src") || heroImg?.src || "";
        startIndex = matchImageIndex(resolvedImages, heroSrc);
      }

      event.preventDefault();
      event.stopPropagation();

      setActiveIndex(startIndex);
      setIsZoomed(false);
      setZoomOrigin({ x: 50, y: 50 });
      setModalState({
        images: resolvedImages,
        title,
        brand
      });
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => document.removeEventListener("click", handleDocumentClick, true);
  }, []);

  useEffect(() => {
    setIsZoomed(false);
    setZoomOrigin({ x: 50, y: 50 });
  }, [activeIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      } else if (images.length > 1 && event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveIndex((current) => (current - 1 + images.length) % images.length);
      } else if (images.length > 1 && event.key === "ArrowRight") {
        event.preventDefault();
        setActiveIndex((current) => (current + 1) % images.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, images.length]);

  useEffect(() => {
    if (!isOpen) return;
    const activeThumb = thumbRefs.current[activeIndex];
    if (activeThumb && typeof activeThumb.scrollIntoView === "function") {
      activeThumb.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }
  }, [activeIndex, isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const currentImage = images[activeIndex] || images[0];
  const hasMultiple = images.length > 1;
  const { title, brand } = modalState;

  const goPrev = () => {
    if (!hasMultiple) return;
    setActiveIndex((current) => (current - 1 + images.length) % images.length);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    setActiveIndex((current) => (current + 1) % images.length);
  };

  const handleStageMouseMove = (event) => {
    if (!isZoomed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleStageClick = (event) => {
    if (!isZoomed) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
      setZoomOrigin({ x, y });
      setIsZoomed(true);
    } else {
      setIsZoomed(false);
    }
  };

  return createPortal(
    <div
      className="pdp-gallery-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} image gallery`}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <div className="pdp-gallery-modal-dialog">
        <div className="pdp-gallery-modal-header">
          <div className="pdp-gallery-modal-tabs" role="tablist" aria-label="Product media">
            <button type="button" role="tab" aria-selected="true" className="pdp-gallery-modal-tab active">
              Images ({images.length})
            </button>
          </div>
          <button
            type="button"
            className="pdp-gallery-modal-close"
            onClick={closeModal}
            aria-label="Close image gallery"
          >
            <X size={22} />
          </button>
        </div>

        <div className="pdp-gallery-modal-body">
          <div className="pdp-gallery-modal-viewer">
            {hasMultiple ? (
              <button
                type="button"
                className="pdp-gallery-modal-arrow left"
                onClick={goPrev}
                aria-label="Previous image"
              >
                <ArrowLeft size={20} />
              </button>
            ) : null}

            <div
              className={`pdp-gallery-modal-stage ${isZoomed ? "zoomed" : ""}`}
              onClick={handleStageClick}
              onMouseMove={handleStageMouseMove}
              onMouseLeave={() => {
                if (isZoomed) setZoomOrigin({ x: 50, y: 50 });
              }}
              title={isZoomed ? "Click to zoom out" : "Click to zoom in"}
            >
              <img
                src={currentImage}
                alt={`${title} - image ${activeIndex + 1} of ${images.length}`}
                style={isZoomed ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%` } : undefined}
              />
            </div>

            {hasMultiple ? (
              <button
                type="button"
                className="pdp-gallery-modal-arrow right"
                onClick={goNext}
                aria-label="Next image"
              >
                <ArrowRight size={20} />
              </button>
            ) : null}

            <div className="pdp-gallery-modal-footer-bar">
              <span className="pdp-gallery-modal-counter">
                Image {activeIndex + 1} of {images.length}
              </span>
              <button
                type="button"
                className="pdp-gallery-modal-zoom-btn"
                onClick={() => setIsZoomed((current) => !current)}
              >
                {isZoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
                {isZoomed ? "Reset Zoom" : "Click Image to Zoom"}
              </button>
            </div>
          </div>

          <aside className="pdp-gallery-modal-sidebar" aria-label="All product images">
            <div className="pdp-gallery-modal-product-meta">
              <div className="pdp-gallery-modal-brand">{brand}</div>
              <div className="pdp-gallery-modal-title">{title}</div>
            </div>
            <div className="pdp-gallery-modal-grid">
              {images.map((thumb, index) => (
                <button
                  key={`${thumb}-${index}`}
                  ref={(el) => { thumbRefs.current[index] = el; }}
                  type="button"
                  className={`pdp-gallery-modal-thumb ${activeIndex === index ? "active" : ""}`}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`View image ${index + 1} of ${images.length}`}
                  aria-current={activeIndex === index ? "true" : undefined}
                >
                  <img src={thumb} alt="" />
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>,
    document.body
  );
}
