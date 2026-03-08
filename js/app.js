const STORAGE_KEYS = {
  companies: "inventory_companies",
  products: "inventory_products",
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getTodayLocalDate() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split("T")[0];
}

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(value) {
  return Number(value || 0).toFixed(2);
}

function parseNumericId(id, prefix) {
  if (typeof id !== "string") return 0;
  const pattern = new RegExp("^" + prefix + "-(\\d+)$");
  const match = id.match(pattern);
  return match ? Number(match[1]) : 0;
}

function createId(prefix, collection) {
  const max = collection.reduce((acc, item) => Math.max(acc, parseNumericId(item.id, prefix)), 0);
  return `${prefix}-${String(max + 1).padStart(3, "0")}`;
}

function showMessage(elementId, text, type) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = text;
  el.className = `message ${type || ""}`.trim();
}

function getCompanies() {
  return readJSON(STORAGE_KEYS.companies, []);
}

function getProducts() {
  return readJSON(STORAGE_KEYS.products, []);
}

function findCompanyById(companyId) {
  return getCompanies().find((company) => company.id === companyId) || null;
}

function findCompanyByName(name) {
  const target = String(name || "").trim().toLowerCase();
  if (!target) return null;
  return getCompanies().find((company) => company.name.toLowerCase() === target) || null;
}

function populateCompanyDatalist(listId) {
  const list = document.getElementById(listId);
  if (!list) return;

  list.innerHTML = "";
  getCompanies().forEach((company) => {
    const option = document.createElement("option");
    option.value = company.name;
    list.appendChild(option);
  });
}

function populateCompanySelect(selectId) {
  const select = document.getElementById(selectId);
  if (!select) return;

  select.innerHTML = '<option value="">Select Company</option>';
  getCompanies().forEach((company) => {
    const option = document.createElement("option");
    option.value = company.id;
    option.textContent = company.name;
    select.appendChild(option);
  });
}

function bindCompanySearchInput(inputId, hiddenId) {
  const input = document.getElementById(inputId);
  const hidden = document.getElementById(hiddenId);
  if (!input || !hidden) return;

  const sync = () => {
    const found = findCompanyByName(input.value);
    hidden.value = found ? found.id : "";
  };

  input.addEventListener("input", sync);
  input.addEventListener("change", sync);
  sync();
}

function migrateDataIfNeeded() {
  const rawCompanies = readJSON(STORAGE_KEYS.companies, []);
  const rawProducts = readJSON(STORAGE_KEYS.products, []);

  const companies = [];
  const nameMap = new Map();

  rawCompanies.forEach((item) => {
    if (typeof item === "string") {
      const trimmedName = item.trim();
      if (!trimmedName) return;
      const company = {
        id: createId("CMP", companies),
        name: trimmedName,
        mobile: "",
        address: "",
        note: "",
      };
      companies.push(company);
      nameMap.set(trimmedName.toLowerCase(), company.id);
      return;
    }

    if (!item || typeof item !== "object") return;

    const name = String(item.name || "").trim();
    if (!name) return;

    const existingByName = nameMap.get(name.toLowerCase());
    if (existingByName) return;

    const company = {
      id: typeof item.id === "string" && item.id ? item.id : createId("CMP", companies),
      name,
      mobile: String(item.mobile || "").trim(),
      address: String(item.address || "").trim(),
      note: String(item.note || "").trim(),
    };

    companies.push(company);
    nameMap.set(name.toLowerCase(), company.id);
  });

  const products = [];

  rawProducts.forEach((item) => {
    if (!item || typeof item !== "object") return;

    let companyId = String(item.companyId || "").trim();
    const oldCompanyName = String(item.company || "").trim();

    if (!companyId && oldCompanyName) {
      const fromMap = nameMap.get(oldCompanyName.toLowerCase());
      if (fromMap) {
        companyId = fromMap;
      } else {
        const newCompany = {
          id: createId("CMP", companies),
          name: oldCompanyName,
          mobile: "",
          address: "",
          note: "",
        };
        companies.push(newCompany);
        nameMap.set(oldCompanyName.toLowerCase(), newCompany.id);
        companyId = newCompany.id;
      }
    }

    const createdDate = String(item.createdDate || item.date || getTodayLocalDate());
    const boxPrice = Number(item.boxPrice || 0);
    const pieces = Number(item.pieces || 0);
    const computedPiecePrice = pieces > 0 ? boxPrice / pieces : 0;

    const product = {
      id: typeof item.id === "string" && item.id ? item.id : createId("PRD", products),
      companyId,
      productName: String(item.productName || "").trim(),
      boxPrice,
      pieces,
      pricePerPiece: Number(item.pricePerPiece || computedPiecePrice || 0),
      createdDate,
      lastEditedDate: String(item.lastEditedDate || createdDate),
    };

    if (product.companyId && product.productName) {
      products.push(product);
    }
  });

  writeJSON(STORAGE_KEYS.companies, companies);
  writeJSON(STORAGE_KEYS.products, products);
}

