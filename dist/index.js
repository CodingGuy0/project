import { Library } from "./library.js";
import { StorageService } from "./models.js";
import { UIController } from "./ui.js";
document.addEventListener("DOMContentLoaded", () => {
    void initializeApplication();
});
async function initializeApplication() {
    const storageService = new StorageService();
    try {
        const library = await Library.initialize(storageService);
        new UIController(library);
    }
    catch (error) {
        console.error("ბიბლიოთეკის სერვერთან დაკავშირება ვერ მოხერხდა:", error);
        const alert = document.createElement("div");
        alert.className = "fixed inset-x-4 top-4 z-50 mx-auto max-w-xl rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-900 shadow-lg";
        alert.setAttribute("role", "alert");
        alert.textContent = `სერვერთან დაკავშირება ვერ მოხერხდა. გაუშვით აპლიკაცია ბრძანებით „npm start“. ${error instanceof Error ? error.message : "უცნობი შეცდომა."}`;
        document.body.appendChild(alert);
    }
}
