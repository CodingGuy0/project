import { Book, Magazine, User } from "./models.js";
export class UIController {
    library;
    searchQuery = "";
    statusFilter = "all";
    statTotalEl;
    statAvailableEl;
    statBorrowedEl;
    statUsersEl;
    catalogGrid;
    emptyStateEl;
    activeLoansList;
    activeLoansBadge;
    usersListEl;
    toastContainer;
    addItemForm;
    itemTypeSelect;
    bookFields;
    magazineFields;
    registerUserForm;
    borrowForm;
    borrowItemSelect;
    borrowUserSelect;
    searchInput;
    filterButtons;
    tabButtons;
    typeFilter;
    loansTableBody;
    usersBadgeCount;
    constructor(library) {
        this.library = library;
        this.statTotalEl = this.getElement("stat-total");
        this.statAvailableEl = this.getElement("stat-available");
        this.statBorrowedEl = this.getElement("stat-borrowed");
        this.statUsersEl = this.getElement("stat-users");
        this.catalogGrid = this.getElement("catalog-grid");
        this.emptyStateEl = this.getElement("empty-state");
        this.activeLoansList = this.getElement("active-loans-list");
        this.activeLoansBadge = this.getElement("active-loans-badge");
        this.usersListEl = this.getElement("users-list");
        this.toastContainer = this.getElement("toast-container");
        this.addItemForm = this.getElement("add-item-form");
        this.itemTypeSelect = this.getElement("item-type");
        this.bookFields = this.getElement("book-fields");
        this.magazineFields = this.getElement("magazine-fields");
        this.registerUserForm = this.getElement("register-user-form");
        this.borrowForm = this.getElement("borrow-form");
        this.borrowItemSelect = this.getElement("borrow-item-select");
        this.borrowUserSelect = this.getElement("borrow-user-select");
        this.searchInput = this.getElement("search-input");
        this.filterButtons = document.querySelectorAll(".status-filter-btn");
        this.tabButtons = document.querySelectorAll(".tab-btn");
        this.typeFilter = this.getElement("type-filter");
        this.loansTableBody = this.getElement("loans-table-body");
        this.usersBadgeCount = this.getElement("users-badge-count");
        this.bindEvents();
        this.renderAll();
    }
    getElement(id) {
        const el = document.getElementById(id);
        if (!el)
            throw new Error(`DOM ელემენტი ID-ით "${id}" ვერ მოიძებნა.`);
        return el;
    }
    bindEvents() {
        document.getElementById("btn-open-add-item")?.addEventListener("click", () => {
            this.openModal("modal-add-item");
        });
        document.getElementById("btn-open-add-user")?.addEventListener("click", () => {
            this.openModal("modal-add-user");
        });
        document.getElementById("btn-reset-demo")?.addEventListener("click", () => {
            if (confirm("საწყისი მონაცემების აღდგენა გადავწეროს მიმდინარე მონაცემებს?")) {
                void this.handleResetDemo();
            }
        });
        document.querySelectorAll(".close-modal").forEach((button) => {
            button.addEventListener("click", () => {
                const modal = button.closest(".fixed");
                if (modal)
                    this.closeModal(modal.id);
            });
        });
        document.querySelectorAll(".fixed[id^='modal-']").forEach((modal) => {
            modal.addEventListener("click", (event) => {
                if (event.target === modal)
                    this.closeModal(modal.id);
            });
        });
        this.tabButtons.forEach((button) => {
            button.addEventListener("click", () => {
                this.tabButtons.forEach((tab) => {
                    tab.classList.remove("active", "bg-white", "text-indigo-600", "shadow-sm");
                    tab.classList.add("text-slate-600");
                });
                button.classList.add("active", "bg-white", "text-indigo-600", "shadow-sm");
                button.classList.remove("text-slate-600");
                this.switchTab(button.dataset.tab || "catalog");
            });
        });
        this.itemTypeSelect.addEventListener("change", () => {
            const isBook = this.itemTypeSelect.value === "book";
            this.bookFields.classList.toggle("hidden", !isBook);
            this.magazineFields.classList.toggle("hidden", isBook);
        });
        this.addItemForm.addEventListener("submit", (e) => {
            e.preventDefault();
            void this.handleAddItem();
        });
        this.registerUserForm.addEventListener("submit", (e) => {
            e.preventDefault();
            void this.handleRegisterUser();
        });
        this.borrowForm.addEventListener("submit", (e) => {
            e.preventDefault();
            void this.handleBorrowItem();
        });
        this.searchInput.addEventListener("input", (e) => {
            const target = e.target;
            this.searchQuery = target.value;
            this.renderCatalog();
        });
        this.typeFilter.addEventListener("change", () => this.renderCatalog());
        this.filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                this.filterButtons.forEach((b) => {
                    b.classList.remove("active", "bg-indigo-600", "text-white");
                    b.classList.add("text-slate-600", "hover:bg-slate-200/70");
                    b.setAttribute("aria-pressed", "false");
                });
                btn.classList.add("active", "bg-indigo-600", "text-white");
                btn.classList.remove("text-slate-600", "hover:bg-slate-200/70");
                btn.setAttribute("aria-pressed", "true");
                this.statusFilter = btn.dataset.statusFilter || "all";
                this.renderCatalog();
            });
        });
        this.catalogGrid.addEventListener("click", (e) => {
            const target = e.target;
            const deleteBtn = target.closest("[data-delete-id]");
            const returnBtn = target.closest("[data-return-id]");
            const quickBorrowBtn = target.closest("[data-quick-borrow-id]");
            if (deleteBtn && deleteBtn.dataset.deleteId) {
                void this.handleDeleteItem(deleteBtn.dataset.deleteId);
            }
            else if (returnBtn && returnBtn.dataset.returnId) {
                void this.handleReturnItem(returnBtn.dataset.returnId);
            }
            else if (quickBorrowBtn && quickBorrowBtn.dataset.quickBorrowId) {
                this.borrowItemSelect.value = quickBorrowBtn.dataset.quickBorrowId;
                this.openModal("modal-borrow");
                this.borrowUserSelect.focus();
            }
        });
        this.activeLoansList.addEventListener("click", (e) => {
            const target = e.target;
            const returnBtn = target.closest("[data-return-id]");
            if (returnBtn && returnBtn.dataset.returnId) {
                void this.handleReturnItem(returnBtn.dataset.returnId);
            }
        });
        this.usersListEl.addEventListener("click", (e) => {
            const target = e.target;
            const profileBtn = target.closest("[data-profile-user-id]");
            if (profileBtn?.dataset.profileUserId) {
                this.openMemberProfile(profileBtn.dataset.profileUserId);
            }
        });
    }
    async handleAddItem() {
        try {
            const type = this.itemTypeSelect.value;
            const id = this.generateItemId(type);
            const title = this.getElement("item-title").value.trim();
            const author = this.getElement("item-author").value.trim();
            const year = parseInt(this.getElement("item-year").value, 10);
            if (!title || !author || isNaN(year)) {
                throw new Error("გთხოვთ შეავსოთ ყველა სავალდებულო ველი.");
            }
            let newItem;
            if (type === "book") {
                const pages = parseInt(this.getElement("book-pages").value, 10);
                if (isNaN(pages) || pages <= 0) {
                    throw new Error("წიგნისთვის მიუთითეთ ვალიდური გვერდების რაოდენობა.");
                }
                newItem = new Book(id, title, author, year, "", pages);
            }
            else {
                const issue = parseInt(this.getElement("mag-issue").value, 10);
                const month = this.getElement("mag-month").value.trim();
                if (isNaN(issue) || issue <= 0 || !month) {
                    throw new Error("ჟურნალისთვის მიუთითეთ ნომერი და გამოცემის თვე.");
                }
                newItem = new Magazine(id, title, author, year, issue, month);
            }
            await this.library.addItem(newItem);
            this.addItemForm.reset();
            this.bookFields.classList.remove("hidden");
            this.magazineFields.classList.add("hidden");
            this.renderAll();
            this.closeModal("modal-add-item");
            this.showToast(`"${title}" წარმატებით დაემატა კატალოგში!`, "success");
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "უცნობი შეცდომა.";
            this.showToast(message, "error");
        }
    }
    async handleDeleteItem(itemId) {
        try {
            await this.library.deleteItem(itemId);
            this.renderAll();
            this.showToast(`ერთეული (${itemId}) წაიშალა კატალოგიდან.`, "info");
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "წაშლა ვერ მოხერხდა.";
            this.showToast(message, "error");
        }
    }
    async handleResetDemo() {
        try {
            await this.library.reset();
            this.renderAll();
            this.showToast("საწყისი მონაცემები აღდგა.", "success");
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "მონაცემების აღდგენა ვერ მოხერხდა.";
            this.showToast(message, "error");
        }
    }
    generateItemId(type) {
        const prefix = type === "book" ? "BK" : "MG";
        let id = "";
        do {
            id = `${prefix}-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        } while (this.library.getAllItems().some((item) => item.id === id));
        return id;
    }
    generateUserId() {
        let id = "";
        do {
            id = `USR-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        } while (this.library.getAllUsers().some((user) => user.id === id));
        return id;
    }
    async handleRegisterUser() {
        try {
            const name = this.getElement("user-name").value.trim();
            const lastname = this.getElement("user-lastname").value.trim();
            const email = this.getElement("user-email").value.trim();
            const role = this.getElement("user-role").value;
            if (!name || !lastname || !email) {
                throw new Error("შეავსეთ მომხმარებლის ყველა ველი.");
            }
            const id = this.generateUserId();
            const newUser = new User(id, `${name} ${lastname}`, email, role);
            await this.library.registerUser(newUser);
            this.registerUserForm.reset();
            this.renderAll();
            this.closeModal("modal-add-user");
            this.showToast(`მომხმარებელი "${name}" დარეგისტრირდა!`, "success");
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "რეგისტრაციის შეცდომა.";
            this.showToast(message, "error");
        }
    }
    async handleBorrowItem() {
        try {
            const itemId = this.borrowItemSelect.value;
            const userId = this.borrowUserSelect.value;
            if (!itemId || !userId) {
                throw new Error("აირჩიეთ როგორც ერთეული, ისე მომხმარებელი.");
            }
            const loanDays = parseInt(this.getElement("borrow-days").value, 10);
            await this.library.borrowItem(itemId, userId, loanDays);
            this.renderAll();
            this.closeModal("modal-borrow");
            this.showToast(`ერთეული წარმატებით გაიცა მომხმარებელზე!`, "success");
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "გატანის შეცდომა.";
            this.showToast(message, "error");
        }
    }
    async handleReturnItem(itemId) {
        try {
            const result = await this.library.returnItem(itemId);
            this.renderAll();
            if (result.lateFee > 0) {
                this.showToast(`"${result.item.title}" დაბრუნდა. დაგვიანება: ${result.overdueDays} დღე • ჯარიმა: ${result.lateFee} ₾`, "info");
            }
            else {
                this.showToast(`"${result.item.title}" დაბრუნდა ბიბლიოთეკაში!`, "success");
            }
        }
        catch (err) {
            const message = err instanceof Error ? err.message : "დაბრუნების შეცდომა.";
            this.showToast(message, "error");
        }
    }
    renderAll() {
        this.renderStats();
        this.renderCatalog();
        this.renderSelectOptions();
        this.renderActiveLoans();
        this.renderUsers();
        this.renderLoansTable();
    }
    renderStats() {
        const stats = this.library.getStats();
        this.statTotalEl.textContent = stats.total.toString();
        this.statAvailableEl.textContent = stats.available.toString();
        this.statBorrowedEl.textContent = stats.borrowed.toString();
        this.statUsersEl.textContent = this.library.getAllUsers().length.toString();
    }
    renderCatalog() {
        const filteredItems = this.library.searchAndFilter(this.searchQuery, this.statusFilter, this.typeFilter.value);
        if (filteredItems.length === 0) {
            this.catalogGrid.innerHTML = "";
            this.emptyStateEl.classList.remove("hidden");
            return;
        }
        this.emptyStateEl.classList.add("hidden");
        const activeLoans = this.library.getActiveLoans();
        const users = this.library.getAllUsers();
        this.catalogGrid.innerHTML = filteredItems.map((item) => {
            const isBook = item.getType() === "book";
            const isAvailable = item.isAvailable();
            let borrowerBadge = "";
            if (!isAvailable) {
                const loan = activeLoans.find((l) => l.itemId === item.id);
                const borrower = loan ? users.find((u) => u.id === loan.userId) : null;
                if (borrower && loan) {
                    const overdue = loan.getOverdueDays();
                    const fee = item.calculateFee(overdue);
                    borrowerBadge = `
            <div class="mt-3 p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 space-y-1">
              <div class="flex items-center justify-between">
                <span class="font-medium">გამტანი: <strong>${this.escapeHtml(borrower.name)}</strong></span>
                <span class="text-amber-700">ვადა: ${loan.dueDate.toLocaleDateString("ka-GE")}</span>
              </div>
              ${overdue > 0 ? `<div class="text-rose-600 font-semibold">დაგვიანება: ${overdue} დღე (ჯარიმა: ${fee} ₾)</div>` : ""}
            </div>
          `;
                }
            }
            return `
        <article class="bg-white rounded-2xl border ${isAvailable ? "border-slate-200" : "border-amber-200"} p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 mb-3">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${isBook ? "bg-indigo-50 text-indigo-700" : "bg-purple-50 text-purple-700"}">
                  ${isBook ? "წიგნი" : "ჟურნალი"}
                </span>
              </div>
              <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${isAvailable ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"}">
                <span class="w-1.5 h-1.5 rounded-full ${isAvailable ? "bg-emerald-500" : "bg-amber-500"}"></span>
                ${isAvailable ? "ხელმისაწვდომი" : "გატანილი"}
              </span>
            </div>

            <h2 class="text-base font-bold text-slate-900 leading-snug mb-1">${this.escapeHtml(item.title)}</h2>
            <p class="text-sm text-slate-600 mb-3">${this.escapeHtml(item.author)}</p>

            <div class="text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
              ${this.escapeHtml(item.getDetails())}
            </div>

            ${borrowerBadge}
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            ${isAvailable ? `
              <button data-quick-borrow-id="${this.escapeHtml(item.id)}" class="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs py-2 px-3 rounded-lg transition-colors">
                გატანა
              </button>
              <button data-delete-id="${this.escapeHtml(item.id)}" class="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="წაშლა">
                წაშლა
              </button>
            ` : `
              <button data-return-id="${this.escapeHtml(item.id)}" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2 px-3 rounded-lg transition-colors">
                უკან დაბრუნება
              </button>
            `}
          </div>
        </article>
      `;
        }).join("");
    }
    renderSelectOptions() {
        const availableItems = this.library.getAllItems().filter((i) => i.isAvailable());
        const users = this.library.getAllUsers();
        this.borrowItemSelect.innerHTML = availableItems.length
            ? availableItems.map((i) => `<option value="${this.escapeHtml(i.id)}">${this.escapeHtml(i.title)} — ${this.escapeHtml(i.author)}</option>`).join("")
            : '<option value="">ხელმისაწვდომი ერთეული არ არის</option>';
        this.borrowUserSelect.innerHTML = users.length
            ? users.map((u) => `<option value="${this.escapeHtml(u.id)}">${this.escapeHtml(u.name)} (${u.role === "librarian" ? "ბიბლიოთეკარი" : "წევრი"})</option>`).join("")
            : '<option value="">მომხმარებელი არ არის</option>';
    }
    renderActiveLoans() {
        const loans = this.library.getActiveLoans();
        const items = this.library.getAllItems();
        const users = this.library.getAllUsers();
        this.activeLoansBadge.textContent = loans.length.toString();
        if (loans.length === 0) {
            this.activeLoansList.innerHTML = `<p class="text-sm text-slate-400 text-center py-4">ამჟამად გატანილი ერთეულები არ არის.</p>`;
            return;
        }
        this.activeLoansList.innerHTML = loans.map((loan) => {
            const item = items.find((i) => i.id === loan.itemId);
            const user = users.find((u) => u.id === loan.userId);
            if (!item || !user)
                return "";
            const overdue = loan.getOverdueDays();
            const fee = item.calculateFee(overdue);
            return `
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-semibold text-slate-800 truncate">${this.escapeHtml(item.title)}</p>
            <p class="text-xs text-slate-500 mt-0.5">${this.escapeHtml(user.name)} • ვადა: ${loan.dueDate.toLocaleDateString("ka-GE")}</p>
            ${overdue > 0 ? `<p class="text-xs font-semibold text-rose-600 mt-0.5">ჯარიმა: ${fee} ₾ (${overdue} დღე)</p>` : ""}
          </div>
          <button data-return-id="${this.escapeHtml(item.id)}" class="shrink-0 text-xs font-semibold bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors">
            დაბრუნება
          </button>
        </div>
      `;
        }).join("");
    }
    renderUsers() {
        const users = this.library.getAllUsers();
        this.usersBadgeCount.textContent = users.length.toString();
        this.usersListEl.innerHTML = users.map((user) => `
      <button data-profile-user-id="${this.escapeHtml(user.id)}" class="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/40 text-left transition">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-slate-800 truncate">${this.escapeHtml(user.name)}</p>
          <p class="text-xs text-slate-500 truncate">${this.escapeHtml(user.email)}</p>
        </div>
        <span class="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md ${user.role === "librarian" ? "bg-purple-100 text-purple-700" : "bg-slate-200 text-slate-700"}">
          ${user.role === "librarian" ? "ბიბლიოთეკარი" : "წევრი"}
        </span>
      </button>
    `).join("");
    }
    renderLoansTable() {
        const loans = this.library.getAllLoans();
        const items = this.library.getAllItems();
        const users = this.library.getAllUsers();
        if (loans.length === 0) {
            this.loansTableBody.innerHTML = `
        <tr><td colspan="5" class="py-8 px-4 text-center text-slate-400">გატანა-დაბრუნების ისტორია ჯერ ცარიელია.</td></tr>
      `;
            return;
        }
        this.loansTableBody.innerHTML = loans.map((loan) => {
            const item = items.find((entry) => entry.id === loan.itemId);
            const user = users.find((entry) => entry.id === loan.userId);
            if (!item || !user)
                return "";
            const overdue = loan.isActive ? loan.getOverdueDays() : 0;
            return `
        <tr>
          <td class="py-3 px-4 font-medium text-slate-800">${this.escapeHtml(item.title)}</td>
          <td class="py-3 px-4 text-slate-600">${this.escapeHtml(user.name)}</td>
          <td class="py-3 px-4 text-slate-600">${loan.borrowDate.toLocaleDateString("ka-GE")}</td>
          <td class="py-3 px-4">
            ${loan.isActive
                ? `<span class="text-xs font-semibold px-2 py-1 rounded-md ${overdue > 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}">${overdue > 0 ? "ვადაგადაცილებული" : "გატანილი"}</span>`
                : '<span class="text-xs font-semibold px-2 py-1 rounded-md bg-emerald-100 text-emerald-700">დაბრუნებული</span>'}
          </td>
          <td class="py-3 px-4 text-right">
            ${loan.isActive
                ? `<button data-return-id="${this.escapeHtml(item.id)}" class="text-xs font-semibold px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50">დაბრუნება</button>`
                : '<span class="text-xs text-slate-400">—</span>'}
          </td>
        </tr>
      `;
        }).join("");
        this.loansTableBody.querySelectorAll("[data-return-id]").forEach((button) => {
            button.addEventListener("click", () => {
                if (button.dataset.returnId)
                    void this.handleReturnItem(button.dataset.returnId);
            });
        });
    }
    openMemberProfile(userId) {
        const user = this.library.getAllUsers().find((entry) => entry.id === userId);
        if (!user)
            return;
        const activeLoans = this.library.getAllLoans().filter((loan) => loan.userId === userId && loan.isActive);
        const items = this.library.getAllItems();
        let totalFee = 0;
        this.getElement("profile-name").textContent = user.name;
        this.getElement("profile-email").textContent = user.email;
        this.getElement("profile-role").textContent =
            user.role === "librarian" ? "ბიბლიოთეკარი" : "წევრი";
        this.getElement("profile-active-count").textContent =
            activeLoans.length.toString();
        if (activeLoans.length === 0) {
            this.getElement("profile-loans").innerHTML =
                '<p class="text-sm text-slate-400 text-center py-6 rounded-xl bg-slate-50">მიმდინარე გატანილი ერთეული არ არის.</p>';
        }
        else {
            this.getElement("profile-loans").innerHTML = activeLoans.map((loan) => {
                const item = items.find((entry) => entry.id === loan.itemId);
                if (!item)
                    return "";
                const now = new Date();
                const overdueDays = loan.getOverdueDays(now);
                const fee = item.calculateFee(overdueDays);
                totalFee += fee;
                const millisecondsHeld = Math.max(0, now.getTime() - loan.borrowDate.getTime());
                const heldDays = Math.floor(millisecondsHeld / (1000 * 60 * 60 * 24));
                const remainingMilliseconds = loan.dueDate.getTime() - now.getTime();
                const remainingDays = remainingMilliseconds > 0
                    ? Math.ceil(remainingMilliseconds / (1000 * 60 * 60 * 24))
                    : 0;
                return `
          <div class="p-3 rounded-xl border ${overdueDays > 0 ? "border-rose-200 bg-rose-50/40" : "border-slate-200 bg-slate-50"}">
            <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div>
                <p class="font-semibold text-slate-900">${this.escapeHtml(item.title)}</p>
                <p class="text-xs text-slate-500 mt-1">${item.getType() === "book" ? "წიგნი" : "ჟურნალი"} • ავტორი: ${this.escapeHtml(item.author)}</p>
              </div>
              <button data-return-id="${this.escapeHtml(item.id)}" class="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white">
                დაბრუნება
              </button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-xs">
              <div><span class="text-slate-500">გატანილია:</span><strong class="block text-slate-800">${heldDays} დღე</strong></div>
              <div><span class="text-slate-500">ვადა:</span><strong class="block text-slate-800">${loan.dueDate.toLocaleDateString("ka-GE")}</strong></div>
              <div><span class="text-slate-500">დარჩენილი:</span><strong class="block ${overdueDays > 0 ? "text-rose-700" : "text-slate-800"}">${overdueDays > 0 ? `${overdueDays} დღე დაგვიანება` : `${remainingDays} დღე`}</strong></div>
              <div><span class="text-slate-500">ჯარიმა:</span><strong class="block ${fee > 0 ? "text-rose-700" : "text-slate-800"}">${fee.toFixed(2)} ₾</strong></div>
            </div>
          </div>
        `;
            }).join("");
            this.getElement("profile-loans").querySelectorAll("[data-return-id]").forEach((button) => {
                button.addEventListener("click", () => {
                    if (button.dataset.returnId) {
                        this.closeModal("modal-member-profile");
                        void this.handleReturnItem(button.dataset.returnId);
                    }
                });
            });
        }
        this.getElement("profile-fee").textContent =
            `${totalFee.toFixed(2)} ₾`;
        this.openModal("modal-member-profile");
    }
    openModal(id) {
        const modal = document.getElementById(id);
        if (!modal)
            return;
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    }
    closeModal(id) {
        const modal = document.getElementById(id);
        if (!modal)
            return;
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }
    switchTab(tab) {
        ["catalog", "users", "oop-info"].forEach((name) => {
            const view = document.getElementById(`view-${name}`);
            if (view)
                view.classList.toggle("hidden", name !== tab);
        });
    }
    showToast(message, type = "info") {
        const styles = {
            success: "bg-emerald-900 text-white border-emerald-700",
            error: "bg-rose-900 text-white border-rose-700",
            info: "bg-slate-900 text-white border-slate-700",
        };
        const toast = document.createElement("div");
        toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-all duration-300 ${styles[type]}`;
        toast.innerHTML = `<span class="flex-1">${this.escapeHtml(message)}</span>`;
        this.toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }
    escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }
}
