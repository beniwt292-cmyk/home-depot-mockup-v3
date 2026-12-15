import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Eye,
  EyeOff,
  Images,
  Maximize2,
  PanelRight,
  Redo2,
  Search,
  Square,
  Undo2,
  Upload,
  X
} from "lucide-react";

function findEditorPanelFiber(panelEl) {
  if (!panelEl) return null;
  let node = panelEl;
  while (node && node !== document.body) {
    const key = Object.keys(node).find((k) => k.startsWith("__reactFiber$"));
    if (key) {
      let fiber = node[key];
      while (fiber) {
        const typeName = fiber.type?.name || fiber.elementType?.name || "";
        const props = fiber.memoizedProps;
        if (
          typeName === "EditorPanel" ||
          (props && Array.isArray(props.products) && typeof props.setProducts === "function" && typeof props.saveProducts === "function")
        ) {
          return fiber;
        }
        fiber = fiber.return;
      }
      break;
    }
    node = node.parentElement;
  }
  return null;
}

function collectSiteImages(products = [], mockupSettings = {}) {
  const seen = new Map();
  const add = (url, label, group) => {
    const clean = String(url || "").trim();
    if (!clean) return;
    if (!seen.has(clean)) {
      seen.set(clean, { url: clean, label: label || "Uploaded image", group });
    }
  };

  (Array.isArray(products) ? products : []).forEach((p) => {
    if (!p || typeof p !== "object") return;
    const baseName = [p.brand, p.name].filter(Boolean).join(" ").trim() || `Product ${p.id || ""}`;
    add(p.imageUrl, `${baseName} (Primary)`, "Products");
    add(p.hoverImageUrl, `${baseName} (Hover)`, "Products");
    const gallery = Array.isArray(p.galleryImages) ? p.galleryImages : [];
    gallery.forEach((item, idx) => {
      const url = typeof item === "string" ? item : (item?.url || item?.src || item?.imageUrl || "");
      const title = (typeof item === "object" && (item?.title || item?.name)) || `Carousel ${idx + 1}`;
      add(url, `${baseName} - ${title}`, "Carousel");
    });
  });

  const walkSettings = (obj, prefix) => {
    if (!obj || typeof obj !== "object") return;
    Object.entries(obj).forEach(([key, val]) => {
      if (typeof val === "string") {
        const lowerKey = key.toLowerCase();
        if (
          (lowerKey.includes("image") || lowerKey.includes("logo") || lowerKey.includes("banner")) &&
          (val.startsWith("http") || val.startsWith("/") || val.startsWith("data:image"))
        ) {
          add(val, `${prefix} - ${key}`, "Banners");
        }
      } else if (val && typeof val === "object" && !Array.isArray(val)) {
        walkSettings(val, `${prefix} / ${key}`);
      }
    });
  };

  if (mockupSettings && typeof mockupSettings === "object") {
    walkSettings(mockupSettings.homePage, "Home");
    walkSettings(mockupSettings.paintPage, "Paint");
    walkSettings(mockupSettings.categoryPage, "Category");
  }

  return Array.from(seen.values());
}

function toPriceNumber(value, fallback = 0) {
  const num = Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(num) ? num : fallback;
}