function updateDashboardStats() {
  const totalCompaniesEl = document.getElementById("totalCompanies");
  const totalProductsEl = document.getElementById("totalProducts");
  const lastProductEl = document.getElementById("lastProductAdded");

  if (!totalCompaniesEl || !totalProductsEl || !lastProductEl) return;

  const companies = getCompanies();
  const products = getProducts();

  totalCompaniesEl.textContent = String(companies.length);
  totalProductsEl.textContent = String(products.length);

  if (!products.length) {
    lastProductEl.textContent = "N/A";
    return;
  }

  const last = products[products.length - 1];
  lastProductEl.textContent = `${last.productName} (${last.createdDate})`;
}

function initDashboardPage() {
  updateDashboardStats();

  const backupBtn = document.getElementById("backupBtn");
  const restoreBtn = document.getElementById("restoreBtn");
  const restoreInput = document.getElementById("restoreFile");

  if (backupBtn) {
    backupBtn.addEventListener("click", () => {
      const allStorageData = {};
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        allStorageData[key] = localStorage.getItem(key);
      }

      const payload = {
        exportedAt: new Date().toISOString(),
        localStorage: allStorageData,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `inventory-backup-${stamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      alert("Backup downloaded.");
      showMessage("dashboardMessage", "Backup downloaded successfully.", "success");
    });
  }

  if (restoreBtn && restoreInput) {
    restoreBtn.addEventListener("click", () => {
      const file = restoreInput.files && restoreInput.files[0];
      if (!file) {
        alert("Please choose a backup JSON file.");
        showMessage("dashboardMessage", "Please choose a backup JSON file.", "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);

          if (parsed && parsed.localStorage && typeof parsed.localStorage === "object") {
            localStorage.clear();
            Object.keys(parsed.localStorage).forEach((key) => {
              const rawValue = parsed.localStorage[key];
              localStorage.setItem(key, String(rawValue));
            });
          } else {
            // Keep compatibility for legacy backup format.
            const companies = Array.isArray(parsed.companies) ? parsed.companies : [];
            const products = Array.isArray(parsed.products) ? parsed.products : [];
            writeJSON(STORAGE_KEYS.companies, companies);
            writeJSON(STORAGE_KEYS.products, products);
          }

          migrateDataIfNeeded();
          updateDashboardStats();

          alert("Data restored successfully.");
          showMessage("dashboardMessage", "Data restored successfully.", "success");
          restoreInput.value = "";
        } catch (error) {
          alert("Invalid backup file.");
          showMessage("dashboardMessage", "Invalid backup file.", "error");
        }
      };

      reader.readAsText(file);
    });
  }
}

function renderCompanyRows() {
  const tbody = document.getElementById("companyTableBody");
  if (!tbody) return;

  const companies = getCompanies();
  const products = getProducts();

  tbody.innerHTML = "";

  if (!companies.length) {
    showMessage("companyListMessage", "No companies found.", "");
    return;
  }

  showMessage("companyListMessage", "", "");

  companies.forEach((company) => {
    const totalProducts = products.filter((p) => p.companyId === company.id).length;
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(company.id)}</td>
      <td>${escapeHtml(company.name)}</td>
      <td>${escapeHtml(company.mobile || "-")}</td>
      <td>${escapeHtml(company.address || "-")}</td>
      <td>${escapeHtml(company.note || "-")}</td>
      <td>${totalProducts}</td>
      <td class="action-cell">
        <button class="btn btn-small" type="button" data-company-edit="${escapeHtml(company.id)}">Edit</button>
        <button class="btn btn-danger btn-small" type="button" data-company-delete="${escapeHtml(company.id)}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function resetCompanyForm() {
  const form = document.getElementById("companyForm");
  const idInput = document.getElementById("companyId");
  const submitBtn = document.getElementById("companySubmitBtn");
  if (!form || !idInput || !submitBtn) return;

  form.reset();
  idInput.value = "";
  submitBtn.textContent = "Save Company";
}

function initAddCompanyPage() {
  const form = document.getElementById("companyForm");
  const companyIdInput = document.getElementById("companyId");
  const companyNameInput = document.getElementById("companyName");
  const companyMobileInput = document.getElementById("companyMobile");
  const companyAddressInput = document.getElementById("companyAddress");
  const companyNoteInput = document.getElementById("companyNote");
  const cancelBtn = document.getElementById("companyCancelEdit");
  const tableBody = document.getElementById("companyTableBody");
  const submitBtn = document.getElementById("companySubmitBtn");

  if (!form || !companyIdInput || !companyNameInput || !companyMobileInput || !cancelBtn || !tableBody || !submitBtn) return;

  cancelBtn.classList.add("hidden");
  renderCompanyRows();

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const companyId = companyIdInput.value.trim();
    const name = companyNameInput.value.trim();
    const mobile = companyMobileInput.value.trim();
    const address = companyAddressInput ? companyAddressInput.value.trim() : "";
    const note = companyNoteInput ? companyNoteInput.value.trim() : "";

    if (!name || !mobile) {
      alert("Company name and mobile number are required.");
      showMessage("companyMessage", "Company name and mobile number are required.", "error");
      return;
    }

    const companies = getCompanies();

    const duplicate = companies.find((company) => company.name.toLowerCase() === name.toLowerCase() && company.id !== companyId);
    if (duplicate) {
      alert("A company with the same name already exists.");
      showMessage("companyMessage", "A company with the same name already exists.", "error");
      return;
    }

    if (companyId) {
      const target = companies.find((company) => company.id === companyId);
      if (!target) return;

      target.name = name;
      target.mobile = mobile;
      target.address = address;
      target.note = note;

      writeJSON(STORAGE_KEYS.companies, companies);
      alert("Company updated successfully.");
      showMessage("companyMessage", "Company updated successfully.", "success");
      cancelBtn.classList.add("hidden");
      submitBtn.textContent = "Save Company";
    } else {
      companies.push({
        id: createId("CMP", companies),
        name,
        mobile,
        address,
        note,
      });

      writeJSON(STORAGE_KEYS.companies, companies);
      alert("Company saved successfully.");
      showMessage("companyMessage", "Company saved successfully.", "success");
    }

    resetCompanyForm();
    renderCompanyRows();
  });

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      resetCompanyForm();
      cancelBtn.classList.add("hidden");
      showMessage("companyMessage", "Edit canceled.", "");
    });
  }

  tableBody.addEventListener("click", (event) => {
    const editId = event.target.getAttribute("data-company-edit");
    const deleteId = event.target.getAttribute("data-company-delete");

    if (editId) {
      const company = getCompanies().find((item) => item.id === editId);
      if (!company) return;

      companyIdInput.value = company.id;
      companyNameInput.value = company.name;
      companyMobileInput.value = company.mobile;
      if (companyAddressInput) companyAddressInput.value = company.address || "";
      if (companyNoteInput) companyNoteInput.value = company.note || "";

      submitBtn.textContent = "Update Company";
      cancelBtn.classList.remove("hidden");
      showMessage("companyMessage", `Editing ${company.name}`, "");
      return;
    }

    if (deleteId) {
      const company = getCompanies().find((item) => item.id === deleteId);
      if (!company) return;

      const confirmDelete = confirm(`Delete company \"${company.name}\"? Related products will also be deleted.`);
      if (!confirmDelete) return;

      const companies = getCompanies().filter((item) => item.id !== deleteId);
      const products = getProducts().filter((product) => product.companyId !== deleteId);

      writeJSON(STORAGE_KEYS.companies, companies);
      writeJSON(STORAGE_KEYS.products, products);

      resetCompanyForm();
      cancelBtn.classList.add("hidden");
      renderCompanyRows();
      alert("Company deleted successfully.");
      showMessage("companyMessage", "Company and related products deleted successfully.", "success");
    }
  });
}

