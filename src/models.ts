export type ItemStatus = "available" | "borrowed";
export type UserRole = "member" | "librarian";
export type ItemType = "book" | "magazine";
export type ToastType = "success" | "error" | "info";

export interface SerializedItem {
  type: ItemType;
  id: string;
  title: string;
  author: string;
  year: number;
  status: ItemStatus;
  isbn?: string;
  pages?: number;
  issueNumber?: number;
  month?: string;
}

export interface SerializedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface SerializedLoan {
  id: string;
  itemId: string;
  userId: string;
  borrowDate: string;
  dueDate: string;
  returnDate: string | null;
}

export interface LibraryStorageData {
  items: SerializedItem[];
  users: SerializedUser[];
  loans: SerializedLoan[];
}

export abstract class LibraryItem {
  private readonly _id!: string;
  private _title!: string;
  private _author!: string;
  private _year!: number;
  protected _status: ItemStatus;

  constructor(
    id: string,
    title: string,
    author: string,
    year: number,
    status: ItemStatus = "available",
  ) {
    if (new.target === LibraryItem) {
      throw new Error(
        "LibraryItem არის აბსტრაქტული კლასი და მისი პირდაპირ შექმნა აკრძალულია",
      );
    }
    this._id = id;
    this._title = title;
    this._author = author;
    this._year = year;
    this._status = status;
  }

  public get id(): string {
    return this._id;
  }

  public get title(): string {
    return this._title;
  }

  public set title(val: string) {
    if (!val.trim()) throw new Error("გთხოვთ ჩაწეროთ სათაური. ");
    this._title = val;
  }

  public get author(): string {
    return this._author;
  }

  public set author(val: string) {
    if (!val.trim()) throw new Error("ავტორი/გამომცემელი ვერ იქნება ცარიელი. ");
    this._author = val;
  }

  public get year(): number {
    return this._year;
  }

  public get status(): ItemStatus {
    return this._status;
  }

  public set status(val: ItemStatus) {
    this._status = val;
  }

  public isAvailable(): boolean {
    return this._status === "available";
  }

  public abstract getType(): ItemType;
  public abstract getDetails(): string;
  public abstract calculateFee(daysLate: number): number;
  public abstract toJSON(): SerializedItem;
}

export class Book extends LibraryItem {
  private _isbn: string;
  private _pages: number;

  constructor(
    id: string,
    title: string,
    author: string,
    year: number,
    isbn: string,
    pages: number,
    status: ItemStatus = "available"
  ) {
    super(id, title, author, year, status);
    this._isbn = isbn;
    this._pages = pages;
  }

  public get isbn(): string {
    return this._isbn;
  }

  public get pages(): number {
    return this._pages;
  }

  public override getType(): ItemType {
    return "book";
  }

  public override getDetails(): string {
    return `${this._pages} გვერდი • ${this.year}წ`;
  }

  public override calculateFee(daysLate: number): number {
    return Math.max(0, daysLate) * 1.5;
  }

  public override toJSON(): SerializedItem {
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
  private _issueNumber: number;
  private _month: string;

  constructor(
    id: string,
    title: string,
    author: string,
    year: number,
    issueNumber: number,
    month: string,
    status: ItemStatus = "available"
  ) {
    super(id, title, author, year, status);
    this._issueNumber = issueNumber;
    this._month = month;
  }

  public get issueNumber(): number {
    return this._issueNumber;
  }

  public get month(): string {
    return this._month;
  }

  public override getType(): ItemType {
    return "magazine";
  }

  public override getDetails(): string {
    return `გამოცემა #${this._issueNumber} • ${this._month}, ${this.year}წ`;
  }

  public override calculateFee(daysLate: number): number {
    return Math.max(0, daysLate) * 0.75;
  }

  public override toJSON(): SerializedItem {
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
  private readonly _id: string;
  private _name: string;
  private _email: string;
  private _role: UserRole;

  constructor(id: string, name: string, email: string, role: UserRole = "member") {
    this._id = id;
    this._name = name;
    this._email = email;
    this._role = role;
  }

  public get id(): string {
    return this._id;
  }
  public get name(): string {
    return this._name;
  }
  public get email(): string {
    return this._email;
  }
  public get role(): UserRole {
    return this._role;
  }

  public toJSON(): SerializedUser {
    return {
      id: this._id,
      name: this._name,
      email: this._email,
      role: this._role,
    };
  }
}

export class Loan {
  private readonly _id: string;
  private readonly _itemId: string;
  private readonly _userId: string;
  private readonly _borrowDate: Date;
  private readonly _dueDate: Date;
  private _returnDate: Date | null;

  constructor(
    id: string,
    itemId: string,
    userId: string,
    borrowDate: string | Date = new Date(),
    dueDate: string | Date | null = null,
    returnDate: string | Date | null = null
  ) {
    this._id = id;
    this._itemId = itemId;
    this._userId = userId;
    this._borrowDate = new Date(borrowDate);

    if (dueDate) {
      this._dueDate = new Date(dueDate);
    } else {
      const due = new Date(this._borrowDate);
      due.setDate(due.getDate() + 14);
      this._dueDate = due;
    }

    this._returnDate = returnDate ? new Date(returnDate) : null;
  }

  public get id(): string { return this._id; }
  public get itemId(): string { return this._itemId; }
  public get userId(): string { return this._userId; }
  public get borrowDate(): Date { return this._borrowDate; }
  public get dueDate(): Date { return this._dueDate; }
  public get returnDate(): Date | null { return this._returnDate; }
  public get isActive(): boolean { return this._returnDate === null; }

  public completeReturn(date: Date = new Date()): void {
    this._returnDate = date;
  }

  public getOverdueDays(checkDate: Date = new Date()): number {
    const diffTime = checkDate.getTime() - this._dueDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }

  public toJSON(): SerializedLoan {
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
  private readonly endpoint = "/api/library";
  private readonly storageKey = "library_oop_system_v1";
  private useLocalStorage = false;

  public async save(payload: LibraryStorageData): Promise<void> {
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

  public async load(): Promise<{ items: LibraryItem[]; users: User[]; loans: Loan[] } | null> {
    const response = await fetch(this.endpoint);
    if (response.status === 404) {
      this.useLocalStorage = true;
      const saved = localStorage.getItem(this.storageKey);
      return saved ? this.deserialize(JSON.parse(saved) as LibraryStorageData) : null;
    }

    if (!response.ok) {
      throw new Error(await this.getErrorMessage(response));
    }

    return this.deserialize(await response.json() as LibraryStorageData);
  }

  private deserialize(data: LibraryStorageData): {
    items: LibraryItem[];
    users: User[];
    loans: Loan[];
  } {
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
    const loans = data.loans.map(
      (loan) => new Loan(loan.id, loan.itemId, loan.userId, loan.borrowDate, loan.dueDate, loan.returnDate)
    );

    return { items, users, loans };
  }

  private saveLocally(payload: LibraryStorageData): void {
    localStorage.setItem(this.storageKey, JSON.stringify(payload));
  }

  private async getErrorMessage(response: Response): Promise<string> {
    try {
      const body = await response.json() as { error?: string };
      return body.error || `სერვერის შეცდომა (${response.status}).`;
    } catch {
      return `სერვერის შეცდომა (${response.status}).`;
    }
  }
}
