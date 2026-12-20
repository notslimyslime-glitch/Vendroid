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

    // Visual-only mobile polish. Discord remains responsible for its native
    // mobile navigation, drawer state, messages and all interaction behavior.
    const mobilePolishCss = `
        :root { color-scheme: dark; -webkit-tap-highlight-color: transparent; }
        html, body, #app-mount {
            min-width: 0;
            width: 100%;
            min-height: 100%;
            overscroll-behavior: none;
        }
        button, [role="button"], a {
            -webkit-tap-highlight-color: transparent;
            touch-action: manipulation;
        }
        @media (max-width: 767px) {
            body { overflow: hidden; }
            #app-mount {
                overflow: hidden;
                background: var(--background-primary, #313338);
            }
            [class*="sidebar"] { max-width: min(88vw, 360px); }
            [class*="channelTextArea"] button,
            [class*="toolbar"] button,
            [class*="tabBar"] [role="button"] {
                min-width: 38px;
                min-height: 38px;
            }
            [class*="channelTextArea"] { border-radius: 18px; }
            [class*="messageContent"] { overflow-wrap: anywhere; }
        }
        @media (min-width: 768px) {
            #app-mount { min-width: 0; }
        }
    `;

    function injectVendroidStyles() {
        if (document.getElementById("vendroid-mobile-polish")) return;

        const vencordStyle = document.createElement("style");
        vencordStyle.textContent = VendroidNative.getVencordCss();
        document.documentElement.appendChild(vencordStyle);

        const mobileStyle = document.createElement("style");
        mobileStyle.id = "vendroid-mobile-polish";
        mobileStyle.textContent = mobilePolishCss;
        document.documentElement.appendChild(mobileStyle);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", injectVendroidStyles, { once: true });
    } else {
        injectVendroidStyles();
    }
})();