function calculatePiecePrice(boxPriceInputId, piecesInputId, resultInputId) {
  const boxPriceInput = document.getElementById(boxPriceInputId);
  const piecesInput = document.getElementById(piecesInputId);
  const resultInput = document.getElementById(resultInputId);
  if (!boxPriceInput || !piecesInput || !resultInput) return;

  const boxPrice = Number(boxPriceInput.value);
  const pieces = Number(piecesInput.value);

  if (boxPrice > 0 && pieces > 0) {
    resultInput.value = (boxPrice / pieces).toFixed(4);
  } else {
    resultInput.value = "";
  }
}

function attachPiecePriceHandlers(boxPriceInputId, piecesInputId, resultInputId) {
  const boxPriceInput = document.getElementById(boxPriceInputId);
  const piecesInput = document.getElementById(piecesInputId);
  if (!boxPriceInput || !piecesInput) return;

  const calculate = () => calculatePiecePrice(boxPriceInputId, piecesInputId, resultInputId);
  boxPriceInput.addEventListener("input", calculate);
  piecesInput.addEventListener("input", calculate);
}

function initAddProductPage() {
  const form = document.getElementById("productForm");
  const createdDateInput = document.getElementById("createdDate");
  const companySearchInput = document.getElementById("productCompanySearch");
  const companyIdInput = document.getElementById("productCompanyId");
  const nameInput = document.getElementById("productName");
  const boxPriceInput = document.getElementById("boxPrice");
  const piecesInput = document.getElementById("piecesPerBox");
  const piecePriceInput = document.getElementById("piecePrice");

  if (!form || !createdDateInput || !companySearchInput || !companyIdInput || !nameInput || !boxPriceInput || !piecesInput || !piecePriceInput) {
    return;
  }

  createdDateInput.value = getTodayLocalDate();
  populateCompanyDatalist("productCompanyList");
  bindCompanySearchInput("productCompanySearch", "productCompanyId");
  attachPiecePriceHandlers("boxPrice", "piecesPerBox", "piecePrice");

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const createdDate = createdDateInput.value;
    const companyId = companyIdInput.value || (findCompanyByName(companySearchInput.value) || {}).id || "";
    const productName = nameInput.value.trim();
    const boxPrice = Number(boxPriceInput.value);
    const pieces = Number(piecesInput.value);
    const pricePerPiece = Number(piecePriceInput.value);

    if (!createdDate || !companyId || !productName || boxPrice <= 0 || pieces <= 0) {
      alert("Please fill all required fields with valid values.");
      showMessage("productMessage", "Please fill all required fields with valid values.", "error");
      return;
    }

    const products = getProducts();
    products.push({
      id: createId("PRD", products),
      companyId,
      productName,
      boxPrice,
      pieces,
      pricePerPiece,
      createdDate,
      lastEditedDate: createdDate,
    });

    writeJSON(STORAGE_KEYS.products, products);
    form.reset();
    createdDateInput.value = getTodayLocalDate();
    companyIdInput.value = "";

    alert("Product saved successfully.");
    showMessage("productMessage", "Product saved successfully.", "success");
  });
}

