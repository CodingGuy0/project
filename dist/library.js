import { Book, Loan, Magazine, User } from "./models.js";
export class Library {
    storage;
    items = [];
    users = [];
    loans = [];
    mutationQueue = Promise.resolve();
    constructor(storageService) {
        this.storage = storageService;
    }
    static async initialize(storageService) {
        const library = new Library(storageService);
        const saved = await storageService.load();
        if (saved) {
            library.items = saved.items;
            library.users = saved.users;
            library.loans = saved.loans;
        }
        else {
            const seed = library.createSeedData();
            await library.persist(seed.items, seed.users, seed.loans);
            library.items = seed.items;
            library.users = seed.users;
            library.loans = seed.loans;
        }
        return library;
    }
    createSeedData() {
        const items = [
            new Book("BK-101", "ვეფხისტყაოსანი", "შოთა რუსთაველი", 1712, "978-9941-15-101-1", 340, "available"),
            new Book("BK-102", "დათა თუთაშხია", "ჭაბუა ამირეჯიბი", 1975, "978-9941-23-204-8", 720, "borrowed"),
            new Magazine("MG-201", "National Geographic საქართველო", "NatGeo რედაქცია", 2024, 142, "ოქტომბერი", "available")
        ];
        const users = [
            new User("USR-01", "გიორგი ბერიძე", "giorgi.b@example.ge", "member"),
            new User("USR-02", "ნინო კაპანაძე", "nino.k@example.ge", "librarian")
        ];
        const pastBorrowDate = new Date();
        pastBorrowDate.setDate(pastBorrowDate.getDate() - 17);
        const pastDueDate = new Date(pastBorrowDate);
        pastDueDate.setDate(pastDueDate.getDate() + 14);
        const loans = [
            new Loan("LN-5001", "BK-102", "USR-01", pastBorrowDate, pastDueDate, null)
        ];
        return { items, users, loans };
    }
    serialize(items = this.items, users = this.users, loans = this.loans) {
        return {
            items: items.map((item) => item.toJSON()),
            users: users.map((user) => user.toJSON()),
            loans: loans.map((loan) => loan.toJSON()),
        };
    }
    persist(items = this.items, users = this.users, loans = this.loans) {
        return this.storage.save(this.serialize(items, users, loans));
    }
    enqueueMutation(operation) {
        const result = this.mutationQueue.then(operation);
        this.mutationQueue = result.then(() => undefined, () => undefined);
        return result;
    }
    getAllItems() {
        return [...this.items];
    }
    getAllUsers() {
        return [...this.users];
    }
    getActiveLoans() {
        return this.loans.filter((loan) => loan.isActive);
    }
    getAllLoans() {
        return [...this.loans];
    }
    addItem(item) {
        return this.enqueueMutation(async () => {
            const items = [item, ...this.items];
            await this.persist(items);
            this.items = items;
        });
    }
    deleteItem(itemId) {
        return this.enqueueMutation(async () => {
            const item = this.items.find((i) => i.id === itemId);
            if (!item)
                throw new Error("ერთეული ვერ მოიძებნა.");
            if (!item.isAvailable()) {
                throw new Error("გატანილი ერთეულის წაშლა შეუძლებელია. ჯერ დააბრუნეთ ის.");
            }
            const items = this.items.filter((i) => i.id !== itemId);
            const loans = this.loans.filter((loan) => loan.itemId !== itemId);
            await this.persist(items, this.users, loans);
            this.items = items;
            this.loans = loans;
        });
    }
    registerUser(user) {
        return this.enqueueMutation(async () => {
            const duplicateEmail = this.users.some((u) => u.email.toLowerCase() === user.email.toLowerCase());
            if (duplicateEmail) {
                throw new Error(`ელ-ფოსტა "${user.email}" უკვე გამოყენებულია!`);
            }
            const users = [...this.users, user];
            await this.persist(this.items, users);
            this.users = users;
        });
    }
    borrowItem(itemId, userId, loanDays = 14) {
        return this.enqueueMutation(async () => {
            const item = this.items.find((i) => i.id === itemId);
            if (!item)
                throw new Error("არჩეული ერთეული ვერ მოიძებნა.");
            if (!item.isAvailable()) {
                throw new Error("ეს ერთეული უკვე გატანილია!");
            }
            const user = this.users.find((u) => u.id === userId);
            if (!user)
                throw new Error("არჩეული მომხმარებელი ვერ მოიძებნა.");
            if (!Number.isInteger(loanDays) || loanDays < 1 || loanDays > 60) {
                throw new Error("გატანის ვადა უნდა იყოს 1-დან 60 დღემდე.");
            }
            let loanId = "LN-" + Date.now().toString().slice(-6);
            while (this.loans.some((loan) => loan.id === loanId)) {
                loanId = `LN-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
            }
            const borrowDate = new Date();
            const dueDate = new Date(borrowDate);
            dueDate.setDate(dueDate.getDate() + loanDays);
            const newLoan = new Loan(loanId, item.id, user.id, borrowDate, dueDate);
            const items = this.items.map((entry) => {
                const serialized = entry.toJSON();
                return entry.id === itemId ? { ...serialized, status: "borrowed" } : serialized;
            });
            const loans = [newLoan, ...this.loans];
            await this.storage.save({
                items,
                users: this.users.map((entry) => entry.toJSON()),
                loans: loans.map((entry) => entry.toJSON()),
            });
            item.status = "borrowed";
            this.loans = loans;
            return newLoan;
        });
    }
    returnItem(itemId) {
        return this.enqueueMutation(async () => {
            const item = this.items.find((i) => i.id === itemId);
            if (!item)
                throw new Error("ერთეული ვერ მოიძებნა.");
            if (item.isAvailable())
                throw new Error("ეს ერთეული ისედაც ბიბლიოთეკაშია.");
            const activeLoan = this.loans.find((l) => l.itemId === itemId && l.isActive);
            let lateFee = 0;
            let overdueDays = 0;
            const returnDate = new Date();
            if (activeLoan) {
                overdueDays = activeLoan.getOverdueDays();
                lateFee = item.calculateFee(overdueDays);
            }
            const items = this.items.map((entry) => {
                const serialized = entry.toJSON();
                return entry.id === itemId ? { ...serialized, status: "available" } : serialized;
            });
            const loans = this.loans.map((loan) => {
                const serialized = loan.toJSON();
                return loan === activeLoan
                    ? { ...serialized, returnDate: returnDate.toISOString() }
                    : serialized;
            });
            await this.storage.save({
                items,
                users: this.users.map((entry) => entry.toJSON()),
                loans,
            });
            item.status = "available";
            if (activeLoan)
                activeLoan.completeReturn(returnDate);
            return { item, overdueDays, lateFee };
        });
    }
    searchAndFilter(query, statusFilter, typeFilter = "all") {
        const normalizedQuery = query.trim().toLowerCase();
        return this.items.filter((item) => {
            const matchesStatus = statusFilter === "all" || item.status === statusFilter;
            const matchesType = typeFilter === "all" ||
                (typeFilter.toLowerCase() === "book" && item instanceof Book) ||
                (typeFilter.toLowerCase() === "magazine" && item instanceof Magazine);
            const matchesQuery = !normalizedQuery ||
                item.title.toLowerCase().includes(normalizedQuery) ||
                item.author.toLowerCase().includes(normalizedQuery);
            return matchesStatus && matchesType && matchesQuery;
        });
    }
    getStats() {
        const total = this.items.length;
        const available = this.items.filter((i) => i.status === "available").length;
        const borrowed = total - available;
        return { total, available, borrowed };
    }
    reset() {
        return this.enqueueMutation(async () => {
            const seed = this.createSeedData();
            await this.persist(seed.items, seed.users, seed.loans);
            this.items = seed.items;
            this.users = seed.users;
            this.loans = seed.loans;
        });
    }
}
