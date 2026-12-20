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
