document.addEventListener("DOMContentLoaded", () => {
    console.log("Tarot Dice Bot загружен!");

    const app = document.getElementById("app");

    if (!app) {
        console.error("Основной контейнер приложения не найден");
        return;
    }

    console.log("Структура приложения найдена");
});

// Mobile touch feedback; keep navigation and desktop behavior unchanged.
document.addEventListener("DOMContentLoaded", () => {
    const mobile = window.matchMedia("(max-width: 650px)");
    const timers = new WeakMap();
    document.querySelectorAll("#app .main-button, #app .service-card").forEach(el => {
        el.addEventListener("pointerup", event => {
            if (!mobile.matches || event.pointerType === "mouse") return;
            clearTimeout(timers.get(el));
            el.classList.remove("touch-pulse");
            void el.offsetWidth;
            el.classList.add("touch-pulse");
            timers.set(el, setTimeout(() => el.classList.remove("touch-pulse"), 400));
        }, {passive: true});
    });
});
