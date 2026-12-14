import crypto from "node:crypto";

const NETLIFY_BASE = (process.env.MOCKUP_NETLIFY_BASE || "https://thdtesting.netlify.app").replace(/\/+$/, "");
const SITE_BASE = (process.env.MOCKUP_SITE_BASE || "https://home-depot-mockup-v3.vercel.app").replace(/\/+$/, "");
const PRODUCTS_ENDPOINT = `${NETLIFY_BASE}/.netlify/functions/products`;
const UPLOAD_IMAGE_ENDPOINT = `${NETLIFY_BASE}/.netlify/functions/upload-image`;

const SERVER_INFO = {
  name: "home-depot-mockup-mcp",
  version: "1.0.0"
};

const SUPPORTED_PROTOCOL_VERSIONS = new Set(["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, Api-Key, X-Auth-Token, Mcp-Session-Id, MCP-Protocol-Version"
};

const TOOLS = [
  {
    name: "list_products",
    description:
      "List product listings on the Home Depot mockup site in their exact grid order (1-based gridPosition and categoryPosition). Use this first to see current grid positions, categories, brands, IDs, and models.",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category filter (e.g. 'Roller Shades', 'Cellular Shades', 'Faux Wood Blinds')."
        },
        brand: {
          type: "string",
          description: "Optional brand filter (e.g. 'VENETA', 'Home Decorators Collection', 'Bali', 'Levolor')."
        },
        search: {
          type: "string",
          description: "Optional text search across name, brand, model, category, and light filtering."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "get_product",
    description:
      "Get full details for a single product listing by numeric id, model number, or 1-based gridPosition.",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "number",
          description: "Numeric product ID."
        },
        model: {
          type: "string",
          description: "Product model number (e.g. '535414-BEHR')."
        },
        gridPosition: {
          type: "number",
          description: "1-based position in the overall product grid."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "create_product",
    description:
      "Create a new product listing on the mockup site and place it at a specific position in the product grid. You can set an overall 1-based grid position, a 1-based position within its category, or place it before/after an existing product. Optionally clone defaults/configurator options from an existing product.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false
    },
    inputSchema: {
      type: "object",
      required: ["brand", "name", "category"],
      properties: {
        brand: {
          type: "string",
          description: "Brand name (e.g. 'VENETA', 'Home Decorators Collection', 'Bali', 'Levolor')."
        },
        name: {
          type: "string",
          description: "Product title shown on the grid card and product page."
        },
        category: {
          type: "string",
          description:
            "Product category (e.g. 'Roller Shades', 'Cellular Shades', 'Faux Wood Blinds', 'Plantation Shutters', 'Solar Shades', 'Banded Shades', 'Woven Wood Shades', 'Vertical Blinds', 'Vinyl Mini Blinds')."
        },
        model: {
          type: "string",
          description: "Unique model number. If omitted, a unique model is auto-generated."
        },
        price: {
          type: "string",
          description: "Current price as a string without $ (e.g. '59.99')."
        },
        was: {
          type: "string",
          description: "Optional original/strike-through price without $ (e.g. '99.99')."
        },
        light: {
          type: "string",
          description: "Light control type (e.g. 'Light Filtering', 'Blackout', 'Room Darkening', 'Solar')."
        },
        lift: {
          type: "string",
          description: "Lift mechanism (e.g. 'Cordless', 'Wand', 'Motorized')."
        },
        shopType: {
          type: "string",
          enum: ["Custom", "In Stock"],
          description: "Whether the product is 'Custom' (default) or 'In Stock'."
        },
        badge: {
          type: "string",
          description: "Optional card badge (e.g. 'Custom', 'New', 'Best Seller', 'Exclusive')."
        },
        rating: {
          type: "number",
          description: "Star rating from 0 to 5 (default 4.5)."
        },
        reviews: {
          type: "number",
          description: "Review count (default 0)."
        },
        pickup: {
          type: "boolean",
          description: "Available for store pickup (default false)."
        },
        delivery: {
          type: "boolean",
          description: "Available for delivery (default true)."
        },
        referenceBorder: {
          type: "boolean",
          description: "Highlight card with reference border (default false)."
        },
        imageUrl: {
          type: "string",
          description: "Primary product image URL (public URL or /.netlify/functions/image?key=...)."
        },
        hoverImageUrl: {
          type: "string",
          description: "Optional hover/secondary product image URL."
        },
        galleryImages: {
          type: "array",
          items: { type: "string" },
          description: "Optional array of gallery image URLs for the product page."
        },
        internetNumber: {
          type: "string",
          description: "Optional Home Depot internet number."
        },
        position: {
          type: "number",
          description: "1-based position in the overall Top Sellers product grid (1 = very first tile)."
        },
        categoryPosition: {
          type: "number",
          description:
            "1-based position within this product's category grid (e.g. 2 = second tile when filtered to this category)."
        },
        beforeProductId: {
          type: "string",
          description: "Place immediately before this existing product (numeric id or model)."
        },
        afterProductId: {
          type: "string",
          description: "Place immediately after this existing product (numeric id or model)."
        },
        cloneFromProductId: {
          type: "string",
          description:
            "Optional existing product (numeric id or model) to clone configurator options and defaults from before applying your overrides."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "move_product",
    description:
      "Move an existing product listing to a new position in the product grid. Specify target by overall 1-based position, 1-based categoryPosition, or before/after another product.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    inputSchema: {
      type: "object",
      required: ["productId"],
      properties: {
        productId: {
          type: "string",
          description: "The product to move (numeric id or model number)."
        },
        position: {
          type: "number",
          description: "New 1-based position in the overall product grid (1 = first tile)."
        },
        categoryPosition: {
          type: "number",
          description: "New 1-based position within the product's own category."
        },
        beforeProductId: {
          type: "string",
          description: "Move immediately before this product (numeric id or model)."
        },
        afterProductId: {
          type: "string",
          description: "Move immediately after this product (numeric id or model)."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "update_product",
    description:
      "Update fields on an existing product listing (name, brand, price, was, category, images, badge, rating, reviews, etc.) and optionally move its grid position.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    },
    inputSchema: {
      type: "object",
      required: ["productId"],
      properties: {
        productId: {
          type: "string",
          description: "The product to update (numeric id or model number)."
        },
        brand: { type: "string" },
        name: { type: "string" },
        category: { type: "string" },
        model: { type: "string" },
        price: { type: "string" },
        was: { type: "string" },
        light: { type: "string" },
        lift: { type: "string" },
        shopType: { type: "string", enum: ["Custom", "In Stock"] },
        badge: { type: "string" },
        rating: { type: "number" },
        reviews: { type: "number" },
        pickup: { type: "boolean" },
        delivery: { type: "boolean" },
        referenceBorder: { type: "boolean" },
        imageUrl: { type: "string" },
        hoverImageUrl: { type: "string" },
        galleryImages: { type: "array", items: { type: "string" } },
        internetNumber: { type: "string" },
        position: {
          type: "number",
          description: "Optional new 1-based position in the overall product grid."
        },
        categoryPosition: {
          type: "number",
          description: "Optional new 1-based position within the product's category."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "delete_product",
    description:
      "Delete a product listing from the mockup site by numeric id or model number. Preserves all site settings and banners.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: false
    },
    inputSchema: {
      type: "object",
      required: ["productId"],
      properties: {
        productId: {
          type: "string",
          description: "The product to delete (numeric id or model number)."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "upload_product_image",
    description:
      "Upload an image into the mockup site's shared image storage (Netlify Blobs) from a public image URL or base64 data URL, and optionally attach it directly to a product's imageUrl, hoverImageUrl, or galleryImages.",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true
    },
    inputSchema: {
      type: "object",
      properties: {
        sourceUrl: {
          type: "string",
          description: "Public HTTP(S) image URL to fetch and store in Netlify Blobs."
        },
        dataUrl: {
          type: "string",
          description: "Base64 image data URL (data:image/...;base64,...) if not using sourceUrl."
        },
        fileName: {
          type: "string",
          description: "Optional file name (e.g. 'shade-main.jpg')."
        },
        productId: {
          type: "string",
          description: "Optional product (numeric id or model) to attach the uploaded image to."
        },
        attachAs: {
          type: "string",
          enum: ["imageUrl", "hoverImageUrl", "gallery"],
          description: "Field to attach the image to when productId is provided (default 'imageUrl')."
        }
      },
      additionalProperties: false
    }
  }
];

function setCorsHeaders(res) {
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    res.setHeader(key, value);
  }
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isAuthorized(req) {
  const requiredKey = String(process.env.MCP_API_KEY || "").trim();
  if (!requiredKey) return true;

  const candidates = [];
  const authHeader = String(req.headers["authorization"] || "").trim();
  if (authHeader) {
    const schemeMatch = authHeader.match(/^(?:Bearer|ApiKey|Token)\s+(.+)$/i);
    if (schemeMatch) {
      candidates.push(schemeMatch[1].trim());
    }
    candidates.push(authHeader);
  }

  for (const headerName of ["x-api-key", "api-key", "x-auth-token"]) {
    const value = String(req.headers[headerName] || "").trim();
    if (value) candidates.push(value);
  }

  return candidates.some((token) => safeEqual(token, requiredKey));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) return JSON.parse(req.body);

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return null;
  return JSON.parse(raw);
}

function extractMockupSettings(data, products = []) {
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const direct = data.mockupSettings || data.settings?.mockupSettings || data.settings;
    if (direct && typeof direct === "object") return direct;
  }
  const productWithSettings = products.find(
    (product) => product?.mockupSettings && typeof product.mockupSettings === "object"
  );
  return productWithSettings ? productWithSettings.mockupSettings : null;
}

async function fetchStoreState() {
  const response = await fetch(PRODUCTS_ENDPOINT, {
    method: "GET",
    headers: { Accept: "application/json" }
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch products (${response.status})`);
  }
  const data = await response.json();
  const products = Array.isArray(data?.products) ? data.products : [];
  const mockupSettings = extractMockupSettings(data, products);
  return { raw: data, products, mockupSettings };
}

async function saveStoreState(products, mockupSettings) {
  const cleanProducts = products.map((product) => {
    if (!product || typeof product !== "object") return product;
    const { mockupSettings: _ignored, ...rest } = product;
    return rest;
  });

  const payload = {
    products: cleanProducts,
    ...(mockupSettings && typeof mockupSettings === "object" ? { mockupSettings } : {})
  };

  const response = await fetch(PRODUCTS_ENDPOINT, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Failed to save products (${response.status}): ${errText}`);
  }
  return response.json();
}

function isPlaceholderModel(model) {
  const clean = String(model || "").trim();
  if (!clean) return true;
  return /^0+$/.test(clean);
}

function getProductRouteId(product, allProducts) {
  const model = String(product?.model || "").trim();
  if (!isPlaceholderModel(model)) {
    const matches = allProducts.filter((p) => String(p?.model || "").trim().toLowerCase() === model.toLowerCase());
    if (matches.length === 1) return encodeURIComponent(model);
  }
  return encodeURIComponent(String(product?.id ?? ""));
}

function getProductUrl(product, allProducts) {
  return `${SITE_BASE}/window-treatments/product/${getProductRouteId(product, allProducts)}`;
}

function findProductIndex(products, identifier) {
  if (identifier === undefined || identifier === null || identifier === "") return -1;
  const raw = String(identifier).trim();
  const byId = products.findIndex((p) => String(p?.id) === raw);
  if (byId !== -1) return byId;
  const lower = raw.toLowerCase();
  return products.findIndex((p) => String(p?.model || "").trim().toLowerCase() === lower);
}

function computeCategoryPosition(products, index) {
  const target = products[index];
  if (!target) return null;
  const cat = String(target.category || "").trim().toLowerCase();
  let count = 0;
  for (let i = 0; i <= index; i++) {
    if (String(products[i]?.category || "").trim().toLowerCase() === cat) count++;
  }
  return count;
}

function resolveInsertIndex(products, placement = {}, category = "") {
  const { position, categoryPosition, beforeProductId, afterProductId } = placement;

  if (beforeProductId !== undefined && beforeProductId !== null && beforeProductId !== "") {
    const idx = findProductIndex(products, beforeProductId);
    if (idx === -1) throw new Error(`Target product '${beforeProductId}' not found for beforeProductId.`);
    return idx;
  }

  if (afterProductId !== undefined && afterProductId !== null && afterProductId !== "") {
    const idx = findProductIndex(products, afterProductId);
    if (idx === -1) throw new Error(`Target product '${afterProductId}' not found for afterProductId.`);
    return idx + 1;
  }

  if (categoryPosition !== undefined && categoryPosition !== null && Number.isFinite(Number(categoryPosition))) {
    const desired = Math.max(1, Math.floor(Number(categoryPosition)));
    const targetCat = String(category || "").trim().toLowerCase();
    const catIndices = [];
    products.forEach((p, i) => {
      if (String(p?.category || "").trim().toLowerCase() === targetCat) catIndices.push(i);
    });
    if (catIndices.length === 0) return products.length;
    if (desired <= 1) return catIndices[0];
    if (desired > catIndices.length) return catIndices[catIndices.length - 1] + 1;
    return catIndices[desired - 1];
  }

  if (position !== undefined && position !== null && Number.isFinite(Number(position))) {
    const desired = Math.floor(Number(position)) - 1;
    return Math.max(0, Math.min(products.length, desired));
  }

  return products.length;
}

function formatProductSummary(product, index, allProducts) {
  return {
    gridPosition: index + 1,
    categoryPosition: computeCategoryPosition(allProducts, index),
    id: product.id,
    model: product.model || "",
    brand: product.brand || "",
    name: product.name || "",
    category: product.category || "",
    price: product.price ?? "",
    was: product.was ?? "",
    rating: product.rating ?? null,
    reviews: product.reviews ?? 0,
    light: product.light || "",
    lift: product.lift || "",
    shopType: product.shopType || "Custom",
    badge: product.badge || "",
    imageUrl: product.imageUrl || "",
    productUrl: getProductUrl(product, allProducts)
  };
}

function nextProductId(products) {
  const maxId = products.reduce((max, p) => {
    const n = Number(p?.id);
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  return maxId + 1;
}

function normalizePrice(val) {
  if (val === undefined || val === null) return "";
  const cleaned = String(val).replace(/[$,\s]/g, "").trim();
  return cleaned;
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case "list_products": {
      const { products } = await fetchStoreState();
      const catFilter = String(args.category || "").trim().toLowerCase();
      const brandFilter = String(args.brand || "").trim().toLowerCase();
      const searchFilter = String(args.search || "").trim().toLowerCase();

      const items = [];
      products.forEach((p, idx) => {
        if (catFilter && String(p.category || "").trim().toLowerCase() !== catFilter) return;
        if (brandFilter && String(p.brand || "").trim().toLowerCase() !== brandFilter) return;
        if (searchFilter) {
          const hay = [p.name, p.brand, p.model, p.category, p.light, p.lift, p.badge]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(searchFilter)) return;
        }
        items.push(formatProductSummary(p, idx, products));
      });

      const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
      const brands = Array.from(new Set(products.map((p) => p.brand).filter(Boolean)));

      return {
        totalProductsInGrid: products.length,
        returnedCount: items.length,
        gridUrl: `${SITE_BASE}/window-treatments/products`,
        availableCategories: categories,
        availableBrands: brands,
        products: items
      };
    }

    case "get_product": {
      const { products } = await fetchStoreState();
      let idx = -1;
      if (args.id !== undefined) idx = findProductIndex(products, args.id);
      else if (args.model) idx = findProductIndex(products, args.model);
      else if (args.gridPosition !== undefined) {
        const pos = Math.floor(Number(args.gridPosition)) - 1;
        if (pos >= 0 && pos < products.length) idx = pos;
      }

      if (idx === -1) {
        throw new Error("Product not found. Provide a valid id, model, or gridPosition.");
      }

      const product = products[idx];
      const { mockupSettings: _ignored, ...cleanProduct } = product;
      return {
        gridPosition: idx + 1,
        categoryPosition: computeCategoryPosition(products, idx),
        totalProductsInGrid: products.length,
        productUrl: getProductUrl(product, products),
        product: cleanProduct
      };
    }

    case "create_product": {
      const brand = String(args.brand || "").trim();
      const name = String(args.name || "").trim();
      const category = String(args.category || "").trim();
      if (!brand || !name || !category) {
        throw new Error("brand, name, and category are required to create a product.");
      }

      const { products, mockupSettings } = await fetchStoreState();
      const id = nextProductId(products);

      let base = {};
      if (args.cloneFromProductId) {
        const sourceIdx = findProductIndex(products, args.cloneFromProductId);
        if (sourceIdx === -1) {
          throw new Error(`cloneFromProductId '${args.cloneFromProductId}' not found.`);
        }
        const { mockupSettings: _ignored, ...cloned } = structuredClone(products[sourceIdx]);
        base = cloned;
      }

      const model =
        String(args.model || "").trim() ||
        `${brand.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6) || "PRD"}-${id}`;

      const newProduct = {
        ...base,
        id,
        brand,
        name,
        category,
        model,
        price: args.price !== undefined ? normalizePrice(args.price) : base.price ?? "",
        was: args.was !== undefined ? normalizePrice(args.was) : base.was ?? "",
        light: args.light !== undefined ? String(args.light).trim() : base.light || "Light Filtering",
        lift: args.lift !== undefined ? String(args.lift).trim() : base.lift || "Cordless",
        shopType: args.shopType || base.shopType || "Custom",
        badge: args.badge !== undefined ? String(args.badge).trim() : base.badge ?? (args.shopType === "In Stock" ? "" : "Custom"),
        rating: args.rating !== undefined ? Number(args.rating) : base.rating ?? 4.5,
        reviews: args.reviews !== undefined ? Math.max(0, Math.floor(Number(args.reviews))) : base.reviews ?? 0,
        pickup: args.pickup !== undefined ? Boolean(args.pickup) : base.pickup ?? false,
        delivery: args.delivery !== undefined ? Boolean(args.delivery) : base.delivery ?? true,
        referenceBorder: args.referenceBorder !== undefined ? Boolean(args.referenceBorder) : false,
        imageUrl: args.imageUrl !== undefined ? String(args.imageUrl).trim() : base.imageUrl || "",
        hoverImageUrl: args.hoverImageUrl !== undefined ? String(args.hoverImageUrl).trim() : base.hoverImageUrl || "",
        ...(Array.isArray(args.galleryImages) ? { galleryImages: args.galleryImages } : {}),
        ...(args.internetNumber !== undefined ? { internetNumber: String(args.internetNumber).trim() } : {})
      };

      const insertIndex = resolveInsertIndex(products, args, category);
      const updatedProducts = [...products];
      updatedProducts.splice(insertIndex, 0, newProduct);

      const saved = await saveStoreState(updatedProducts, mockupSettings);

      return {
        ok: true,
        message: `Created '${brand} ${name}' at grid position #${insertIndex + 1} (category #${computeCategoryPosition(updatedProducts, insertIndex)} in ${category}).`,
        totalProductsInGrid: updatedProducts.length,
        updatedAt: saved.updatedAt,
        product: formatProductSummary(newProduct, insertIndex, updatedProducts)
      };
    }

    case "move_product": {
      const { products, mockupSettings } = await fetchStoreState();
      const fromIndex = findProductIndex(products, args.productId);
      if (fromIndex === -1) {
        throw new Error(`Product '${args.productId}' not found.`);
      }

      const [moved] = products.splice(fromIndex, 1);
      const toIndex = resolveInsertIndex(products, args, moved.category);
      products.splice(toIndex, 0, moved);

      const saved = await saveStoreState(products, mockupSettings);

      return {
        ok: true,
        message: `Moved '${moved.brand} ${moved.name}' from grid position #${fromIndex + 1} to #${toIndex + 1} (category #${computeCategoryPosition(products, toIndex)} in ${moved.category}).`,
        previousGridPosition: fromIndex + 1,
        updatedAt: saved.updatedAt,
        product: formatProductSummary(moved, toIndex, products)
      };
    }

    case "update_product": {
      const { products, mockupSettings } = await fetchStoreState();
      const idx = findProductIndex(products, args.productId);
      if (idx === -1) {
        throw new Error(`Product '${args.productId}' not found.`);
      }

      const existing = products[idx];
      const updated = { ...existing };
      const editableFields = [
        "brand",
        "name",
        "category",
        "model",
        "light",
        "lift",
        "shopType",
        "badge",
        "imageUrl",
        "hoverImageUrl",
        "galleryImages",
        "internetNumber"
      ];
      for (const field of editableFields) {
        if (args[field] !== undefined) updated[field] = args[field];
      }
      if (args.price !== undefined) updated.price = normalizePrice(args.price);
      if (args.was !== undefined) updated.was = normalizePrice(args.was);
      if (args.rating !== undefined) updated.rating = Number(args.rating);
      if (args.reviews !== undefined) updated.reviews = Math.max(0, Math.floor(Number(args.reviews)));
      if (args.pickup !== undefined) updated.pickup = Boolean(args.pickup);
      if (args.delivery !== undefined) updated.delivery = Boolean(args.delivery);
      if (args.referenceBorder !== undefined) updated.referenceBorder = Boolean(args.referenceBorder);

      let finalIndex = idx;
      if (args.position !== undefined || args.categoryPosition !== undefined) {
        products.splice(idx, 1);
        finalIndex = resolveInsertIndex(products, args, updated.category);
        products.splice(finalIndex, 0, updated);
      } else {
        products[idx] = updated;
      }

      const saved = await saveStoreState(products, mockupSettings);

      return {
        ok: true,
        message: `Updated '${updated.brand} ${updated.name}' (grid position #${finalIndex + 1}).`,
        updatedAt: saved.updatedAt,
        product: formatProductSummary(updated, finalIndex, products)
      };
    }

    case "delete_product": {
      const { products, mockupSettings } = await fetchStoreState();
      const idx = findProductIndex(products, args.productId);
      if (idx === -1) {
        throw new Error(`Product '${args.productId}' not found.`);
      }

      const [removed] = products.splice(idx, 1);
      if (!products.length) {
        throw new Error("Cannot delete the last remaining product in the store.");
      }

      const saved = await saveStoreState(products, mockupSettings);

      return {
        ok: true,
        message: `Deleted '${removed.brand} ${removed.name}' (id=${removed.id}, model=${removed.model || ""}).`,
        remainingProducts: products.length,
        updatedAt: saved.updatedAt
      };
    }

    case "upload_product_image": {
      let dataUrl = String(args.dataUrl || "").trim();
      let fileName = String(args.fileName || "").trim();

      if (!dataUrl && args.sourceUrl) {
        const imgResp = await fetch(args.sourceUrl);
        if (!imgResp.ok) {
          throw new Error(`Could not fetch sourceUrl (${imgResp.status}).`);
        }
        const contentType = (imgResp.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
        if (!contentType.startsWith("image/")) {
          throw new Error(`sourceUrl did not return an image (content-type: ${contentType}).`);
        }
        const arrayBuf = await imgResp.arrayBuffer();
        const base64 = Buffer.from(arrayBuf).toString("base64");
        dataUrl = `data:${contentType};base64,${base64}`;
        if (!fileName) {
          const urlPath = new URL(args.sourceUrl).pathname;
          fileName = urlPath.split("/").pop() || "product-image.jpg";
        }
      }

      if (!dataUrl) {
        throw new Error("Provide either sourceUrl or dataUrl.");
      }

      const attachAs = args.attachAs || "imageUrl";
      const uploadResp = await fetch(UPLOAD_IMAGE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataUrl,
          productId: args.productId || "shared",
          field: attachAs,
          fileName: fileName || `${attachAs}.jpg`
        })
      });

      if (!uploadResp.ok) {
        const errText = await uploadResp.text().catch(() => "");
        throw new Error(`Image upload failed (${uploadResp.status}): ${errText}`);
      }

      const uploaded = await uploadResp.json();
      let attachedProduct = null;

      if (args.productId) {
        const { products, mockupSettings } = await fetchStoreState();
        const idx = findProductIndex(products, args.productId);
        if (idx === -1) {
          throw new Error(`Image uploaded (${uploaded.url}), but product '${args.productId}' was not found.`);
        }
        const target = { ...products[idx] };
        if (attachAs === "gallery") {
          const existing = Array.isArray(target.galleryImages) ? target.galleryImages : [];
          target.galleryImages = [...existing, uploaded.url];
        } else {
          target[attachAs] = uploaded.url;
        }
        products[idx] = target;
        await saveStoreState(products, mockupSettings);
        attachedProduct = formatProductSummary(target, idx, products);
      }

      return {
        ok: true,
        imageUrl: uploaded.url,
        fullUrl: `${SITE_BASE}${uploaded.url}`,
        size: uploaded.size,
        contentType: uploaded.contentType,
        ...(attachedProduct ? { attachedTo: attachedProduct, attachAs } : {})
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function processRpcMessage(message) {
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0" || !message.method) {
    return {
      jsonrpc: "2.0",
      id: message?.id ?? null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request." }
    };
  }

  const { id, method, params } = message;

  // Notifications have no id and expect no JSON-RPC response body.
  if (id === undefined || id === null) {
    if (method === "notifications/initialized" || method.startsWith("notifications/")) {
      return null;
    }
  }

  try {
    switch (method) {
      case "initialize": {
        const requestedVersion = params?.protocolVersion;
        const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.has(requestedVersion)
          ? requestedVersion
          : "2025-03-26";
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion,
            capabilities: {
              tools: { listChanged: false }
            },
            serverInfo: SERVER_INFO
          }
        };
      }

      case "ping": {
        return { jsonrpc: "2.0", id, result: {} };
      }

      case "tools/list": {
        return {
          jsonrpc: "2.0",
          id,
          result: { tools: TOOLS }
        };
      }

      case "resources/list": {
        return {
          jsonrpc: "2.0",
          id,
          result: { resources: [] }
        };
      }

      case "prompts/list": {
        return {
          jsonrpc: "2.0",
          id,
          result: { prompts: [] }
        };
      }

      case "tools/call": {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};
        try {
          const data = await handleToolCall(toolName, toolArgs);
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
              isError: false
            }
          };
        } catch (toolError) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify({ ok: false, error: toolError?.message || "Tool execution failed." }, null, 2)
                }
              ],
              isError: true
            }
          };
        }
      }

      default:
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${method}` }
        };
    }
  } catch (error) {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: error?.message || "Internal server error." }
    };
  }
}

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method === "GET") {
    const accept = String(req.headers["accept"] || "").toLowerCase();
    if (accept.includes("text/event-stream")) {
      return res.status(405).json({ error: "SSE stream is not offered on GET; use POST for MCP JSON-RPC." });
    }
    return res.status(200).json({
      ok: true,
      server: SERVER_INFO,
      protocol: "mcp-streamable-http",
      authRequired: Boolean(process.env.MCP_API_KEY),
      tools: TOOLS.map((t) => t.name)
    });
  }

  if (req.method === "DELETE") {
    if (!isAuthorized(req)) {
      return res.status(401).json({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32001, message: "Unauthorized. Provide a valid Bearer token or X-API-Key header." }
      });
    }
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST for MCP JSON-RPC requests." });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32001, message: "Unauthorized. Provide a valid Bearer token or X-API-Key header." }
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: invalid JSON body." }
    });
  }

  if (!body) {
    return res.status(400).json({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32600, message: "Empty request body." }
    });
  }

  if (Array.isArray(body)) {
    const responses = (await Promise.all(body.map((msg) => processRpcMessage(msg)))).filter(Boolean);
    if (!responses.length) return res.status(202).end();
    return res.status(200).json(responses);
  }

  const response = await processRpcMessage(body);
  if (!response) return res.status(202).end();
  return res.status(200).json(response);
}
