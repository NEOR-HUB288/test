(() => {
    const TW = (window.TW = window.TW || {});
    const doc = document;

    const mk = (tag, props = {}, kids = []) => {
        const el = doc.createElement(tag);
        Object.assign(el, props);
        for (const k of kids) {
            if (k == null) continue;
            el.appendChild(typeof k === "string" ? doc.createTextNode(k) : k);
        }
        return el;
    };

    const sl = (ms) => new Promise((r) => setTimeout(r, ms));

    const mkGear = () => {
        const svgNS = "http://w3.org";
        const svg = doc.createElementNS(svgNS, "svg");
        svg.setAttribute("width", "20");
        svg.setAttribute("height", "20");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "currentColor");

        const path = doc.createElementNS(svgNS, "path");
        path.setAttribute(
            "d",
            "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"
        );
        svg.appendChild(path);
        return svg;
    };

    TW.doc = doc;
    TW.mk = mk;
    TW.sl = sl;
    TW.mkGear = mkGear;
})();