function productMatchesSearch(product, query, companiesMap) {
  if (!query) return true;
  const companyName = (companiesMap.get(product.companyId) || "").toLowerCase();
  const productName = String(product.productName || "").toLowerCase();
  return companyName.includes(query) || productName.includes(query);
}

function renderProductsTable(searchValue) {
  const tbody = document.getElementById("productsTableBody");
  if (!tbody) return;

  const products = getProducts();
  const companies = getCompanies();
  const companiesMap = new Map(companies.map((company) => [company.id, company.name]));
  const normalizedQuery = String(searchValue || "").trim().toLowerCase();

  const visibleProducts = products.filter((product) => productMatchesSearch(product, normalizedQuery, companiesMap));

  tbody.innerHTML = "";

  if (!visibleProducts.length) {
    showMessage("productsMessage", "No products found.", "");
    return;
  }

  showMessage("productsMessage", "", "");

  visibleProducts.forEach((product) => {
    const companyName = companiesMap.get(product.companyId) || "Unknown Company";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(product.id)}</td>
      <td>${escapeHtml(product.createdDate)}</td>
      <td>${escapeHtml(product.lastEditedDate)}</td>
      <td>${escapeHtml(companyName)}</td>
      <td>${escapeHtml(product.productName)}</td>
      <td>${formatMoney(product.boxPrice)}</td>
      <td>${escapeHtml(product.pieces)}</td>
      <td>${Number(product.pricePerPiece || 0).toFixed(4)}</td>
      <td class="action-cell">
        <button class="btn btn-small" type="button" data-product-edit="${escapeHtml(product.id)}">Edit</button>
        <button class="btn btn-danger btn-small" type="button" data-product-delete="${escapeHtml(product.id)}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function hideProductEditCard() {
  const card = document.getElementById("editProductCard");
  const form = document.getElementById("editProductForm");
  if (!card || !form) return;
  card.classList.add("hidden");
  form.reset();
  const editCompanyId = document.getElementById("editProductCompanyId");
  if (editCompanyId) editCompanyId.value = "";
  showMessage("editProductMessage", "", "");
}

function loadEditProduct(productId) {
  const product = getProducts().find((item) => item.id === productId);
  if (!product) return;

  const card = document.getElementById("editProductCard");
  const editProductId = document.getElementById("editProductId");
  const editCompanySearch = document.getElementById("editProductCompanySearch");
  const editCompanyId = document.getElementById("editProductCompanyId");
  const editProductName = document.getElementById("editProductName");
  const editBoxPrice = document.getElementById("editBoxPrice");
  const editPieces = document.getElementById("editPiecesPerBox");
  const editPiecePrice = document.getElementById("editPiecePrice");

  if (!card || !editProductId || !editCompanySearch || !editCompanyId || !editProductName || !editBoxPrice || !editPieces || !editPiecePrice) {
    return;
  }

  const company = findCompanyById(product.companyId);

  editProductId.value = product.id;
  editCompanySearch.value = company ? company.name : "";
  editCompanyId.value = product.companyId;
  editProductName.value = product.productName;
  editBoxPrice.value = product.boxPrice;
  editPieces.value = product.pieces;
  editPiecePrice.value = Number(product.pricePerPiece || 0).toFixed(4);

  card.classList.remove("hidden");
}

function initProductsPage() {
  const searchInput = document.getElementById("globalSearch");
  const tableBody = document.getElementById("productsTableBody");
  const editForm = document.getElementById("editProductForm");
  const cancelEditBtn = document.getElementById("cancelProductEdit");
  const editCompanySearch = document.getElementById("editProductCompanySearch");
  const editCompanyId = document.getElementById("editProductCompanyId");

  if (!searchInput || !tableBody || !editForm || !cancelEditBtn || !editCompanySearch || !editCompanyId) return;

  populateCompanyDatalist("editProductCompanyList");
  bindCompanySearchInput("editProductCompanySearch", "editProductCompanyId");
  attachPiecePriceHandlers("editBoxPrice", "editPiecesPerBox", "editPiecePrice");
  hideProductEditCard();
  renderProductsTable("");

  searchInput.addEventListener("input", () => {
    renderProductsTable(searchInput.value);
  });

  tableBody.addEventListener("click", (event) => {
    const editId = event.target.getAttribute("data-product-edit");
    const deleteId = event.target.getAttribute("data-product-delete");

    if (editId) {
      loadEditProduct(editId);
      return;
    }

    if (deleteId) {
      const products = getProducts();
      const target = products.find((item) => item.id === deleteId);
      if (!target) return;

      const confirmDelete = confirm(`Delete product \"${target.productName}\"?`);
      if (!confirmDelete) return;

      const remaining = products.filter((item) => item.id !== deleteId);
      writeJSON(STORAGE_KEYS.products, remaining);
      renderProductsTable(searchInput.value);
      hideProductEditCard();
      alert("Product deleted successfully.");
      showMessage("productsMessage", "Product deleted successfully.", "success");
    }
  });

  cancelEditBtn.addEventListener("click", () => {
    hideProductEditCard();
  });

  editForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const productId = (document.getElementById("editProductId") || {}).value || "";
    const companyId = editCompanyId.value || (findCompanyByName(editCompanySearch.value) || {}).id || "";
    const productName = ((document.getElementById("editProductName") || {}).value || "").trim();
    const boxPrice = Number((document.getElementById("editBoxPrice") || {}).value || 0);
    const pieces = Number((document.getElementById("editPiecesPerBox") || {}).value || 0);
    const pricePerPiece = Number((document.getElementById("editPiecePrice") || {}).value || 0);

    if (!productId || !companyId || !productName || boxPrice <= 0 || pieces <= 0) {
      alert("Please fill all required fields with valid values.");
      showMessage("editProductMessage", "Please fill all required fields with valid values.", "error");
      return;
    }

    const products = getProducts();
    const target = products.find((item) => item.id === productId);
    if (!target) return;

    target.companyId = companyId;
    target.productName = productName;
    target.boxPrice = boxPrice;
    target.pieces = pieces;
    target.pricePerPiece = pricePerPiece;
    target.lastEditedDate = getTodayLocalDate();

    writeJSON(STORAGE_KEYS.products, products);
    renderProductsTable(searchInput.value);
    loadEditProduct(productId);
    alert("Product updated successfully.");
    showMessage("editProductMessage", "Product updated successfully.", "success");
  });
}