function ImageLibraryModal({ isOpen, images = [], onClose, onPickUrl }) {
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("All");
  const [copiedUrl, setCopiedUrl] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return images.filter((item) => {
      if (groupFilter !== "All" && item.group !== groupFilter) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
      );
    });
  }, [images, query, groupFilter]);

  if (!isOpen) return null;

  const handleCardClick = async (url) => {
    if (onPickUrl) {
      onPickUrl(url);
      onClose();
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      window.setTimeout(() => setCopiedUrl((cur) => (cur === url ? "" : cur)), 1800);
    } catch {
      window.prompt("Copy this image URL:", url);
    }
  };

  return createPortal(
    <div
      className="editor-library-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Site Image Library"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="editor-library-dialog">
        <div className="editor-library-header">
          <div className="editor-library-title-wrap">
            <Images size={18} />
            <div>
              <h3>Site Image Library</h3>
              <p>
                {onPickUrl
                  ? `Click any image to apply it (${images.length} available).`
                  : `Click any image to copy its URL for quick reuse across products or banners (${images.length} available).`}
              </p>
            </div>
          </div>
          <button type="button" className="editor-library-close" onClick={onClose} aria-label="Close image library">
            <X size={18} />
          </button>
        </div>

        <div className="editor-library-toolbar">
          <div className="editor-library-search">
            <Search size={15} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name or banner..."
              autoFocus
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
                <X size={13} />
              </button>
            ) : null}
          </div>
          <div className="editor-library-tabs" role="tablist">
            {["All", "Products", "Carousel", "Banners"].map((group) => (
              <button
                key={group}
                type="button"
                role="tab"
                aria-selected={groupFilter === group}
                className={groupFilter === group ? "active" : ""}
                onClick={() => setGroupFilter(group)}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        <div className="editor-library-grid">
          {filtered.length ? (
            filtered.map((item) => {
              const isCopied = copiedUrl === item.url;
              return (
                <button
                  key={item.url}
                  type="button"
                  className="editor-library-card"
                  onClick={() => handleCardClick(item.url)}
                  title={item.label}
                >
                  <span className="editor-library-thumb">
                    <img src={item.url} alt={item.label} loading="lazy" />
                  </span>
                  <span className="editor-library-meta">
                    <span className="editor-library-group">
                      {isCopied ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#15803d" }}>
                          <Check size={11} /> Copied URL
                        </span>
                      ) : (
                        <>
                          {item.group} {!onPickUrl ? <Copy size={10} style={{ display: "inline", marginLeft: 3 }} /> : null}
                        </>
                      )}
                    </span>
                    <span className="editor-library-label">{item.label}</span>
                  </span>
                </button>
              );
            })
          ) : (
            <div className="editor-library-empty">No images match your search.</div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

function BulkEditBar({ products, selectedIds, onSelectAll, onClearSelection, onApplyBulk, bulkFeedback }) {
  const [promoText, setPromoText] = useState("");
  const [badgeValue, setBadgeValue] = useState("__keep__");
  const [discountPct, setDiscountPct] = useState("");
  const [specialTag, setSpecialTag] = useState("");
  const [specialAction, setSpecialAction] = useState("add");
  const [borderAction, setBorderAction] = useState("__keep__");

  const selectedCount = selectedIds.size;
  const allSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id));

  const handleApply = () => {
    if (!selectedCount) return;
    const changes = {};
    if (promoText.trim()) changes.promoText = promoText.trim();
    if (badgeValue !== "__keep__") changes.badge = badgeValue;
    const parsedPct = Number(discountPct);
    if (discountPct !== "" && Number.isFinite(parsedPct) && parsedPct >= 0 && parsedPct < 95) {
      changes.discountPct = parsedPct;
    }
    if (specialTag.trim()) {
      changes.specialTag = specialTag.trim();
      changes.specialAction = specialAction;
    }
    if (borderAction !== "__keep__") {
      changes.referenceBorder = borderAction === "on";
    }
    if (!Object.keys(changes).length) return;
    onApplyBulk(changes);
    setPromoText("");
    setBadgeValue("__keep__");
    setDiscountPct("");
    setSpecialTag("");
    setBorderAction("__keep__");
  };

  return (
    <div className={`editor-bulk-bar ${selectedCount > 0 ? "has-selection" : ""}`}>
      <div className="editor-bulk-top">
        <button
          type="button"
          className="editor-bulk-select-btn"
          onClick={allSelected ? onClearSelection : onSelectAll}
        >
          {allSelected ? <CheckSquare size={15} /> : <Square size={15} />}
          <span>{allSelected ? "Unselect All" : `Select All (${products.length})`}</span>
        </button>
        {selectedCount > 0 ? (
          <>
            <span className="editor-bulk-count">
              <strong>{selectedCount}</strong> product{selectedCount === 1 ? "" : "s"} selected
            </span>
            <button type="button" className="editor-bulk-clear-link" onClick={onClearSelection}>
              Clear
            </button>
          </>
        ) : (
          <span className="editor-bulk-hint">
            {bulkFeedback || "Select products below (or click Select All) to bulk-edit promos, discounts, badges, or collection tags."}
          </span>
        )}
      </div>

      {selectedCount > 0 ? (
        <div className="editor-bulk-controls">
          <label className="editor-bulk-field">
            <span>Promo Text</span>
            <input
              type="text"
              value={promoText}
              onChange={(e) => setPromoText(e.target.value)}
              placeholder="e.g. Save 25% Limited Time"
            />
          </label>

          <label className="editor-bulk-field editor-bulk-field-sm">
            <span>Discount %</span>
            <input
              type="number"
              min="0"
              max="90"
              value={discountPct}
              onChange={(e) => setDiscountPct(e.target.value)}
              placeholder="e.g. 25"
            />
          </label>

          <label className="editor-bulk-field editor-bulk-field-sm">
            <span>Badge</span>
            <select value={badgeValue} onChange={(e) => setBadgeValue(e.target.value)}>
              <option value="__keep__">No change</option>
              <option value="Special Buy">Special Buy</option>
              <option value="Top Rated">Top Rated</option>
              <option value="New">New</option>
              <option value="Best Seller">Best Seller</option>
              <option value="">Clear badge</option>
            </select>
          </label>

          <label className="editor-bulk-field">
            <span>Collection Tag</span>
            <div className="editor-bulk-tag-row">
              <select value={specialAction} onChange={(e) => setSpecialAction(e.target.value)} aria-label="Tag action">
                <option value="add">Add</option>
                <option value="remove">Remove</option>
              </select>
              <input
                type="text"
                value={specialTag}
                onChange={(e) => setSpecialTag(e.target.value)}
                placeholder="BEHR Paint Collection"
              />
            </div>
          </label>

          <label className="editor-bulk-field editor-bulk-field-sm">
            <span>Ref. Border</span>
            <select value={borderAction} onChange={(e) => setBorderAction(e.target.value)}>
              <option value="__keep__">No change</option>
              <option value="on">Turn On</option>
              <option value="off">Turn Off</option>
            </select>
          </label>

          <button type="button" className="editor-bulk-apply-btn" onClick={handleApply}>
            Apply to {selectedCount}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function EditorEnhancementsHost() {
  const [demoMode, setDemoMode] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1" || params.get("demo") === "true") return true;
    try { return window.localStorage.getItem("hd_demo_mode") === "1"; } catch { return false; }
  });
  const [demoToastVisible, setDemoToastVisible] = useState(false);

  const [isDocked, setIsDocked] = useState(() => {
    try { return window.localStorage.getItem("hd_editor_docked") === "1"; } catch { return false; }
  });
  const [isPeeking, setIsPeeking] = useState(false);

  const [portalContainer, setPortalContainer] = useState(null);
  const [editorMode, setEditorMode] = useState("grid");
  const [editorMounted, setEditorMounted] = useState(false);

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkFeedback, setBulkFeedback] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryCallback, setLibraryCallback] = useState(null);

  const panelRef = useRef(null);
  const lastSerializedRef = useRef("");
  const lastSnapshotAtRef = useRef(0);
  const importInputRef = useRef(null);

  const getEditorProps = () => {
    const panelEl = panelRef.current || document.querySelector(".editor-panel");
    const fiber = findEditorPanelFiber(panelEl);
    return fiber?.memoizedProps || null;
  };

  useEffect(() => {
    document.body.classList.toggle("hd-demo-mode", demoMode);
  }, [demoMode]);

  useEffect(() => {
    if (!demoToastVisible) return undefined;
    const timer = window.setTimeout(() => setDemoToastVisible(false), 5500);
    return () => window.clearTimeout(timer);
  }, [demoToastVisible]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        setDemoMode((prev) => {
          const next = !prev;
          try { window.localStorage.setItem("hd_demo_mode", next ? "1" : "0"); } catch {}
          setDemoToastVisible(next);
          return next;
        });
      }
    };
    const onDblClick = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target && target.closest(".hd-logo-home-button") && document.body.classList.contains("hd-demo-mode")) {
        setDemoMode(false);
        try { window.localStorage.setItem("hd_demo_mode", "0"); } catch {}
        setDemoToastVisible(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("dblclick", onDblClick, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("dblclick", onDblClick, true);
    };
  }, []);

  useEffect(() => {
    const syncEditorPresence = () => {
      const overlay = document.querySelector(".editor-overlay");
      const panel = overlay?.querySelector(".editor-panel");
      const stickyTop = panel?.querySelector(".editor-sticky-top");

      if (overlay && panel && stickyTop) {
        panelRef.current = panel;
        const props = getEditorProps();
        const mode = props?.editorMode || "grid";
        setEditorMode(mode);
        setEditorMounted(true);

        let host = stickyTop.querySelector(".editor-enhancements-slot");
        if (!host) {
          host = document.createElement("div");
          host.className = "editor-enhancements-slot";
          stickyTop.appendChild(host);
        }
        setPortalContainer((prev) => (prev === host ? prev : host));

        if (props?.products && !lastSerializedRef.current) {
          try {
            lastSerializedRef.current = JSON.stringify({
              products: props.products,
              mockupSettings: props.mockupSettings || {}
            });
          } catch {}
        }
      } else {
        panelRef.current = null;
        setEditorMounted(false);
        setPortalContainer(null);
        setIsPeeking(false);
        setSelectedIds(new Set());
        setUndoStack([]);
        setRedoStack([]);
        lastSerializedRef.current = "";
      }
    };

    syncEditorPresence();
    const observer = new MutationObserver(syncEditorPresence);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const overlay = document.querySelector(".editor-overlay");
    if (!overlay) return;
    overlay.classList.toggle("is-docked", isDocked);
    overlay.classList.toggle("is-peeking", isPeeking);
  }, [isDocked, isPeeking, editorMounted, editorMode]);

  useEffect(() => {
    if (!editorMounted) return undefined;
    const interval = window.setInterval(() => {
      const props = getEditorProps();
      if (!props?.products) return;
      try {
        const serialized = JSON.stringify({
          products: props.products,
          mockupSettings: props.mockupSettings || {}
        });
        if (lastSerializedRef.current && serialized !== lastSerializedRef.current) {
          const now = Date.now();
          if (now - lastSnapshotAtRef.current > 850) {
            const prevSnap = JSON.parse(lastSerializedRef.current);
            setUndoStack((stack) => [...stack.slice(-24), prevSnap]);
            setRedoStack([]);
            lastSnapshotAtRef.current = now;
            lastSerializedRef.current = serialized;
          }
        } else if (!lastSerializedRef.current) {
          lastSerializedRef.current = serialized;
        }
      } catch {}
    }, 600);
    return () => window.clearInterval(interval);
  }, [editorMounted]);

  useEffect(() => {
    if (!editorMounted) return undefined;
    const handleDragOver = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const manager = target?.closest(".editor-gallery-manager");
      if (manager && e.dataTransfer?.types?.includes("Files")) {
        e.preventDefault();
        manager.classList.add("is-carousel-drop-active");
      }
    };
    const handleDragLeave = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const manager = target?.closest(".editor-gallery-manager");
      if (manager && !manager.contains(e.relatedTarget)) {
        manager.classList.remove("is-carousel-drop-active");
      }
    };
    const handleDrop = (e) => {
      const target = e.target instanceof Element ? e.target : null;
      const manager = target?.closest(".editor-gallery-manager");
      if (!manager) return;
      manager.classList.remove("is-carousel-drop-active");
      const files = e.dataTransfer?.files;
      if (!files || !files.length) return;
      const fileInput = manager.querySelector('.editor-gallery-actions-row input[type="file"]');
      if (!fileInput) return;
      e.preventDefault();
      try {
        const dt = new DataTransfer();
        Array.from(files).forEach((f) => dt.items.add(f));
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event("change", { bubbles: true }));
      } catch {}
    };
    document.addEventListener("dragover", handleDragOver);
    document.addEventListener("dragleave", handleDragLeave);
    document.addEventListener("drop", handleDrop);
    return () => {
      document.removeEventListener("dragover", handleDragOver);
      document.removeEventListener("dragleave", handleDragLeave);
      document.removeEventListener("drop", handleDrop);
    };
  }, [editorMounted]);

  useEffect(() => {
    if (!editorMounted || editorMode !== "grid") return undefined;
    const syncCheckboxes = () => {
      const props = getEditorProps();
      const ordered = (Array.isArray(props?.displayProducts) && props.displayProducts.length)
        ? props.displayProducts
        : (props?.products || []);
      const searchInput = document.querySelector(".editor-search-shell input");
      const q = (searchInput?.value || "").trim().toLowerCase();
      const visible = q
        ? ordered.filter((p) => [p.name, p.brand, p.category, p.model, p.internetNumber, p.internet, p.badge].join(" ").toLowerCase().includes(q))
        : ordered;

      const cards = document.querySelectorAll(".editor-list .editor-card.editor-card-compact");
      cards.forEach((card, index) => {
        const prod = visible[index];
        if (!prod) return;
        const summary = card.querySelector(".editor-compact-summary");
        if (!summary) return;
        let wrap = summary.querySelector(".editor-card-select-wrap");
        if (!wrap) {
          wrap = document.createElement("label");
          wrap.className = "editor-card-select-wrap";
          wrap.title = "Select product for bulk edit";
          const cb = document.createElement("input");
          cb.type = "checkbox";
          cb.className = "editor-card-select-checkbox";
          cb.addEventListener("change", () => {
            const id = cb.dataset.productId;
            setSelectedIds((prev) => {
              const next = new Set(prev);
              const match = ordered.find((item) => String(item.id) === String(id));
              const key = match ? match.id : id;
              next.has(key) ? next.delete(key) : next.add(key);
              return next;
            });
          });
          wrap.appendChild(cb);
          summary.insertBefore(wrap, summary.firstChild);
        }
        const cb = wrap.querySelector("input");
        if (cb) {
          cb.dataset.productId = String(prod.id);
          const isChecked = selectedIds.has(prod.id);
          cb.checked = isChecked;
          card.classList.toggle("is-bulk-selected", isChecked);
        }
      });
    };

    syncCheckboxes();
    const listEl = document.querySelector(".editor-list");
    if (!listEl) return undefined;
    const obs = new MutationObserver(syncCheckboxes);
    obs.observe(listEl, { childList: true, subtree: false });
    return () => obs.disconnect();
  }, [editorMounted, editorMode, selectedIds]);

  const handleToggleDock = () => {
    setIsDocked((prev) => {
      const next = !prev;
      try { window.localStorage.setItem("hd_editor_docked", next ? "1" : "0"); } catch {}
      return next;
    });
  };

  const handleToggleDemoMode = () => {
    const props = getEditorProps();
    setDemoMode((prev) => {
      const next = !prev;
      try { window.localStorage.setItem("hd_demo_mode", next ? "1" : "0"); } catch {}
      if (next) {
        setDemoToastVisible(true);
        if (typeof props?.onClose === "function") props.onClose();
      } else {
        setDemoToastVisible(false);
      }
      return next;
    });
  };

  const handleUndo = () => {
    const props = getEditorProps();
    if (!undoStack.length || !props?.setProducts) return;
    const previous = undoStack[undoStack.length - 1];
    try {
      const currentSnap = {
        products: JSON.parse(JSON.stringify(props.products || [])),
        mockupSettings: JSON.parse(JSON.stringify(props.mockupSettings || {}))
      };
      setRedoStack((stack) => [...stack.slice(-24), currentSnap]);
      lastSerializedRef.current = JSON.stringify(previous);
    } catch {}
    setUndoStack((stack) => stack.slice(0, -1));
    props.setProducts(previous.products);
    if (typeof props.setMockupSettings === "function" && previous.mockupSettings) {
      props.setMockupSettings(previous.mockupSettings);
    }
  };

  const handleRedo = () => {
    const props = getEditorProps();
    if (!redoStack.length || !props?.setProducts) return;
    const next = redoStack[redoStack.length - 1];
    try {
      const currentSnap = {
        products: JSON.parse(JSON.stringify(props.products || [])),
        mockupSettings: JSON.parse(JSON.stringify(props.mockupSettings || {}))
      };
      setUndoStack((stack) => [...stack.slice(-24), currentSnap]);
      lastSerializedRef.current = JSON.stringify(next);
    } catch {}
    setRedoStack((stack) => stack.slice(0, -1));
    props.setProducts(next.products);
    if (typeof props.setMockupSettings === "function" && next.mockupSettings) {
      props.setMockupSettings(next.mockupSettings);
    }
  };

  useEffect(() => {
    if (!editorMounted) return undefined;
    const onKeyDown = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleExportBackup = () => {
    const props = getEditorProps();
    if (!props) return;
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        products: props.products || [],
        mockupSettings: props.mockupSettings || {}
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hd-mockup-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Backup export failed: ${err.message}`);
    }
  };

  const handleImportBackup = async (file) => {
    const props = getEditorProps();
    if (!props?.setProducts) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const importedProducts = Array.isArray(data?.products) ? data.products : Array.isArray(data) ? data : null;
      if (!importedProducts) {
        alert("Invalid backup file: expected a JSON export containing a products array.");
        return;
      }
      if (!window.confirm(`Load ${importedProducts.length} products${data?.mockupSettings ? " and page settings" : ""} from "${file.name}"? Click Save afterwards to publish.`)) {
        return;
      }
      try {
        const currentSnap = {
          products: JSON.parse(JSON.stringify(props.products || [])),
          mockupSettings: JSON.parse(JSON.stringify(props.mockupSettings || {}))
        };
        setUndoStack((stack) => [...stack.slice(-24), currentSnap]);
        setRedoStack([]);
      } catch {}
      props.setProducts(importedProducts);
      if (typeof props.setMockupSettings === "function" && data?.mockupSettings) {
        props.setMockupSettings(data.mockupSettings);
      }
    } catch (err) {
      alert(`Backup import failed: ${err.message}`);
    }
  };

  const handleApplyBulk = (changes) => {
    const props = getEditorProps();
    if (!props?.setProducts || !selectedIds.size) return;
    try {
      const currentSnap = {
        products: JSON.parse(JSON.stringify(props.products || [])),
        mockupSettings: JSON.parse(JSON.stringify(props.mockupSettings || {}))
      };
      setUndoStack((stack) => [...stack.slice(-24), currentSnap]);
      setRedoStack([]);
    } catch {}
    const count = selectedIds.size;
    props.setProducts((prev) =>
      prev.map((p) => {
        if (!selectedIds.has(p.id)) return p;
        const next = { ...p };
        if (changes.promoText !== undefined) {
          next.promoText = changes.promoText;
          next.pdpPromoText = changes.promoText;
        }
        if (changes.badge !== undefined) {
          next.badge = changes.badge;
        }
        if (changes.referenceBorder !== undefined) {
          next.referenceBorder = changes.referenceBorder;
        }
        if (changes.discountPct !== undefined) {
          const basePrice = toPriceNumber(p.price, 0);
          const baseWas = toPriceNumber(p.wasPrice, 0);
          if (changes.discountPct === 0) {
            next.wasPrice = "";
          } else if (baseWas > 0) {
            next.price = Number((baseWas * (1 - changes.discountPct / 100)).toFixed(2));
          } else if (basePrice > 0) {
            next.wasPrice = Number((basePrice / (1 - changes.discountPct / 100)).toFixed(2));
          }
        }
        if (changes.specialTag) {
          const existing = Array.isArray(p.specials) ? p.specials.filter(Boolean) : [];
          if (changes.specialAction === "remove") {
            next.specials = existing.filter((tag) => String(tag).toLowerCase() !== changes.specialTag.toLowerCase());
          } else if (!existing.some((tag) => String(tag).toLowerCase() === changes.specialTag.toLowerCase())) {
            next.specials = [...existing, changes.specialTag];
          }
        }
        return next;
      })
    );
    setBulkFeedback(`Applied changes to ${count} product${count === 1 ? "" : "s"}. Click Save Program Data to publish.`);
    setSelectedIds(new Set());
  };

  const currentProps = editorMounted ? getEditorProps() : null;
  const siteImages = useMemo(
    () => (libraryOpen && currentProps ? collectSiteImages(currentProps.products, currentProps.mockupSettings) : []),
    [libraryOpen, editorMounted]
  );

  const visibleGridProducts = useMemo(() => {
    if (!currentProps || editorMode !== "grid") return [];
    const ordered = (Array.isArray(currentProps.displayProducts) && currentProps.displayProducts.length)
      ? currentProps.displayProducts
      : (currentProps.products || []);
    return ordered;
  }, [editorMounted, editorMode, currentProps?.products?.length, currentProps?.displayProducts?.length]);

  return (
    <>
      {portalContainer
        ? createPortal(
            <>
              <div className="editor-utility-bar" role="toolbar" aria-label="Editor tools">
                <div className="editor-utility-group">
                  <button
                    type="button"
                    className={`editor-utility-btn ${isDocked ? "active" : ""}`}
                    onClick={handleToggleDock}
                    title={isDocked ? "Switch back to centered full view" : "Dock editor to the right side to watch live page updates"}
                  >
                    {isDocked ? <Maximize2 size={14} /> : <PanelRight size={14} />}
                    <span>{isDocked ? "Full View" : "Dock Right"}</span>
                  </button>

                  <button
                    type="button"
                    className={`editor-utility-btn editor-peek-btn ${isPeeking ? "active" : ""}`}
                    onPointerDown={() => setIsPeeking(true)}
                    onPointerUp={() => setIsPeeking(false)}
                    onPointerLeave={() => setIsPeeking(false)}
                    onPointerCancel={() => setIsPeeking(false)}
                    title="Press and hold to temporarily hide the editor and inspect the live page"
                  >
                    <Eye size={14} />
                    <span>Hold to Peek</span>
                  </button>
                </div>

                <div className="editor-utility-divider" aria-hidden="true" />

                <div className="editor-utility-group">
                  <button
                    type="button"
                    className="editor-utility-btn"
                    onClick={handleUndo}
                    disabled={!undoStack.length}
                    title="Undo last change (Ctrl+Z)"
                  >
                    <Undo2 size={14} />
                    <span>Undo{undoStack.length ? ` (${undoStack.length})` : ""}</span>
                  </button>
                  <button
                    type="button"
                    className="editor-utility-btn"
                    onClick={handleRedo}
                    disabled={!redoStack.length}
                    title="Redo change (Ctrl+Shift+Z)"
                  >
                    <Redo2 size={14} />
                    <span>Redo{redoStack.length ? ` (${redoStack.length})` : ""}</span>
                  </button>
                </div>

                <div className="editor-utility-divider" aria-hidden="true" />

                <div className="editor-utility-group">
                  <button
                    type="button"
                    className="editor-utility-btn"
                    onClick={() => {
                      setLibraryCallback(null);
                      setLibraryOpen(true);
                    }}
                    title="Browse and reuse any image already uploaded on the site"
                  >
                    <Images size={14} />
                    <span>Image Library</span>
                  </button>
                  <button
                    type="button"
                    className="editor-utility-btn"
                    onClick={handleExportBackup}
                    title="Download a full JSON backup of all products and page settings"
                  >
                    <Download size={14} />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    className="editor-utility-btn"
                    onClick={() => importInputRef.current?.click()}
                    title="Load a previously exported JSON backup into the editor"
                  >
                    <Upload size={14} />
                    <span>Import JSON</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportBackup(file);
                      e.target.value = "";
                    }}
                  />
                </div>

                <div className="editor-utility-spacer" />

                <div className="editor-utility-group">
                  <button
                    type="button"
                    className={`editor-utility-btn editor-demo-btn ${demoMode ? "active" : ""}`}
                    onClick={handleToggleDemoMode}
                    title="Hide the orange Mockup Editor button in the header for clean demos. Press Ctrl+Shift+E or double-click the Home Depot logo to bring it back."
                  >
                    {demoMode ? <Eye size={14} /> : <EyeOff size={14} />}
                    <span>{demoMode ? "Exit Demo Mode" : "Clean Demo Mode"}</span>
                  </button>
                </div>
              </div>

              {editorMode === "grid" ? (
                <BulkEditBar
                  products={visibleGridProducts}
                  selectedIds={selectedIds}
                  onSelectAll={() => setSelectedIds(new Set(visibleGridProducts.map((p) => p.id)))}
                  onClearSelection={() => setSelectedIds(new Set())}
                  onApplyBulk={handleApplyBulk}
                  bulkFeedback={bulkFeedback}
                />
              ) : null}
            </>,
            portalContainer
          )
        : null}

      <ImageLibraryModal
        isOpen={libraryOpen}
        images={siteImages}
        onPickUrl={libraryCallback}
        onClose={() => setLibraryOpen(false)}
      />

      {demoToastVisible
        ? createPortal(
            <div className="hd-demo-toast" role="status">
              <span>
                Clean Demo Mode enabled. Press <strong>Ctrl+Shift+E</strong> or double-click the Home Depot logo to show the editor again.
              </span>
              <button type="button" onClick={() => setDemoToastVisible(false)}>
                Got it
              </button>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
