const mobileMenu = document.getElementById("mobile-menu");
const mainMenu = document.getElementById("menu");
const mobileWidth = matchMedia("(width < 768px)");

mobileMenu.addEventListener("click", () => {
    const open = mobileMenu.getAttribute("aria-expanded") === "true";
    mobileMenu.setAttribute("aria-expanded", String(!open));
    if(!open){
        mainMenu.querySelector("a").focus();
    }
});

document.addEventListener("click", event => {
    if(!mobileMenu.contains(event.target) && !mainMenu.contains(event.target)){
        mobileMenu.setAttribute("aria-expanded", "false");
    }
});

mobileMenu.closest("header").addEventListener("keydown", event => {
    if(event.key === "Escape" && mobileWidth.matches
        && mobileMenu.getAttribute("aria-expanded") === "true"
        && (event.target === mobileMenu || mainMenu.contains(event.target))){
        event.preventDefault();
        mobileMenu.setAttribute("aria-expanded", "false");
        mobileMenu.focus();
    }
});

mobileWidth.addEventListener("change", () => {
    const focusInMenu = mainMenu.contains(document.activeElement);
    mobileMenu.setAttribute("aria-expanded", "false");
    if(mobileWidth.matches && focusInMenu){
        mobileMenu.focus();
    }
});

mobileMenu.hidden = false;
