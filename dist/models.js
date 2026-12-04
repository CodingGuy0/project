export class LibraryItem {
    _id;
    _title;
    _author;
    _year;
    _status;
    constructor(id, title, author, year, status = "available") {
        if (new.target === LibraryItem) {
            throw new Error("LibraryItem არის აბსტრაქტული კლასი და მისი პირდაპირ შექმნა აკრძალულია");
        }
        this._id = id;
        this._title = title;
        this._author = author;
        this._year = year;
        this._status = status;
    }
    get id() {
        return this._id;
    }
    get title() {
        return this._title;
    }
    set title(val) {
        if (!val.trim())
            throw new Error("გთხოვთ ჩაწეროთ სათაური. ");
        this._title = val;
    }
    get author() {
        return this._author;
    }
    set author(val) {
        if (!val.trim())
            throw new Error("ავტორი/გამომცემელი ვერ იქნება ცარიელი. ");
        this._author = val;
    }
    get year() {
        return this._year;
    }
    get status() {
        return this._status;
    }
    set status(val) {
        this._status = val;
    }
    isAvailable() {
        return this._status === "available";
    }
}
export class Book extends LibraryItem {
    _isbn;
    _pages;
    constructor(id, title, author, year, isbn, pages, status = "available") {
        super(id, title, author, year, status);
        this._isbn = isbn;
        this._pages = pages;
    }
    get isbn() {
        return this._isbn;
    }
    get pages() {
        return this._pages;
    }
    getType() {
        return "book";
    }
    getDetails() {
        return `${this._pages} გვერდი • ${this.year}წ`;
    }
    calculateFee(daysLate) {
        return Math.max(0, daysLate) * 1.5;
    }
    toJSON() {
        return {
            type: this.getType(),
            id: this.id,
            title: this.title,
            author: this.author,
            year: this.year,
            status: this._status,
            isbn: this._isbn,
            pages: this._pages,
        };
    }
}
export class Magazine extends LibraryItem {
    _issueNumber;
    _month;
    constructor(id, title, author, year, issueNumber, month, status = "available") {
        super(id, title, author, year, status);
        this._issueNumber = issueNumber;
        this._month = month;
    }
    get issueNumber() {
        return this._issueNumber;
    }
    get month() {
        return this._month;
    }
    getType() {
        return "magazine";
    }
    getDetails() {
        return `გამოცემა #${this._issueNumber} • ${this._month}, ${this.year}წ`;
    }
    calculateFee(daysLate) {
        return Math.max(0, daysLate) * 0.75;
    }
    toJSON() {
        return {
            type: this.getType(),
            id: this.id,
            title: this.title,
            author: this.author,
            year: this.year,
            status: this._status,
            issueNumber: this._issueNumber,
            month: this._month,
        };
    }
}
export class User {
    _id;
    _name;
    _email;
    _role;
    constructor(id, name, email, role = "member") {
        this._id = id;
        this._name = name;
        this._email = email;
        this._role = role;
    }
    get id() {
        return this._id;
    }
    get name() {
        return this._name;
    }
    get email() {
        return this._email;
    }
    get role() {
        return this._role;
    }
    toJSON() {
        return {
            id: this._id,
            name: this._name,
            email: this._email,
            role: this._role,
        };
    }
}
export class Loan {
    _id;
    _itemId;
    _userId;
    _borrowDate;
    _dueDate;
    _returnDate;
    constructor(id, itemId, userId, borrowDate = new Date(), dueDate = null, returnDate = null) {
        this._id = id;
        this._itemId = itemId;
        this._userId = userId;
        this._borrowDate = new Date(borrowDate);
        if (dueDate) {
            this._dueDate = new Date(dueDate);
        }
        else {
            const due = new Date(this._borrowDate);
            due.setDate(due.getDate() + 14);
            this._dueDate = due;
        }
        this._returnDate = returnDate ? new Date(returnDate) : null;
    }
    get id() { return this._id; }
    get itemId() { return this._itemId; }
    get userId() { return this._userId; }
    get borrowDate() { return this._borrowDate; }
    get dueDate() { return this._dueDate; }
    get returnDate() { return this._returnDate; }
    get isActive() { return this._returnDate === null; }
    completeReturn(date = new Date()) {
        this._returnDate = date;
    }
    getOverdueDays(checkDate = new Date()) {
        const diffTime = checkDate.getTime() - this._dueDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays > 0 ? diffDays : 0;
    }
    toJSON() {
        return {
            id: this._id,
            itemId: this._itemId,
            userId: this._userId,
            borrowDate: this._borrowDate.toISOString(),
            dueDate: this._dueDate.toISOString(),
            returnDate: this._returnDate ? this._returnDate.toISOString() : null,
        };
    }
}
export class StorageService {
    endpoint = "/api/library";
    storageKey = "library_oop_system_v1";
    useLocalStorage = false;
    async save(payload) {
        if (this.useLocalStorage) {
            this.saveLocally(payload);
            return;
        }
        const response = await fetch(this.endpoint, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
        if (response.status === 404) {
            this.useLocalStorage = true;
            this.saveLocally(payload);
            return;
        }
        if (!response.ok) {
            throw new Error(await this.getErrorMessage(response));
        }
    }
    async load() {
        const response = await fetch(this.endpoint);
        if (response.status === 404) {
            this.useLocalStorage = true;
            const saved = localStorage.getItem(this.storageKey);
            return saved ? this.deserialize(JSON.parse(saved)) : null;
        }
        if (!response.ok) {
            throw new Error(await this.getErrorMessage(response));
        }
        return this.deserialize(await response.json());
    }
    deserialize(data) {
        if (!data || !Array.isArray(data.items) || !Array.isArray(data.users) || !Array.isArray(data.loans)) {
            throw new Error("სერვერის მონაცემების ფორმატი არასწორია.");
        }
        const items = data.items.map((item) => {
            if (item.type === "book") {
                return new Book(item.id, item.title, item.author, item.year, item.isbn ?? "", item.pages ?? 0, item.status);
            }
            if (item.type === "magazine") {
                return new Magazine(item.id, item.title, item.author, item.year, item.issueNumber ?? 1, item.month ?? "", item.status);
            }
            throw new Error("სერვერის მონაცემებში უცნობი ერთეულის ტიპია.");
        });
        const users = data.users.map((user) => new User(user.id, user.name, user.email, user.role));
        const loans = data.loans.map((loan) => new Loan(loan.id, loan.itemId, loan.userId, loan.borrowDate, loan.dueDate, loan.returnDate));
        return { items, users, loans };
    }
    saveLocally(payload) {
        localStorage.setItem(this.storageKey, JSON.stringify(payload));
    }
    async getErrorMessage(response) {
        try {
            const body = await response.json();
            return body.error || `სერვერის შეცდომა (${response.status}).`;
        }
        catch {
            return `სერვერის შეცდომა (${response.status}).`;
        }
    }
}
