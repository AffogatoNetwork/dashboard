import React from "react";
import {HelmetProvider} from "react-helmet-async";
import { getCoopByHost } from "../../utils/utils";
import { coopLogos } from "../common/coopLogos";

function getFaviconEl() {
    return document.getElementById("favicon");
}

type HeaderConfig = { title: string; favicon: string };

const titles: Record<string, string> = {
    COMMOVEL:  'Commovel',
    COPRACNIL: 'Copracnil',
    COMSA:     'Comsa',
    PROEXO:    'Proexo',
    CAFEPSA:   'Cafepsa',
};

const defaultHeader: HeaderConfig = {
    title: 'Plataforma de Trazabilidad',
    favicon: 'https://affogato.co/logo.png',
};

const DynamicHeader = () => {
    const coop = getCoopByHost(window.location.host);
    const { title, favicon } = coop
        ? { title: titles[coop.name], favicon: coopLogos[coop.name] }
        : defaultHeader;

    const faviconEl = getFaviconEl();
    if (faviconEl) {
        // @ts-ignore
        faviconEl.href = favicon;
    }

    return (
        <HelmetProvider>
            <title>{title}</title>
            <link rel="icon" type="image/png" href={favicon} sizes="16x16" />
        </HelmetProvider>
    );
};

export default DynamicHeader;
