"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";
import { isTrackingAllowed } from "@/services/trackingService";

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;
const CLARITY_ID_PATTERN = /^[a-z0-9]{6,20}$/;

const gaId = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID?.trim() ?? "";
const validGaId = GA_ID_PATTERN.test(gaId) ? gaId : null;
const validClarityId = CLARITY_ID_PATTERN.test(clarityId) ? clarityId : null;

const subscribeNoop = () => () => {};
const serverSnapshot = () => false;

export function ThirdPartyAnalytics() {
  const allowed = useSyncExternalStore(subscribeNoop, isTrackingAllowed, serverSnapshot);
  if (!allowed || (!validGaId && !validClarityId)) return null;

  return (
    <>
      {validGaId ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${validGaId}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${validGaId}',{anonymize_ip:true});`}
          </Script>
        </>
      ) : null}
      {validClarityId ? (
        <Script id="clarity-init" strategy="lazyOnload">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${validClarityId}");`}
        </Script>
      ) : null}
    </>
  );
}
