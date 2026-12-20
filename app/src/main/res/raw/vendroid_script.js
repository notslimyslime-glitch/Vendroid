!(() => {
    const {
        Webpack: { findLazy, onceReady, Common },
        Components: { Button, Flex, WebsiteIcon },
        Plugins: { plugins: { Settings: SettingsPlugin } }
    } = Vencord;

    const ModalEscapeHandler = findLazy(m => m.binds?.length === 1 && m.binds[0] === "esc");
    let isSidebarOpen = false;

    function VendroidSettings() {
        const { React } = Common;
        return React.createElement(
            Flex,
            { flexDirection: "column" },
            React.createElement(Button, { onClick: () => VendroidNative.openVendroidSettings() }, "Open Vendroid Settings"),
            React.createElement(Button, { onClick: () => VendroidNative.openVencordUpdater() }, "Open Updater")
        );
    }

    SettingsPlugin.customEntries.push({
        key: "vendroid_settings",
        title: "Vendroid",
        Icon: WebsiteIcon,
        Component: VendroidSettings,
    });

    onceReady.then(() => {
        const { FluxDispatcher } = Common;
        FluxDispatcher.subscribe("MOBILE_WEB_SIDEBAR_OPEN", () => { isSidebarOpen = true; });
        FluxDispatcher.subscribe("MOBILE_WEB_SIDEBAR_CLOSE", () => { isSidebarOpen = false; });
    });

    window.VencordMobile = {
        onBackPress() {
            if (ModalEscapeHandler.action() === false) return true;

            const quickCssWin = window.__VENCORD_MONACO_WIN__?.deref();
            if (quickCssWin && !quickCssWin.closed) {
                quickCssWin.close();
                delete window.__VENCORD_MONACO_WIN__;
                return true;
            }

            if (!isSidebarOpen) {
                Common.FluxDispatcher.dispatch({ type: "MOBILE_WEB_SIDEBAR_OPEN" });
                return true;
            }
            return false;
        }
    };


    // Vendroid mobile navigation: a lightweight native-style tab bar.
    // It only routes through Discord's existing UI; no Discord/Vencord logic is replaced.
    function installMobileNavigation() {
        if (document.getElementById("vendroid-mobile-tabs")) return;

        const style = document.createElement("style");
        style.id = "vendroid-mobile-tabs-css";
        style.textContent = `
            #vendroid-mobile-tabs {
                position: fixed;
                z-index: 9998;
                left: 0;
                right: 0;
                bottom: 0;
                height: calc(62px + env(safe-area-inset-bottom, 0px));
                padding: 5px 12px calc(5px + env(safe-area-inset-bottom, 0px));
                box-sizing: border-box;
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                align-items: center;
                background: var(--background-base-low, #1e1f22);
                border-top: 1px solid var(--border-subtle, #303238);
                box-shadow: 0 -5px 18px rgba(0,0,0,.16);
                font-family: inherit;
            }
            #vendroid-mobile-tabs button {
                appearance: none;
                border: 0;
                background: transparent;
                color: var(--text-muted, #949ba4);
                min-width: 0;
                height: 48px;
                border-radius: 13px;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                gap: 3px;
                font: 600 10px/1.1 inherit;
                cursor: pointer;
                -webkit-tap-highlight-color: transparent;
            }
            #vendroid-mobile-tabs button:active {
                background: var(--background-modifier-active, rgba(255,255,255,.08));
            }
            #vendroid-mobile-tabs button[aria-current="page"] {
                color: var(--brand-500, #5865f2);
                background: color-mix(in srgb, var(--brand-500, #5865f2) 13%, transparent);
            }
            #vendroid-mobile-tabs svg { width: 22px; height: 22px; fill: currentColor; }
            @media (min-width: 768px) {
                #vendroid-mobile-tabs { display: none; }
            }
            body.vendroid-tabs-visible #app-mount {
                padding-bottom: calc(66px + env(safe-area-inset-bottom, 0px)) !important;
                box-sizing: border-box;
            }
            body.vendroid-auth-page #vendroid-mobile-tabs { display: none; }
            body.vendroid-auth-page #app-mount { padding-bottom: 0 !important; }
            body.vendroid-keyboard-open #vendroid-mobile-tabs { display: none; }
        `;
        document.head.appendChild(style);

        const nav = document.createElement("nav");
        nav.id = "vendroid-mobile-tabs";
        nav.setAttribute("aria-label", "Main navigation");
        nav.innerHTML = `
            <button type="button" data-tab="home" aria-current="page" aria-label="Messages">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2Z"/></svg>
                <span>Messages</span>
            </button>
            <button type="button" data-tab="notifications" aria-label="Notifications">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3a1.5 1.5 0 0 0-3 0v1.16A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>
                <span>Notifications</span>
            </button>
            <button type="button" data-tab="you" aria-label="You">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v3h16v-3c0-2.76-3.58-5-8-5Z"/></svg>
                <span>You</span>
            </button>
        `;
        document.body.appendChild(nav);
        document.body.classList.add("vendroid-tabs-visible");

        const authPath = () => /\\/(login|register|verify|mfa|authenticator)(\\/|$)/i.test(location.pathname);
        const update = () => {
            const auth = authPath();
            document.body.classList.toggle("vendroid-auth-page", auth);
            const hash = location.hash || "";
            let active = "home";
            if (/notifications/i.test(hash)) active = "notifications";
            if (/settings|profile/i.test(hash)) active = "you";
            nav.querySelectorAll("button").forEach(button => {
                if (button.dataset.tab === active) button.setAttribute("aria-current", "page");
                else button.removeAttribute("aria-current");
            });
        };
        const clickExisting = selectors => {
            for (const selector of selectors) {
                const target = document.querySelector(selector);
                if (target) { target.click(); return true; }
            }
            return false;
        };
        nav.addEventListener("click", event => {
            const button = event.target.closest("button[data-tab]");
            if (!button) return;
            const tab = button.dataset.tab;
            if (tab === "home") {
                location.hash = "#/channels/@me";
            } else if (tab === "notifications") {
                if (!clickExisting(['a[href*="/notifications"]', 'button[aria-label*="Notifications" i]', '[role="button"][aria-label*="Notifications" i]'])) {
                    location.hash = "#/notifications";
                }
            } else if (tab === "you") {
                if (!clickExisting(['button[aria-label*="User Profile" i]', 'button[aria-label*="Open profile" i]', '[role="button"][aria-label*="User Profile" i]', 'button[aria-label*="User settings" i]'])) {
                    location.hash = "#/settings";
                }
            }
            update();
        });
        window.addEventListener("hashchange", update);
        window.addEventListener("popstate", update);
        const observer = new MutationObserver(update);
        observer.observe(document.documentElement, { childList: true, subtree: true });
        update();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", installMobileNavigation, { once: true });
    } else {
        installMobileNavigation();
    }

    // Hide the tab bar while the Android keyboard is open.
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", () => {
            document.body.classList.toggle("vendroid-keyboard-open",
                window.visualViewport.height < window.innerHeight * 0.78);
        });
    }

    // Keep Discord's own mobile-web UI unchanged. Only inject Vencord's theme CSS.
    function injectVencordStyles() {
        if (document.getElementById("vendroid-vencord-css")) return;

        const style = document.createElement("style");
        style.id = "vendroid-vencord-css";
        style.textContent = VendroidNative.getVencordCss();
        document.documentElement.appendChild(style);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", injectVencordStyles, { once: true });
    } else {
        injectVencordStyles();
    }
})();