function resetCompanyProfileInfo() {
  const profileName = document.getElementById("profileName");
  const profileMobile = document.getElementById("profileMobile");
  const profileAddress = document.getElementById("profileAddress");
  const profileNote = document.getElementById("profileNote");
  const profileTotal = document.getElementById("profileTotalProducts");

  if (profileName) profileName.textContent = "N/A";
  if (profileMobile) profileMobile.textContent = "N/A";
  if (profileAddress) profileAddress.textContent = "N/A";
  if (profileNote) profileNote.textContent = "N/A";
  if (profileTotal) profileTotal.textContent = "0";
}

function renderCompanyProfileProducts(companyId) {
  const tbody = document.getElementById("companyProductsBody");
  if (!tbody) return;

  const products = getProducts().filter((product) => product.companyId === companyId);
  tbody.innerHTML = "";

  if (!products.length) {
    showMessage("companyProfileMessage", "No products found for this company.", "");
    return;
  }

  showMessage("companyProfileMessage", "", "");

  products.forEach((product) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(product.id)}</td>
      <td>${escapeHtml(product.createdDate)}</td>
      <td>${escapeHtml(product.lastEditedDate)}</td>
      <td>${escapeHtml(product.productName)}</td>
      <td>${formatMoney(product.boxPrice)}</td>
      <td>${escapeHtml(product.pieces)}</td>
      <td>${Number(product.pricePerPiece || 0).toFixed(4)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function initCompanyProfilePage() {
  const filter = document.getElementById("companyFilter");
  if (!filter) return;

  populateCompanySelect("companyFilter");
  resetCompanyProfileInfo();
  showMessage("companyProfileMessage", "Select a company to view profile.", "");

  filter.addEventListener("change", () => {
    const companyId = filter.value;
    const company = findCompanyById(companyId);

    if (!company) {
      resetCompanyProfileInfo();
      const tbody = document.getElementById("companyProductsBody");
      if (tbody) tbody.innerHTML = "";
      showMessage("companyProfileMessage", "Select a company to view profile.", "");
      return;
    }

    const totalProducts = getProducts().filter((product) => product.companyId === company.id).length;

    document.getElementById("profileName").textContent = company.name;
    document.getElementById("profileMobile").textContent = company.mobile || "N/A";
    document.getElementById("profileAddress").textContent = company.address || "N/A";
    document.getElementById("profileNote").textContent = company.note || "N/A";
    document.getElementById("profileTotalProducts").textContent = String(totalProducts);

    renderCompanyProfileProducts(company.id);
  });
}

function initApp() {
  migrateDataIfNeeded();

  const page = document.body.dataset.page;
  if (page === "dashboard") initDashboardPage();
  if (page === "add-company") initAddCompanyPage();
  if (page === "add-product") initAddProductPage();
  if (page === "products") initProductsPage();
  if (page === "company-profile") initCompanyProfilePage();
}

document.addEventListener("DOMContentLoaded", initApp);
